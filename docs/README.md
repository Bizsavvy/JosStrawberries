# docs

The team keeps its main documents as shared docs, so that everyone can comment on them:

- [MVP product requirements](https://claude.ai/artifact/GYJQYxCEaMQ4xCDm3pkMNz)
- [API contract (frontend and backend)](https://claude.ai/artifact/X5a1w5naKjQAEDTiXu2Wkj)

## Decisions

Add a row when the team makes a decision that changes how the code is built. Newest first.

| Date | Decision | Why |
| --- | --- | --- |
| 14 Dec 2026 | One repository for frontend, backend and contract, with npm workspaces. | One pull request can change the contract and both sides together. |
| 14 Dec 2026 | The backend is hosted on Render. | The backend developer's choice. |
| 14 Dec 2026 | Backend stack is Node.js with NestJS. | The backend developer's choice. |
| 14 Dec 2026 | One owner app for stationary and mobile owners. | Both are cold storage owners, and one owner can have both kinds of units. |
