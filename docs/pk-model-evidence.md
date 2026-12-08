# v3 pharmacokinetic model: equations, units and evidence

## Scope

This is a source-level and literature-informed review of an educational model, not a fitted or clinically validated population PK model. No coefficients or simulated concentrations are changed. Evidence that a covariate matters is not evidence for the chosen coefficient.

## Equation audit

| Quantity | Implemented equation / unit | Assessment |
| --- | --- | --- |
| Estimated CrCl | (140 − age) × weight × sex factor / (72 × Scr), mL/min; female factor 0.85 | Matches conventional Cockcroft–Gault with kg and mg/dL. Uses entered total body weight and assumes stable creatinine; not measured GFR. |
| CL | 6 L/h × (CrCl / 80 mL/min) × (WT / 70 kg)^0.75 × DDI factor | Dimensionally consistent educational assumption; no fitted parameter source. Total CL tends to zero as CrCl tends to zero, omitting nonrenal clearance. |
| V1, V2 | 30 L and 470 L × WT/70 kg | Vss = V1 + V2 = 500 L at reference weight. Broadly plausible magnitude, but labeling's apparent Vd does not identify Vss or compartment split. |
| Q | 6 L/h × (WT/70 kg)^0.75 | Intercompartmental clearance, educational anchor; direct parameter provenance not established. |
| F, ka | 0.70 (dimensionless), 1 h^-1 | F is within the labeled tablet bioavailability range; ka is an assumed first-order rate, not a validated estimate for a formulation. |
| k10, k12, k21 | CL/V1, Q/V1, Q/V2, h^-1 | Dimensionally consistent. |
| beta | (S − sqrt(S² − 4 k10 k21))/2, S = k10 + k12 + k21 | Correct smaller disposition eigenvalue for the two-compartment linear system; absorption not included. Subtractive cancellation may matter near zero. |
| Terminal disposition half-life | ln(2)/beta, h | Correct for disposition beta; oral terminal phase need not coincide if absorption is slower. |
| Concentration | A1 (micrograms)/V1 (L) | 1 microgram/L = 1 ng/mL; no conversion factor required. |

At fixed age, serum creatinine and sex, CrCl is proportional to entered weight. Therefore the legacy CL equation scales as WT^1.75, not WT^0.75, under those conditions. This is a sensitivity consequence of combining a weight-containing CrCl equation with another weight term; whether appropriate requires fitting and validation, not an automatic deletion of a term.

The reference covariate anchors (CrCl 80 mL/min, 70 kg) are not the same as the healthy-adult UI scenario (40 years, 70 kg, male, Scr 0.9 mg/dL, estimated CrCl about 108 mL/min). The UI comparator is therefore not the parameter normalization point.

## Evidence and limitations

- Cockcroft DW, Gault MH (1976), [original publication](https://pubmed.ncbi.nlm.nih.gov/1244564/); [National Kidney Foundation discussion](https://www.kidney.org/professionals/kdoqi/cockcroft-gault-equation-estimating-creatinine-clearance). Weight selection and low muscle mass are relevant limitations; this implementation does not model frailty explicitly.
- [DailyMed digoxin tablet label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=dfac7f13-28be-423d-9389-9089da29da17): tablet bioavailability 60–80%, large apparent Vd around 475–500 L, renal and nonrenal elimination, and a prolonged distribution phase. These support broad plausibility, not the exact compartment parameters.
- [Population PK in elderly patients (PMID 23096939)](https://pubmed.ncbi.nlm.nih.gov/23096939/): reported apparent CL/F 8.9 L/h and V/F 420 L in that study. Apparent oral parameters are not interchangeable with structural CL and V when F is modeled separately. The present reference CL/F is 6/0.7 ≈ 8.57 L/h; similarity in magnitude is not validation.
- [Adult PopPK systematic review (PMID 33616855)](https://pubmed.ncbi.nlm.nih.gov/33616855/) and [elderly PopPK systematic review (PMID 36520576)](https://pubmed.ncbi.nlm.nih.gov/36520576/): renal function, weight and concurrent medication are important covariates; common one-compartment models reflect available observations. They do not establish this two-compartment model or its exponents.
- [Nonagenarian PopPK study (PMID 37816957)](https://pubmed.ncbi.nlm.nih.gov/37816957/): illustrates a different, empirically fitted covariate structure, including a CrCl exponent of 0.468. Its population and parameterization differ from this prototype. Do not transplant coefficients without evaluating applicability.
- The fixed DDI CL multipliers (0.75, 0.70, 0.50) are illustrative sensitivity assumptions. Label-reported changes in exposure cannot be equated directly to clearance changes, especially when oral bioavailability may also change. No exact coefficient provenance has been established.
- IIV variances (0.09 and 0.04) and log residual variance (0.04) are assumed, not estimated from observations. For lognormal IIV, CV = sqrt(exp(omega²) − 1); these are approximately 30.7% and 20.2%. Independently sampled random effects omit possible covariance.
- The terminal half-life and oral bioavailability are not external validations. Observational PK studies with CL/F and V/F require care when comparing structural quantities, and the clinical reference range is not a universal dosing target.

## Decision

Preserve the original model and add deterministic equation-level tests. A separately versioned model would need explicit renal and nonrenal CL components, a justified weight convention, cohort-specific parameter provenance, appropriate DDI representation and external validation. The next step is independent numerical solver verification, including dose timing and convergence. No clinical recommendations or real patient simulations are authorized by these checks.
