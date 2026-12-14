# docs

The team keeps its main documents here as Markdown files. To change one, open a pull request, so that the team can review and comment on the change.

- [prd.md](prd.md): MVP product requirements
- [api-contract.md](api-contract.md): API contract (frontend and backend). The same contract in OpenAPI format is [packages/contract/openapi.yaml](../packages/contract/openapi.yaml).

## Decisions

Add a row when the team makes a decision that changes how the code is built. Newest first.

| Date | Decision | Why |
| --- | --- | --- |
| 14 Dec 2026 | The PRD and the API contract are Markdown files in this repository. | Changes go through pull requests, next to the code they affect. |
| 14 Dec 2026 | One repository for frontend, backend and contract, with npm workspaces. | One pull request can change the contract and both sides together. |
| 14 Dec 2026 | The backend is hosted on Render. | The backend developer's choice. |
| 14 Dec 2026 | Backend stack is Node.js with NestJS. | The backend developer's choice. |
| 14 Dec 2026 | One owner app for stationary and mobile owners. | Both are cold storage owners, and one owner can have both kinds of units. |
