import { test } from 'node:test';
import assert from 'node:assert/strict';
import { komatsuParameters, KOMATSU_2015 } from '../src/models/komatsu-2015.mjs';
import { comparePublishedClearance } from '../src/models/compare-published.mjs';
const near=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),`${a} != ${b}`);

test('Results equation applies the entire affine term to the AMD factor',()=>{
  const p=komatsuParameters({crcl:60,amiodarone:false});
  near(p.clOverF,(1.21+.0532*60)*1.787);
  near(p.clOverF,7.866374);
  assert.equal(p.modelId,KOMATSU_2015.id);
});

test('published AMD coding is inverse of the public boolean input',()=>{
  const a=komatsuParameters({crcl:60,amiodarone:true});
  const b=komatsuParameters({crcl:60,amiodarone:false});
  assert.equal(a.amd,0);assert.equal(b.amd,1);
  near(a.clOverF,4.402);near(b.clOverF/a.clOverF,1.787);
});

test('positive affine intercept is not a fitted mechanistic nonrenal component',()=>{
  const p=komatsuParameters({crcl:1e-6,amiodarone:true});
  near(p.clOverF,1.21+.0532e-6);
  near(p.intercept,1.21);
  assert.equal(p.supportsConcentrationTime,false);
});

test('no unreported CrCl cap or extra body weight term is introduced',()=>{
  const a=komatsuParameters({crcl:120,amiodarone:false});
  const b=komatsuParameters({crcl:130,amiodarone:false});
  near(b.clOverF-a.clOverF,.0532*10*1.787);
});

test('invalid inputs and ambiguous interaction coding fail closed',()=>{
  for(const x of [{crcl:0,amiodarone:true},{crcl:Infinity,amiodarone:false},{crcl:60,amiodarone:0},{crcl:60}]){
    assert.throws(()=>komatsuParameters(x),RangeError);
  }
});

test('comparison exposes comparable apparent clearance, not regimen ranking',()=>{
  for(const amiodarone of [true,false])for(const crcl of [30,60,90,120]){
    const p=comparePublishedClearance({crcl,weight:70,amiodarone});
    near(p.hirai.clOverF,6.2*(crcl/60)**.41*(amiodarone?.76:1));
    near(p.komatsu.clOverF,(1.21+.0532*crcl)*(amiodarone?1:1.787));
    near(p.clearanceRatioKomatsuToHirai,p.komatsu.clOverF/p.hirai.clOverF);
    assert.equal(p.hirai.supportsConcentrationTime,true);
    assert.equal(p.komatsu.supportsConcentrationTime,false);
    assert.ok(!('recommendedDose' in p));
  }
});

test('comparison preserves model-specific extrapolation policy',()=>{
  const a=comparePublishedClearance({crcl:120,weight:70,amiodarone:false});
  const b=comparePublishedClearance({crcl:130,weight:70,amiodarone:false});
  near(a.hirai.clOverF,b.hirai.clOverF);
  assert.equal(b.hirai.crclCapped,true);
  assert.ok(b.komatsu.clOverF>a.komatsu.clOverF);
});
