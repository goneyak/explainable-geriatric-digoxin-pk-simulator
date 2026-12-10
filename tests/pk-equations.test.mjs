import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../archive/version_3.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const context = vm.createContext({window:{addEventListener(){}}});
vm.runInContext(script, context);
const run = code => vm.runInContext(code, context);
const near = (a,b,tol=1e-9) => assert.ok(Math.abs(a-b) <= tol*Math.max(1,Math.abs(b)), `${a} != ${b}`);

test('normalization anchor yields the original structural parameters', () => {
  // Choose age and Scr so Cockcroft–Gault returns exactly 80 at 70 kg.
  const p = run('poppkParams(60,70,"M",70/72,"none")');
  near(p.crcl,80); near(p.CL,6); near(p.V1,30); near(p.V2,470); near(p.Q,6);
  near(p.V1+p.V2,500);
});

test('weight sensitivity documents effective exponent of 1.75 at fixed age and Scr', () => {
  const a = run('poppkParams(70,50,"M",1,"none")');
  const b = run('poppkParams(70,70,"M",1,"none")');
  near(b.crcl/a.crcl,70/50);
  near(b.CL/a.CL,(70/50)**1.75);
  near(b.V1/a.V1,70/50); near(b.V2/a.V2,70/50); near(b.Q/a.Q,(70/50)**0.75);
});

test('legacy clearance is inversely proportional to Scr for fixed covariates', () => {
  const a = run('poppkParams(80,60,"F",1,"none")');
  const b = run('poppkParams(80,60,"F",2,"none")');
  near(b.CL/a.CL,0.5);
  assert.ok(b.tHalf>a.tHalf);
});

test('all illustrative DDI factors affect CL only', () => {
  const base = run('poppkParams(80,60,"F",1,"none")');
  for (const [ddi,factor] of Object.entries({amiodarone:.75,verapamil:.70,quinidine:.50})) {
    const p = run(`poppkParams(80,60,"F",1,"${ddi}")`);
    near(p.CL/base.CL,factor);
    for (const key of ['V1','V2','Q','crcl']) near(p[key],base[key]);
    assert.ok(p.tHalf>base.tHalf);
  }
});

test('terminal disposition eigenvalue satisfies the characteristic polynomial', () => {
  for (const p of run('Object.values(VALIDATION_CASES).map(c => {const x=c.inputs;return poppkParams(x.age,x.weight,x.sex,x.scr,x.ddi);})')) {
    const k10=p.CL/p.V1,k12=p.Q/p.V1,k21=p.Q/p.V2;
    const beta=Math.log(2)/p.tHalf, sum=k10+k12+k21;
    near(beta*beta-sum*beta+k10*k21,0);
    assert.ok(beta>0 && beta<sum/2);
  }
});

test('microgram per litre equals ng per mL, and first Euler absorption step is consistent', () => {
  const s = run('simulate(100,24,1,6,30,470,6,0.7,0.2)');
  near(s.C[0],0);
  // 100 ug * F * ka * dt moves into central amount on first step.
  near(s.C[1],100*0.7*1*0.2/30);
});

test('adult comparison is distinct from the normalization anchor', () => {
  const p = run('poppkParams(REF_AGE,REF_WT,REF_SEX,REF_SCR,"none")');
  near(p.crcl,100*70/(72*0.9));
  assert.ok(p.CL>6);
});
