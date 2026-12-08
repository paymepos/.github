# PayMe organisation profile

The profile shown on [github.com/paymepos](https://github.com/paymepos) lives in [`profile/README.md`](profile/README.md).

## Shared workflows for sample repos

Every PayMe sample repo calls these instead of carrying its own copy:

| Workflow | What it does |
|---|---|
| [`sample-ci.yml`](.github/workflows/sample-ci.yml) | Runs the sample's `lint`, `typecheck`, `test:ci` and `test:db` scripts, then `e2e:ci` against the PayMe test platform when asked. Opens an issue when a run outside a pull request fails. |
| [`sync-agent-files.yml`](.github/workflows/sync-agent-files.yml) | Copies the Claude Code skill and the AGENTS.md snippet from www.paymepos.com/docs/agents/ into the sample and opens a pull request when they changed. |
