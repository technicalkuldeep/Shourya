# Shourya Phase 2.1

## Start studying

Open `/dashboard/planner`, choose a subject, search for a chapter, and check the activities to study. **Add to today's targets** creates one target for each checked activity. Date and repeat controls are optional. The planner remembers the subject and chapter until they are changed or the page is left. Adding three activities takes six selections from an empty planner, or four with the chapter still selected. Opening a single matching resource and toggling a target each take one action. Each target has a completion checkbox, relevant links, and controls for removal or rescheduling unfinished work.

The Overview puts examination countdowns first, followed by today's completion count and percentage, pending and completed targets, subject progress and target history. Progress and Study History show rolling seven-day and 30-day completion and days with completed targets. Time reports and the timer are available from the detailed views.

My Syllabus groups the shared catalogue by subject and shows chapter counts and completion. A chapter opens to its checklist, inherited links and a preselected planner shortcut. The detailed workspace still contains notes, practice and prior activity.

## Catalogue in the configured database

**The catalogue has been populated in the configured MongoDB database named `shourya`.** The read-only preview found an empty shared catalogue. The first run inserted 2 examinations, 4 exam sessions, 2 CDS variants, 4 subjects, 81 chapters, 119 mappings, 1 default checklist and 2 shared Reasoning resources. The second run planned zero inserts. A separate read-only verification confirmed the totals below, zero archived matches, and exact matches for both supplied URLs.

| Subject | Chapters |
| --- | ---: |
| Mathematics | 23 |
| Reasoning | 36 |
| General Knowledge | 13 |
| English | 9 |

General Knowledge includes the six monthly units from August 2026 through January 2027, plus Defence Affairs and six other starter chapters. December and January have no fabricated resources. The English list is an editable AFCAT-based starter set. Mathematical topics without clear coverage remain in the shared learning catalogue. CDS excludes standalone Reasoning and its OTA option excludes Mathematics.

| Session | Exam date | Opens or notification | Applications close | Status |
| --- | --- | --- | --- | --- |
| AFCAT 01/2027 | 31 January 2027 | 12 November 2026 | 11 December 2026 | Officially announced |
| AFCAT 02/2027 | To be announced | — | — | To be announced |
| CDS I 2027 | 11 April 2027 | 2 December 2026 | 22 December 2026 | UPSC calendar |
| CDS II 2027 | 19 September 2027 | 12 May 2027 | 1 June 2027 | UPSC calendar |

The official sources confirmed the supplied dates. UPSC calendar dates remain subject to alteration. The application compares calendar dates in the account timezone. The 29 November 2026 test yields 63, 133 and 294 days respectively. The card displays **Exam day** on day zero and **Exam concluded** after a dated session. Session selections can change independently of chapter progress. [IAF notification](https://www.careerairforce.gov.in/sites/default/files/2026-11/Notification-for-AFCAT-2027.pdf) · [IAF syllabus](https://www.careerairforce.gov.in/afcat-syllabus) · [UPSC examination calendar](https://www.upsc.gov.in/examination-calendar/) · [UPSC 2027 calendar PDF](https://www.upsc.gov.in/uploads/2026/06/Calendar-Year-2027-Engl-200526.pdf) · [UPSC CDS syllabus reference](https://www.upsc.gov.in/uploads/2026/06/Notif-CDS-II-2026-Engl-200526.pdf)

The two Reasoning resources are shared at subject level. The lecture applies to the lecture activity, and the notes apply to both notes activities. Each chapter can add links or a YouTube start time. Chapter links are listed first, with distinct shared links available in the same menu.

- [Reasoning lecture](https://www.youtube.com/watch?v=1JNqca0vXNc&list=PLIj-zSSZusIlZH8xZAqWYRiFu2XPGFU8D&index=5)
- [Reasoning notes](https://drive.google.com/file/d/1IpsmMe2z5JTm3CjOUZYxW22TK4QG_GBf/view?usp=sharing)

## Progress and administration

Account-scoped objective records carry the completion attribution. Effective chapter progress combines the existing checklist snapshot and manual progress with completed targets for the same chapter and activity. Undo, removal and repeated sessions operate on individual objective records. Other legitimate completions continue to contribute, and repeated sessions cannot raise binary activity completion beyond 100%. Removed records are archived for data retention and omitted from daily totals. Existing templates and account records were preserved. Initialization wrote only to the shared catalogue.

Administration opens to the subject list. Chapter disclosures support adding, renaming, ordering, archiving and restoring chapters, adding or editing links, changing exam applicability and setting chapter priority. Learning resources supplies subject-wide links and supports multiple lecture and notes entries. Preparation preferences contains the editable default checklist, subject defaults, per-examination priorities and normalized preparation weights. Historical weightage is optional and requires an HTTPS source. Advanced catalogue editors and bulk import remain available. New chapters inherit the default checklist automatically.

The primary student navigation contains Overview, Daily Planner, My Examinations, My Syllabus, Progress and Study History. Settings and authorized Administration remain secondary. Revision Centre, Mock Tests, Current Affairs, Mistake Notebook and PYQ Weightage were Phase 2 placeholders and were removed from the normal learner navigation. The resource library, private journal, advanced checklist and timer continue to use the existing services. No Phase 3 modules were added. Authentication and account ownership still use the existing Google, password, verified email, OTP, Brevo and role controls.

## Visual review and provenance

The cards reuse the licensed Phase 1.2 Garuda VII formation and IMA Chetwode Building images. The IMA file retains its 1024-pixel native width. Chapter workspaces use the existing editorial artwork. This phase uses the existing component and CSS system with native controls. [Image provenance and licences](IMAGE_ASSETS.md)

The three visual checks compared hierarchy against the previous planner, checked Garuda and Chetwode crops and typography, then exercised responsive controls with reduced motion. The 42 Phase 2.1 screenshots cover 1280 × 800 desktop and 390 × 844 mobile in light and dark themes. The sequence includes subject, chapter and activity selection, added targets and a completed target. The visual record is a sequence of stills.

The workspace had no Git commits. The local pre-edit source checkpoint is `.next-phase21-checkpoint/source.zip` and excludes the environment file. Existing Phase 2 captures are available alongside the Phase 2.1 review. [Phase 2 captures](../visual-review/phase-2) · [Phase 2.1 review](../visual-review/phase-2.1)

## Manual acceptance

1. Open http://localhost:3000/login and sign in normally. Open **My Examinations**, select AFCAT, CDS or both, choose sessions and save. Select CDS OTA alone to verify that the planner offers General Knowledge and English.
2. Under **Daily Planner**, add the three initial activities for Reasoning → Blood Relation. Check the link addresses, complete one item, open its chapter and compare the progress. Undo completion and refresh.
3. Add several activities to Mathematics → Profit and Loss without resources. Verify that completion persists and that submitting the same selection again keeps one target per activity and date.
4. As administrator, open Mathematics → Percentage and add a YouTube link and notes link. Open or create matching learner targets and check the links. Visit **Learning resources → Reasoning** to see the two shared links.
5. Check the administrator's **Preparation preferences** and **Examinations**. Switch learner sessions and revisit the same chapter to confirm progress is retained.

## Verification and known limits

- Lint, TypeScript, all 48 Vitest tests and the production build passed. The local production smoke test returned 200 for /login, 307 for an unsigned request to /dashboard, and 404 for both development previews.
- Playwright passed 24 existing regression scenarios in the combined run. The new Phase 2.1 scenario passed in a clean isolated MongoDB rerun after its daily-total assertion was updated to account for pre-existing targets. The scenario covered catalogue initialization and idempotence, exam and OTA selection, multiactivity targets, duplicate prevention, shared links, completion and undo, resource edits, preferences, persistence and account isolation.
- The planner can change the activity or date of an unfinished target. Undo a completed target before editing it.
- Existing account checklist snapshots retain their versions when administrator defaults change. Optional chapter priorities describe preparation preferences. They do not forecast readiness or actual question distribution.
- Due dates are administrator-maintained after initialization. The application does not poll official schedules.
- Live Google consent, the user's mailbox delivery and Google Drive access depend on the actual account and existing permissions.



