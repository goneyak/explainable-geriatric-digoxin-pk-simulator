import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildResearchView,buildPredictiveView,summarizeCalibration} from '../lab/view-model.mjs';
import {inferSyntheticPosterior} from '../src/models/synthetic-posterior.mjs';
test('research view uses verified inference core and always holds out 48 hours',()=>{
  for(const scenario of ['reference','lowerClearance'])for(const count of [0,1,2]){
    const v=buildResearchView({scenario,count});
    assert.deepEqual(v.result.posterior.etaSummary,inferSyntheticPosterior(scenario,count).posterior.etaSummary);
    assert.ok(v.result.experiment.heldOut.some(o=>o.time===48));
    assert.ok(!v.result.experiment.training.some(o=>o.time===48));
    assert.equal(v.comparisons.length,5);
  }
});
test('public settings reject arbitrary scenario, count and convention',()=>{
  for(const x of [{scenario:'patient'},{count:3},{convention:'custom'}])assert.throws(()=>buildResearchView(x),RangeError);
});
test('predictive view retains latent and noisy distributions',()=>{
  const rows=buildPredictiveView(buildResearchView());
  assert.equal(rows.length,9);
  assert.ok(rows.every(p=>p.posterior.observed.sd>p.posterior.latent.sd));
});
test('archived results match displayed totals and coverage',()=>{
  const data=JSON.parse(readFileSync(new URL('../results/synthetic-calibration-v1.json',import.meta.url),'utf8'));
  const v=summarizeCalibration(data);
  assert.equal(v.n,600);assert.equal(v.etaCoverage,.95);assert.equal(v.observationCoverage,.96);
  assert.throws(()=>summarizeCalibration({}),/Invalid archived/);
});
test('research page has predefined selects and no free text or upload control',()=>{
  const html=readFileSync(new URL('../lab/index.html',import.meta.url),'utf8');
  assert.equal((html.match(/<select\b/g)||[]).length,3);
  assert.equal((html.match(/data-section=/g)||[]).length,5);
  assert.ok(!/<(?:input|textarea|form)\b/i.test(html));
  assert.match(html,/Not for patient care/);
});
