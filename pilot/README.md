# PursuitDesk connected workspace

The connected workspace uses the full original PursuitDesk interface, including its Command Center, tracker modes, insights, Intake, Bid Desk, Forecast, Contracts, Documents, Governance, Reports, Membership, and Build Phase. It persists records, intake requests, bid decisions, review flags, workflow receipts, and audit history in a company-scoped SQLite database.

| Role | Access |
| --- | --- |
| Admin | Use all sections, manage company accounts and grants, and view commercial details |
| Editor | Read and update records in granted sections, with commercial details available only through a commercial section grant |
| Viewer | Read the sections granted by the administrator |

The full record schema preserves tender values, agreements, LOAs, negotiation rounds, and workbook trace alongside operational fields. The server redacts commercial fields for operational accounts and enforces grants on writes. Workflow outputs and membership calculations follow the original app's calculations. Payment processing, automated invoices, email delivery, and external learning services still require their own integrations.

## Run locally on Windows

Use Node.js 24. The pilot has no dependency installation step. In PowerShell, from the repository folder:

```powershell
$env:PILOT_ADMIN_PASSWORD = Read-Host 'Choose an administrator password of at least 12 characters' -MaskInput
npm run pilot:setup -- --company 'Example Company' --email 'admin@example.test' --name 'Pilot Admin'
Remove-Item Env:PILOT_ADMIN_PASSWORD
npm run pilot:start
```

Open [the local workspace](http://127.0.0.1:4180/workspace/). Sign in and create editor and viewer accounts in Membership. Setup is only required when creating a company. Each company needs distinct sign-in email addresses. Account section grants use the original access controls.

On Windows the default database location is `%LOCALAPPDATA%\PursuitDesk\Pilot`. For each rehearsal or deployment, set `PILOT_DATA_DIR` to a dedicated private directory outside the public demo checkout. Set `PILOT_PORT` if you need to run local environments in parallel.

## Rehearse the workflow

1. Sign in as administrator and import a sample with one valid row and one duplicate in Import Studio. Confirm the preview identifies the rejected row and that committing imports only the valid row.
2. Have the editor sign in from a separate browser profile. Follow the same record from EOI to Tender to Project, update its status and owner, and check that the admin sees the new state after refreshing. Use Refresh in the connection bar to load other users' saved changes.
3. Have the viewer verify the same register, with editing unavailable. Export the CSV and check the report totals against the register.
4. Remove the viewer's access in Membership and check that the existing viewer session loses access. Change a password using the connection bar, then verify old sessions are ended.
5. Back up the database, open the copy in a separate test instance, and verify that the register and account roles match. Use a separate staging directory for this drill.

Use the original Import Studio template for CSV or tab-separated spreadsheet rows. Excel can save an individual sheet as CSV, or you can copy and paste a range with column headings. Required import fields are `type`, `reference`, `client`, and `title`. The original importer also supports category, status, dates, value, owner, notes, and source trace columns. Dates accept YYYY-MM-DD or day/month/year. The preview identifies duplicate references. Existing historical rows keep their original references, including repeated labels, and their distinct row IDs.

The connection bar shows Saving or All changes saved. If another user saves first, the server rejects an outdated version. Keep a copy of the unsaved changes before choosing Reload latest. Saving from an access preview is disabled.

```csv
type,reference,client,title,category,status,startDate,endDate,owner,sourceSheet
EOI,SYN-100,Example Client,Warehouse survey,Survey,Open,2026-12-05,2026-12-19,Pilot Editor,Opportunities
```

## Staging and recovery

The connected workspace currently enables EOIs and Tenders only. Project records stay in the database and are excluded from the active workspace and exports. To restore Projects later, start a separate rehearsal with `PILOT_INCLUDE_PROJECTS=1` before changing staging.

The supplied Compose setup runs the workspace and its HTTPS proxy on one Linux server. Point a staging DNS name at the server and allow inbound ports 80 and 443. Set `PILOT_DOMAIN` to that hostname. From the repository root, build and provision a fresh workspace:

```sh
docker compose -f pilot/compose.yaml build
read -rs PILOT_ADMIN_PASSWORD
export PILOT_ADMIN_PASSWORD
docker compose -f pilot/compose.yaml run --rm -e PILOT_ADMIN_PASSWORD workspace node pilot/cli.mjs setup --company 'Pilot Company' --email 'admin@example.test' --name 'Pilot Admin'
unset PILOT_ADMIN_PASSWORD
docker compose -f pilot/compose.yaml up -d
```

Open the staging hostname and sign in. Only the HTTPS proxy publishes ports. The database stays on a named volume and the build excludes repository workbooks and demo records.

- Run `npm run check` for the public demo and `npm run pilot:test` for the full workspace, server, and database.
- For a shared staging server, put the pilot behind an HTTPS reverse proxy, use a separate persistent data directory writable only to the service account, and set `PILOT_SECURE_COOKIES=1` and `PILOT_PUBLIC_ORIGIN=https://your-pilot-host.example`. Forward traffic to the configured listen address and keep the backend listener private. Run one pilot process against its own database.
- Keep database backups in a private, access-controlled location. A backup includes account and session state as well as records. For a restore drill use synthetic accounts. If restoring production data after an incident, invalidate restored sessions before reopening access.
- Choose an operator and a company pilot owner. Record the results of the walkthrough, the backup drill, and any unresolved issue before inviting the company. Automated invoices and self-service signup are outside this pilot.

```powershell
npm run pilot:backup -- --file 'C:\private-backups\pursuitdesk-rehearsal.sqlite'
npm run pilot:verify-backup -- --file 'C:\private-backups\pursuitdesk-rehearsal.sqlite'
```

To rehearse restoring, create an empty data directory, copy the verified backup into it as `pursuitdesk.sqlite`, and start the pilot with `PILOT_DATA_DIR` pointing at that directory and an unused port. Keep the original instance available while testing the restored copy.

With `PILOT_DATA_DIR` pointing to the restored directory, run `node pilot/cli.mjs revoke-sessions --confirm` before opening the restored instance to users. This requires everyone to sign in again.

## First team release

| Gate | Evidence to record |
| --- | --- |
| Hosted workspace | HTTPS sign-in works from a teammate's device. The Compose health check reports healthy. |
| Access | Editor can save, Viewer can read, and users without commercial access cannot see amounts. |
| Daily work | A pilot user can enter an EOI, convert it to a tender, update its owner and due date, and find it in Reports. |
| Recovery | A restart preserves records. A backup stored separately from the host restores into a test instance, where an operator can sign in and find a known record. |
| Pilot review | The pilot owner reviews unresolved issues and confirms the team can keep statuses, deadlines, and owners current. |

Ask testers for the screen, action, expected result, actual result, and whether it stopped their work. Prioritize issues that block saving, expose the wrong data, or cause lost work.
