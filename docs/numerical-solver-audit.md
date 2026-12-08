# Numerical solver audit (legacy v3)

## Method and scope

The legacy forward Euler solver is preserved. Independently compare the same linear oral absorption/two-compartment equations, not a fitted clinical model. A local SciPy matrix-exponential reference (constant coefficients, exact propagation between grid-aligned dose events) was compared with a reimplementation of the Euler update. The committed Node tests exercise the actual legacy JavaScript against an independent RK4 reference at 0.005 h, tracking eliminated amount for mass accounting. All cases are the three existing invented benchmark profiles.

## Observed maximum absolute concentration error (ng/mL)

| Scenario | dt=0.5 | dt=0.25 | dt=0.2 | dt=0.1 | dt=0.05 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Frail renal | 0.29757 | 0.12936 | 0.10100 | 0.04790 | 0.02335 |
| Stable trough | 0.40976 | 0.18016 | 0.13991 | 0.06590 | 0.03206 |
| DDI accumulation | 0.49487 | 0.21538 | 0.16806 | 0.07962 | 0.03880 |

Values compare identical output grid points, not continuous-time maxima. At dt=0.5 h the stable scenario's sampled maximum is approximately 2.153 ng/mL (Euler) vs 1.859 (reference), illustrating how discretization can change the illustrative 2 ng/mL threshold classification. This is not evidence of clinical toxicity. Main and MC use 0.2 h; MAP objective uses 0.25 h, fit metrics use 0.1 h, and regimen comparisons use 0.5 h. Therefore objective and displayed fit do not use an identical numerical approximation.

## Other source-level limitations

- Doses off the numerical grid are added at the next grid point; the final time can be truncated by floor(totalTime/dt). No event-aware integration.
- The interpolation helper returns the final value outside both ends of the simulated domain rather than rejecting the query.
- Euler's nonnegative-state condition is not guaranteed across all allowed inputs or sampled random effects. For the linear compartment system a sufficient condition is dt*max(ka,(CL+Q)/V1,Q/V2) <= 1. Passing ordinary cases is not proof for extreme inputs.
- Total mass accounting includes delivered bioavailable amount, remaining gut/central/peripheral amounts, and eliminated amount. The RK4 test verifies its own mass balance, not hidden Euler state (the current API exposes only central concentration).
- Final-interval minimum and simulated-horizon maximum do not establish steady state. The reported concentration at a sampled time is not an exact continuous-time peak.
- Numerical agreement only establishes implementation accuracy for the assumed equations and fixtures. It does not validate PK parameters, dosing decisions, or clinical outcomes.

## Decision

Keep historical calculations unchanged in this audit. Tests characterize both convergence and known timing/interpolation limitations; a passing characterization test is not a claim that the known defect is resolved. An event-aware analytical or validated adaptive solver, consistent time resolution for all branches, explicit domain guards, and new benchmark comparisons should be developed separately before changing numerical results.
