# Repeated synthetic calibration protocol

This is a same-model simulation experiment, not external or independent clinical validation. The data-generating model is Hirai's implemented fixed effects and the explicit eta-SD convention, with proportional Gaussian observation error. The inference model uses the same assumptions. Two fixed covariate scenarios; 300 independently generated synthetic subjects per scenario; fixed seeds 20261208 and 20261209; true eta sampled from the model prior; independent standard normal measurement errors at 8, 24 and 48 hours. The first two observations are fitted, the 48-hour observation and latent value are held out. Unit-input concentrations only; no patient dose or clinical action.

Run `node scripts/run-synthetic-calibration.mjs` for JSON results. Report prior and posterior bias/RMSE, empirical 95% interval coverage with Wilson intervals, eta interval width, approximate posterior CDF rank histogram and maximum quadrature edge mass. Coverage is a repeated-sampling diagnostic, not a guaranteed per-subject result. Rank bins are discretized approximations, not exact SBC ranks. No post-hoc acceptance threshold or claim of calibration is made merely from running the script. Compare both interpretations of IIV on predefined fixtures and compare apparent clearance across the two published structural models (Komatsu has no dynamic response). Do not combine these differences into a calibrated uncertainty interval.

The harness calls the same inference core as the demonstration and verifies that held-out values and latent truth do not influence inference. Numerical reference and grid refinement tests from earlier steps remain applicable. Limitations: fixed effects treated as known, no structural misspecification experiment, no censoring, no external clinical outcomes. Report actual results after execution; never imply that a passing unit test establishes clinical predictive accuracy.

## Executed results (600 synthetic experiments)

The exact computational modules from commit `e49314aacfc4d587cf8631362222bb034884c360` were executed in an isolated JavaScript runtime with module import/export declarations removed for bundling. The standalone Node CLI is supplied for independent reproduction; the archived JSON was produced by the same functions with the CLI's configuration. See [results JSON](../results/synthetic-calibration-v1.json).

| Metric | Reference prior | Reference posterior | Lower clearance prior | Lower clearance posterior |
| --- | ---: | ---: | ---: | ---: |
| Eta RMSE | 0.349283 | 0.333364 | 0.343973 | 0.322900 |
| Eta 95% interval coverage | 283/300 | 283/300 | 288/300 | 287/300 |
| Mean eta interval width | 1.348480 | 1.269268 | 1.348480 | 1.284863 |
| Held-out latent RMSE (unit-input ng/mL) | 0.000274468 | 0.000261730 | 0.000364415 | 0.000341882 |
| Held-out observed RMSE (unit-input ng/mL) | 0.000507142 | 0.000494772 | 0.000800981 | 0.000795322 |
| Held-out observed 95% interval coverage | 288/300 | 288/300 | 288/300 | 288/300 |

The posterior eta RMSE decreases by approximately 4.56% and 6.13%; held-out noisy-observation RMSE decreases by 2.44% and 0.71%. Posterior eta coverage is 94.33% and 95.67%, with Wilson intervals approximately [91.11%,96.43%] and [92.73%,97.45%]. Observed predictive coverage is 96% in both scenarios, Wilson interval [93.14%,97.70%]. These are descriptive same-model simulation results, not evidence of external accuracy or a formal calibration certificate. The posterior CDF rank histogram is retained in the JSON. Maximum posterior edge mass is below 1e-12 in both runs, a finite-grid diagnostic only.

For these fixtures the alternative IIV convention changes posterior eta SD from 0.31729 to 0.31000 and 0.33320 to 0.32489. The structural Komatsu/Hirai apparent-clearance ratio spans approximately 1.022–1.647 without amiodarone and 0.752–1.213 with it, across the five fixed covariate points. Neither is a model-performance ranking. No external data or misspecified-model calibration was performed.
