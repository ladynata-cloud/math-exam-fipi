# Public descriptions and distinct search titles

## Identity and evidence

- Owner request and START on 2027-01-01. Base main at 83900fb2a19f97d1666976603b907612cf3a2bed.
- Branch seo/descriptions-20270101. Review level HIGH for the number of public URLs and protected book and navigator sources.
- Related policy [SEO](../SEO.md). No architectural change. No dependency on a proposed ADR.
- Reconciled project status against the deployed main tree. All 831 sitemap responses matched that tree, had HTTP 200, allowed indexing and a self-canonical, and were reachable by ordinary links. The same 374 URLs as in the initial audit still lacked descriptions. Two pairs shared both a title and a primary heading.

## Intended change

Give a learner a useful summary of what each page lets them do and distinguish the two vector trainers and two triangle lessons. Generate the descriptions from the maintained sources where applicable. Preserve every address, canonical, directive, internal link, activity, solution, grade, style and script.

The exact URL inventory is the HTML delta from the reviewed base. It comprises 84 Merzlyak and 78 Pogorelov atlas pages, 53 Atanasyan atlas entries, 70 Atanasyan trainers, one stereometry landing page, 57 standalone trainers, 27 profile exam pages and four exam lab pages. Change title and H1 only on these four existing pages.

- /ege-profil/trainers/vectors-t2.html
- /trainers/ege-profile-vectors-trainer.html
- /geometry-pogorelov/atlas/pogorelov-base-7-9.html
- /geometry-pogorelov/atlas/pogorelov-base-7-20.html

The pre-change Google reports for 3–16 and 17–30 December 2026 did not surface those four exact URLs. This cannot establish zero demand. Preserve the exam number and mathematical topics. Keep private analytics separate from published files. Compare the same paths and query groups again 2–4 weeks after deployment using equal periods and allowing for data lag.

## Boundaries and acceptance

- One static nonempty description and one distinct title per sitemap URL. All 374 additions distinct, including against previously described pages. No changes to previously described lessons.
- Compare the exact HTML delta, rebuild lesson sources, rebind only affected navigator rows to the reviewed source commit and preserve earlier hashes. Check affected living downloads and retain historical editions and their original integrity checks. Metadata-only exceptions must match exact source bytes and exact historical bytes.
- Check the two title pairs at narrow and desktop widths. Run sitemap and discovery, canonical, catalog, browser, navigator, relevant geometry, trainer and historical integrity gates, diff checks and CI. After deployment, check the published URLs and metadata.
- No change to navigation, URLs, certificates, robots, lesson interactions, translations, hints, learning design, or analytics. No new training activity or sequence, so no instructional redesign consultation or new learning assessment. Prior general advice is not a review of this patch.
- Gate goal is SEO_DESCRIPTIONS_VERIFIED. Record exact commits, PR, results, exceptions, base drift and live evidence in the PR handoff.

## Authorization and rollback

The owner authorized the task, branch, commits, push and draft PR. Controlled squash and deployment after applicable checks follow the [standing publication policy](../OWNER_RELEASE_AUTHORIZATION.md). Recheck the authoritative base and head immediately before merge. Revalidate the composed tree on any drift. No external reviewer is required. If a regression is found, revert the complete change including bindings and generated artifacts via a new reviewed commit and verify the restored pages.
