# Shourya Phase 1.2

## Authentication and design

Three browser-rendered concepts compared a cinematic split with form-first reading order, an inset editorial spread, and a centered panel over immersive photography. Concept A was selected for its unobstructed form, compact mobile ordering, and ability to keep the aircraft legible. Concept B was closest to Phase 1.1 and kept more framing. Concept C made the image dramatic but obscured its central subject and required a heavier contrast layer.

The final layout keeps username/email and password in the primary form, with Google adjacent and email code available only when email delivery is configured. Registration, email verification, code sign-in, password recovery and password reset each have a focused state in the same shell. Password fields support visibility, autofill and paste. Minimum-length feedback measures the requirement without claiming to estimate password strength. A single accessible native input provides six visual OTP slots with paste normalization and mobile autofill.

The [component registry](COMPONENT_REGISTRY.md) documents 12 accessible authentication or motion references and an additional blocked reference. `input-otp` is the new MIT UI primitive. `@node-rs/argon2` is the server-side hashing dependency. The design uses a short photo settle, stepped form entry, visible field focus and immediate pending feedback, with reduced-motion support. Grouped controls, stable labels, short subordinate flows, and explicit disabled and success states put the most frequent actions first.

## Account and delivery status

- Google is still an independent Auth.js provider. The live handoff, localhost callback and S256 PKCE passed. Completion through genuine Google consent remains a manual check.
- Password accounts use the existing stable MongoDB ObjectId, Argon2id hashes, additive normalized-email and username indexes, and email verification before account creation. Existing Google account records and their subject index are retained. Google ownership conflicts fail without linking records. The administrator guard explicitly excludes password accounts and reserved local IDs.
- Email challenges preserve only keyed digests. Expiry and single-use consumption are enforced in MongoDB updates. Login codes are limited to five minutes and five verification attempts. Resends use a real one-minute cooldown. Request counters are persisted by recipient, trusted IP when configured, and app-wide send budget.
- Password resets use 32-byte random tokens, a 20-minute window, and a session-version increment. Old credential JWTs are rejected after a successful reset.
- Brevo is unconfigured locally. The app disables new registration submissions, email sign-in, and password recovery until it has a verified sender, API key and separate OTP secret. Google and credential sign-in for previously verified accounts remain available. No live emails were delivered.

[Email configuration and operational details](EMAIL_AUTH.md)

## Photography and visual review

The login hero uses a 5036 × 3391 original air-to-air image of a French Dassault Rafale, prepared as a 2880-pixel responsive source. AFCAT uses a validated 2048 × 1526 Garuda VII source and CDS uses the correctly identified Chetwode Building at the Indian Military Academy, Dehradun. Its licensed 1024 × 768 original was retained at native resolution. The exam component has an entry field for future images. [Image audit and attribution](IMAGE_ASSETS.md)

- The first implemented review showed large typography crossing the Rafale cockpit. The caption moved lower and became smaller, with a one-line phone treatment.
- The second review exposed an undersized candidate image and tight framing in tablet portrait. Tablet now uses a wide photograph below the form. Desktop image sizing accounts for its cover crop, and the one-time-code input now has a clearer segmented focus treatment.
- Captures include desktop, tablet and phone sign-in, registration, verification, code request, password recovery and reset in both themes, with updated dashboard and exam details. The existing workspace regression suite also covers 1920px and 1280px widths. The motion GIF uses actual Chromium frames to show navigation and password visibility.

[Before](../visual-review/phase-1.2-before) · [Three concepts](../visual-review/phase-1.2-concepts) · [After](../visual-review/phase-1.2-after) · [Motion](../visual-review/phase-1.2-motion/auth-transitions.gif)

A local source checkpoint is stored at `.next/phase-1.2-checkpoint.zip`. Git metadata was read-only and the workspace had no baseline commit. The original `.env` and independently generated OTP secret file are ignored and untracked.

## Verification

| Check | Result |
| --- | --- |
| Lint, TypeScript and production build | Passed |
| Vitest | 33 passed, 0 failed |
| Playwright | 23 passed, 0 failed |
| Read-only Atlas ping | Passed with database name `shourya` |
| Production route smoke test | Both preview routes returned 404. The unconfigured email provider was absent. |

Credential, email and concurrency scenarios used isolated mocks, with real Argon2id hashing. A live OTP, signup, password reset, and account index initialization against Atlas were outside these tests. No test accounts were written to the user's database.

## Manual acceptance

Configure Brevo as described in [Email authentication setup](EMAIL_AUTH.md). Then use a dedicated test inbox to verify registration, username and email password login, OTP sign-in, password reset and invalidation of an older browser session. Complete legitimate Google consent separately to verify the existing account and administrator access. Actual per-IP enforcement requires a configured, trusted edge header. In its absence, the shared fallback bucket applies. Account linking is intentionally unavailable until proof of control and reauthentication can be implemented together. The work is local and contains no Phase 2 functionality.
