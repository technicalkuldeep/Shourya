# Shourya Phase 3.3 implementation report

## Applications

- Exam Applications is available in every authenticated learner's sidebar. The server derives ownership from the verified account's persisted stable identifier. Matching email addresses and administrator privileges confer no access to anyone else's tracker.
- Phase 3.1 already wrote the stable owner ID on each application. Phase 3.3 reuses the same owner keys and MongoDB collection. No production data was copied, reassigned or modified. Isolated fixtures verify that a previous owner can retain existing scores, question attempts and document links. New accounts start empty.
- The compact default table shows the serial number, examination, role, category, expected date, lifecycle, examination status and Full Details. Search, sorting, filters, archive and export are retained. Full Details opens read-only. Edit Details opens the separate editor, and Save returns to the updated detail view.
- All requested metadata fields are present. Only examination name and category are required. Completed exposes optional total marks, attempted marks and score. Not Applicable hides the marks inputs. Legacy question counts and marks remain intact. The final result selector supports an Other description. Application and preparation data remain separate.
- The approved landing page, aircraft assets, flight sequence and preparation dashboard source were left in place.

## Credential vault

The vault works in local development and the isolated test environment. It supports storing and retrieving a recruitment login ID and password. Every account uses an independent browser-derived key. The browser encrypts with authenticated, versioned AES-GCM before any request. Private server actions use the authenticated ID on every operation. Application list projections and CSV exports omit the encrypted payload as well as plaintext credentials. Vault tables and application collections share the existing Shourya database.

Users can open credentials after saving metadata, or from Full Details. The vault uses a separate passphrase, masks passwords by default, and provides deliberate visibility and copy controls. It relocks after inactivity, when the page is hidden or left, and on failed session revalidation. Permanent application deletion atomically removes any associated encrypted payload. Production use remains gated by explicit server-side activation and security sign-off.

See [multi-user ownership and workflows](MULTI_USER_APPLICATIONS.md), [vault controls and limits](CREDENTIAL_VAULT_SECURITY.md) and the [pre-deployment checklist](PRE_DEPLOYMENT_CHECKLIST.md).

## Release and evidence

No deployment or remote push was performed. Production readiness still requires dedicated security review and staging verification of TLS, private caching, CSP, origin handling, backup recovery and production auth. A production dependency audit returned zero known vulnerabilities. The pinned Auth.js 5.0.0-beta.32 includes the fix for the previously documented issue. A package advisory scan is not an independent security audit.

[Visual evidence](../visual-review/phase-3.3/) contains isolated records only. [Application workflow recording](../visual-review/phase-3.3/application-workflow.webm) shows the owner fixture, editing and lifecycle. The vault evidence includes locked and unlocked masked states. No real recruitment credentials or document URLs were used.

## Verification results

- `npm run lint`, `npm run typecheck` and `npm run build` passed. Vitest passed 65 tests across 12 files.
- The final complete Playwright run passed all 33 tests in Edge on a dedicated loopback MongoDB fixture. Its results are under `test-results/phase33-final-clean/`. Earlier runs exposed a fixture MongoDB out-of-memory exit and an unexpected Windows test worker exit. The fixture cache was capped and verified stale local fixture servers were stopped before the clean full run.
- The browser tests verified new-account emptiness, retention of a preexisting owner's legacy values, the read-only and edit flow, optional marks, conditional SSB fields, safe CSV, isolation from preparation, and denial of cross-account access including another administrator and a separate matching-email account.
- Vault verification covered independent salts, key and nonce separation, browser-side encryption, ciphertext persistence, rejection of incorrect passphrases and tampered ciphertext, reveal and automatic re-mask, clipboard copy, credential updates, inactivity and account-change locking, sign-out, application deletion and cross-account replay denial. Fictional login IDs, passwords and passphrases were absent from recorded mutation bodies, database records, CSV, browser console and captured fixture server logs.
- Browser visual review covered the sidebar, new-account empty state, populated table, Defence and Government Job forms, read-only and edit dialogs, locked and unlocked masked vault, and compact mobile layouts. Checks covered both themes and representative widths from 390 to 1920 pixels. Seven source files for the approved landing were compared byte-for-byte against the phase checkpoint.
- No production account or real credential was used for acceptance. The owner compatibility check used an isolated fixture with the same stable-ID ownership structure. Production rollout, proxy and browser security behavior, and a full publication audit remain release gates.
