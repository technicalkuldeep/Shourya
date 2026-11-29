# Private application tracker

> Historical Phase 3.1 and 3.2 reference. See [Multi-user Exam Applications](MULTI_USER_APPLICATIONS.md) for current behavior.


Open **Exam Applications** under **Private** when signed in as the bound owner. The workspace starts empty. A new entry needs an examination name, job role and category. Live, Pending and Awaiting Result are the defaults. Application date defaults to the account’s current local day.

The editing dialog groups examination dates, eligibility, syllabus, portal, performance and supporting information. Exact dates and tentative months have separate inputs. Government Job records drop SSB data at the server boundary. Defence records may leave the SSB month blank. Optional fees support zero and two decimal places. Optional marks can be decimal or negative and cannot exceed the entered maximum.

Search covers names and roles. Filters cover category, lifecycle, exam status, result and date months. Use Upcoming for live exams with a future exact date or current/future tentative month and an outstanding exam status. Column controls expose wider details when needed. Active rows can be archived. Restore or explicitly confirm permanent deletion from the archive. Table serial numbers follow the current ordering and database IDs are stable.

Use Open portal to visit a recruitment site. HTTP links require confirmation. Use Open documents to view the saved Google Drive folder or document. Access follows Drive sharing permissions. The tracker stores the URL and does not request its contents. CSV exports omit portal references, document links, notes, credential fields and internal IDs. Leading formula characters are neutralized in text fields.

## Simplified editor

The editor requires an examination name and category. Job role is optional. New records default to the account’s local date, Live and Pending. The expected examination date uses a calendar input. An existing tentative month is retained when the date is left blank. The SSB month is shown only for Defence. Only visible fields are updated when editing, so legacy source links, scores and attempts remain available to the table and eligible exports. The Final result field accepts a short description. Other descriptions appear under the Other result filter.

Recruitment credentials remain in the external password manager. Shourya has no encrypted internal vault in this checkout, and saving an application requires no credentials.
