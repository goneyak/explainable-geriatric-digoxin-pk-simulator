import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calibrateSynthetic,syntheticSensitivity} from '../src/models/synthetic-calibration.mjs';
const archived=JSON.parse(readFileSync(new URL('../results/synthetic-calibration-v1.json',import.meta.url),'utf8'));
const actual={protocol:'synthetic-calibration-v1',experiments:['reference','lowerClearance'].map((id,i)=>calibrateSynthetic({id,repetitions:300,seed:20261208+i,steps:400})),sensitivity:syntheticSensitivity()};
function compare(a,b,path='root'){
  if(typeof b==='number'){
    assert.ok(typeof a==='number'&&Number.isFinite(a),path);
    if(Number.isInteger(b))assert.equal(a,b,path);
    else assert.ok(Math.abs(a-b)<=1e-12+Math.abs(b)*1e-9,path+': '+a+' != '+b);
  }else if(b&&typeof b==='object'){
    assert.equal(Array.isArray(a),Array.isArray(b),path);
    assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort(),path);
    for(const k of Object.keys(b))compare(a[k],b[k],path+'.'+k);
  }else assert.equal(a,b,path);
}
compare(actual,archived);
console.log('600 synthetic experiments reproduced: archive values and integer counts match within numeric tolerance.');
