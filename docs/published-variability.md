# Published variability and observation model

## Evidence and conventions

| Source | Between-subject effect on CL/F | Reported magnitude | Proportional residual SD |
| --- | --- | ---: | ---: |
| [Hirai 2022, Methods and Table 3](https://doi.org/10.1186/s40360-022-00552-y) | Exponential | omega 34.4% | 36.6% |
| [Komatsu 2015, Methods and Results](https://doi.org/10.1186/s40780-015-0023-6) | Exponential | CV 32.2% | 25.5% |

Hirai prints omega as a percentage without fully resolving the scale. The initial explicit research convention is eta SD = 0.344 (variance 0.118336); the alternative lognormal CV interpretation gives variance log(1+0.344²). A [secondary independent implementation](https://nlmixr2.github.io/nlmixr2lib/articles/Hirai_2022_digoxin.html) also documents this ambiguity. Komatsu explicitly reports a CV; this implementation uses the exact lognormal CV conversion log(1+CV²), with direct eta-SD interpretation available for sensitivity. Neither interpretation is asserted to recover the original software's unreported parameterization exactly. The fixed-effect Hirai module retains the rounded Results coefficients rather than silently replacing them with the Table 3 precision.

## Equations

CL/F = typical CL/F × exp(eta), eta ~ Normal(0, omega²). Only clearance varies; no unreported random effects for V/F or ka. Conditional observation model: Cobs = Cpred × (1 + epsilon), epsilon ~ Normal(0, sigma²). The conditional SD is sigma × Cpred. For a positive prediction, the Gaussian negative log-likelihood is 0.5 × ((Cobs-Cpred)/SD)² + log(SD) + 0.5 × log(2π). The log-SD term matters because the variance depends on the prediction.

The untruncated normal law has negative support; generated negative values are not silently clipped. The source studies omitted below-quantification observations or used study-specific handling. Censoring, selection and measurement limits are not yet reproduced. The module works on synthetic numerical inputs only and does not fit observations, generate a patient-specific regimen or reproduce published dose simulations.

Next: infer a one-dimensional clearance random effect for Hirai on fixed invented observations; compare MAP and normalized posterior quadrature, then separately propagate latent concentration variability and observation noise. Komatsu remains a clearance comparator, not a dynamic model.
