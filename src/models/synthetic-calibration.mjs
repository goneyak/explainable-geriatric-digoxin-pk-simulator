import { SYNTHETIC_CASES, inferExperiment, predictSynthetic, unitResponseAtEta, syntheticExperiment, inferSyntheticPosterior, normalCdf } from './synthetic-posterior.mjs';
import { hiraiParameters, HIRAI_2022 } from './hirai-2022.mjs';
import { variabilitySpec, syntheticObservation } from './published-variability.mjs';
import { comparePublishedClearance } from './compare-published.mjs';

export function seededNormal(seed) {
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw new RangeError('Invalid seed');
  let state=seed>>>0;
  const uniform=()=>{state=(state+0x6D2B79F5)|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  return ()=>Math.sqrt(-2*Math.log(1-uniform()))*Math.cos(2*Math.PI*uniform());
}

function contains(x,s){return x>=s.lower95&&x<=s.upper95;}
function moments(errors){
  return {bias:errors.reduce((a,b)=>a+b,0)/errors.length,rmse:Math.sqrt(errors.reduce((a,b)=>a+b*b,0)/errors.length)};
}
export function wilson(success,n){
  if(!Number.isInteger(n)||n<1||!Number.isInteger(success)||success<0||success>n)throw new RangeError('Invalid binomial counts');
  const z=1.95996398454,p=success/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
  return {count:success,n,rate:p,lower:Math.max(0,c-h),upper:Math.min(1,c+h)};
}

// Repeat synthetic experiments with independently generated latent effects and
// residual draws. Infer using only the first two times; never use held-out truth.
export function calibrateSynthetic({id='reference',repetitions=300,seed=20261208,convention='eta-sd',steps=400}={}){
  if(!Object.hasOwn(SYNTHETIC_CASES,id)||!Number.isInteger(repetitions)||repetitions<1||repetitions>5000)
    throw new RangeError('Invalid synthetic calibration configuration');
  const f=SYNTHETIC_CASES[id],p=hiraiParameters(f),spec=variabilitySpec(HIRAI_2022.id,convention),draw=seededNormal(seed);
  const etaPrior=[],etaPost=[],obsPrior=[],obsPost=[],latentPrior=[],latentPost=[],ranks=[];
  let priorEtaCover=0,postEtaCover=0,priorObsCover=0,postObsCover=0,priorLatCover=0,postLatCover=0;
  let priorWidth=0,postWidth=0,maxEdgeMass=0;
  for(let i=0;i<repetitions;i++){
    const trueEta=spec.etaSd*draw();
    const rows=f.times.map(time=>{
      const latent=unitResponseAtEta(time,p,trueEta);
      return {time,latent,observed:syntheticObservation(latent,draw(),HIRAI_2022.id)};
    });
    const experiment={id,p,spec,trueEta,training:rows.slice(0,2),heldOut:rows.slice(2)};
    const r=inferExperiment(experiment,{steps}),a=r.prior.etaSummary,b=r.posterior.etaSummary,held=rows[2];
    const x=predictSynthetic(r,held.time,'prior'),y=predictSynthetic(r,held.time,'posterior');
    etaPrior.push(a.mean-trueEta);etaPost.push(b.mean-trueEta);
    obsPrior.push(x.observed.mean-held.observed);obsPost.push(y.observed.mean-held.observed);
    latentPrior.push(x.latent.mean-held.latent);latentPost.push(y.latent.mean-held.latent);
    priorEtaCover+=+contains(trueEta,a);postEtaCover+=+contains(trueEta,b);
    priorObsCover+=+contains(held.observed,x.observed);postObsCover+=+contains(held.observed,y.observed);
    priorLatCover+=+contains(held.latent,x.latent);postLatCover+=+contains(held.latent,y.latent);
    priorWidth+=a.upper95-a.lower95;postWidth+=b.upper95-b.lower95;
    maxEdgeMass=Math.max(maxEdgeMass,r.posterior.edgeMass);
    // Approximate posterior CDF evaluated at known latent truth; grid discretization remains.
    ranks.push(r.posterior.eta.reduce((s,e,j)=>s+(e<=trueEta?r.posterior.weights[j]:0),0));
  }
  const rankBins=Array(10).fill(0);
  for(const r of ranks)rankBins[Math.min(9,Math.floor(r*10))]++;
  return {id,repetitions,seed,convention,steps,maxEdgeMass,rankBins,
    eta:{prior:{...moments(etaPrior),coverage:wilson(priorEtaCover,repetitions),meanIntervalWidth:priorWidth/repetitions},
      posterior:{...moments(etaPost),coverage:wilson(postEtaCover,repetitions),meanIntervalWidth:postWidth/repetitions}},
    heldOutLatent:{prior:{...moments(latentPrior),coverage:wilson(priorLatCover,repetitions)},
      posterior:{...moments(latentPost),coverage:wilson(postLatCover,repetitions)}},
    heldOutObservation:{prior:{...moments(obsPrior),coverage:wilson(priorObsCover,repetitions)},
      posterior:{...moments(obsPost),coverage:wilson(postObsCover,repetitions)}}};
}

export function syntheticSensitivity(){
  return {
    prior:Object.keys(SYNTHETIC_CASES).map(id=>{
      const results=['eta-sd','lognormal-cv'].map(convention=>{
        const r=inferSyntheticPosterior(id,2,{convention});
        return {convention,etaSD:r.experiment.spec.etaSd,eta:r.posterior.etaSummary,
          heldOut:predictSynthetic(r,r.experiment.heldOut[0].time).observed};
      });
      return {id,results};
    }),
    structural:[false,true].flatMap(amiodarone=>[15,30,60,90,120].map(crcl=>comparePublishedClearance({crcl,weight:70,amiodarone})))
  };
}
