import { calibrateSynthetic, syntheticSensitivity } from '../src/models/synthetic-calibration.mjs';
const experiments=['reference','lowerClearance'].map((id,i)=>calibrateSynthetic({id,repetitions:300,seed:20261208+i,steps:400}));
console.log(JSON.stringify({protocol:'synthetic-calibration-v1',experiments,sensitivity:syntheticSensitivity()},null,2));
