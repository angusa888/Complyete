# Setup and deployment

This guide keeps provider values as placeholders. The ESE Cloudflare account and Resend sender domain must be established before production deployment or real email delivery. Never commit the values entered in these steps.

## Prerequisites

- Node.js 22, npm, Git, and the repository.
- A Supabase project with an administrator able to apply migrations and provision staff.
- Access to the ESE Cloudflare account and the `admin.ese-llc.com` domain for Worker deployment.
- A Resend account with a verified sender domain before demo or live delivery.
- The approved project-tracker workbook available locally. Keep it outside Git.
- OPTIONAL: Docker

## Local application configuration

```powershell
Copy-Item .env.example .env.local
```

Set these values in `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<Supabase publishable key>
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

The Supabase publishable key (or legacy anon key) is intended for the browser; never use a secret/service-role key here. `.env.local` is ignored by Git. Install and run:

```powershell
npm ci
npm run dev
```

OR if running through a docker container:
```powershell
docker compose --env-file .env.local up --build
```
## Supabase database and staff access

1. Create/select the ESE Supabase project and copy its project reference, URL, and publishable key. No credentials are stored in this repository.
2. Link the CLI to the intended project, review the migrations, then apply them in order:

   ```sh
   npx supabase login
   npx supabase link --project-ref <PROJECT_REF>
   npx supabase db push
   ```

   The migrations create the domain tables, staff-only RLS and Storage policies, workflow RPCs, reminder ledger, and private `project-documents` bucket. Do not use the local PGlite harness as proof that remote policies or a remote deployment work.
3. In Supabase Auth, disable public signup, configure the canonical Site URL, and allow the production, temporary `workers.dev`, and local callback URLs. Include `/auth/confirm` for account recovery and email changes. The invite email template is set in `supabase/config.toml` and links to `/set-password`.
4. Admins invite everyone else from the Team page, which only admins see. The `invite-staff` Edge Function creates the Auth user and the active `public.staff` row, and Supabase Auth emails a link to `/set-password`, where they choose a password. Admins can also resend an invite, make someone an admin, and deactivate or reactivate people there. There is no public registration. A signed-in Auth user without an active matching row cannot use the application. Staff can change their password and request an email change; the directory email remains administrator-managed.
5. Use only the `public.staff` accounts that should receive reminders. Reminder recipient choices are restricted to active staff with an email address.

The first admin is the one person set up by hand: create their Auth user, then add their staff record in the Supabase SQL editor. Replace all sample values first; never publish real staff data:

```sql
insert into public.staff (auth_user_id, display_name, email, is_active, is_admin)
values ('<AUTH_USER_UUID>', '<STAFF_DISPLAY_NAME>', '<STAFF_EMAIL>', true, true);
```

### Invite and password emails

Supabase Auth sends the invite and password reset emails. Locally, `supabase start` catches them in Mailpit at http://localhost:54324. In production, `supabase/config.toml` sends them through Resend's SMTP server from `noreply@ese-llc.com`, which needs:

1. A Resend account with `ese-llc.com` added as a domain, and the DNS records Resend lists added to the domain in Cloudflare. They go on the `send` and `resend._domainkey` subdomains, so the office's existing email is not affected.
2. A Resend API key with sending access, saved as the `RESEND_API_KEY` GitHub Actions secret. The deploy workflow passes it to `supabase config push`, which fails without it.

## Import the actual tracker

The first populated demonstration should use the approved workbook, not synthetic/manual project records. The importer preserves 557 distinct source projects from three sheets, including repeated project numbers, original cell values, source row identity, malformed-date flags, and unverified historical completion claims. It groups clients only by exact trimmed source labels; it does not invent deadlines or send reminders.

From the repository root, run the bundled Python with `openpyxl` available, and replace the placeholder with the locally held workbook path:

```sh
python scripts/prepare_import.py "<PATH_TO_APPROVED_TRACKER.xlsx>" --output .env.import-tracker.local
node scripts/import_tracker.mjs .env.import-tracker.local
```

The second command is a **dry run** and reports row counts and validation flags. The payload is a Git-ignored `.env*` file and contains client information; keep it private. Review the dry-run summary and confirm the target Supabase project before an administrator runs the import. For an authorized import, provide `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` only in the local process environment and add `--apply`:

```sh
node scripts/import_tracker.mjs .env.import-tracker.local --apply
```

The service-role key is privileged: never pass it to the browser, Worker, source control, or a shared terminal log. The importer is idempotent for a workbook checksum and source sheet/row. See [the import contract](schema-contract.md#import) before running it. Do not replace the approved workbook with generated example data.

## Cloudflare Workers deployment

Cloudflare is the required web host. The Worker build uses Vinext; a conventional Next.js build alone is not a Cloudflare deployment check.

1. Sign in to the ESE Cloudflare account and verify the account owns or can bind `admin.ese-llc.com`. Keep any account IDs and tokens out of Git.
2. Set the application’s build/runtime values in the Cloudflare Worker configuration or deployment environment:

   ```text
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key>
   NEXT_PUBLIC_APP_URL=https://admin.ese-llc.com
   ```

   Use Cloudflare’s secret store for any sensitive credential. The browser publishable key is not a service-role key. Build output and environment behavior must be checked against the configured Vinext release before deployment.
3. Run the Worker compatibility checks, then sign in and deploy:

   ```sh
   npm run check:worker
   npm run build:worker
   npm run preview:worker
   npx wrangler login
   npx wrangler whoami
   npm run deploy:vinext
   ```

4. Initially use the assigned `workers.dev` hostname for a controlled smoke test. Bind `admin.ese-llc.com` in the authorized Cloudflare account only after the target account and environment variables have been confirmed. Add the production origin to Supabase Auth redirect allowlists.

This repository does not contain Cloudflare account access or deployment secrets. Do not mark deployment complete until the deployed Worker is reachable, authentication succeeds, and private project/document access is verified with an active staff account.

## Reminder emails

Reminders run on their own schedule, separate from the web app. Migration `010_reminder_schedule.sql` adds an hourly pg_cron job that calls the `dispatch-reminders` Edge Function through pg_net. The function does nothing before 9 AM New York time. After that it queues the day's reminders and sends up to five per run, and later runs retry anything that failed.

The Deploy workflow sets up the rest, so nothing is configured by hand in the dashboard. On every deploy it:

- deploys `dispatch-reminders` alongside `invite-staff`;
- makes a new random bearer secret, gives it to the function as `REMINDER_CRON_SECRET`, and gives it to the job with `configure_reminder_job()`, which keeps it in Vault (never in the repo);
- sets `REMINDER_MODE`, `REMINDER_DELIVERY_ENABLED`, `RESEND_API_KEY`, `REMINDER_FROM` and `APP_URL` as function secrets. Supabase provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` itself.

`REMINDER_MODE` comes from the GitHub repository variable of the same name:

| Value | What happens |
| --- | --- |
| not set, or `preview` | Nothing is queued or sent. |
| `demo` | Every reminder goes to `revisa@rpi.edu` instead of staff. |
| `live` | Each reminder goes to the staff picked on that deadline. |

Change it with `gh variable set REMINDER_MODE --body live`, then run the Deploy workflow again.

Reminders go out 30, 14 and 3 days before a deadline (editable on each deadline) and every day at 9 AM once it's overdue. Marking the deadline done stops them, and reopening it starts them again. See [reminder and database contracts](schema-contract.md#service-only-reminder-rpcs).

To try it locally, copy `supabase/functions/.env.example` to `supabase/functions/.env`, then:

```sh
npx supabase functions serve --env-file supabase/functions/.env
npx supabase db query "select public.configure_reminder_job('http://kong:8000/functions/v1', '<the same REMINDER_CRON_SECRET>')"
```

The local job then runs on the hour. To run it right away: `curl -X POST -H "Authorization: Bearer <secret>" http://127.0.0.1:54321/functions/v1/dispatch-reminders`. In `preview` mode the response lists the emails it would send.
