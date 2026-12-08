# Synthetic Bayesian inference and predictive uncertainty

## Scope
This module operates only on two predefined invented unit-input experiments. It does not accept real patient records, select a dose or rank regimens. Komatsu is an apparent-clearance comparator, not a concentration-time model, and is not included in dynamic inference.

## Method
For Hirai's fixed-effects oral one-compartment model, define the standardized random effect z ~ N(0,1), eta = etaSD*z and CL/F = typical CL/F * exp(eta). The conditional concentration at an experimental sampling time is the analytical unit-input response. For the published proportional Gaussian observation assumption, posterior log density is log prior(z) minus the sum of the full observation negative log likelihoods (including log SD). The reported IIV convention is selectable, not silently resolved.

The posterior is approximated with composite trapezoidal quadrature on [-8,8] in z (800 intervals by default), using log-sum-exp normalization. MAP is the grid mode, not a continuous optimizer; credible intervals are weighted empirical grid quantiles with grid-resolution error. The module reports evidence, edge mass and grid spacing for diagnostics. The finite integration range is an approximation, not a proof of tail coverage. Tests compare with an analytic conjugate Gaussian posterior and a wider/finer grid on both fixtures. No claim of general numerical accuracy outside these fixtures.

## Predictive distributions
Latent concentration is the weighted pushforward of the eta posterior. Future observation uncertainty additionally integrates the conditional Gaussian observation model using deterministic mixture CDF inversion and the law of total variance. Negative observation quantiles are possible under the untruncated Gaussian model and are not clipped. The displayed research quantity is a unit-input response, not a real patient dose schedule. Credible intervals and future observation intervals are different quantities. Fixed-effect uncertainty, alternative structural models, and censoring are not integrated into this posterior.

## Verification boundary
The first two invented observations are training data by default and the third is held out. Tests establish deterministic partitioning, posterior normalization, analytic-reference agreement, grid refinement and separate observation uncertainty. These are verification tests, not repeated-sampling calibration or external clinical validation. The next phase must assess synthetic parameter recovery and held-out predictive coverage across repeated invented experiments. A reduction in uncertainty is not guaranteed for every dataset. No new public UI or clinical functionality is enabled.
