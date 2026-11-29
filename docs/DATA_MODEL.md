# Preparation data model

The existing `users` collection and Auth.js identity remain the ownership authority. Phase 2 adds `preparations` to the explicitly selected `shourya` database. There is no account migration or catalogue seed.

| Record kind | Identity and references |
| --- | --- |
| Exam and variant | Variant references a parent exam. Subject IDs encode paper requirements where supplied. |
| Subject, category, chapter and subtopic | Categories link to a subject, chapters to a subject and optional category, and subtopics to a chapter. A chapter can override its subject template or artwork. |
| Mapping | One record per exam, optional variant and chapter. Stores depth, relevance, subtopic IDs, priority, weightage and reference. |
| Template, illustration, provider and shared resource | Templates store ordered activities and revisions. Illustrations store built-in keys or licensed links. Shared resources link to a chapter and optionally a provider or subtopic. |
| Profile and progress | One profile per account. One progress record per account and chapter. Progress stores a snapshot and version, values, percentage and completion timestamp. |
| Resource and completion | Personal resources have an account owner. Completion is independent of resource ownership and keyed per account by the resource ID. |
| Objective, session and practice | Account-owned date records can link to the catalogue. The timer uses the same session record from start to finish. |
| Note, journal and event | One private note per chapter and one journal entry per local day. Events identify the record, transition and revision and retain a display label. |

Each record has an immutable public ID, kind and owner. Catalogue authority uses the reserved `catalogue` scope. Student writes derive the MongoDB account ID from the authenticated session. Zod and active reference checks run before persistence. Catalogue rows are archived in place. Renaming or archiving leaves private references intact. Hard deletion has no application action.

Unique indexes cover public IDs and `owner / kind / scope / key`. For catalogue names the key is normalized within its scope. For mappings it is the chapter ID within an exam and variant scope. A partial unique index on `owner / slot` allows one running or paused timer. Compound indexes cover visibility and ordering, chapter history, and owner/date analytics. Records carry MongoDB creation and update timestamps and a revision counter. Date keys represent workspace calendar days.

## Phase 3.1 recruitment records

The private_exam_applications collection is independent of preparations. Each record has an immutable owner ID and UUID, structured application fields, an archive flag, revision and timestamps. A unique compound owner/ID index provides idempotent creation. The owner/archive/application date index supports ordered private lists. There is no credentials collection while storage is disabled.

## Phase 3.3

The recruitment tool is available to all authenticated accounts and stays independent from preparation. The private application collection retains each record's stable `owner` ID. A small per-account vault collection stores versioned derivation parameters and an encrypted verifier. An encrypted credential envelope is optional on the application record and excluded from the ordinary metadata projection. See [account ownership](MULTI_USER_APPLICATIONS.md) and [credential vault security](CREDENTIAL_VAULT_SECURITY.md).
