# Facilitator Guide

## Prepare

1. Provide the instructor-approved `red-baseline` branch to all five groups.
2. Each student provisions their own local group instance. Same group IDs on separate laptops
   do not share accounts, databases, events, or findings.
3. Keep each server bound to `127.0.0.1`; do not expose this intentionally vulnerable branch
   to a public or shared network.
4. Verify `GET /health` identifies the assigned group instance on each student's own computer.

Example five-instance recipe:

```text
pnpm start -- --instance CAP-01 --port 3101 --bind 127.0.0.1
pnpm start -- --instance CAP-02 --port 3102 --bind 127.0.0.1
pnpm start -- --instance CAP-03 --port 3103 --bind 127.0.0.1
pnpm start -- --instance CAP-04 --port 3104 --bind 127.0.0.1
pnpm start -- --instance CAP-05 --port 3105 --bind 127.0.0.1
```

## Remote exercise

Red sends Blue a written, sanitized finding handoff. Blue publishes a group-specific fix branch
and shares its check results. Red pulls the fix branch and performs the retest locally. Use a
shared class worksheet/private channel to track acknowledgements and completion: separate
databases cannot share app alerts, findings, or retest state.

## Reset

Use the dry-run command, verify target instance and directory, then confirm:

```text
pnpm lab:reset -- --instance CAP-01
pnpm lab:reset -- --instance CAP-01 --confirm
```

Never reset an instance not named by the command.
