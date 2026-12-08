# Published PopPK reference models — selection and implementation

## Purpose

Replace unsupported assumptions with explicit, versioned research comparators before selecting a new default model. These models were fitted in particular populations and are not validated for this simulator's users. No prescribing or dose optimization is implemented by the new module.

## Candidate review

| Source | Data and structure | Interpretation |
| --- | --- | --- |
| [Yukawa et al., 2001](https://pubmed.ncbi.nlm.nih.gov/11707062/) | 106 Japanese patients with HF/AF; two-compartment model | Useful comparator for distribution and additive renal/nonrenal clearance terms. Full absorption and variability specifications need verification before replication. |
| [Zhou et al., 2010](https://doi.org/10.1038/aps.2010.51) | 119 older Chinese patients; one compartment | Uses creatinine, weight and spironolactone; inspect applicability of linear covariate factors before implementation. |
| [Chen et al., 2013](https://pubmed.ncbi.nlm.nih.gov/23096939/) | Elderly patients; one compartment | Apparent clearance and volume, important IIV evidence; obtain full final model before replication. |
| [Komatsu et al., 2015](https://doi.org/10.1186/s40780-015-0023-6) | 192 patients, 287 trough observations | Apparent clearance with additive intercept and amiodarone covariate. Steady-state concentration approximation, not a full dynamic model. |
| [Hirai et al., 2022](https://doi.org/10.1186/s40360-022-00552-y) | 391 Japanese AF/HF patients, 3465 concentrations, mean age 67 ± 14 years | One compartment, first-order absorption; explicit CrCl and amiodarone effects. Chosen as first fixed-effects reference. |
| [Nonagenarian study, 2023](https://pubmed.ncbi.nlm.nih.gov/37816957/) | Age 90–103; CrCl, potassium, loop diuretics and sex effects | Population-specific comparison; do not extrapolate to general adults or merge coefficients with other studies. |
| [Elderly systematic review](https://pubmed.ncbi.nlm.nih.gov/36520576/) | Multiple studies | One-compartment models common, reflecting sparse clinical sampling; not proof of superiority for early concentration profiles. |

## Implemented reference: Hirai 2022

Source: Hirai T, Kasai H, Naganuma M, et al. BMC Pharmacology and Toxicology 23, 14 (2022), DOI above. The open-access Methods and final clearance equation were checked. Fixed-effects equations are reimplemented in src/models/hirai-2022.mjs:

- CL/F = 6.2 × (min(CrCl,120)/60)^0.41 × (1 − 0.24 × AMD), L/h.
- V/F = 6 × weight, L (fixed by the study, not independently estimated).
- ka = 1 h^-1 (fixed by the study).
- AMD = 1 for concurrent amiodarone, otherwise 0. CrCl is the Cockcroft–Gault estimate in mL/min.
- Apparent parameters absorb unknown oral F. For numerical comparison only, use unit oral input with normalized F=1; this is not a claim of 100% absolute bioavailability.

The added module exposes covariate factors and an analytical unit-input concentration response. Tests check published reference values, the CrCl cap, covariate behavior, units, boundary handling and agreement with the v4 matrix-exponential solver in its one-compartment limit. No UI, default demo, or regimen comparison has been changed.

## Limitations and next steps

The publication used late concentrations (at least six hours after administration) and fixed absorption and distribution terms. Early peaks and distribution cannot be independently validated from those data. The fitted population differs from a general geriatric population. The power-law clearance remains zero in the limit CrCl→0; this reference does not separately quantify renal and nonrenal elimination. Do not invent an intercept or transplant one from another study. The published IIV/residual specification and parameter uncertainty have not been implemented here. Other interacting drugs, comorbidity, adherence, extreme renal dysfunction and body composition are not supported by this comparator.

Next: obtain full variance estimates and independent validation data, implement model-specific likelihood/uncertainty, compare candidate models on fixed synthetic fixtures and separate validation data where authorized, then integrate an educational model selector. The v4 two-compartment candidate remains unchanged. No clinical validation or real patient data use is claimed.
