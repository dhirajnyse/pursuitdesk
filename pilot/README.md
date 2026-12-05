# PursuitDesk Pilot

The pilot lets one company share an EOI, tender, and project register. It keeps the same reference and record history as an opportunity moves through the pipeline. The public GitHub Pages app remains the v1149 demo.

| Role | Access |
| --- | --- |
| Admin | Use the register, import rows, and manage company accounts |
| Editor | Add and update records, and export the register |
| Viewer | Read the register and export the same operational columns |

The pilot stores operational fields such as reference, client, title, status, owner, notes, and dates. It doesn't have fields for tender values, contracts, LOAs, invoices, or billing. Keep commercial details out of free-text fields too. Start with synthetic or approved data. The public repository already tracks source workbooks and seed data, so use the private pilot instance for any new company records.

## Run locally on Windows

Use Node.js 24. The pilot has no dependency installation step. In PowerShell, from the repository folder:

```powershell
$env:PILOT_ADMIN_PASSWORD = Read-Host 'Choose an administrator password of at least 12 characters' -MaskInput
npm run pilot:setup -- --company 'Example Company' --email 'admin@example.test' --name 'Pilot Admin'
Remove-Item Env:PILOT_ADMIN_PASSWORD
npm run pilot:start
```

Open [the local pilot](http://127.0.0.1:4180). Sign in and create editor and viewer accounts in People. Setup is only required when creating a company. Each company needs distinct sign-in email addresses.

On Windows the default database location is `%LOCALAPPDATA%\PursuitDesk\Pilot`. For each rehearsal or deployment, set `PILOT_DATA_DIR` to a dedicated private directory outside the public demo checkout. Set `PILOT_PORT` if you need to run local environments in parallel.

## Rehearse the workflow

1. Sign in as administrator and import a sample with one valid row and one duplicate. Confirm the preview identifies the rejected row and that committing imports only the valid row.
2. Have the editor sign in from a separate browser profile. Follow the same record from EOI to Tender to Project, update its status and owner, and check that the admin sees the new state after refreshing.
3. Have the viewer verify the same register, with editing, import, and account controls unavailable. Export the CSV and check the report totals against the register.
4. Disable the viewer in People and check that the existing viewer session loses access.
5. Back up the database, open the copy in a separate test instance, and verify that the register and account roles match. Use a separate staging directory for this drill.

Use CSV or tab-separated spreadsheet rows. Excel can save an individual sheet as CSV, or you can copy and paste a range with column headings. Required headers are `type`, `reference`, and `title`. Optional headers are `client`, `category`, `status`, `startDate`, `endDate`, `owner`, `notes`, and `sourceSheet`. References must be unique within a company. Dates accept YYYY-MM-DD or day/month/year. The preview ignores other columns and supports up to 2,000 records or 512 KiB at a time.

```csv
type,reference,client,title,category,status,startDate,endDate,owner,sourceSheet
EOI,SYN-100,Example Client,Warehouse survey,Survey,Open,2026-12-05,2026-12-19,Pilot Editor,Opportunities
```

## Staging and recovery

- Run `npm run check` for the public demo and `npm run pilot:test` for the server and database.
- For a shared staging server, put the pilot behind an HTTPS reverse proxy, use a separate persistent data directory writable only to the service account, and set `PILOT_SECURE_COOKIES=1` and `PILOT_PUBLIC_ORIGIN=https://your-pilot-host.example`. Forward traffic to the configured listen address and keep the backend listener private. Run one pilot process against its own database.
- Keep database backups in a private, access-controlled location. A backup includes account and session state as well as records. For a restore drill use synthetic accounts. If restoring production data after an incident, invalidate restored sessions before reopening access.
- Choose an operator and a company pilot owner. Record the results of the walkthrough, the backup drill, and any unresolved issue before inviting the company. Automated invoices and self-service signup are outside this pilot.

```powershell
npm run pilot:backup -- --file 'C:\private-backups\pursuitdesk-rehearsal.sqlite'
npm run pilot:verify-backup -- --file 'C:\private-backups\pursuitdesk-rehearsal.sqlite'
```

To rehearse restoring, create an empty data directory, copy the verified backup into it as `pursuitdesk.sqlite`, and start the pilot with `PILOT_DATA_DIR` pointing at that directory and an unused port. Keep the original instance available while testing the restored copy.
