# Geometry browser checks after shared navigation edits

Owner: Наталья Михайловна Алябьева. January 1 CI repair, MEDIUM.
Branch: `ci/geometry-navigation-20270101`. Base: `ed3554016da69c3ad788622b446dc80db3559374`.
Release under the [standing owner policy](../OWNER_RELEASE_AUTHORIZATION.md) after exact candidate verification.

## Reproduction

Three original jobs on #1435 failed mobile initial viewport assertions.
[Reading](https://github.com/ladynata-cloud/math-exam-fipi/actions/runs/53073701720) reported a model bottom of 900.34 px for 412б on a 900 px screen.
[Inscribed solids](https://github.com/ladynata-cloud/math-exam-fipi/actions/runs/53073701637) measured 923.25 px for 428а.
[Grade 7](https://github.com/ladynata-cloud/math-exam-fipi/actions/runs/53073701726) reported a drawing outside 320 by 900.
The current sources include layout fixes from #1432. Changes to the shared masthead or navigator alone still miss these gates.

## Scope and acceptance

Add exact existing resources to both original path lists in three workflows.
At 320 by 900 the two textbook cards and written control page loaded navigator-data.js, navigator-widget.js, widget.css and site-return.js.
The textbook loaded reader.css and the control loaded home-link.js and geometry.js.
In Chromium 152 replacing only the current widget with the older version in memory moved the two model bottoms down 27.30 and 25.67 px.
Replacing just the control stylesheet with its predecessor moved the drawing down 31 px. The existing test limits remain unchanged.

Compare parsed YAML before and after. Preserve all original paths in order, jobs, steps, permissions, assertions, time limits and conditions.
Verify the original three browser gates on GitHub and check the exact remote base, candidate and tree before release. Confirm post-merge deployment and live pages.
No product edits, changes to old branches or external audit. Rollback by reverting only this patch.
