# Meridian Operations Desk

A supervised, local Week 1-4 Purple-Team capstone application using synthetic records only.
It deliberately contains three isolated teaching challenges and must not be deployed publicly.

## Red baseline branch

The `red-baseline` branch is the intentionally vulnerable starting point for all five groups.
Use it only for the supervised local lab; keep `main` patched and do not merge this branch into
`main`. Each student runs a separate loopback-only copy, so findings and event logs do not
synchronize between Red and Blue. Exchange sanitized findings and retest evidence out of band.

## Prerequisites

- Windows 11 PowerShell or Kali/Linux
- Node.js 24.20.0
- pnpm 12.3.4
- No database server, Docker, Redis, or external account service

## Clone and install

Use the instructor-provided repository and check out `red-baseline` before the exercise. Run all
project commands from the repository root. There is no nested `capstone/` directory.

### Windows PowerShell

```powershell
git clone --branch red-baseline https://github.com/travis-wayne/capstone.git meridian-red-baseline
Set-Location .\meridian-red-baseline
corepack enable
corepack prepare pnpm@12.3.4 --activate
pnpm install --frozen-lockfile
```

### Kali/Linux

```bash
git clone --branch red-baseline https://github.com/travis-wayne/capstone.git meridian-red-baseline
cd meridian-red-baseline
corepack enable
corepack prepare pnpm@12.3.4 --activate
pnpm install --frozen-lockfile
```

## Provision and start

Provision your local group instance once per student copy:

```text
pnpm lab:provision -- --instance CAP-01
```

Each student provisions their own local copy once. Replace `CAP-01` with your group ID
(`CAP-01` through `CAP-05`) and use the matching port (3101 through 3105). The command prints
fresh Red, Blue, and Instructor passwords once and writes only password hashes to
`data/CAP-01/accounts.json`. Passwords and databases are local to that copy; do not share them.

Start the instance:

```text
pnpm start -- --instance CAP-01 --port 3101 --bind 127.0.0.1
```

Open `http://127.0.0.1:3101`. Health check:
`http://127.0.0.1:3101/health`. Stop with `Ctrl+C`.

Examples for five pairs:

```text
pnpm lab:provision-five
pnpm start -- --instance CAP-01 --port 3101 --bind 127.0.0.1
pnpm start -- --instance CAP-02 --port 3102 --bind 127.0.0.1
pnpm start -- --instance CAP-03 --port 3103 --bind 127.0.0.1
pnpm start -- --instance CAP-04 --port 3104 --bind 127.0.0.1
pnpm start -- --instance CAP-05 --port 3105 --bind 127.0.0.1
```

Those five-process commands are for five instances on one computer. For this remote exercise,
each student starts only their own group instance on their own computer; Red and Blue can use
the same group ID and port on separate computers, but they will have separate databases and
events. The app is loopback-only, so one student's computer cannot reach the other's server.

## Three Red challenges

1. Ticket object-level authorization:
   compare the Red ticket list with ticket `/api/tickets/:id`.
2. Fixed-schema asset search:
   compare ordinary search with the instructor-approved boundary test.
3. Function-level authorization:
   use the Operations summary test and compare Red with Instructor.

Red finding and retest controls are in the app. Three progressive hint panels provide offline
guidance. The first hint does not reveal the full fix.

## Blue workflow

Blue starts with **3 of 6** Blue checks passing on the baseline, receives Red's written handoff,
then edits the live source:

- Ticket: `src/modules/tickets/access-control.js`
- Search: `src/modules/search/query.js`
- Operations: `src/modules/operations/summary.js`

Stop and restart the server after editing, then run **Run Blue checks**. The runner calls the
same live challenge functions used by the routes. Blue should capture 6 of 6 passing checks,
then run `pnpm check` and `pnpm test:remediation`. Share the group fix branch from a fork; no
pull request is needed. Never push to `main` or `red-baseline`.

Do not run `pnpm test` as a student: its integration test expects the vulnerable baseline and
removes `data/CAP-01`. The remediation unit tests can pass before the live fixes, so the app's
6-of-6 Blue checks are the key proof.

Blue alerts, checks, and finding statuses are local to each database; they do not contain Red's
events or update Red's finding state when students run separate copies. Track handoff, check
results, and retest in the shared class worksheet or private channel.

## Reset

CLI dry run:

```text
pnpm lab:reset -- --instance CAP-01
```

CLI confirmed reset:

```text
pnpm lab:reset -- --instance CAP-01 --confirm
```

The reset removes only the named instance database. Account setup remains for the instance.
The Blue UI also provides a preview and confirmation flow for the current instance.

## Scripts

The full test scripts are provided for maintainers; students should follow the Blue workflow
above and must not run `pnpm test`.

```text
pnpm check
pnpm test
pnpm test:baseline
pnpm test:remediation
pnpm test:integration
pnpm lab:verify-isolation
```

Do not publish, deploy, or expose this application publicly.
