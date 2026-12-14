# Jos Strawberries and Greens

Jos Strawberries and Greens is a marketplace that connects smallholder farmers to cold storage. Farmers find, book and pay for cold rooms and refrigerated vehicles. Owners list their units and get paid. Hardware in each unit sends temperature, humidity, air quality and carbon monoxide readings to the platform.

This repository holds the frontend, the backend and the API contract that connects them.

## Documents

- [MVP product requirements](https://claude.ai/artifact/GYJQYxCEaMQ4xCDm3pkMNz): what the MVP does, and why.
- [API contract](https://claude.ai/artifact/X5a1w5naKjQAEDTiXu2Wkj): the agreement between frontend and backend, in readable form.
- [packages/contract/openapi.yaml](packages/contract/openapi.yaml): the same contract in OpenAPI 3.1 format.

## Layout

| Folder | What it holds | Owner |
| --- | --- | --- |
| `apps/web` | Frontend: landing page, farmer app, owner app, admin app | Frontend |
| `apps/api` | Backend: NestJS API, MQTT ingest, device simulator | Backend |
| `packages/contract` | OpenAPI contract and the TypeScript types generated from it | Frontend and backend |
| `hardware` | Device notes and MQTT test scripts | Hardware engineers |
| `docs` | Decisions and links to the team docs | Everyone |

The repository uses npm workspaces. A workspace is a package inside the repository that npm installs and runs from the root.

## Start

You need Node.js 22 or later. The `.nvmrc` file names the version.

1. Clone the repository.
2. In the repository root, run `npm install`.
3. Copy each `.env.example` file to `.env` in the same folder, and fill in the values. Ask the owner of the app for the values.

Each app adds its own run commands to its README when it is set up.

## The API contract

The contract changes only by agreement between frontend and backend:

1. Propose the change in the [API contract doc](https://claude.ai/artifact/X5a1w5naKjQAEDTiXu2Wkj), as a comment or an edit.
2. When both sides agree, change `packages/contract/openapi.yaml` in a pull request.
3. Run `npm run contract:lint` to make sure that the file is valid.
4. Run `npm run contract:types` to make the TypeScript types again, and commit them with the change.

## Rules for working together

- `main` must always run. Work on a short branch and merge by pull request.
- Do not commit `.env` files, passwords, API keys or test log-ins. This repository is public.
- Each folder has an owner in `.github/CODEOWNERS`. The owner reviews changes to that folder.

## Hosting

The backend runs on Render. The [API contract doc](https://claude.ai/artifact/X5a1w5naKjQAEDTiXu2Wkj) gives the Render settings for this layout, in the section "Hosting". The frontend host is not chosen yet.
