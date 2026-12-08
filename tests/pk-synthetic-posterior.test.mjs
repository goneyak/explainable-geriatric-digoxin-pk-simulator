import { test } from 'node:test';
import assert from 'node:assert/strict';
import { integrateStandardNormal, inferSyntheticPosterior, predictSynthetic, syntheticExperiment, normalCdf } from '../src/models/synthetic-posterior.mjs';
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);

test('prior integrates to one with normal moments and evidence',()=>{
  const g=integrateStandardNormal(()=>0);
  near(g.weights.reduce((a,b)=>a+b,0),1);
  near(g.summary.mean,0);near(g.summary.sd,1);
  near(g.logEvidence,0);near(g.summary.lower95,-1.96,.021);
});

test('quadrature matches independent analytic conjugate normal posterior',()=>{
  // Prior N(0,1), observation 1.2 with Gaussian SD 0.5.
  const y=1.2,s=.5;
  const g=integrateStandardNormal(z=>-.5*((y-z)/s)**2-Math.log(s*Math.sqrt(2*Math.PI)));
  const v=1/(1+1/s**2),m=v*y/s**2;
  near(g.summary.mean,m);near(g.summary.sd,Math.sqrt(v));
  near(g.mode,m,.011);
  near(g.logEvidence,-.5*Math.log(2*Math.PI*(1+s*s))-.5*y*y/(1+s*s));
});

test('empty observations reproduce the prior exactly',()=>{
  const r=inferSyntheticPosterior('reference',0);
  assert.deepEqual(r.prior.weights,r.posterior.weights);
  near(r.posterior.etaMAP,0);
  assert.equal(r.experiment.heldOut.length,3);
});

test('invented data partition is deterministic and excludes held-out observations',()=>{
  const a=syntheticExperiment('reference',2),b=syntheticExperiment('reference',2);
  assert.deepEqual(a,b);
  assert.deepEqual(a.training.map(o=>o.time),[8,24]);
  assert.deepEqual(a.heldOut.map(o=>o.time),[48]);
  assert.equal(a.trueEta,-.25);
});

test('posterior normalization and refinement across both invented cases',()=>{
  for(const id of ['reference','lowerClearance']){
    const a=inferSyntheticPosterior(id,2),b=inferSyntheticPosterior(id,2,{extent:10,steps:2000});
    near(a.posterior.weights.reduce((s,w)=>s+w,0),1);
    assert.ok(a.posterior.edgeMass<1e-8);
    near(a.posterior.etaSummary.mean,b.posterior.etaSummary.mean,1e-7);
    near(a.posterior.etaSummary.sd,b.posterior.etaSummary.sd,1e-7);
    near(a.posterior.logEvidence,b.posterior.logEvidence,1e-7);
    assert.ok(a.posterior.clearanceSummary.lower95>0);
    assert.ok(a.posterior.etaSummary.lower95<=a.posterior.etaSummary.median);
    assert.ok(a.posterior.etaSummary.median<=a.posterior.etaSummary.upper95);
  }
});

test('positive uncertainty is propagated and observation error is separate',()=>{
  for(const id of ['reference','lowerClearance']){
    const r=inferSyntheticPosterior(id,2);
    for(const kind of ['prior','posterior']){
      const p=predictSynthetic(r,48,kind);
      near(p.latent.mean,p.observed.mean);
      assert.ok(p.observed.sd>p.latent.sd);
      assert.ok(p.observed.lower95<p.observed.median&&p.observed.median<p.observed.upper95);
      assert.ok(p.latent.lower95>0);
    }
  }
});

test('normal CDF approximation and negative observation support are preserved',()=>{
  near(normalCdf(0),.5,1e-7);near(normalCdf(1.96),.9750021,1e-7);
  near(normalCdf(-1.96),.0249979,1e-7);
  assert.equal(normalCdf(Infinity),1);
});

test('invalid inputs fail closed; alternate IIV interpretation is explicit',()=>{
  assert.throws(()=>inferSyntheticPosterior('unknown'),RangeError);
  assert.throws(()=>inferSyntheticPosterior('reference',4),RangeError);
  assert.throws(()=>integrateStandardNormal(()=>0,{steps:101}),RangeError);
  assert.throws(()=>integrateStandardNormal(()=>-Infinity),RangeError);
  const r=inferSyntheticPosterior('reference',2,{convention:'lognormal-cv'});
  assert.equal(r.experiment.spec.convention,'lognormal-cv');
  assert.throws(()=>predictSynthetic(r,2),RangeError);
});
