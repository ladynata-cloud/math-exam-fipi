# Family-facing previews for shared MathExam links

## Scope and evidence

The owner requested continued implementation of improvements to the response to advertisements and shared links on 2026-12-04. The approved scope covers `/lessons/`, `/topics/sechenie-kuba/`, their two preview images and a regression in the existing public SEO gate. Base `main` was `5b655c9108c6cd09233aadfad1b336b517c5bf44`. The task branch is `work/family-links-preview`. Review level is `MEDIUM` for public graphics and mathematical accuracy.

The lessons page previously pointed sharing clients to a square WebP portrait and requested a small summary card. The cube page used its tall printable poster for sharing. Both have a share-specific landscape image and an equivalent Open Graph and Twitter description. The portrait comes from the teacher’s existing public lessons page. The three marked points on the cube correspond to the same midpoints as its learner-facing diagram. Both cards keep the main question or offer and illustration within a centered square crop. Activities, SEO titles, public URLs, printable materials and contact controls retain their existing behavior.

## Acceptance and release

- Inspect both 1200 × 630 images at reduced size and with a centered square crop. Verify M, N and P against the article without revealing a solution.
- Validate actual image bytes and dimensions, social field consistency, accessible image descriptions, HTTPS canonical and crawlable static HTML. Compare learner-facing bodies against base.
- Run the focused regression, `git diff --check` and applicable repository CI. Record the results against the PR head, then verify both HTML files and images at the public origin after Pages completes.
- Roll back by reverting this PR. Social applications may cache previously fetched metadata and images. The change itself does not measure message delivery or click-through.

The owner’s standing release policy covers branch, commit, push, draft PR, controlled squash merge after checks, deployment and live verification. Trainer consultation is inapplicable because the learning activity and sequence stay unchanged. Independent internal review covers crop legibility, mathematics, metadata and scope before release. No external reviewer is required. The PR records the exact head, check results, merge and deployment evidence.
