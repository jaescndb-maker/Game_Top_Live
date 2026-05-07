# Game + ralphex

## What this replaces

`ralphex` is now the primary long-task runner for this repo.

The older `.ai-harness/` files stay in place as historical context, but the default execution path for new long-running work should be:

1. create or update a plan in `docs/plans/`
2. run `ralphex` from the repo root
3. watch progress in the built-in web dashboard

## Current plan

- `docs/plans/2026-05-07-first-mvp-team-build.md`

## Start the long run

From the repo root:

```bash
ralphex --serve docs/plans/2026-05-07-first-mvp-team-build.md
```

The local project config in `.ralphex/config` points task execution at the bundled Codex wrapper in `.ralphex/scripts/codex-as-claude.sh`, so no extra flags are needed for the normal path.

## Useful variations

Review only:

```bash
ralphex --review docs/plans/2026-05-07-first-mvp-team-build.md
```

Tasks only:

```bash
ralphex --tasks-only docs/plans/2026-05-07-first-mvp-team-build.md
```

## What to expect

- `ralphex` creates a feature branch from the plan filename.
- It completes one `Task` section per iteration.
- It commits after each completed task section.
- The built-in dashboard shows the active phase and live output.
- If review or validation fails, the run pauses at the failing point instead of silently skipping ahead.
