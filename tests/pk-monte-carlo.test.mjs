import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html=readFileSync(new URL('../archive/version_3.html',import.meta.url),'utf8');
const context=vm.createContext({window:{addEventListener(){}}});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],context);
const run=code=>vm.runInContext(code,context);
const near=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);

test('seeded uniform generator is reproducible and stays in [0,1)',()=>{
  const sample=seed=>Array.from(run(`(()=>{const r=mulberry32(${seed});return Array.from({length:1000},()=>r());})()`));
  const a=sample(42);
  assert.deepEqual(a,sample(42));
  assert.notDeepEqual(a,sample(43));
  assert.ok(a.every(v=>v>=0&&v<1));
});

test('Box–Muller standardized effects have approximately zero mean and unit variance',()=>{
  const z=Array.from(run('(()=>{const r=mulberry32(2026);return Array.from({length:20000},()=>boxMullerRandn(r));})()'));
  const mean=z.reduce((s,v)=>s+v,0)/z.length;
  const variance=z.reduce((s,v)=>s+(v-mean)**2,0)/z.length;
  assert.ok(Math.abs(mean)<0.035);
  assert.ok(Math.abs(variance-1)<0.05);
});

test('lognormal parameter sampling has expected mean and CV, not a symmetric normal distribution',()=>{
  const values=Array.from(run('(()=>{const r=mulberry32(73);return Array.from({length:30000},()=>Math.exp(Math.sqrt(OMEGA_CL)*boxMullerRandn(r)));})()'));
  const mean=values.reduce((s,v)=>s+v,0)/values.length;
  const cv=Math.sqrt(values.reduce((s,v)=>s+(v-mean)**2,0)/values.length)/mean;
  near(mean,Math.exp(0.09/2),0.015);
  near(cv,Math.sqrt(Math.expm1(0.09)),0.015);
  assert.ok(values.every(v=>v>0));
});

test('independent subject-wise aggregation matches actual engine including Float32 storage',()=>{
  const p=run('poppkParams(74,72,"M",1,"none")');
  const n=80, seed=19, dose=125,tau=24,nd=4,dt=.2;
  const effects=run(`(()=>{const r=mulberry32(${seed});return Array.from({length:${n}},()=>Array.from({length:4},()=>boxMullerRandn(r)));})()`);
  const traces=Array.from(effects,z=>Array.from(run(`simulate(${dose},${tau},${nd},${p.CL*Math.exp(.3*z[0])},${p.V1*Math.exp(.2*z[1])},${p.V2*Math.exp(.2*z[2])},${p.Q*Math.exp(.2*z[3])},.7,${dt}).C`)));
  const result=run(`monteCarloSim(${dose},${tau},${nd},poppkParams(74,72,"M",1,"none"),${n},"none",${seed})`);
  const percentile=(values,q)=>{const a=values.map(Math.fround).sort((x,y)=>x-y);const k=(a.length-1)*q;return a[Math.floor(k)]+(k%1)*(a[Math.ceil(k)]-a[Math.floor(k)]);};
  assert.equal(result.t.length,traces[0].length);
  for(let i=0;i<result.t.length;i++){
    const vals=traces.map(c=>c[i]);
    near(result.lower5[i],percentile(vals,.05),1e-6);
    near(result.median[i],percentile(vals,.5),1e-6);
    near(result.upper95[i],percentile(vals,.95),1e-6);
  }
  const lastStart=result.t.at(-1)-tau;
  const minima=traces.map(c=>Math.fround(Math.min(...c.filter((_,i)=>i*dt>=lastStart))));
  const maxima=traces.map(c=>Math.fround(Math.max(...c)));
  near(result.pta,100*minima.filter(v=>v>=.5&&v<=1).length/n);
  near(result.pTox,100*maxima.filter(v=>v>2).length/n);
});

test('one virtual subject has identical pointwise quantiles and binary event frequencies',()=>{
  const a=run('monteCarloSim(125,24,4,poppkParams(74,72,"M",1,"none"),1,"none",42)');
  assert.deepEqual(Array.from(a.lower5),Array.from(a.median));
  assert.deepEqual(Array.from(a.upper95),Array.from(a.median));
  assert.ok([0,100].includes(a.pta)&&[0,100].includes(a.pTox));
});

test('all three invented benchmark profiles produce finite ordered pointwise summaries',()=>{
  for(const [key,c] of Object.entries(run('VALIDATION_CASES'))){
    const x=c.inputs;
    const a=run(`(()=>{const x=VALIDATION_CASES["${key}"].inputs;return monteCarloSim(x.dose,x.tau,x.nDoses,poppkParams(x.age,x.weight,x.sex,x.scr,x.ddi),120,x.ddi,42);})()`);
    assert.ok(a.median.every((v,i)=>Number.isFinite(v)&&a.lower5[i]>=0&&a.lower5[i]<=v&&v<=a.upper95[i]));
    for(const pct of [a.pta,a.pTox]){
      assert.ok(pct>=0&&pct<=100);
      near(pct*120/100,Math.round(pct*120/100));
    }
    near(a.t.at(-1),x.tau*x.nDoses);
  }
});

test('zero-dose mathematical fixture has zero curves and no threshold events',()=>{
  const a=run('monteCarloSim(0,24,2,poppkParams(74,72,"M",1,"none"),20,"none",42)');
  assert.ok(a.median.every(v=>v===0));
  assert.equal(a.pta,0); assert.equal(a.pTox,0);
});
