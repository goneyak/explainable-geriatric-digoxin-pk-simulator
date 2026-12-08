/**
 * Fixed-effects reference implementation of Hirai et al. (2022).
 * DOI: 10.1186/s40360-022-00552-y
 * Research comparator only; not a clinical dosing model.
 * Apparent oral parameters: no separate absolute bioavailability estimate.
 */
export const HIRAI_2022 = Object.freeze({
  id: 'hirai-2022-fixed-effects',
  doi: '10.1186/s40360-022-00552-y',
  compartmentCount: 1,
  clOverFRef: 6.2,
  crclRef: 60,
  crclCap: 120,
  crclExponent: 0.41,
  amiodaroneFractionalReduction: 0.24,
  volumeOverFPerKg: 6,
  ka: 1,
});

export function hiraiParameters({ crcl, weight, amiodarone }) {
  if (!Number.isFinite(crcl) || crcl <= 0 ||
      !Number.isFinite(weight) || weight <= 0 ||
      typeof amiodarone !== 'boolean') {
    throw new RangeError('Positive finite CrCl and weight, and explicit amiodarone status required.');
  }
  const m = HIRAI_2022;
  const modeledCrcl = Math.min(crcl, m.crclCap);
  const renalFactor = (modeledCrcl / m.crclRef) ** m.crclExponent;
  const interactionFactor = amiodarone ? 1 - m.amiodaroneFractionalReduction : 1;
  const clOverF = m.clOverFRef * renalFactor * interactionFactor;
  const vOverF = m.volumeOverFPerKg * weight;
  const ke = clOverF / vOverF;
  if (![clOverF, vOverF, ke].every(v => Number.isFinite(v) && v > 0))
    throw new RangeError('Invalid apparent PK parameters.');
  return Object.freeze({
    modelId: m.id, clOverF, vOverF, ka: m.ka, ke,
    halfLife: Math.log(2) / ke, modeledCrcl, renalFactor, interactionFactor,
    crclCapped: crcl > m.crclCap,
  });
}

/**
 * Per-unit oral input response for numerical research fixtures (1 microgram).
 * Apparent parameters absorb F; do not multiply the unit input by F again.
 * Uses a cancellation-resistant Bateman expression, including ka=ke limit.
 */
export function oralUnitResponse(time, { ka, ke, vOverF }) {
  if (![time, ka, ke, vOverF].every(Number.isFinite) ||
      time < 0 || ka <= 0 || ke <= 0 || vOverF <= 0)
    throw new RangeError('Invalid unit-response input.');
  if (time === 0) return 0;
  const delta = Math.abs(ka - ke);
  const differenceOverDelta = delta === 0 ? time : -Math.expm1(-delta * time) / delta;
  return (ka / vOverF) * Math.exp(-Math.min(ka, ke) * time) * differenceOverDelta;
}
