# Jos Strawberries and Greens

Jos Strawberries and Greens is a marketplace that connects smallholder farmers to cold storage. Farmers find, book and pay for cold rooms and refrigerated vehicles. Owners list their units and get paid. Hardware in each unit sends temperature, humidity, air quality and carbon monoxide readings to the platform.

This repository holds the frontend, the backend and the API contract that connects them.

## Documents

- [docs/prd.md](docs/prd.md): MVP product requirements. What the MVP does, and why.
- [docs/api-contract.md](docs/api-contract.md): the agreement between frontend and backend, in readable form.
- [packages/contract/openapi.yaml](packages/contract/openapi.yaml): the same contract in OpenAPI 3.1 format.

## Layout

| Folder | What it holds | Owner |
| --- | --- | --- |
| `apps/web` | Frontend: landing page, farmer app, owner app, admin app | Frontend |
| `apps/api` | Backend: NestJS API, MQTT ingest, device simulator | Backend |
| `packages/contract` | OpenAPI contract and the TypeScript types generated from it | Frontend and backend |
| `hardware` | Device notes and MQTT test scripts | Hardware engineers |
| `docs` | Product requirements, API contract and decisions | Everyone |

The repository uses npm workspaces. A workspace is a package inside the repository that npm installs and runs from the root.

## Start

You need Node.js 22 or later. The `.nvmrc` file names the version.

1. Clone the repository.
2. In the repository root, run `npm install`.
3. Copy each `.env.example` file to `.env` in the same folder, and fill in the values. Ask the owner of the app for the values.

Each app adds its own run commands to its README when it is set up.

## The API contract

The contract changes only by agreement between frontend and backend:

1. Open a pull request that changes [docs/api-contract.md](docs/api-contract.md) and `packages/contract/openapi.yaml` together.
2. Run `npm run contract:lint` to make sure that `openapi.yaml` is valid.
3. Run `npm run contract:types` to make the TypeScript types again, and commit them with the change.
4. The other side reviews the pull request. Merge it only when both sides approve.

## Rules for working together

- `main` must always run. Work on a short branch and merge by pull request.
- Do not commit `.env` files, passwords, API keys or test log-ins. This repository is public.
- Each folder has an owner in `.github/CODEOWNERS`. The owner reviews changes to that folder.

## Hosting

The backend runs on Render. The section "Hosting" in [docs/api-contract.md](docs/api-contract.md#hosting) gives the Render settings for this layout. The reasons and prices are in [docs/prd.md](docs/prd.md#hosting). The frontend host is not chosen yet.
