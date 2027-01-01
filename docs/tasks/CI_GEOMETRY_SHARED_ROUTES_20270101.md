# MathExam CI — shared runtime dependencies of three geometry gates

Owner: Наталья Михайловна Алябьева; continuation of approved January 1 CI stabilization.
- Exact base `e77bae05072ad9b3c3179f611f0edb578d3504cf`, branch `ci/geometry-shared-routes-20270101`.
Review level: MEDIUM. Scope: add missing positive dependency paths to three existing workflows, no runtime, learning materials, tests, permissions, job conditions, event types or book changes. Preserve exact path order and all prior choices.

## Evidence

- tools/geometry-textbook/first-viewport.browser.cjs loads geometry-course/textbook/ and explicitly asserts that the real navigator panel is present between header and lesson application. It checks that the complete condition, SVG and painted labels fit the first viewport. The entry loads navigator-data.js and navigator-widget.js, which loads widget.css and site-return.js.
- tools/stereo-textbook/visibility.browser.cjs and browser.cjs visit actual stereo-course/textbook/ or shared consumer pages. The textbook entry directly loads reader/reader.css and navigator-data.js/navigator-widget.js. The visibility check captures the entire SVG in the screenshot viewport.
- tools/sections-harmonization.browser.cjs opens stereo-course/sections/ with navigator-data.js and navigator-widget.js. The same workflow runs tools/learning-public-return.browser.cjs against learning/index.html and public trainer task19, which also loads the navigator. Existing learning/** already includes site-return.js.
- Original paths remain; add 4 paths in Atanasyan-planimetry PR trigger, 5 paths in Atanasyan-textbook PR trigger, and 3 paths to each existing Sections from zero PR and push trigger. No new push event for the PR-only workflows.

## Acceptance

1. Parsed YAML values equal the exact remote base after removing precisely the 15 added paths. Exact changes are 3 YAMLs and this task specification.
2. Original applicable GitHub Actions workflows pass on the exact candidate. No disabled checks or forced merge.
3. Validate current remote head and main immediately before merge, respect the base drift guard. Verify exact parent, file set, blob identities, candidate tree and pages deployment. Roll back narrowly if any regressions. Do not touch or merge historic divergent product branches.
