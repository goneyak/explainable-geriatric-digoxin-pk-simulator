import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededNormal, wilson, calibrateSynthetic, syntheticSensitivity } from '../src/models/synthetic-calibration.mjs';
import { syntheticExperiment, inferSyntheticPosterior, inferExperiment } from '../src/models/synthetic-posterior.mjs';
const near=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);
test('seeded synthetic draws reproduce and have approximately normal moments',()=>{
  const a=seededNormal(42),b=seededNormal(42);
  const x=Array.from({length:10000},()=>a());
  assert.deepEqual(x,Array.from({length:10000},()=>b()));
  const m=x.reduce((s,v)=>s+v,0)/x.length;
  const v=x.reduce((s,z)=>s+(z-m)**2,0)/x.length;
  assert.ok(Math.abs(m)<.04&&Math.abs(v-1)<.06);
});
test('held-out observations and latent truth do not affect inference',()=>{
  const f=syntheticExperiment('reference',2);
  const a=inferExperiment(f),b=inferExperiment({...f,trueEta:99,heldOut:[{time:48,observed:999,latent:999}]});
  assert.deepEqual(a.posterior.weights,b.posterior.weights);
  assert.deepEqual(a.posterior.weights,inferSyntheticPosterior('reference',2).posterior.weights);
});
test('Wilson intervals retain count and cover boundary rates',()=>{
  const a=wilson(95,100);
  near(a.rate,.95);assert.ok(a.lower<.95&&a.upper>.95);
  near(wilson(0,100).lower,0);near(wilson(100,100).upper,1);
});
test('repeated calibration is reproducible and counts all synthetic experiments',()=>{
  const cfg={id:'reference',repetitions:12,seed:4321,steps:100};
  const a=calibrateSynthetic(cfg),b=calibrateSynthetic(cfg);
  assert.deepEqual(a,b);assert.equal(a.rankBins.reduce((s,n)=>s+n,0),12);
  for(const block of [a.eta,a.heldOutLatent,a.heldOutObservation]){
    for(const r of [block.prior,block.posterior]){
      assert.ok(Number.isFinite(r.bias)&&Number.isFinite(r.rmse));
      assert.equal(r.coverage.n,12);
      assert.ok(r.coverage.rate>=0&&r.coverage.rate<=1);
    }
  }
});
test('sensitivity separates IIV convention from structural model comparison',()=>{
  const s=syntheticSensitivity();
  assert.equal(s.prior.length,2);assert.equal(s.structural.length,10);
  for(const p of s.prior){
    assert.notEqual(p.results[0].etaSD,p.results[1].etaSD);
    assert.ok(p.results.every(r=>r.heldOut.sd>0));
  }
  assert.ok(s.structural.every(r=>r.hirai.supportsConcentrationTime&&!r.komatsu.supportsConcentrationTime));
});
test('invalid simulation configuration is rejected',()=>{
  assert.throws(()=>calibrateSynthetic({id:'patient'}),RangeError);
  assert.throws(()=>calibrateSynthetic({repetitions:0}),RangeError);
  assert.throws(()=>seededNormal(-1),RangeError);
  assert.throws(()=>wilson(5,4),RangeError);
});
