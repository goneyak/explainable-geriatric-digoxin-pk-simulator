# Monte Carlo uncertainty audit (v3)

## Implemented distribution

For each virtual subject, independently draw four standardized Gaussian effects using the seeded Mulberry32 / Box–Muller implementation. Structural parameters are multiplied by exp(eta), where eta has mean 0 and variance omega². CL uses 0.09; V1, V2 and Q each use 0.04. These are assumed, not fitted; parameter correlation, parameter-estimate uncertainty, residual measurement error, adherence and changing physiology are not propagated in this engine.

The typical parameter is the median of its lognormal distribution, not its arithmetic mean. The theoretical multiplier mean is exp(omega²/2) and CV is sqrt(exp(omega²)-1). The resulting CVs are approximately 30.7% and 20.2%. These are model assumptions, not observed patient variability.

## What the output measures

- At each time grid point, compute empirical 5th, 50th and 95th percentiles across virtual subjects. This is a pointwise central 90% simulated IIV interval, not a simultaneous trajectory band or a calibrated prediction interval for observed TDM.
- PTA is the fraction whose final-interval sampled minimum lies within the illustrative target bounds, inclusive.
- Peak exceedance is the fraction whose sampled full-horizon maximum exceeds the illustrative threshold. It is not a clinical toxicity probability.
- The two events are not complements or necessarily mutually exclusive. The target attainment statistic alone does not identify why other simulated subjects miss the target.
- Subject extrema are stored in Float32 before classification. Rounding at exact boundaries may affect classifications. Quantile values are also aggregated from Float32.
- A fixed seed is derived from covariates, not dose. Changing a regimen while retaining these covariates uses common random numbers; this is useful for controlled comparison, but a single seed does not quantify MC error.

## Sampling precision (theoretical, not observed convergence)

For independent Bernoulli event indicators with probability p and n simulations, the standard error of the estimated proportion is sqrt(p(1-p)/n). The maximum occurs at p=0.5. The following approximate normal half-widths use 1.96 times the maximum standard error; they describe Monte Carlo sampling noise only, not clinical or parameter uncertainty.

| Simulations | Maximum SE (percentage points) | Approximate 95% half-width (percentage points) |
| ---: | ---: | ---: |
| 100 | 5.00 | 9.80 |
| 300 | 2.89 | 5.66 |
| 1000 | 1.58 | 3.10 |
| 5000 | 0.71 | 1.39 |

Rare-event frequencies and zero counts require suitable binomial intervals rather than a normal approximation. Quantile precision is not determined by this binomial calculation. Do not interpret zero observed exceedances as zero underlying probability. For ranking, paired differences and repeated seeds should be examined separately; the present engine does not report these intervals.

## Verification and deferred work

The committed tests verify fixed-seed reproducibility, elementary distribution properties, independent aggregation of the same simulated trajectories, and finite ordered summaries for three invented benchmark cases. These tests do not independently validate the pharmacokinetic solver, population assumptions, clinical predictions or Monte Carlo convergence across all sample sizes and parameter extremes.

Numerical error from the legacy Euler solver remains, especially in the regimen comparison branch. The engine has no explicit per-subject rejection policy for unstable/nonfinite trajectories; extreme parameters require a separate stable solver and failure accounting. The legacy numerical outputs, random stream, sample counts, thresholds and model parameters are intentionally unchanged. No real-patient data was used.
