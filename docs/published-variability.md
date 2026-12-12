# Published variability and observation model

## Evidence and conventions

| Source | Between-subject effect on CL/F | Reported magnitude | Proportional residual SD |
| --- | --- | ---: | ---: |
| [Hirai 2022, Methods and Table 3](https://doi.org/10.1186/s40360-022-00552-y) | Exponential | omega 34.4% | 36.6% |
| [Komatsu 2015, Tables 3–4](https://doi.org/10.1186/s40780-015-0023-6) | Exponential | 32.2%; eta variance 0.104 | sqrt(0.065) (about 25.5%) |

Hirai prints omega as a percentage without fully resolving the scale. The initial explicit research convention is eta SD = 0.344 (variance 0.118336); the alternative lognormal CV interpretation gives variance log(1+0.344²). A [secondary independent implementation](https://nlmixr2.github.io/nlmixr2lib/articles/Hirai_2022_digoxin.html) also documents this ambiguity. Komatsu Table 3 reports 32.2% and 25.5%; Table 4's final-model estimates are 0.104 and 0.065. Their square roots match the reported percentages to rounding, supporting interpretation as eta and residual variances (see also the [independent implementation](https://nlmixr2.github.io/nlmixr2lib/articles/Komatsu_2015_digoxin.html)). The default `reported-variance` uses these final-model values directly, rather than treating 32.2% as an exact lognormal CV. The historical IIV conventions `lognormal-cv` and `eta-sd` remain available for sensitivity; residual SD is sqrt(0.065) under all Komatsu conventions. The Hirai default and alternatives are unchanged. Komatsu is used only for fixed-effect clearance comparison in the research lab; its variance correction does not alter the archived Hirai calibration experiment. The fixed-effect Hirai module retains the rounded Results coefficients rather than silently replacing them with the Table 3 precision.

## Equations

CL/F = typical CL/F × exp(eta), eta ~ Normal(0, omega²). Only clearance varies; no unreported random effects for V/F or ka. Conditional observation model: Cobs = Cpred × (1 + epsilon), epsilon ~ Normal(0, sigma²). The conditional SD is sigma × Cpred. For a positive prediction, the Gaussian negative log-likelihood is 0.5 × ((Cobs-Cpred)/SD)² + log(SD) + 0.5 × log(2π). The log-SD term matters because the variance depends on the prediction.

The untruncated normal law has negative support; generated negative values are not silently clipped. The source studies omitted below-quantification observations or used study-specific handling. Censoring, selection and measurement limits are not yet reproduced. The module works on synthetic numerical inputs only and does not fit observations, generate a patient-specific regimen or reproduce published dose simulations.

Next: infer a one-dimensional clearance random effect for Hirai on fixed invented observations; compare MAP and normalized posterior quadrature, then separately propagate latent concentration variability and observation noise. Komatsu remains a clearance comparator, not a dynamic model.
