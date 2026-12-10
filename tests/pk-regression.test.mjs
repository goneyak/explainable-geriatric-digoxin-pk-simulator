import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../archive/version_3.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length, 1);
const context = vm.createContext({ window: { addEventListener() {} } });
vm.runInContext(scripts[0][1], context, { filename: 'version_3.html' });
const run = expression => vm.runInContext(expression, context);
const near = (actual, expected, tolerance = 1e-10) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);

test('all three archived demonstration scenarios pass the input guard', () => {
  assert.equal(run('Object.values(VALIDATION_CASES).every(c => validateSimulationInputs(c.inputs) === null)'), true);
});

test('invalid or excessive inputs fail before allocation', () => {
  for (const [key, value] of Object.entries({ age: 140, weight: 0, scr: 0, dose: -1, tau: 0, nDoses: 1.5, potassium: 0, ddi: 'unknown' })) {
    assert.equal(typeof run(`validateSimulationInputs({...VALIDATION_CASES.stable_trough.inputs, ${key}: ${JSON.stringify(value)}})`), 'string');
  }
  assert.equal(typeof run('validateSimulationInputs({...VALIDATION_CASES.stable_trough.inputs, nDoses: 100000})'), 'string');
  assert.equal(typeof run('validateSimulationInputs({...VALIDATION_CASES.stable_trough.inputs, scr: NaN})'), 'string');
});

test('TDM requires a complete pair in the simulated final interval', () => {
  assert.equal(run('validateTdmPair("", "", 24).point'), null);
  near(run('validateTdmPair("24", "0.7", 24).point.conc'), 0.7);
  for (const [t, c] of [['25','0.7'],['','0.7'],['12',''],['12','0'],['-1','1']]) {
    assert.equal(typeof run(`validateTdmPair(${JSON.stringify(t)}, ${JSON.stringify(c)}, 24).error`), 'string');
  }
});

test('Cockcroft–Gault calculation and historical DDI clearance multiplier', () => {
  near(run('creatinineClearance(80, 55, 1.3, "F")'), (140-80)*55*0.85/(72*1.3));
  near(run('poppkParams(80,55,"F",1.3,"amiodarone").CL / poppkParams(80,55,"F",1.3,"none").CL'), 0.75);
});

test('oral simulation retains linear dose scaling and finite values in a normal fixture', () => {
  assert.equal(run(`(() => {
    const p = poppkParams(74,72,"M",1,"none");
    const a = simulate(62.5,24,10,p.CL,p.V1,p.V2,p.Q,F_PO,0.2);
    const b = simulate(125,24,10,p.CL,p.V1,p.V2,p.Q,F_PO,0.2);
    return a.C.length === 1201 && a.C.every((v,i) => Number.isFinite(v) && v >= 0 && Math.abs(2*v-b.C[i]) < 1e-10);
  })()`), true);
});

test('central interval is labelled consistently with unchanged percentiles', () => {
  assert.match(html, /central 90 %/);
  assert.doesNotMatch(html, /95\s*% (?:PI|prediction interval)/);
  near(run('quantileSorted([0, 10, 20, 30, 40], 0.05)'), 2);
  near(run('quantileSorted([0, 10, 20, 30, 40], 0.95)'), 38);
});

test('seeded Monte Carlo is repeatable and quantiles are ordered', () => {
  assert.equal(run(`(() => {
    const p = poppkParams(74,72,"M",1,"none");
    const a = monteCarloSim(125,24,3,p,20,"none",42);
    const b = monteCarloSim(125,24,3,p,20,"none",42);
    return JSON.stringify(a) === JSON.stringify(b) &&
      a.median.every((v,i) => Number.isFinite(v) && a.lower5[i] <= v && v <= a.upper95[i]);
  })()`), true);
});
