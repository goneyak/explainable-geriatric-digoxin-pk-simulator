# Initial v3 engineering and model audit

Baseline: `2461193181c879f1adbae2c81f90f9b359df358c`.

The latest simulator is a static educational JavaScript prototype. It must not be used to choose a real patient's regimen. Versions 1 and 2 are historical and not audited or validated by this first change.

## Confirmed by source inspection

- The UI described a 95% interval while computing the 5th and 95th percentiles (central 90%); it includes parameter variability but not residual observation error.
- The maximum is computed across the simulated horizon and the minimum in the last dosing interval; actual steady state is not established.
- A peak threshold exceedance is not a calibrated clinical toxicity or safety probability.
- The same TDM observations are used for MAP fitting and reported error metrics; these are in-sample fit metrics, not external validation.
- Invalid inputs, partial TDM pairs and observations after the simulated horizon previously could be ignored or produce invalid results. Guardrails now reject them. The duration cap is computational, not a clinical criterion.

## Deferred numerical/model review

The PK parameter equations, Euler solver, random effects, thresholds, seeds, MAP search and regimen ranking remain unchanged in this first PR. Review numerical convergence/nonnegativity across extremes, dose timing on non-grid intervals, interpolation at horizon boundaries, steady-state definition, renal clearance assumptions, covariate scaling, DDI factors, identifiability and calibration separately. Compare against an independent numerical reference and retain historical benchmark outputs before changing the model. The external Chart.js dependency is unpinned; actual browser deployment and UI testing are outstanding. References and clinical assumptions have not been independently validated. No real-patient data should be entered into the public demo.

## Follow-up: equation and parameter evidence

See [PK model evidence](pk-model-evidence.md) for the dimensional audit, exact assumptions, literature comparison and deferred modeling changes. This does not change the numerical model.
