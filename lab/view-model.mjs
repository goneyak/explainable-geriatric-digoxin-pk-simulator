import { SYNTHETIC_CASES, inferSyntheticPosterior, predictSynthetic } from '../src/models/synthetic-posterior.mjs';
import { comparePublishedClearance } from '../src/models/compare-published.mjs';
export const LABELS=Object.freeze({reference:'Reference',lowerClearance:'Lower-clearance scenario'});
export const TIMES=Object.freeze([6,8,12,18,24,36,48,60,72]);
export function buildResearchView({scenario='reference',count=2,convention='eta-sd'}={}){
  if(!Object.hasOwn(SYNTHETIC_CASES,scenario)||![0,1,2].includes(count)||!['eta-sd','lognormal-cv'].includes(convention))
    throw new RangeError('Use only predefined experimental settings.');
  const f=SYNTHETIC_CASES[scenario],r=inferSyntheticPosterior(scenario,count,{convention});
  return {scenario,count,convention,covariates:{crcl:f.crcl,weight:f.weight,amiodarone:f.amiodarone},
    parameters:r.experiment.p,variability:r.experiment.spec,result:r,
    comparisons:[15,30,60,90,120].map(crcl=>comparePublishedClearance({crcl,weight:f.weight,amiodarone:f.amiodarone})),
    posteriorDensity:r.posterior.eta.map((x,i)=>({x,prior:r.prior.weights[i]/(r.prior.stepSize*r.experiment.spec.etaSd),posterior:r.posterior.weights[i]/(r.posterior.stepSize*r.experiment.spec.etaSd)}))};
}
export function buildPredictiveView(view){
  const r=view.result;
  return TIMES.map(time=>({time,prior:predictSynthetic(r,time,'prior'),posterior:predictSynthetic(r,time,'posterior')}));
}
export function summarizeCalibration(data){
  if(data?.protocol!=='synthetic-calibration-v1'||!Array.isArray(data.experiments)||data.experiments.length!==2||
    !data.experiments.every(e=>Object.hasOwn(LABELS,e.id)&&Number.isInteger(e.repetitions)&&e.repetitions>0))
    throw new Error('Invalid archived calibration data');
  const n=data.experiments.reduce((s,e)=>s+e.repetitions,0);
  return {n,etaCoverage:data.experiments.reduce((s,e)=>s+e.eta.posterior.coverage.count,0)/n,
    observationCoverage:data.experiments.reduce((s,e)=>s+e.heldOutObservation.posterior.coverage.count,0)/n,
    rows:data.experiments.map(e=>({id:e.id,n:e.repetitions,seed:e.seed,eta:e.eta,latent:e.heldOutLatent,observed:e.heldOutObservation,rankBins:e.rankBins}))};
}
