# Model card — Digoxin Precision Pharmacology Lab (research v1.0 candidate)

## Intended use
Education and research on model structure, clearance covariates, Bayesian inference, and uncertainty in invented unit-input experiments. No patient-specific dosing, diagnosis, clinical toxicity estimates, actual patient records or clinical decisions. Public interface uses closed predefined scenarios only.

## Model inventory and provenance

| Model | Role | Evidence and implementation |
| --- | --- | --- |
| Hirai 2022 | One-compartment apparent oral PK and synthetic inference | [Publication](https://doi.org/10.1186/s40360-022-00552-y); rounded reported CL/F coefficients; V/F and absorption fixed as in source; CrCl cap; clearance random effect only |
| Komatsu 2015 | Structural apparent-clearance comparison | [Publication](https://doi.org/10.1186/s40780-015-0023-6); empirical affine CL/F, amiodarone indicator as defined in Results; no dynamic predictions |
| Historical v1–v4 | Source-only educational prototypes and numerical audit baseline | Not part of public artifact, not clinical models |

See [model comparison](published-model-comparison.md) and [variability assumptions](published-variability.md). Inference uses a Gaussian prior in eta and proportional Gaussian observation error; the ambiguous Hirai IIV scale is an explicit selectable convention. Fixed effects treated as known. Negative noisy observation values are possible under the assumed law. No silent clipping, toxicity thresholds or treatment ranking.

## Inference and evaluation
One-dimensional finite-grid quadrature (trapezoidal rule, log-sum-exp). MAP is a grid mode, not a continuous optimum. Parameter credible intervals, pointwise latent intervals and noisy-observation predictive intervals are distinct. Numerical verification includes analytic reference, independent RK4 (historical solver comparison), normalization and quadrature refinement tests. The published dynamic model uses its analytic unit-response equation; Komatsu is not used for time-course prediction.

The archived protocol has 300 simulated subjects per scenario, first two observations fitted, third held out. See [protocol and executed results](synthetic-calibration.md) and [JSON](../results/synthetic-calibration-v1.json). Posterior eta RMSE decreased by 4.56% and 6.13% in the two scenarios; observed 95% predictive coverage was 96% in both. These are descriptive same-model synthetic results, not clinical accuracy or a validated dosing system.

## Limitations and risks
No independent clinical data or real-patient calibration; same data-generating and inference assumptions, no misspecification experiment, no fixed-effect estimation uncertainty, no censoring model, no transportability guarantee. Early kinetics are not established by late concentration observations. Apparent oral clearance is not interchangeable with structural clearance. Structural-model sensitivity is not a calibrated uncertainty interval or evidence of superiority. Browser/axe tests are not full accessibility certification.

## Release controls
Public artifact is built from an explicit file allowlist and verified by regression and browser checks before deployment. The landing page links to the research lab only. Source repository remains public and archived simulator source remains accessible; deployment restriction is not a guarantee against misuse. Refer to [research scope](research-scope.md). No clinical validation or approval is claimed.
