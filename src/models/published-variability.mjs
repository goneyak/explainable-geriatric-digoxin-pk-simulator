/**
 * Published variability specifications for research fixtures only.
 * Hirai 2022 Table 3: omega CL/F 34.4%, multiplicative error 36.6%.
 * Komatsu 2015 Tables 3–4: reported 32.2% and 25.5%; final-model variances 0.104 and 0.065.
 * Keep reported scale separate from implementation convention.
 */
export const VARIABILITY = Object.freeze({
  'hirai-2022-fixed-effects': Object.freeze({
    doi: '10.1186/s40360-022-00552-y',
    reportedIivFraction: 0.344, reportedIivLabel: 'omega percent; scale ambiguous',
    defaultConvention: 'eta-sd', residualSd: 0.366,
    randomEffects: Object.freeze(['clOverF']), residualType: 'normal-proportional',
  }),
  'komatsu-2015-fixed-effects': Object.freeze({
    doi: '10.1186/s40780-015-0023-6',
    reportedIivFraction: 0.322, reportedIivLabel: 'CV percent',
    reportedEtaVariance: 0.104, reportedResidualVariance: 0.065,
    defaultConvention: 'reported-variance', residualSd: Math.sqrt(0.065),
    randomEffects: Object.freeze(['clOverF']), residualType: 'normal-proportional',
  }),
});

export function variabilitySpec(modelId, convention) {
  if (!Object.hasOwn(VARIABILITY, modelId)) throw new RangeError('Unknown published model');
  const source=VARIABILITY[modelId];
  const scale=convention ?? source.defaultConvention;
  if (!['eta-sd','lognormal-cv','reported-variance'].includes(scale) ||
      (scale === 'reported-variance' && !Number.isFinite(source.reportedEtaVariance)))
    throw new RangeError('Unsupported IIV convention');
  const r=source.reportedIivFraction;
  const etaVariance=scale==='reported-variance' ? source.reportedEtaVariance :
    scale==='eta-sd' ? r*r : Math.log1p(r*r);
  return Object.freeze({...source,modelId,convention:scale,etaVariance,
    etaSd:Math.sqrt(etaVariance),residualVariance:source.reportedResidualVariance ?? source.residualSd**2,
    impliedClearanceCV:Math.sqrt(Math.expm1(etaVariance))});
}

function positive(value,name) {
  if (!Number.isFinite(value)||value<=0) throw new RangeError(name+' must be positive and finite');
}
function finite(value,name) {
  if (!Number.isFinite(value)) throw new RangeError(name+' must be finite');
}

/** Transform an explicit standard-normal draw; the caller owns RNG/seed. */
export function clearanceRandomEffect(typicalClOverF,z,modelId,convention) {
  positive(typicalClOverF,'Typical clearance');finite(z,'Standard normal draw');
  const spec=variabilitySpec(modelId,convention);
  const eta=spec.etaSd*z;
  const clOverF=typicalClOverF*Math.exp(eta);
  positive(clOverF,'Individual clearance');
  return Object.freeze({eta,clOverF,modelId,convention:spec.convention});
}

/** Conditional observation law: Cobs = Cpred(1+epsilon).
 * Negative draws are possible under the published Gaussian law; do not clip.
 */
export function observationMoments(predicted,modelId) {
  positive(predicted,'Predicted concentration');
  const spec=variabilitySpec(modelId);
  const sd=predicted*spec.residualSd;
  positive(sd,'Observation SD');
  return Object.freeze({mean:predicted,sd,variance:sd**2});
}

export function syntheticObservation(predicted,z,modelId) {
  finite(z,'Standard normal draw');
  const {mean,sd}=observationMoments(predicted,modelId);
  const value=mean+sd*z;
  finite(value,'Synthetic observation');
  return value;
}

/** Full Gaussian negative log-likelihood, including parameter-dependent SD. */
export function observationNll(observed,predicted,modelId) {
  finite(observed,'Observation');
  const {mean,sd}=observationMoments(predicted,modelId);
  const z=(observed-mean)/sd;
  return .5*z*z+Math.log(sd)+.5*Math.log(2*Math.PI);
}
