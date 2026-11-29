# Private owner authorization

> Historical Phase 3.1 and 3.2 reference. See [Multi-user Exam Applications](MULTI_USER_APPLICATIONS.md) for current behavior.


The route requires a valid Shourya session and the persisted administrator identity recognized by the existing Google account guard. The account must also match the explicitly pinned stable MongoDB account ID and the allowed owner email. Local password identities and other administrator IDs fail the check, including independent accounts which claim the same email.

The guard is centralized in src/lib/applications/guard.ts. Page reads, mutations, the capability response and CSV exports all check this identity before querying application records. Queries include the stable owner key. Unauthorized requests receive a 404. Private routes use no-store, noindex, same-origin resource policy directives and no-referrer. No private records or counts pass through the shared learner layout.

## Local binding

A read-only lookup against the configured shourya database found exactly one trusted administrator and saved that ID to the ignored .private-applications-owner.json file. The original environment files were preserved. Development reads the local binding only when explicit enablement is absent. To resolve a new local development environment, use the binder with the existing environment file. It refuses to replace an existing binding and emits status only.

## Production configuration

Production requires the following server-only environment variables. Leave the tracker disabled until the trusted internal account ID is known from the same shourya database. Configure HTTPS, preserve the private cache headers at every intermediary and keep the existing Google and email ownership rules. Explicit enablement never derives an ID from an email at request time.

- PRIVATE_APPLICATIONS_ENABLED=true
- PRIVATE_APPLICATIONS_OWNER_EMAIL=web3kuldeep@gmail.com
- PRIVATE_APPLICATIONS_OWNER_ID=<verified stable internal account ID>
