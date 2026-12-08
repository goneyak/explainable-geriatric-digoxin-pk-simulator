import { hiraiParameters } from './hirai-2022.mjs';
import { komatsuParameters } from './komatsu-2015.mjs';

/** Compare fixed effects only, using the same explicitly specified covariates.
 * Does not average models, rank regimens, or infer clinical performance.
 */
export function comparePublishedClearance({ crcl, weight, amiodarone }) {
  const h = hiraiParameters({ crcl, weight, amiodarone });
  const k = komatsuParameters({ crcl, amiodarone });
  return Object.freeze({
    crcl, weight, amiodarone,
    hirai: Object.freeze({ modelId: h.modelId, clOverF: h.clOverF, crclCapped: h.crclCapped, supportsConcentrationTime: true }),
    komatsu: k,
    clearanceRatioKomatsuToHirai: k.clOverF / h.clOverF,
  });
}
