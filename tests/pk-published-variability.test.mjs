import { test } from 'node:test';
import assert from 'node:assert/strict';
import { variabilitySpec, clearanceRandomEffect, observationMoments, syntheticObservation, observationNll } from '../src/models/published-variability.mjs';
const H='hirai-2022-fixed-effects',K='komatsu-2015-fixed-effects';
const near=(a,b,t=1e-12)=>assert.ok(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),`${a} != ${b}`);

test('Hirai reported omega and residual scale preserved, default convention explicit',()=>{
  const s=variabilitySpec(H);
  near(s.reportedIivFraction,.344);near(s.etaVariance,.344**2);
  near(s.residualSd,.366);near(s.residualVariance,.366**2);
  assert.equal(s.convention,'eta-sd');assert.deepEqual(s.randomEffects,['clOverF']);
});

test('Komatsu reported CV maps to exact lognormal variance under stated convention',()=>{
  const s=variabilitySpec(K);
  near(s.etaVariance,Math.log1p(.322**2));near(s.impliedClearanceCV,.322);
  near(s.residualSd,.255);assert.equal(s.convention,'lognormal-cv');
});

test('alternative scale interpretation is explicit and does not change reported numbers',()=>{
  const a=variabilitySpec(H),b=variabilitySpec(H,'lognormal-cv');
  assert.equal(a.reportedIivFraction,b.reportedIivFraction);
  near(b.impliedClearanceCV,.344);assert.ok(a.etaVariance>b.etaVariance);
  near(a.residualSd,b.residualSd);
});

test('clearance draws are centered on typical median with log-symmetric effects',()=>{
  for(const id of [H,K]){
    const s=variabilitySpec(id),lo=clearanceRandomEffect(6,-1,id),hi=clearanceRandomEffect(6,1,id);
    near(clearanceRandomEffect(6,0,id).clOverF,6);
    near(lo.clOverF*hi.clOverF,36);
    near(hi.eta,s.etaSd);
  }
});

test('proportional normal observation moments scale with prediction',()=>{
  const a=observationMoments(1,H),b=observationMoments(2,H);
  near(a.sd,.366);near(b.sd,2*a.sd);near(b.variance,4*a.variance);
  near(syntheticObservation(1,0,H),1);near(syntheticObservation(1,1,H),1.366);
  assert.ok(syntheticObservation(1,-4,H)<0);
});

test('Gaussian NLL includes log SD, unlike fixed log-scale residual loss',()=>{
  const a=observationNll(1,1,H),b=observationNll(2,2,H);
  near(b-a,Math.log(2));
  near(observationNll(1.366,1,H)-a,.5);
});

test('invalid model, scales, predictions and draws fail closed',()=>{
  assert.throws(()=>variabilitySpec('unknown'),RangeError);
  assert.throws(()=>variabilitySpec(H,'variance'),RangeError);
  for(const p of [0,-1,Infinity,NaN]){
    assert.throws(()=>observationMoments(p,H),RangeError);
    assert.throws(()=>clearanceRandomEffect(p,0,H),RangeError);
  }
  assert.throws(()=>syntheticObservation(1,NaN,H),RangeError);
  assert.throws(()=>observationNll(NaN,1,H),RangeError);
});
