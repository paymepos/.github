# PayMe POS organisation profile

The profile shown on [github.com/paymepos](https://github.com/paymepos) lives in [`profile/README.md`](profile/README.md).

## Shared workflow for sample repos

Every PayMe POS sample repo calls this instead of carrying its own copy:

| Workflow | What it does |
|---|---|
| [`sync-agent-files.yml`](.github/workflows/sync-agent-files.yml) | Copies the Claude Code skill and the AGENTS.md snippet from www.paymepos.com/docs/agents/ into the sample and opens a pull request when they changed. |
