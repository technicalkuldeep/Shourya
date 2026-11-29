# Architecture

Next.js App Router owns rendering, server actions and Auth.js route handlers. React Server Components read accounts through server-only services. Client islands handle navigation, dialogs, theme controls, form status and charts.

Google OAuth uses a verified profile and a unique Google subject identifier. An atomic upsert records the account and saves the MongoDB ID in the Auth.js JWT. Page guards load the latest account from MongoDB, and the administrator guard rechecks the configured email. Preference updates derive ownership from the session.

Mongoose reuses its connection promise across development reloads and enforces the database name `shourya`. Phase 2 stores catalogue and study records in a typed collection with stable public identifiers and explicit owner scopes. Administrator and student server actions validate writes, check references and revalidate affected routes. Dashboard aggregation reads the authenticated account's records. The development preview loads illustrative fixtures through a development-only branch. See [Data model](DATA_MODEL.md) and [Progress engine](PROGRESS_ENGINE.md).

Browser theme preference is stored by next-themes. The settings form also writes account-level theme and timezone to MongoDB.

Phase 1.2 adds an Auth.js password provider and a conditional email-code provider. Verified password accounts carry a session version checked by the server guard. Password recovery increments that version. MongoDB-backed counters enforce credential and email budgets, and one-time challenge records store keyed digests and expire by application checks plus TTL cleanup. See [Email authentication setup](EMAIL_AUTH.md) for provider configuration and identity boundaries.

## Private recruitment workspace

The public landing page renders only preparation screenshots from isolated fixtures. The protected tracker checks the trusted stable owner binding at the route and store boundaries. The shared learner shell receives only the authorized navigation boolean. Private pages and exports use no-store responses. The locker is an external password manager reference.
