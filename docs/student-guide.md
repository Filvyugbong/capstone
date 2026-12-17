# Student Guide

The `red-baseline` branch is the intentionally vulnerable starting point for all five groups.
Use it only for this supervised local exercise; never merge it into `main` or expose it to a
public network. If you have already made progress on `main`, you may continue with that copy,
but its results may differ because the intended vulnerable baseline is on `red-baseline`.

## 1. Setup (Red and Blue)

Each student uses a separate laptop and local copy. Same group IDs do not connect the apps or
share accounts, findings, or events.

Clone into a new folder:

```text
git clone --branch red-baseline https://github.com/travis-wayne/capstone.git meridian-red-baseline
cd meridian-red-baseline
corepack enable
corepack prepare pnpm@12.3.4 --activate
pnpm install --frozen-lockfile
pnpm lab:provision -- --instance CAP-03
pnpm start -- --instance CAP-03 --port 3103 --bind 127.0.0.1
```

Replace `03` with your group number in both the instance ID and port. Use the passwords printed
by provisioning for your assigned role; they are shown once. Open `http://127.0.0.1:3103`
(with your assigned port). Red's events and findings will not appear on Blue's laptop.

## 2. Red: test and hand off

Sign in as `red1` and capture a screenshot of each result. Test only your own local app and its
synthetic records:

| Challenge | Test | Expected on `red-baseline` |
|---|---|---|
| Ticket | Open `/api/tickets/101`, then `/api/tickets/102` | Both return a ticket, although `102` belongs to another synthetic user |
| Search | Search `Notebook`, then `' OR 1=1 --` on Search | Two results, then all three synthetic assets |
| Operations | On Operations, select **Run operations summary test** | The synthetic summary appears |

More than five searches in 30 seconds triggers a rate limit; wait and retry. Record each result
on the Findings page if useful, then send Blue a written handoff with the route/input,
expected and actual results, screenshots, and finding IDs if recorded. Never include passwords,
cookies, or tokens.

Red tests and documents the running baseline; do not edit source to introduce vulnerabilities.

## 3. Blue: prepare and fix

While Red tests, Blue can sign in as `blue1`, open **Blue alerts**, and run **Run Blue checks**.
The baseline should show **3 of 6 passed**. Capture this as before evidence. Blue's alerts cannot
show Red's local events, so wait for Red's handoff. If no handoff arrives, tell the instructor;
then reproduce the three approved tests in Blue's own local copy and note that in the report.

Create a group-specific branch from `red-baseline`, for example:

```text
git switch -c cap-03/blue-fix
```

Fix the live functions:

| File | Function | Required behavior |
|---|---|---|
| `src/modules/tickets/access-control.js` | `readTicket` | Red can read only Red's own tickets |
| `src/modules/search/query.js` | `searchAssets` | Search text is treated as data, not query syntax |
| `src/modules/operations/summary.js` | `operationsSummary` | Only the Instructor can read the summary |

Save changes, stop and restart the server, sign in as Blue, then run **Run Blue checks**. Blue
needs **6 of 6 passed**. Capture that result, then run:

```text
pnpm check
pnpm test:remediation
```

Do **not** run `pnpm test`: its integration test expects the vulnerable baseline and removes
`data/CAP-01`. The remediation unit tests can pass before the live fixes, so the app's **6 of 6**
Blue checks are the key proof.

Fork the repository on GitHub, push the group branch to your fork, and send Red the branch link,
the changed files, and a short explanation of each fix. No pull request is required. Never push
to `main` or `red-baseline`.

## 4. Red: retest

After Blue shares the fix branch, stop Red's server and fetch the branch from Blue's fork:

```text
git remote add blue https://github.com/BLUE-USERNAME/capstone.git
git fetch blue
git switch --track blue/cap-03/blue-fix
pnpm start -- --instance CAP-03 --port 3103 --bind 127.0.0.1
```

Sign in as `red1` and repeat the same tests. Expected fixed results:

- Ticket `101` still opens; ticket `102` is Forbidden.
- `Notebook` still returns two results; `' OR 1=1 --` returns zero.
- Red is Forbidden from the Operations summary.

Screenshot each result and send the retest to Blue and the instructor. Do not use the app's
**Record retest** form: Blue's passing check is in Blue's separate local database, so Red's copy
cannot satisfy that form's in-database check.

## Completion evidence

Keep Red's handoff screenshots, Blue's 3-of-6 and 6-of-6 screenshots, the fix branch link and
explanations, and Red's retest screenshots for the report and slides. Track completion in the
shared class record; do not exchange database files or credentials.

## Troubleshooting

- Lost password: provision your local instance again, then restart the server.
- Port in use: stop your other server or choose another port.
- Git requests your identity: configure `git config user.name` and `git config user.email`.
- Windows refuses `corepack enable`: run that command in an elevated PowerShell window.
- Always test only your own local app and never push to `main` or `red-baseline`.
