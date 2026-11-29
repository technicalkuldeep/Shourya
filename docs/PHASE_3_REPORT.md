# Shourya Phase 3 implementation report

## Public page and Overview

Phase 2.2 used repeated large surfaces and let a long target list push analytics out of the first screen. The former public route redirected to authentication. Phase 3 introduces an aviation-led public page, a compact navigation band, an illustrative view of the real Overview component, an asymmetric feature section, a short preparation routine and a closing call to action.

The two browser concepts tested an editorial exam band against a task-first three-column arrangement. The final gives the active exam three quarters of the exam band and places the grouped target agenda beside compact coverage, streak, subject and seven-day target metrics. A single **Plan today’s study** link opens the existing planner. Selecting CDS swaps the main image and study scope without duplicating learner records. [Research and design decision](PHASE_3_VISUAL_DIRECTION.md)

The Rafale photograph uses a new landing composition and a separate inline crop on Overview. CDS uses the existing documentary Chetwode Building image. The published source, institutional identification and rights are recorded in [Image assets](IMAGE_ASSETS.md).

## Private performance tools

- **Mock Tests** records external results with provider, exam, variant, type and catalogue references. It preserves signed scores and optional counts, supports optional subject or chapter score details, and offers trends, filters, editing and confirmed removal. [Mock test tracker](MOCK_TEST_TRACKER.md)
- **Study History** presents a calendar with planned-date completion, late completions, chapter and subject details, daily mock results and monthly summaries. [Calendar aggregation](HISTORICAL_CALENDAR.md)
- **Progress** retains Expected Marks Covered and provides deeper target, chapter event, recorded activity and mock trends. Activity summaries use effective checklist values and expose applicability and unfinished work. [Activity analytics](ACTIVITY_ANALYTICS.md)

## Design and interaction

The source review covered more than 30 candidates. The application directly uses the existing Motion and Recharts packages. It reuses the Magic UI-derived ticker and the Radix dialog adaptation. The review distinguishes references from imported code and lists exact upstream paths and licences. [Component registry](COMPONENT_REGISTRY.md)

The first visual pass chose the editorial composition after comparing the browser concepts. The image and component pass widened the landing headline, retained the Chetwode crop, and used chart-specific typography and labelled empty states. The finishing pass addressed compact mobile navigation, CTA and link response, finite image zoom, keyboard-operable dates and result details, reduced-motion preference and responsive layouts.

## Preservation and security

The Phase 2.2 source checkpoint is .next-phase21-checkpoint/phase-3-checkpoint.tar. The existing password, Google and OTP flows, administrator guard, database configuration and collection structure remain in use. Mock records are an additive private preparation kind. No application migration rewrites expected marks, catalogue entries or existing preparation. Verification writes target the isolated loopback shourya database. The application resolves the bundled MongoDB executable explicitly under this workspace.

Auth.js was updated from 5.0.0-beta.30 to 5.0.0-beta.32. The online npm production audit reported zero known vulnerabilities after the update. [Auth.js advisory](https://github.com/advisories/GHSA-8fpg-xm3f-6cx3)

## Visual evidence

- [Before](../visual-review/phase-3-before) contains the relevant Phase 2.2 reference captures.
- [Concepts](../visual-review/phase-3-concepts) contains the editorial and productivity concepts in both themes.
- [After](../visual-review/phase-3-after) contains browser captures of the public and protected workspaces.
- [Motion](../visual-review/phase-3-motion) contains browser workflow video.

## Limitations

Historical activity trends depend on actual recorded completion dates. Per-activity timestamps are unavailable for historical manual checklist changes. Historical chapter trends use stored checklist events. Estimated marks charts use present allocations and do not present retrospective scores. Mock results preserve the external scoring model and leave unknown scores blank. Production Google consent and Brevo delivery require real account access.

## Manual acceptance

1. Open / without signing in. Follow the product and routine links. Check that sign-in and registration use the existing login flow.
2. Sign in and switch to CDS from My Examinations. Refresh Overview, confirm the main image and applicable subjects, and return to AFCAT.
3. Record a mock test. Choose a subject and chapter, enter a signed score, and open the result to edit or remove it. Verify the result on the calendar.
4. Open Progress, select Activity breakdown and trends, and compare examination, subject, and date filters.
5. Repeat the main interactions by keyboard, at phone width, and with reduced motion enabled.

The mock workspace review identified that an omitted optional count could round-trip through MongoDB as null and appear as 0% accuracy. The storage path now omits unavailable fields, and calculations recognize legacy nulls as unavailable. The updated browser capture shows an em dash and zero tests with supplied counts.

## Automated and browser verification

Lint, TypeScript, the production build and all 58 Vitest tests passed. The full 29-test Playwright run completed with 24 passes and five failures. The failures occurred during legacy timeouts, a login alert selector collision, and a Phase 3 fixture that inherited the preceding failed test's active exam. Scoped reruns passed all five originally failing scenarios across separate isolated runs, including the legacy catalogue workflow, examination and target workflow, protected visual matrix, sanitized sign-in feedback, and the expanded Mock Tests, calendar and analytics workflow. The public landing and concept scenario also passed its targeted rerun. This yields 29 distinct passing scenarios across runs.

The Phase 3 evidence contains 34 before captures, four concept captures, 83 after captures and one browser workflow video. Both themes and all five requested viewport sizes were exercised. The video includes landing navigation, exam selection, mock entry and editing, target completion, calendar selection and chart metric selection. All browser tests used Shourya's bundled isolated MongoDB fixture.

