# Shourya Phase 3.4 report

## Exam Applications

The application table uses the workspace’s natural vertical scrolling. Wide column sets can still scroll horizontally. The default table retains its sticky header when it fits. Add, Edit and Full Details use the existing modal with one scrollable body, fixed actions and background scroll locking.

New records reserve a monotonic position using an atomic counter for their authenticated owner. Older records without a position use creation time and stable ID as tie-breakers. Select **Order added** in Filters to restore the default after choosing another sort. Stars are persisted independently of order. The Starred view excludes archived records. Archive and Restore change visibility and retain the original order, star, fields and encrypted envelope. Serial numbers reflect the visible filtered list.

### Original owner reconciliation

The read-only dry run verified the previously pinned stable owner ID against the trusted Google administrator record in the configured `shourya` database. It found 13 existing applications. The requested 14 names resolved to 13 matches. The single standalone **SSC** reference had no separate match. Four explicit variants matched **SSC IT** to **SSC [SSC(IT)]**, **DSSSB** to **D.S.S.S.B**, **CCRUM** to **CCRUM Delhi**, and **Delhi ITMPCG** to **ITMPCG**.

The following order was applied transactionally and verified by a separate read-back. The corrected order matched the existing creation sequence, and the transaction made it explicit and durable. All 13 records were preserved. The application update touched only the ordering field. No other owner was targeted.

1. AFCAT II 2026
2. CDS II
3. SSC [SSC(IT)]
4. SSC [Multiple Role]
5. D.S.S.S.B
6. NBEMS
7. CCRUM Delhi
8. ITMPCG
9. SSC CHSL
10. DU
11. TGC 145
12. Railway
13. AFCAT I 2027

The private pre-change snapshot used for compare-before-write is ignored by Git. It contains internal identifiers and application metadata needed to detect changes and contains no credential or document-link fields.

## Preparation and presentation

Overview and Daily Planner share a fixed-width completion control with a stable checkbox and label position, and completed rows get a restrained surface change. The exam hierarchy and planning workflow remain in place.

The verified owner now has an account-only preparation start date of **30 November 2026, Asia/Kolkata**. Current streaks, recent target summaries, calendar summaries and time-series analytics use the account-specific boundary. Earlier history remains accessible from Study History and Mock Tests. The planner labels earlier days. Existing chapter completion and Estimated Marks Covered remain cumulative. Application data, vaults, question estimates, syllabus and resources were not reset.

Decorative on-image credits were relocated from the normal landing and sign-in scenes. Photo Credits and the repository asset provenance carry documentary attribution and generated artwork identification. The approved artwork, flight choreography and page composition were retained.

## Account and security

Existing email and OTP registration keeps case-normalized usernames, database uniqueness and Argon2 password hashing. Google sign-in remains immediate. Account & Security shows the username, email and Google connection status. First enrollment requires a verified Google callback within five minutes for the same stable account. Enrollment checks independent email conflicts and username uniqueness. Password changes require the current password, use the existing Argon2 primitives and invalidate previous sessions through the account version. The user signs in again after saving a password. Existing email-code and recovery eligibility is retained. Password enrollment reuses the original user ID, preserving applications, preparation, administrator status and vault ownership.

## Manual acceptance

1. Open a long application list. Scroll to its last row, star a record, filter Starred, archive it, and restore it. Check the default order and visible serial numbers.
2. On desktop and mobile, open Add, Edit and Full Details. Scroll the body and confirm the action footer stays visible and the workspace stays stationary.
3. In Overview and Daily Planner, complete and undo targets and compare checkbox positions.
4. In Account Settings, complete the Google verification flow on a controlled account and enroll a username and password. Sign in using each identifier and confirm the same workspace. Change the password and verify the previous password fails.
5. Open Study History and use All history to inspect records earlier than the preparation start date.

## Release limits

No deployment, push, secret rotation or history rewrite was performed. The recruitment vault production gate from Phase 3.3 remains in place. Public rollout still requires production OAuth and email checks, hosting HTTPS and private cache verification, a dedicated security review, and a redacted repository publication audit.

## Preliminary release check

The online production dependency audit reported zero known advisories for the current lockfile. Auth.js remains at the previously patched 5.0.0-beta.32. Environment files, the trusted binding, test output and the private reconciliation snapshot are ignored. The exact environment and binding filenames were absent from recorded Git history, and the tracked-source spot check returned no matches for the scanned key formats. This is a limited check. The owner-specific ordering in this local report should be reviewed before publishing repository documentation.

The owner reconciliation was the only live data update. Browser and unit verification used isolated accounts and fictional credentials. Google credential enrollment was exercised with a signed isolated recent-proof fixture. Live Google consent, actual Brevo OTP delivery and the production hosting controls remain final release checks.

## Visual evidence

The [Phase 3.4 review folder](../visual-review/phase-3.4/) contains isolated fictional records. It includes earlier baseline captures, desktop and mobile table views, Overview and Daily Planner immediately before and after completion, and the dark mobile planner. The [target workflow recording](../visual-review/phase-3.4/target-completion.webm) shows the actual Overview and Planner actions. The browser tests compared the active and neighboring checkbox coordinates after the server acknowledged each completion and undo.

## Final verification

Lint, typecheck, and the production build passed. Vitest passed all 68 tests across 13 files. The final complete Edge Playwright run passed all 36 cases against a fresh isolated MongoDB fixture. The first full run caught horizontal spill at 768 px and a transient keyboard-order assertion. The worksheet now constrains its grid, and the unchanged administrator workflow is verified after its save acknowledgement and reload. Four focused rechecks passed before the complete passing rerun. Automated verification covered stable concurrent insertion, starring, archive and restore, visible serial numbering, account isolation, modal scroll behavior, checkbox coordinate stability, historical period boundaries, username races, Google-proof enrollment, both password login identifiers, password rotation and stale-session rejection.
