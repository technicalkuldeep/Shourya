# Pre-deployment checklist

- Keep the vault release switch false before production security sign-off. Use HTTPS and HSTS at the actual edge. Validate Web Crypto, secure session cookies, Google callback URLs and OTP delivery with a controlled staging account. Keep Shourya authentication secrets and recruitment passphrases independent.
- Check the current dependency audit and Auth.js advisories. The previously documented advisory is fixed in Auth.js 5.0.0-beta.32. The application guard also requires a persisted account ID and checks verified password accounts. [Auth.js advisory](https://github.com/advisories/GHSA-8fpg-xm3f-6cx3)
- Use a least-privilege MongoDB identity for the existing `shourya` database, a restricted network path and tested backups. Confirm the owner and vault indexes are installed. Restore applications and vault configurations from the same consistent backup. Inventory ambiguous legacy ownership without changing records.
- Confirm CDN, proxy and application responses for private pages, Server Actions and exports are never cached publicly. Verify the same-origin checks, CSP and framing restrictions on the actual hosting environment. Remove third-party analytics, session replay and request body logging from vault pages.
- Keep environment, owner binding, local checkpoint, fixture DB and test artifact files out of the public repository and deployment. Run a full redacted history and working-tree secret scan before publication and review screenshots, videos and fixture output. Any discovered secrets require separate authorized remediation. Production records and links do not belong in test captures.
- Require dedicated production security review before enabling encrypted credential storage. The isolated browser suite is functional regression coverage, not an independent assessment.

## Preliminary local findings

The checked local environment and owner-binding paths are ignored. No exact matching sensitive filenames were found across the recorded Git refs. A redacted pattern check covered 151 historical source candidates and 188 working-tree source files and matched no credentials of the five scanned types. That limited check does not replace the publication audit. The online runtime dependency audit reported zero known vulnerabilities for the current lockfile.
