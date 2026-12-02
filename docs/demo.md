# Prototype walkthrough

Use a local or controlled Cloudflare Worker deployment connected to the intended Supabase project. Populate the workspace by importing the approved tracker workbook. Do not substitute synthetic projects or publish tracker data, generated payloads, or screenshots containing client information.

## Sign in and overview

1. Have an admin invite the staff member from the Team page. They choose a password from the link in the invite email.
2. Sign in with the staff email and password. A valid Auth login without an active staff row is denied.
3. The overview highlights work needing staff attention. Navigation is staff-only; there is no client portal or public intake.

## Clients, calls, and projects

- Search the imported client directory; add or edit client contact details as appropriate for the real workflow.
- Archive and restore a client to demonstrate that linked projects and calls remain available.
- Record a call and add timestamped notes to it later. Deleting a call or note requires confirmation and leaves its history visible as a tombstone.
- Open a client’s existing property project or create a separate project for another address. Assign multiple active staff members where needed.

## Presets, tasks, and project completion

- In Presets, create or edit a reusable task/group and optional required intake fields and document requirements.
- Apply a preset to a project. The project receives its own tasks, requirements and immutable source definition snapshot. Editing the preset later affects only later applications.
- Keep fieldwork and required paperwork tasks distinct. Add child tasks when useful.
- Complete a project only after the required intake fields, tasks, signed-document verifications, and project deadlines are satisfied. Staff verification records an attestation about an uploaded document; V1 does not collect an electronic signature.

## Project documents

Upload an allowed file under Proposal, Transmittal, Filings, Permits, Compliance docs, or Other. Each replacement is a new version. Verify that downloads are available only to active staff and that archive/restore preserves version history. The accepted types and 25 MB limit are documented in [the schema contract](schema-contract.md#shared-shapes).

## Reminder preview and email demonstration

1. Add a permit or final sign-off deadline to a project, pick the ESE staff to remind, and set the notice days.
2. Click Preview email on the deadline. It shows the email each person would get today. Nothing is queued or sent.
3. For an inbox demonstration, set the `REMINDER_MODE` repository variable to `demo` and run the Deploy workflow. Demo mode sends every reminder to `revisa@rpi.edu` instead of staff. The hourly job sends from 9 AM New York time.
4. Click Mark done on the deadline. Its reminders stop. Undo, or Reopen from the deadline's menu, starts them again.

The current deadline defaults are 30, 14, and 3 days before due date, then daily at 9 a.m. America/New_York once overdue. See [reminder setup](setup.md#reminder-emails).

## Reset and data handling

Use a dedicated Supabase project for rehearsals. Imported source rows are persistent business history; do not delete or replace them merely to reset a demo. Archive/restore through staff screens. Keep local generated import payloads, provider credentials, and client-identifying screenshots outside Git and shared logs.
