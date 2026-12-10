import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html=readFileSync(new URL('../archive/version_3.html',import.meta.url),'utf8');
const context=vm.createContext({window:{addEventListener(){}}});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],context);
const run=code=>vm.runInContext(code,context);
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
const cases=Object.entries(run('VALIDATION_CASES')).map(([key,c])=>{
  const x=c.inputs;
  const p=run(`poppkParams(${x.age},${x.weight},"${x.sex}",${x.scr},"${x.ddi}")`);
  const obs=Array.from(c.tdm,o=>({time:(x.nDoses-1)*x.tau+o.tPostDose,conc:o.conc}));
  return {key,x,p,obs};
});

// Independently implement the legacy discretization for grid-aligned benchmark
// scenarios; this tests the objective, not the accuracy of Euler itself.
function predictions({x,p,obs},ec,ev,dt=.25){
  const cl=p.CL*Math.exp(ec),v1=p.V1*Math.exp(ev);
  let g=0,c=0,v=0;
  const C=[],stepDose=Math.round(x.tau/dt);
  assert.ok(Math.abs(stepDose*dt-x.tau)<1e-9);
  for(let i=0;i<=stepDose*x.nDoses;i++){
    if(i<stepDose*x.nDoses&&i%stepDose===0)g+=x.dose*.7;
    C.push(c/v1);
    const dg=-g,dc=g-(cl+p.Q)*c/v1+p.Q*v/p.V2,dv=p.Q*c/v1-p.Q*v/p.V2;
    g+=dg*dt;c+=dc*dt;v+=dv*dt;
  }
  return obs.map(o=>{
    const index=o.time/dt,i=Math.floor(index);
    return i>=C.length-1?C.at(-1):C[i]+(index-i)*(C[i+1]-C[i]);
  });
}
function objective(f,ec,ev){
  const pred=predictions(f,ec,ev);
  return ec**2/.09+ev**2/.04+f.obs.reduce((s,o,i)=>s+(Math.log(o.conc)-Math.log(Math.max(pred[i],1e-12)))**2/.04,0);
}
function map(f){
  return run(`bayesianMAP(${JSON.stringify(f.obs)},${JSON.stringify(f.p)},${f.x.dose},${f.x.tau},${f.x.nDoses})`);
}
function actualObjective(f,ec,ev){
  return run(`mapOFV(${ec},${ev},${JSON.stringify(f.p)},${JSON.stringify(f.obs)},${f.x.dose},${f.x.tau},${f.x.nDoses})`);
}

test('objective matches independent penalty and log residual calculation',()=>{
  for(const f of cases)for(const [ec,ev] of [[0,0],[-.3,.1],[.5,-.2]])near(actualObjective(f,ec,ev),objective(f,ec,ev));
});

test('without observations the prior penalty is minimized at zero',()=>{
  const f={...cases[0],obs:[]};
  near(actualObjective(f,.3,.2),2);
  const a=map(f);near(a.etaCL,0);near(a.etaV1,0);near(a.ofv,0);
});

test('one observation leaves V1 at prior and CL agrees with independent dense grid',()=>{
  const f={...cases[1],obs:cases[1].obs.slice(0,1)};
  const a=map(f);near(a.etaV1,0);near(a.V1_i,f.p.V1);
  let best=Infinity;
  for(let i=-400;i<=400;i++)best=Math.min(best,objective(f,i*.003,0));
  assert.ok(a.ofv<=best+0.001);
  near(a.ofv,objective(f,a.etaCL,a.etaV1));
});

test('two observations: historical MAP agrees with independent coarse two-dimensional grid',()=>{
  const expected=[3.1825604940761574,6.293537606769733,3.1022341237827105];
  cases.forEach((f,index)=>{
    const a=map(f);
    let best=Infinity;
    for(let i=-30;i<=30;i++)for(let j=-20;j<=20;j++)best=Math.min(best,objective(f,i*.04,j*.04));
    assert.ok(a.ofv<=best+0.001,f.key);
    assert.ok(a.ofv<objective(f,0,0),f.key);
    near(a.ofv,expected[index],1e-6);
    near(a.ofv,objective(f,a.etaCL,a.etaV1));
    near(a.CL_i,f.p.CL*Math.exp(a.etaCL));
    near(a.V1_i,f.p.V1*Math.exp(a.etaV1));
    assert.ok(Number.isFinite(a.tHalf_i)&&a.tHalf_i>0);
  });
});

test('prediction-error metrics match independent in-sample calculation at dt=0.1',()=>{
  const expected=[[.3533924908014771,.16642316644898977],[.47198304775239197,.12070602277803284],[.5285103957682487,.2814973283458974]];
  cases.forEach((f,index)=>{
    const a=map(f);
    const m=run(`predictionMetrics(${JSON.stringify(f.obs)},${JSON.stringify(f.p)},${JSON.stringify(a)},${f.x.dose},${f.x.tau},${f.x.nDoses})`);
    for(const [key,ec,ev,j] of [['pop',0,0,0],['ind',a.etaCL,a.etaV1,1]]){
      const err=predictions(f,ec,ev,.1).map((v,i)=>v-f.obs[i].conc);
      near(m[key].me,err.reduce((s,v)=>s+v,0)/err.length);
      near(m[key].mae,err.reduce((s,v)=>s+Math.abs(v),0)/err.length);
      near(m[key].rmse,Math.sqrt(err.reduce((s,v)=>s+v*v,0)/err.length));
      near(m[key].mpe,err.reduce((s,v,i)=>s+100*v/f.obs[i].conc,0)/err.length);
      near(m[key].rmse,expected[index][j],1e-6);
    }
  });
});

test('repeated observation times have rank-one observation sensitivity, not two independent time points',()=>{
  const f={...cases[0],obs:[cases[0].obs[0],cases[0].obs[0]]};
  const h=1e-4;
  const dc=predictions(f,h,0).map((v,i)=>(v-predictions(f,-h,0)[i])/(2*h));
  const dv=predictions(f,0,h).map((v,i)=>(v-predictions(f,0,-h)[i])/(2*h));
  near(dc[0],dc[1]);near(dv[0],dv[1]);
  near(dc[0]*dv[1]-dc[1]*dv[0],0);
  // A finite regularized fit is not evidence of data identifiability.
  assert.ok(Number.isFinite(map(f).ofv));
});

test('benchmark output preserves prior-versus-posterior in-sample RMSE',()=>{
  const rows=run('buildSyntheticBenchmarkRows()');
  assert.equal(rows.length,3);
  rows.forEach(r=>assert.ok(Number.isFinite(r.popRmse)&&Number.isFinite(r.mapRmse)&&r.mapRmse<r.popRmse));
});
