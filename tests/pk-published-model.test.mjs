import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { HIRAI_2022, hiraiParameters, oralUnitResponse } from '../src/models/hirai-2022.mjs';
const near=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const fixture={crcl:60,weight:70,amiodarone:false};

test('published reference covariates reproduce apparent parameters',()=>{
  const p=hiraiParameters(fixture);
  near(p.clOverF,6.2);near(p.vOverF,420);near(p.ka,1);
  near(p.ke,6.2/420);near(p.halfLife,Math.log(2)*420/6.2);
  assert.equal(p.modelId,HIRAI_2022.id);
});

test('renal covariate follows published exponent and study cap',()=>{
  const low=hiraiParameters({...fixture,crcl:30});
  near(low.clOverF,6.2*0.5**.41);
  const cap=hiraiParameters({...fixture,crcl:120});
  const high=hiraiParameters({...fixture,crcl:150});
  near(cap.clOverF,high.clOverF);assert.equal(high.crclCapped,true);
  assert.equal(cap.crclCapped,false);
});

test('published binary amiodarone factor applies only to apparent clearance',()=>{
  const a=hiraiParameters(fixture),b=hiraiParameters({...fixture,amiodarone:true});
  near(b.clOverF/a.clOverF,.76);near(a.vOverF,b.vOverF);near(a.ka,b.ka);
});

test('no extra weight term is applied to apparent clearance at fixed CrCl',()=>{
  const a=hiraiParameters(fixture),b=hiraiParameters({...fixture,weight:50});
  near(a.clOverF,b.clOverF);near(b.vOverF/a.vOverF,50/70);
});

test('invalid or unspecified covariates fail closed',()=>{
  for(const change of [{crcl:0},{weight:-1},{crcl:NaN},{amiodarone:undefined},{amiodarone:'none'}]){
    assert.throws(()=>hiraiParameters({...fixture,...change}),RangeError);
  }
});

test('unit response agrees with Bateman equation and equal-rate limit',()=>{
  const p=hiraiParameters(fixture),t=12;
  near(oralUnitResponse(0,p),0);
  near(oralUnitResponse(t,p),p.ka/(p.vOverF*(p.ka-p.ke))*(Math.exp(-p.ke*t)-Math.exp(-p.ka*t)));
  near(oralUnitResponse(2,{ka:1,ke:1,vOverF:20}),2*Math.exp(-2)/20);
  assert.throws(()=>oralUnitResponse(-1,p),RangeError);
});

test('v4 numerical engine matches independent one-compartment reference under apparent normalization',()=>{
  const html=readFileSync(new URL('../archive/version_4.html',import.meta.url),'utf8');
  const context=vm.createContext({window:{addEventListener(){}}});
  vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],context);
  const p=hiraiParameters(fixture);
  // Unit input, Q=0, F normalized to one; not absolute bioavailability.
  const s=vm.runInContext(`simulate(1,48,1,${p.clOverF},${p.vOverF},470,0,1,.2,[13.37])`,context);
  for(let i=0;i<s.t.length;i++)near(s.C[i],oralUnitResponse(s.t[i],p),1e-9);
});
