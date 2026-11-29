# Multi-user Exam Applications

Every authenticated Shourya account can open **Exam Applications** and starts with an empty tracker unless it already owns records. The database continues to use the `shourya.private_exam_applications` collection. The `owner` string is the persisted account's stable MongoDB ID. It is determined through the authenticated account guard on every read and write. Administrator status and email matches confer no access to another account. Search, filters and stats operate on the current account's list.

## Ownership transition

Phase 3.1 wrote the original owner's stable ID to each record. Phase 3.3 retains the collection and ownership keys in place. There is no bulk update, reassignment, backfill or production data mutation. This transition is idempotent and leaves old fees, scores, questions attempted, document URLs and hidden fields intact. A record without a matching owner remains inaccessible. Resolve any such exceptions by an audited, read-only lookup and independently verify the intended stable account before considering a repair. Never infer ownership from a submitted email address.

The owner/ID unique index scopes mutations. The owner/archival/application-date index supports private lists. The application lifecycle and preparation catalogue remain independent.

## Workflow

- **New application** requires an examination name and category. Role, eligibility, syllabus, exact date, Defence SSB month, portal and one Google Drive link are optional. Application date defaults to the account's local day. The lifecycle is Live and the exam and result are Pending by default.
- The **Full Details** dialog shows a read-only account-scoped record. **Edit Details** opens the metadata form. Save and Cancel return to the details view for an existing record.
- **Completed** makes the optional marks section available. Total marks and marks attempted must be nonnegative. Score can be negative. When a total is provided, attempted marks and score cannot exceed it. Legacy attempted question counts remain separate and are never reinterpreted as marks. Not Applicable hides the entry controls and retains any stored performance data.
- The result selector stores Pending, Qualified, Not Qualified, Shortlisted, Selected, Not Selected or Other. Other supports a description. Older classifications, tentative dates and notes remain readable.
- Credentials can be added from Full Details or by selecting **Open credentials after saving** in the form. The metadata save completes independently.
- CSV uses the account scope and omits credentials, vault records, supporting document URLs and internal IDs. Spreadsheet formula-like text is prefixed before CSV escaping.
