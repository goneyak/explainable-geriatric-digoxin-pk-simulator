import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../archive/version_3.html', import.meta.url), 'utf8');
const context = vm.createContext({window:{addEventListener(){}}});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], context);
const run = code => vm.runInContext(code, context);

// Independent fourth-order Runge–Kutta reference, with elimination tracked.
// Only grid-aligned dose intervals are used in this reference fixture.
function reference(x, p, sampleDt, h=0.005) {
  const ratio = Math.round(sampleDt/h);
  const doseSteps = Math.round(x.tau/h);
  assert.ok(Math.abs(ratio*h-sampleDt)<1e-9);
  assert.ok(Math.abs(doseSteps*h-x.tau)<1e-9);
  const steps = doseSteps*x.nDoses;
  const t=[], C=[];
  let a=[0,0,0,0], maxMassError=0, delivered=0;
  const rhs=([g,c,v])=>[-g,g-(p.CL+p.Q)*c/p.V1+p.Q*v/p.V2,p.Q*c/p.V1-p.Q*v/p.V2,p.CL*c/p.V1];
  const add=(a,b,s)=>a.map((v,i)=>v+s*b[i]);
  for(let i=0;i<=steps;i++){
    if(i<steps && i%doseSteps===0){a[0]+=x.dose*0.7;delivered+=x.dose*0.7;}
    maxMassError=Math.max(maxMassError,Math.abs(a.reduce((s,v)=>s+v,0)-delivered));
    if(i%ratio===0){t.push(i*h);C.push(a[1]/p.V1);}
    if(i===steps)break;
    const k1=rhs(a),k2=rhs(add(a,k1,h/2)),k3=rhs(add(a,k2,h/2)),k4=rhs(add(a,k3,h));
    a=a.map((v,j)=>v+h*(k1[j]+2*k2[j]+2*k3[j]+k4[j])/6);
  }
  return {t,C,maxMassError};
}

const cases=Object.values(run('VALIDATION_CASES')).map(c=>{
  const x=c.inputs;
  const p=run(`poppkParams(${x.age},${x.weight},"${x.sex}",${x.scr},"${x.ddi}")`);
  return {x,p,label:c.label};
});
function legacy(x,p,dt){
  return run(`simulate(${x.dose},${x.tau},${x.nDoses},${p.CL},${p.V1},${p.V2},${p.Q},0.7,${dt})`);
}
function maxError(a,b){
  assert.equal(a.C.length,b.C.length);
  return a.C.reduce((m,v,i)=>Math.max(m,Math.abs(v-b.C[i])),0);
}

test('independent RK4 reference conserves delivered mass including eliminated amount',()=>{
  for(const {x,p} of cases){
    const r=reference(x,p,0.2);
    assert.ok(r.maxMassError<1e-7);
    assert.ok(r.C.every(v=>Number.isFinite(v)&&v>=0));
  }
});

test('legacy Euler error decreases under grid refinement for three benchmark cases',()=>{
  for(const {x,p,label} of cases){
    const errors=[0.5,0.2,0.1,0.05].map(dt=>maxError(legacy(x,p,dt),reference(x,p,dt)));
    assert.ok(errors.every((v,i)=>i===0||v<errors[i-1]),label);
    assert.ok(errors[3]<0.05,label);
    assert.ok(errors[0]>0.25,label);
  }
});

test('benchmark curves agree with independent matrix-exponential audit within rounding',()=>{
  const expected=[0.10100,0.13991,0.16806];
  cases.forEach(({x,p},i)=>{
    const err=maxError(legacy(x,p,0.2),reference(x,p,0.2));
    assert.ok(Math.abs(err-expected[i])<0.0001);
  });
});

test('reference solution converges under RK4 step refinement',()=>{
  for(const {x,p} of cases){
    assert.ok(maxError(reference(x,p,0.2,0.01),reference(x,p,0.2,0.005))<1e-6);
  }
});

test('legacy zero-dose mathematical fixture remains zero',()=>{
  const {x,p}=cases[0];
  assert.ok(legacy({...x,dose:0},p,0.2).C.every(v=>v===0));
});

test('document legacy off-grid horizon truncation (not a validation of timing)',()=>{
  const {x,p}=cases[0];
  const s=legacy({...x,tau:24.13,nDoses:2},p,0.2);
  assert.ok(s.t.at(-1)<24.13*2);
});

test('document legacy out-of-domain interpolation fallback',()=>{
  assert.equal(run('interpolateConcentration({t:[0,1],C:[0,2]},2)'),2);
  assert.equal(run('interpolateConcentration({t:[0,1],C:[0,2]},-1)'),2);
});
