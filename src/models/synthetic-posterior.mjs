import { hiraiParameters, oralUnitResponse, HIRAI_2022 } from './hirai-2022.mjs';
import { variabilitySpec, observationNll, syntheticObservation } from './published-variability.mjs';

const MODEL = HIRAI_2022.id;
// Invented, unit-input experiments; no patient data or regimen search.
export const SYNTHETIC_CASES = Object.freeze({
  reference: Object.freeze({crcl:60, weight:70, amiodarone:false, trueEta:-0.25,
    times:Object.freeze([8,24,48]), noise:Object.freeze([0.15,-0.1,0.2])}),
  lowerClearance: Object.freeze({crcl:30, weight:50, amiodarone:true, trueEta:0.3,
    times:Object.freeze([8,24,48]), noise:Object.freeze([-0.1,0.15,-0.2])}),
});

function quantile(xs,weights,q) {
  if (!(q>=0 && q<=1)) throw new RangeError('Invalid quantile');
  let sum=0;
  for(let i=0;i<xs.length;i++){sum+=weights[i];if(sum>=q)return xs[i];}
  return xs.at(-1);
}

export function summarizeGrid(xs,weights) {
  const mean=xs.reduce((s,x,i)=>s+x*weights[i],0);
  const variance=xs.reduce((s,x,i)=>s+(x-mean)**2*weights[i],0);
  return {mean,sd:Math.sqrt(variance),median:quantile(xs,weights,.5),
    lower95:quantile(xs,weights,.025),upper95:quantile(xs,weights,.975)};
}

/** Trapezoidal integration in standardized prior coordinates, log-sum-exp normalization.
 * A finite-range approximation; edge mass is a diagnostic, not an error bound.
 */
export function integrateStandardNormal(logLikelihood,{extent=8,steps=800}={}) {
  if(!Number.isFinite(extent)||extent<4||extent>16||!Number.isInteger(steps)||steps<100||steps>16000||steps%2)
    throw new RangeError('Invalid quadrature resolution');
  const h=2*extent/steps, z=Array.from({length:steps+1},(_,i)=>-extent+i*h);
  const logDensity=z.map(x=>-.5*x*x-.5*Math.log(2*Math.PI)+logLikelihood(x));
  if(logDensity.some(x=>Number.isNaN(x)||x===Infinity))throw new RangeError('Invalid log density');
  const peak=Math.max(...logDensity);
  if(!Number.isFinite(peak))throw new RangeError('No finite posterior density');
  const raw=logDensity.map((v,i)=>Math.exp(v-peak)*(i===0||i===steps?.5:1));
  const total=raw.reduce((s,x)=>s+x,0);
  const weights=raw.map(x=>x/total);
  const modeIndex=logDensity.indexOf(peak);
  const edgeMass=weights.reduce((s,w,i)=>s+(Math.abs(z[i])>=extent-0.5?w:0),0);
  return {z,weights,mode:z[modeIndex],edgeMass,logEvidence:peak+Math.log(total*h),
    extent,steps,stepSize:h,summary:summarizeGrid(z,weights)};
}

export function unitResponseAtEta(time,p,eta) {
  const cl=p.clOverF*Math.exp(eta);
  return oralUnitResponse(time,{...p,ke:cl/p.vOverF});
}

export function syntheticExperiment(id, count=2, convention) {
  if(!Object.hasOwn(SYNTHETIC_CASES,id))throw new RangeError('Unknown synthetic experiment');
  const f=SYNTHETIC_CASES[id];
  if(!Number.isInteger(count)||count<0||count>f.times.length)throw new RangeError('Invalid observation count');
  const p=hiraiParameters(f);
  const spec=variabilitySpec(MODEL,convention);
  const all=f.times.map((time,i)=>{
    const latent=unitResponseAtEta(time,p,f.trueEta);
    return {time,latent,observed:syntheticObservation(latent,f.noise[i],MODEL)};
  });
  const training=all.slice(0,count),heldOut=all.slice(count);
  return {id,p,spec,trueEta:f.trueEta,training,heldOut};
}

export function inferSyntheticPosterior(id,count=2,{convention,extent=8,steps=800}={}) {
  return inferExperiment(syntheticExperiment(id,count,convention),{extent,steps});
}

// Internal research primitive: used by the reproducible synthetic calibration harness.
// The public interface must expose only predefined invented scenarios.
export function inferExperiment(experiment,{extent=8,steps=800}={}) {
  const {p,spec,training}=experiment;
  const prior=integrateStandardNormal(()=>0,{extent,steps});
  const posterior=integrateStandardNormal(z=>{
    const eta=spec.etaSd*z;
    let logL=0;
    for(const o of training){
      const pred=unitResponseAtEta(o.time,p,eta);
      if(!Number.isFinite(pred)||pred<=0)return -Infinity;
      const nll=observationNll(o.observed,pred,MODEL);
      if(!Number.isFinite(nll))return -Infinity;
      logL-=nll;
    }
    return logL;
  },{extent,steps});
  function convert(g) {
    const eta=g.z.map(z=>z*spec.etaSd);
    const clearance=eta.map(e=>p.clOverF*Math.exp(e));
    return {...g,eta,clearance,etaMAP:g.mode*spec.etaSd,
      etaSummary:summarizeGrid(eta,g.weights),clearanceSummary:summarizeGrid(clearance,g.weights)};
  }
  return {experiment,prior:convert(prior),posterior:convert(posterior)};
}

// Standard normal CDF approximation (absolute error < 8e-8 at finite z).
export function normalCdf(z) {
  if(z===Infinity)return 1;if(z===-Infinity)return 0;
  if(!Number.isFinite(z))throw new RangeError('Invalid normal variate');
  const t=1/(1+.2316419*Math.abs(z));
  const tail=Math.exp(-z*z/2)/Math.sqrt(2*Math.PI)*t*(.319381530+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
  return z<0?tail:1-tail;
}

function mixtureQuantile(means,weights,sigma,q) {
  let lo=Infinity,hi=-Infinity;
  for(const m of means){lo=Math.min(lo,m-10*sigma*m);hi=Math.max(hi,m+10*sigma*m);}
  for(let i=0;i<70;i++){
    const mid=(lo+hi)/2;
    let cdf=0;
    for(let j=0;j<means.length;j++)cdf+=weights[j]*normalCdf((mid-means[j])/(sigma*means[j]));
    if(cdf<q)lo=mid;else hi=mid;
  }
  return (lo+hi)/2;
}

/** Distinguish latent uncertainty from a future noisy synthetic measurement.
 * Uses a deterministic weighted Gaussian mixture, not a new random draw.
 */
export function predictSynthetic(result,time,distribution='posterior') {
  if(!['prior','posterior'].includes(distribution)||!Number.isFinite(time)||time<6||time>72)
    throw new RangeError('Use a predefined research time between 6 and 72 hours');
  const g=result[distribution],{p,spec}=result.experiment;
  const means=g.eta.map(e=>unitResponseAtEta(time,p,e));
  if(means.some(m=>!Number.isFinite(m)||m<=0))throw new RangeError('Invalid predictive mean');
  const ordered=means.map((v,i)=>({v,w:g.weights[i]})).sort((a,b)=>a.v-b.v);
  const latent=summarizeGrid(ordered.map(o=>o.v),ordered.map(o=>o.w));
  const observedVariance=latent.sd**2+means.reduce((s,m,i)=>s+g.weights[i]*(spec.residualSd*m)**2,0);
  return {time,distribution,latent,observed:{mean:latent.mean,sd:Math.sqrt(observedVariance),
    lower95:mixtureQuantile(means,g.weights,spec.residualSd,.025),
    median:mixtureQuantile(means,g.weights,spec.residualSd,.5),
    upper95:mixtureQuantile(means,g.weights,spec.residualSd,.975)}};
}
