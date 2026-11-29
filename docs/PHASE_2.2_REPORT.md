# Shourya Phase 2.2 implementation report

## Administration and catalogue

- **Complexity removed:** The normal workspace has Overview, Subjects & Chapters, Examinations and Shared resources. Legacy catalogue configuration lives under Advanced.
- **Chapter editor:** The compact modal exposes name, available examinations, expected AFCAT and CDS questions, and a lecture URL. Additional resources and estimate evidence are optional. Archive and restore live under Chapter actions.
- **Removed controls:** Normal chapter management no longer asks for display order, template or checklist overrides, priority, relevance scores, duration, mastery or difficulty. Existing checklist snapshots and their identifiers are retained.
- **Ordering:** dnd-kit uses an explicit grip, pointer and keyboard sensors, item elevation, displacement and a drop marker. A full-list membership check and persisted subject revision guard the write. The learner catalogue uses the same order. Filtering temporarily disables the reorder interaction.
- **Exam defaults:** AFCAT applies to all four subjects. CDS defaults to Mathematics, General Knowledge and English. Existing explicit chapter availability and archived legacy mappings are honored. OTA omits Mathematics and CDS excludes standalone Reasoning.
- **Estimates:** The two inline question inputs accept blank, zero and nonnegative decimal values. The optional evidence section identifies a linked source or administrator estimate. Shared limits prevent allocating a known overlapping topic more than once.

## Learner workflows

- **Coverage:** Fully completed applicable chapter estimates are multiplied by three for AFCAT. Invalid allocations suppress the total with correction feedback in the catalogue. CDS shows expected questions while a session-specific scoring configuration is unavailable. [Coverage engine](EXPECTED_MARKS_COVERAGE.md)
- **Official research and catalogue:** The published 2027 dates agree with the catalogue. The initializer safely appends Elementary Geometry and Environment and Ecology. Existing General Knowledge units surface coverage scope for history, geography, civics, economy and science. Monthly units and teacher titles are retained. No historical question counts were inferred. [Source review](EXAM_SYLLABUS_REFERENCES.md)
- **Photography:** The compact examination cards use documentary Tarang Shakti and Chetwode Building passing-out parade photography. Both are locally optimized WebP with published credits. [Image provenance](IMAGE_ASSETS.md)
- **Examination preference:** One account-scoped active exam and variant persist across sign-in and reload. Existing session choices and shared preparation records are retained.
- **Overview:** A compact exam strip, coverage and completion metrics, today's targets, subject comparison, target trend and heatmap surface useful preparation information together.
- **Daily Planner:** A subject segment opens one filtered chapter list in catalogue order. Activities can be added together, and grouped target rows show completion and inherited resources. All targets includes inactive-exam work.
- **My Syllabus:** The default list follows the selected exam and subject, keeps persisted ordering, distinguishes preparation states and shows configured estimates.
- **Progress:** Includes a stacked 7- or 30-day target chart, accessible daily totals, subject bars, configured coverage, unknown chapter count, account consistency, and a searchable chapter breakdown.

## Components and interaction

The [component registry](COMPONENT_REGISTRY.md) records the references from shadcn, Magic UI, Animate UI, Aceternity, Motion Primitives, Motion, React Bits, Kokonut UI, 21st.dev and Vibrant, with integration status. Runtime integrations use dnd-kit sorting and sensors, the existing Radix dialog, Motion shared layout and Magic UI-derived tickers, and customized Recharts bars, axes and tooltips. Catalogue and planner rows provide focus, hover and press feedback. Exam photography zooms inside its crop. Reduced motion removes optional image, sorting transition, checkbox, segment and chart animation. Progressive disclosure, related control placement and prompt save status support the primary tasks.

## Preservation and verification

The local pre-change source checkpoint is in .next-phase21-checkpoint/phase-2.2-checkpoint.tar. It excludes environment credentials. Browser fixtures run on freshly created loopback databases named shourya. Existing account IDs, checklist snapshots, target history, study records and shared links use their existing store. Catalogue additions are available through the existing initializer. No live catalogue initialization was run.

- [Before evidence](../visual-review/phase-2.2-before) contains the Phase 2.1 captures retained for comparison.
- [After evidence](../visual-review/phase-2.2-after) contains Phase 2.2 captures from the isolated app.
- [Motion evidence](../visual-review/phase-2.2-motion) contains live browser WebM recordings of drag, edit, switching, target creation and completion, and the Progress chart.

## Manual acceptance

1. Sign in as administrator. Open Mathematics in Subjects & Chapters and edit Mixture and Alligation. Verify exam availability, a simple lecture URL and estimate fields. Drag a row, reload and compare the learner order. Repeat using Space, arrows and Space on the grip.
2. In an isolated catalogue allocate three AFCAT questions to Percentage. Add its required activities in Daily Planner and complete them. Verify nine marks in Progress, then undo one completion and verify the decrease. Test blank, zero, a shared-topic conflict and a total above 100.
3. Switch to CDS OTA and reload. Verify English and General Knowledge, then switch back to AFCAT. Use All targets to find previously planned work.
4. Review charts with populated and empty records, verify the seven- and thirty-day totals, and review both themes with reduced motion.

## Known limits

- The application checks shared allocations for the predefined TSD and Area and Perimeter pairs. Administrators allocate other overlapping topics manually.
- The compact chapter editor offers a primary and one additional lecture URL. Older separate resource records retain their URLs and remain available through the catalogue.
- Before captures reuse the Phase 2.1 evidence at 1280 × 800 and 390 × 844. Browser video shows keyboard and pointer behavior. Touch hardware and live Google consent or Brevo delivery require account or device access.
- The production package audit found pre-existing Auth.js advisories in the pinned beta dependency. This phase preserved its authentication dependency and account ownership rules. [Auth.js advisory](https://github.com/advisories/GHSA-8fpg-xm3f-6cx3)

## Automated verification

The current source passed npm run lint, npm run typecheck, npm run test and npm run build. Vitest reported 54 passing tests in nine files.

### Visual refinement

1. Layout and simplicity established the short chapter editor, grouped targets, compact exam strip and one chapter picker. The Phase 2.1 workspace captures provided the comparison baseline.
2. Component and imagery review selected documentary covers after inspecting candidate crops. This pass added inline estimate cells, Motion metrics, chart axes and tooltips, and accessible totals.
3. Live finishing covered the two themes, responsive admin columns, browser hover motion, keyboard focus restoration and reduced motion. The first browser review exposed oversized availability checkboxes and a long single-column overview. The final captures include corrected controls and a split desktop workspace.

The final full Playwright run passed all 27 tests on isolated MongoDB, including the legacy preparation and authentication regressions. The new checks exercised persisted AFCAT and CDS OTA switching, full-list keyboard and pointer ordering, stale-order rejection, shared resources, multiple activities, account isolation, and the nine-mark increase and subsequent undo. The responsive test captured the five requested viewport sizes in light and dark themes. The motion test exercised hover, dialog focus restoration, sorting, target completion and chart controls with browser interaction and also checked reduced-motion behavior. Earlier development runs exposed selector timing and live-reload compilation errors. The 27-test result supersedes those runs.

An executable discovery command surfaced a path under ZYRO. Verification used the MongoDB executable bundled in Shourya's isolated fixture directory.
