# PayMe POS organisation profile

The profile shown on [github.com/paymepos](https://github.com/paymepos) lives in [`profile/README.md`](profile/README.md).

## Shared workflow for sample and agent repos

Every PayMe POS sample repo, and [`paymepos/agent`](https://github.com/paymepos/agent), calls this instead of carrying its own copy:

| Workflow | What it does |
|---|---|
| [`sync-agent-files.yml`](.github/workflows/sync-agent-files.yml) | Copies the skills and the AGENTS.md snippet from www.paymepos.com/docs/agents/ into the repo and opens a pull request when they changed. A sample gets the `payme` skill by default; `skills` lists several (`<docs name> <path>` per line) and an empty `agents-path` skips the snippet. |
