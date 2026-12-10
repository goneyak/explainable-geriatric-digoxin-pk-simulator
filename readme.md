# Digoxin PK Simulator

**Research prototype for model-informed precision pharmacology using synthetic scenarios.**

How much can a small number of concentration observations tell us about drug exposure, and which uncertainty remains? This research lab uses digoxin to explore model-informed precision dosing (MIPD): how published pharmacokinetic models, clearance covariates and Bayesian updating interact with simulated therapeutic drug monitoring (TDM) data. It is for research and education, not patient-specific dosing or clinical decisions.

[![Research lab — posterior predictive intervals after two simulated TDM observations](docs/images/predictive-uncertainty.png)](https://goneyak.github.io/explainable-geriatric-digoxin-pk-simulator/lab/)

*Research lab, Uncertainty view: the teal band is the model-concentration interval and the gray band adds measurement error. [Open the lab](https://goneyak.github.io/explainable-geriatric-digoxin-pk-simulator/lab/).*

## What the simulation shows

Across 600 synthetic experiments (300 per covariate scenario), Bayesian updating with two simulated TDM observations reduced estimation error while retaining approximately nominal interval coverage.

| Same-model simulation metric | Reference | Lower clearance |
| --- | ---: | ---: |
| Posterior clearance random-effect (eta) RMSE reduction | 4.56% | 6.13% |
| Posterior eta 95% interval coverage | 283/300 (94.33%) | 287/300 (95.67%) |
| Held-out noisy-observation 95% predictive interval coverage | 288/300 (96.00%) | 288/300 (96.00%) |

The error reduction is relative to the prior estimate. The 48-hour latent value and noisy observation were held out of inference. These are **same-model simulation diagnostics**, not clinical predictive accuracy, external validation or a formal calibration guarantee. See the [experiment protocol and results](docs/synthetic-calibration.md#executed-results-600-synthetic-experiments) and [archived JSON](results/synthetic-calibration-v1.json).

## Why the models are designed this way

**Preserve what each publication actually estimates.** Hirai (2022) supplies the dynamic oral one-compartment model; Komatsu (2015) is used only to compare apparent clearance. The latter is not extrapolated into a concentration-time model. [Published model comparison](docs/published-model-comparison.md).

**Distinguish parameter uncertainty from observation noise.** Deterministic one-dimensional quadrature estimates the posterior clearance random effect under explicit prior and observation-error assumptions. Credible intervals, latent concentration intervals and noisy predictive intervals are reported separately. [Inference and variability](docs/synthetic-bayesian-inference.md).

**Test inference rather than just plot a curve.** The first two simulated observations inform the posterior; the 48-hour observation is held out. The same-model experiments measure interval coverage and error, and the release checks reproduce the archived JSON. [Calibration protocol](docs/synthetic-calibration.md).

[Research landing page](https://goneyak.github.io/explainable-geriatric-digoxin-pk-simulator/) · [Model card](docs/model-card.md) · [Research scope](docs/research-scope.md)

Historical simulators (v1–v4) are retained in [`archive/`](archive/); the public site is built from an allowlist of research-only files.

## Implemented research components

| Component | Status |
| --- | --- |
| Historical v1–v3 | Archived educational source; not intended for clinical use |
| v4 numerical candidate | Event-aware matrix-exponential solver; analytic and numerical reference tests |
| Hirai 2022 | Published fixed-effect oral one-compartment comparator |
| Komatsu 2015 | Published apparent-clearance comparator only |
| Published variability | Study-specific clearance IIV and proportional Gaussian observation model; explicit scale assumptions |
| Bayesian inference and posterior predictive distributions | Deterministic quadrature on predefined synthetic fixtures; same-model calibration documented |
| Repeated synthetic calibration | 600 same-model synthetic experiments; [results](docs/synthetic-calibration.md#executed-results-600-synthetic-experiments); no external validation |
| Research-only interface | Five-view research lab; gated deployment candidate |

## Source and verification

Node.js 22; no npm dependency installation needed for the current offline tests.

```bash
git clone https://github.com/goneyak/explainable-geriatric-digoxin-pk-simulator.git
cd explainable-geriatric-digoxin-pk-simulator
node --test tests/*.test.mjs
```

Tests use invented mathematical fixtures and source-level execution. They do not establish clinical accuracy or external validity.

## Research scope and further reading

No real patient data is included or requested. The inference and data-generating models share assumptions; structural misspecification, fixed-effect uncertainty and external clinical validation have not been evaluated. The lab does not assess toxicity, recommend doses or establish clinical accuracy. Historical source remains accessible but is not for patient care.

- [Model card](docs/model-card.md) — assumptions, provenance and limitations
- [Research interface](docs/research-interface.md) — five-view lab and local instructions
- [Published variability](docs/published-variability.md) — IIV scale and observation error
- [Release verification](docs/release-verification.md) — regression, reproduction and browser checks
- [Technical notes and historical audits](docs/) — complete model and numerical audit history
