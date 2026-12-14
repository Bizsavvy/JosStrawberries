# packages/contract

`openapi.yaml` is the API contract between the frontend and the NestJS backend, in OpenAPI 3.1 format. The readable version, with the reasons for each rule, is the doc [Jos Strawberries and Greens: API contract](https://claude.ai/artifact/X5a1w5naKjQAEDTiXu2Wkj). The product rules are in [Jos Strawberries and Greens: MVP product requirements](https://claude.ai/artifact/GYJQYxCEaMQ4xCDm3pkMNz).

The file does not describe two parts of the contract, because OpenAPI cannot describe them. The Socket.IO events are listed at the top of the file. The MQTT device messages are in the doc, in the section "Readings and alerts".

## View the contract

Open [Swagger Editor](https://editor.swagger.io) and paste the contents of `openapi.yaml`. The editor shows every endpoint with its request and response.

## Commands

Run these commands in the repository root:

| Command | What it does |
| --- | --- |
| `npm run contract:lint` | Makes sure that `openapi.yaml` is valid |
| `npm run contract:types` | Makes the TypeScript types in `generated/schema.d.ts` |
| `npx @stoplight/prism-cli mock packages/contract/openapi.yaml` | Runs a mock API on port 4010 that answers with the examples in the file |

The frontend imports the types as `@jos-sg/contract`. See `apps/web/README.md`.

## Use it in the backend

The backend publishes live Swagger docs at `/api/docs` with `@nestjs/swagger`. Make sure that each endpoint, field and status code there matches this file.

Declare the route `/owner/bookings/lookup` before `/owner/bookings/:id`. If you do not, NestJS reads `lookup` as an id.

## Change the contract

1. Propose the change in the contract doc, as a comment or an edit.
2. When the frontend and the backend agree, change `openapi.yaml` to match the doc.
3. Run `npm run contract:lint` and `npm run contract:types`.
4. Commit `openapi.yaml` and the new types in one pull request.
