# Research interface integration

The candidate at `lab/index.html` uses a static, same-origin ES module interface with no backend, external chart library, analytics, storage or data collection. Five research views reuse the merged model, inference, predictive and calibration modules. All interactive options are closed enumerations: two invented cases, zero to two training observations, and two explicit IIV interpretations. The 48-hour observation is always excluded from inference. The calibration view is archived, fixed, and independent of the interactive settings.

The interface compares apparent clearance only for Komatsu. Hirai provides dynamic unit-input responses, not clinical doses. Parameter credible intervals and noisy observation predictive intervals are separately labeled. Plot values are derived from the underlying modules, with data tables as a nonvisual alternative. The prediction view uses pg/mL per microgram to make small unit-input values legible; the observed fit and archived RMSE tables use ng/mL per microgram. No clinical thresholds, regimen rankings, dosage inputs, external patient information or actionable recommendation are displayed.

## Verify locally

From the repository root: `python3 -m http.server 8000`, then open `http://localhost:8000/lab/`. Opening HTML directly through file:// is not supported because browsers restrict module and JSON loading. Run `node --test tests/*.test.mjs`. Browser check: install pinned tools with `npm install --no-save --package-lock=false playwright@1.56.1 @axe-core/playwright@4.10.2`, run `npx playwright install chromium`, then `node scripts/check-research-ui.mjs`.

Browser checks cover the five sections, synthetic selections, desktop/mobile layout, keyboard activation, WCAG A/AA axe scans, displayed archive totals and runtime errors. Automated accessibility checks do not establish comprehensive manual accessibility conformance. Candidate deployment is deliberately unchanged: the Pages artifact remains only the existing research landing page until the final release gate. The browser harness serves an explicit candidate file allowlist under a project subpath. No historical HTML files are served by the harness.

External clinical validation, model misspecification tests and manual assistive-technology review remain outside this PR. The research boundary still applies.
