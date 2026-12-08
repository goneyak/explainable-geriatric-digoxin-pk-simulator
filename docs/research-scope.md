# Research scope and release boundary

Status: agreed research scope; no clinical-use authorization.

## Intended use

An explainable pharmacometric research and educational platform for studying digoxin PK model structure, covariate effects, Bayesian inference and uncertainty using invented scenarios. The audience is researchers, students and technical reviewers. This repository is not a medical device, clinical decision-support service or validated prescribing tool.

Research question: how do model choice, synthetic physiological covariates and simulated TDM observations change predicted exposure and uncertainty?

## In scope

- Traceable published structural and covariate models, with model-specific units, assumptions and parameter provenance.
- Numerical and analytical agreement, deterministic and stochastic model comparisons.
- Model-specific between-subject variability and residual measurement error; Bayesian inference using synthetic observations.
- Posterior predictive checks, sensitivity analysis, held-out synthetic observations and simulation-based parameter recovery.
- Reproducible scenarios, explicit limitations, software tests and transparent explanation of model behavior.

## Out of scope

- Real patient data, identifiers, data import, clinical deployment, EHR integration or claims of patient-specific accuracy.
- Dose recommendations, titration advice, target-dose search or ranking regimens as safe/unsafe.
- Calibrated toxicity risk, adverse-event probability, clinical alerts or outcome predictions.
- Regulatory clearance, external clinical validation and claims that passing software tests establishes clinical safety or effectiveness.

Synthetic dose schedules may be used as fixed experimental inputs to evaluate model behavior; no prescription or patient-specific action is an output. Exposure distributions are model-generated quantities, not validated clinical probabilities. Do not submit real patient data.

## Release gates

1. Each model has a documented source, equation and unit tests; unsupported outputs are unavailable rather than fabricated.
2. Stochastic scales and error distributions are explicit; assumptions and alternatives are visible. No silent borrowing of parameters across studies.
3. Inference is checked against analytic/numerical reference cases, parameter recovery and held-out synthetic observations; calibration is evaluated on simulated data.
4. Public UI uses only predefined invented scenarios and research metrics, without treatment rankings, real-patient input or upload fields, actionable recommendations or clinical-risk language.
5. Public deployment publishes only an explicitly allowed research artifact set. Historical versions 1–4 remain in source control for reproducibility, but are not included in the public Pages artifact. They are historical code, not approved product interfaces.
6. Browser, accessibility and regression checks pass; documentation distinguishes verification, synthetic validation and external clinical validation. External clinical validation is not a completion criterion and remains unperformed.

Until the new research interface passes these gates, publish only the research landing page. A source repository is public, so removing legacy pages from GitHub Pages does not revoke access to historical source or previous copies. This boundary is an intended-use and deployment control, not a guarantee against misuse.
