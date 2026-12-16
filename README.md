# PayMe POS organisation profile

The profile shown on [github.com/paymepos](https://github.com/paymepos) lives in [`profile/README.md`](profile/README.md).

## Shared workflow for sample and agent repos

Every PayMe POS sample repo, and [`paymepos/agent`](https://github.com/paymepos/agent), calls this instead of carrying its own copy:

| Workflow | What it does |
|---|---|
| [`sync-agent-files.yml`](.github/workflows/sync-agent-files.yml) | Copies the skills and the AGENTS.md snippet from www.paymepos.com/docs/agents/ into the repo and opens a pull request when they changed. A sample gets the `payme` skill by default; `skills` lists several (`<docs name> <path>` per line) and an empty `agents-path` skips the snippet. |

## Postman collections

[`sync-postman-collections.yml`](.github/workflows/sync-postman-collections.yml) runs daily in this repo and on demand. For each entry in its matrix it fetches the OpenAPI file from www.paymepos.com/docs/openapi/, writes it to the Postman spec when the content changed, and syncs the collection generated from that spec. Requests that are not in the spec, such as the "Start here" folder, stay. Requests for removed paths stay too, until someone deletes them in Postman. Every `Idempotency-Key` header gets `{{$guid}}` as its example, so each send uses a fresh key and Postman's secret scanner does not take the docs' example UUID for a secret.

It needs the repository secret `POSTMAN_API_KEY`: a Postman API key of a member of the PayMe POS team who may edit the workspace. To add the partner API, add a matrix entry with its spec ID and collection UID.
