/**
 * Komatsu et al. (2015), fixed-effects apparent-clearance comparator.
 * DOI: 10.1186/s40780-015-0023-6, Methods and Results final model.
 * Not a compartmental concentration-time model or a prescribing tool.
 */
export const KOMATSU_2015 = Object.freeze({
  id: 'komatsu-2015-fixed-effects',
  doi: '10.1186/s40780-015-0023-6',
  intercept: 1.21, // L/h
  slope: 0.0532, // (L/h)/(mL/min)
  absenceOfAmiodaroneCoefficient: 0.787,
  supportsConcentrationTime: false,
});

export function komatsuParameters({ crcl, amiodarone }) {
  if (!Number.isFinite(crcl) || crcl <= 0 || typeof amiodarone !== 'boolean')
    throw new RangeError('Positive finite CrCl and explicit amiodarone status required.');
  const m = KOMATSU_2015;
  // Publication's AMD is 0 for presence, 1 for absence.
  const amd = amiodarone ? 0 : 1;
  const linearTerm = m.slope * crcl;
  const interactionFactor = 1 + m.absenceOfAmiodaroneCoefficient * amd;
  const clOverF = (m.intercept + linearTerm) * interactionFactor;
  if (!Number.isFinite(clOverF) || clOverF <= 0)
    throw new RangeError('Invalid apparent clearance.');
  return Object.freeze({
    modelId: m.id, clOverF, intercept: m.intercept, linearTerm,
    interactionFactor, amd, supportsConcentrationTime: false,
  });
}
