import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
function context(name){
  const html=readFileSync(new URL('../archive/'+name,import.meta.url),'utf8');
  const c=vm.createContext({window:{addEventListener(){}}});
  vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],c);
  return code=>vm.runInContext(code,c);
}
const run=context('version_4.html'),legacy=context('version_3.html');
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);

test('single oral dose agrees with analytic one-compartment limit Q=0',()=>{
  const s=run('simulate(100,24,1,6,30,470,0,.7,.2,[1.37])');
  for(let i=0;i<s.t.length;i++){
    const t=s.t[i], expected=70/30/(1-.2)*(Math.exp(-.2*t)-Math.exp(-t));
    near(s.C[i],expected);
  }
});

test('off-grid repeated oral doses agree with analytic superposition',()=>{
  const s=run('simulate(100,7.13,3,6,30,470,0,.7,.2,[1.37,14.29])');
  near(s.t.at(-1),21.39);
  for(let i=0;i<s.t.length;i++){
    const t=s.t[i];let expected=0;
    for(let j=0;j<3;j++)if(t>=j*7.13){
      const age=t-j*7.13;expected+=70/30/(1-.2)*(Math.exp(-.2*age)-Math.exp(-age));
    }
    near(s.C[i],expected);
  }
});

test('transition is nonnegative and conserves mass in the zero-clearance limit',()=>{
  const M=run('pkTransition(0,30,470,6,100)');
  assert.ok(M.every(v=>v>=0&&Number.isFinite(v)));
  for(let j=0;j<3;j++)near(M[j]+M[3+j]+M[6+j],1);
});

test('matrix exponential satisfies semigroup relation and nonnegative mass loss',()=>{
  const a=run('pkTransition(6,30,470,6,1.7)');
  const b=run('matrixProduct(pkTransition(6,30,470,6,.7),pkTransition(6,30,470,6,1))');
  a.forEach((v,i)=>near(v,b[i]));
  for(let j=0;j<3;j++)assert.ok(a[j]+a[j+3]+a[j+6]<=1+1e-10);
});

test('concentrations at shared sample times are invariant to grid refinement',()=>{
  const a=run('simulate(125,24,5,6,30,470,6,.7,.2)');
  const b=run('simulate(125,24,5,6,30,470,6,.7,.1)');
  a.C.forEach((v,i)=>near(v,b.C[i*2],1e-7));
});

test('exact solver agrees with independent fine-grid RK4 for three historical cases',()=>{
  for(const {inputs:x} of Object.values(run('VALIDATION_CASES'))){
    const p=run(`poppkParams(${x.age},${x.weight},"${x.sex}",${x.scr},"${x.ddi}")`);
    const s=run(`simulate(${x.dose},${x.tau},${x.nDoses},${p.CL},${p.V1},${p.V2},${p.Q},.7,.2)`);
    const h=.005,steps=Math.round(x.tau*x.nDoses/h),d=Math.round(x.tau/h);
    let a=[0,0,0],iSample=0;
    const rhs=([g,c,v])=>[-g,g-(p.CL+p.Q)*c/p.V1+p.Q*v/p.V2,p.Q*c/p.V1-p.Q*v/p.V2];
    const add=(a,b,w)=>a.map((v,i)=>v+w*b[i]);
    for(let i=0;i<=steps;i++){
      if(i<steps&&i%d===0)a[0]+=x.dose*.7;
      if(i%40===0){near(s.C[iSample],a[1]/p.V1,1e-7);iSample++;}
      if(i===steps)break;
      const k1=rhs(a),k2=rhs(add(a,k1,h/2)),k3=rhs(add(a,k2,h/2)),k4=rhs(add(a,k3,h));
      a=a.map((v,j)=>v+h*(k1[j]+2*k2[j]+2*k3[j]+k4[j])/6);
    }
    assert.equal(iSample,s.C.length);
  }
});

test('off-grid MC uses identical horizon and quantile grid; rejects out-of-range query',()=>{
  const s=run('monteCarloSim(100,7.13,3,poppkParams(74,72,"M",1,"none"),12,"none",42)');
  near(s.t.at(-1),21.39);
  assert.equal(s.t.length,s.median.length);
  assert.ok(s.median.every((v,i)=>Number.isFinite(v)&&s.lower5[i]<=v&&v<=s.upper95[i]));
  assert.throws(()=>run('interpolateConcentration({t:[0,1],C:[0,2]},2)'),/outside simulated horizon/);
});

test('v4 MAP objective samples observations on exact time points and remains finite',()=>{
  const a=run('mapOFV(0,0,poppkParams(74,72,"M",1,"none"),[{time:30.17,conc:.7}],125,24,2)');
  assert.ok(Number.isFinite(a));
  const c=run('simulate(125,24,2,6,30,470,6,.7,.2,[30.17])');
  assert.ok(c.t.some(v=>Math.abs(v-30.17)<1e-9));
});

test('historical v3 remains available and the numerical fix changes the curve',()=>{
  const a=legacy('simulate(100,24,1,6,30,470,6,.7,.2)');
  const b=run('simulate(100,24,1,6,30,470,6,.7,.2)');
  assert.ok(Math.abs(a.C[1]-b.C[1])>.01);
});
