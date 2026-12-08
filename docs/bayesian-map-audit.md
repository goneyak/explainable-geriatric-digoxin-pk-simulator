# Bayesian MAP and TDM audit (legacy v3)

## Objective and scope

The legacy estimator minimizes etaCL²/0.09 + etaV1²/0.04 + sum((ln(observed)-ln(predicted))²/0.04). This is twice the negative log posterior in eta coordinates up to parameter-independent constants, assuming independent zero-mean Gaussian eta priors, fixed variance, and independent Gaussian log-concentration observation errors. It is not a fitted population likelihood and not a posterior uncertainty estimate. Transformations CL=CLpop*exp(etaCL) and V1=V1pop*exp(etaV1) remain unchanged. With one observation V1 is fixed to its prior; two observations permit both effects to vary. The objective uses a 1e-12 concentration floor, not a censored-data likelihood.

## Independent numerical characterization

The same legacy Euler discretization was independently reimplemented for the three grid-aligned invented benchmark scenarios. A rectangular reference grid (etaCL from -1.2 to 1.2, etaV1 from -0.8 to 0.8, increment 0.04) provides an independent coarse search comparison. Committed tests also compare a one-dimensional dense reference grid for a one-observation case. These comparisons are not proofs of a global minimum or PK solver accuracy.

| Scenario | Prior OFV | Legacy MAP OFV | Coarse grid best OFV | Prior RMSE | MAP RMSE |
| --- | ---: | ---: | ---: | ---: | ---: |
| Frail renal | 8.33719 | 3.18256 | 3.18566 | 0.35339 | 0.16642 |
| Stable trough | 33.85774 | 6.29354 | 6.29424 | 0.47198 | 0.12071 |
| DDI accumulation | 7.56241 | 3.10223 | 3.11321 | 0.52851 | 0.28150 |

RMSE is in ng/mL and computed on the same example observations used in the fit, using the legacy 0.1 h grid; the objective uses 0.25 h. Lower in-sample error is expected with fitting and is not independent predictive evidence.

## Limitations and deferred changes

- Five rounds of coordinate searches with shrinking spans can converge locally, but no global optimality or gradient-based convergence criterion is enforced. Search ranges recenter and are not hard global bounds.
- Two observed values do not ensure two identifiable parameters. Repeated sampling times yield identical observation sensitivity rows, and late-only samples may poorly distinguish distribution parameters from clearance. Regularization may still produce a finite estimate. Parameter uncertainty and eta covariance are not reported.
- TDM is mapped to absolute time relative to the last scheduled dose, assuming the entered dosing history, regular adherence and stable physiology. No prior-dose interruptions or irregular history are modeled. UI validation restricts pairs to the nominal final interval but non-grid horizons may still be truncated. The legacy interpolation fallback is documented in the solver audit.
- The same observations are used for fitting and error calculation. Leave-one-out prediction, independent validation, calibration and posterior predictive checks are not implemented.
- MAP changes CL and optionally V1; it does not update V2, Q, F, ka or the population Monte Carlo ensemble. The regimen comparison still uses population parameters, not posterior estimates.
- Fit metrics and displayed curves use different time steps from the objective, and the predicted log concentration floor can hide invalid negative numerical results. A stable, event-aware common solver and explicit domain checks should precede methodological corrections.

No model parameter, numerical algorithm, benchmark or dose comparison has been changed in this PR. No patient data was used. This is an educational characterization only, not a clinical dose recommendation.
