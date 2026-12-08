# v1.0 release verification checklist

The final candidate adds a public research landing link and an explicit eleven-file allowlist. Regression tests check the staged artifact and reject a nonempty destination. The browser harness serves the actual staged files under a project subpath, tests the landing link and verifies that historical v3/v4 routes return 404 in the harness. GitHub Pages deployment depends on successful regression and browser jobs against the exact staged artifact. A failed check must stop deployment; no bypass is authorized.

Pre-release: verify all PR CI jobs, review actual source changes, confirm the Model Card and scope. Post-merge: verify the Pages workflow for the exact merge commit, and separately check live landing page, lab, archived JSON and excluded historical paths. Report actual run IDs and distinguish workflow success from live browser verification. Do not claim clinical accuracy or manual accessibility certification.

Reproduce: `node --test tests/*.test.mjs`; `node scripts/run-synthetic-calibration.mjs`; `node scripts/build-research-site.mjs` (empty _site directory required); install pinned Playwright and axe tools as documented and run `node scripts/check-research-ui.mjs`. No real patient data or external clinical validation. Release tag only after the checks pass.

The release workflows also rerun all 600 seeded experiments in Node.js and compare the full archived JSON structure, exact integer counts and floating-point values (absolute tolerance 1e-12 plus relative tolerance 1e-9). The build fails if reproduction fails. Browser dependencies are version-pinned at the direct dependency level, not fully lockfile-pinned.
