# Credential vault security

Phase 3.3 provides a separate browser-encrypted recruitment vault per authenticated account. Development and isolated browser fixtures can use it. Production requires the server-only `SHOURYA_APPLICATION_VAULT_ENABLED=true` release switch after security sign-off. Application metadata works independently of that switch.

## Cryptography and storage

- Web Crypto derives a nonextractable AES-256 key from a separate passphrase using PBKDF2-HMAC-SHA-256, 600,000 iterations, and a random 32-byte vault salt. The client requires at least 16 characters and confirmation at setup. Use a long, unique passphrase. The app never submits the passphrase or derived key.
- AES-GCM uses a fresh random 12-byte IV and 128-bit authentication tag for each encryption, including the verifier and every edit. Authenticated additional data binds the envelope to its format version, purpose, stable account ID and application ID. Moving or changing the encrypted payload causes decryption to fail.
- `application_vaults` contains one versioned configuration per owner, with a salt and an encrypted verifier. `private_exam_applications` stores an optional top-level encrypted envelope beside each record's metadata. A single owner-scoped record update handles credential changes. Removing the envelope leaves metadata intact. Permanent application deletion removes both atomically. Archive retains both.
- Metadata projections and exports omit the envelope. Dedicated server actions check the current verified account ID, validate the envelope shape, and constrain each database operation to that owner. Next.js same-origin server action protections and the application's private no-store policy also apply.

## Unlock lifecycle

The passphrase is required to unlock. Keys are held in memory within the open credential view. Passwords are masked on unlock and re-mask after 20 seconds when shown. The view drops references to unlocked keys and plaintext after five minutes of inactivity, on explicit lock, on hiding or leaving the page, and on unmount or account scope change. While unlocked it revalidates the account every 30 seconds. A failed validation locks the view. Clipboard copy is explicit. Operating-system and clipboard-manager history can retain copied values.

There is no recovery key, master password or authentication bypass. Resetting the Shourya account password does not restore a lost vault passphrase. The user can continue to manage application metadata without vault access. Ordinary application metadata, including Drive links, can be inspected by infrastructure operators with database privileges.

## Threat model and release gate

Browser encryption protects normal transport and persisted credentials against plaintext disclosure. It cannot protect an unlocked vault from a malicious deployment, compromised extension, browser compromise or script execution on the application origin. A database attacker may attempt offline guessing of weak passphrases. This is not an independently audited password manager. Staging must verify HTTPS, origin controls, Content Security Policy, no-cache behavior and the absence of analytics, session replay and request body logging on these routes before setting the production switch. Existing Next.js bootstrap currently uses inline scripts under the page CSP. Review the production CSP and plan nonce-based script restrictions before activation.

References: [OWASP Cryptographic Storage](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html), [OWASP Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [Web Crypto deriveKey](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey), [AES-GCM parameters](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams).
