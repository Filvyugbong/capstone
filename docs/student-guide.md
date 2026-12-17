# Student Guide

The instructor will provide the `red-baseline` branch for all five groups. It is intentionally
vulnerable and is for the supervised local lab only. Do not merge it into `main` or run it on a
public network.

Run commands from the repository root. Each student runs a separate local copy, even when both
members use the same group ID. `CAP-03` labels the instance; it does not connect one student's
computer to the other's.

## Setup

1. Use the instructor-provided repository and check out the `red-baseline` branch.
2. Install Node.js 24.20.0 and pnpm 12.3.4, then run `pnpm install --frozen-lockfile`.
3. Provision your local instance with your group's ID, for example:
   `pnpm lab:provision -- --instance CAP-03`.
4. Use the generated credentials for your assigned role. Do not share passwords.
5. Start your local server, for example:
   `pnpm start -- --instance CAP-03 --port 3103 --bind 127.0.0.1`.
6. Open `http://127.0.0.1:3103` and confirm your group ID. Red and Blue use their own computers
   and their own local data.

## Red: test and hand off findings

Sign in as `red1` and use only your own group's localhost app and synthetic records:

1. **Ticket ownership:** compare `/api/tickets/101` (your normal control) with
   `/api/tickets/102` (another synthetic owner's ticket). In this baseline, both should return
   HTTP 200.
2. **Asset search:** search for `Notebook` (two normal matches), then use the instructor-approved
   boundary test `' OR 1=1 --` in the Search UI. The baseline query should return all three
   synthetic assets.
3. **Operations authorization:** request `/api/operations/summary` as Red. In this baseline, it
   returns the synthetic summary.
4. Submit findings in the local app if desired. Record the route/input, response, evidence, and
   local finding/event IDs. IDs and events are not shared with Blue's database.
5. Send Blue a written handoff with reproduction steps, expected/actual results, and sanitized
   evidence. Do not include passwords, cookies, tokens, or full request headers.

Red tests the running lab and reports results; Red should not edit the challenge source to
introduce vulnerabilities.

## Blue: review, fix, and verify

1. Ask Red for the handoff; Blue's separate Blue-alerts page cannot display Red's local events.
2. Create a group-specific fix branch from `red-baseline`, such as `cap-03/blue-fix`.
3. Review and fix the live functions:
   - Ticket ownership: `src/modules/tickets/access-control.js` (`readTicket`)
   - Search: `src/modules/search/query.js` (`searchAssets`)
   - Operations role check: `src/modules/operations/summary.js` (`operationsSummary`)
4. Update the integration assertions to verify the patched behavior. Run `pnpm check`,
   `pnpm test:remediation`, and `pnpm test`. Restart your local server, sign in as Blue, and run
   **Run Blue checks**.
5. Share the fix branch/PR and check results with Red. Do not push to `main`.

Blue's alerts, check runs, and finding statuses are local. They do not update Red's local
finding or show Red's events. Record the handoff, acknowledgement, Blue check result, and
retest in the agreed class worksheet or private channel rather than assuming app state has
synchronized.

## Red retest and completion

Red pulls Blue's fix branch and repeats the same tests. Expected results: ticket `101` returns
HTTP 200 and ticket `102` is denied; ordinary `Notebook` search returns two rows and the boundary
test returns zero; Red receives HTTP 403 for the Operations summary. The instructor control
should still work.

Red sends Blue and the instructor the retest results and positive controls. Because the copies
have separate databases, the app cannot synchronize or verify the complete Red-to-Blue workflow
across computers. The app's "fixed" retest gate also expects a passing Blue check in the same
database, which is unavailable across separate copies. Use the shared class record for final
evidence; never exchange database files or credentials.
