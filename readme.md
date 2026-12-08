# Explainable Digoxin MIPD Research Platform

**Research prototype for model-informed precision pharmacology using synthetic scenarios.**

This project investigates how pharmacokinetic model structure, covariates and simulated therapeutic drug monitoring (TDM) observations affect exposure predictions and uncertainty. It does not recommend doses, assess clinical toxicity, collect patient information or support clinical decisions.

## Intended use and boundary

Research and education only. See [research scope and release gates](docs/research-scope.md). No external clinical validation has been performed; numerical verification and synthetic experiments are not clinical validation.

[Research landing page](https://goneyak.github.io/explainable-geriatric-digoxin-pk-simulator/). The v1.0 release candidate adds a link to the research lab after the release checks pass. Historical simulators are retained in source control for reproducibility, not deployed as the product.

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

## Technical documentation

- [Scope and release gates](docs/research-scope.md)
- [Model card](docs/model-card.md)
- [Release verification](docs/release-verification.md)
- [Published model comparison](docs/published-model-comparison.md)
- [Published variability and observation model](docs/published-variability.md)
- [Synthetic Bayesian inference](docs/synthetic-bayesian-inference.md)
- [Repeated synthetic calibration protocol](docs/synthetic-calibration.md)
- [Research interface integration and local run instructions](docs/research-interface.md)
- [Legacy model audit](docs/model-audit.md)
- [PK equation and evidence audit](docs/pk-model-evidence.md)
- [Numerical solver audit](docs/numerical-solver-audit.md)
- [Monte Carlo audit](docs/monte-carlo-audit.md)
- [Bayesian MAP audit](docs/bayesian-map-audit.md)
- [v4 solver upgrade](docs/v4-solver-upgrade.md)

No real patient data is included or requested. The source repository remains public; historical source can still be accessed and should not be used for patient care.
