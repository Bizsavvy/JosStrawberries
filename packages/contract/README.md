# packages/contract

`openapi.yaml` is the API contract between the frontend and the NestJS backend, in OpenAPI 3.1 format. The readable version, with the reasons for each rule, is [docs/api-contract.md](../../docs/api-contract.md). The product rules are in [docs/prd.md](../../docs/prd.md).

The file does not describe two parts of the contract, because OpenAPI cannot describe them. The Socket.IO events are listed at the top of the file. The MQTT device messages are in [docs/api-contract.md](../../docs/api-contract.md#mqtt-messages-hardware-to-backend).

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

1. Change `docs/api-contract.md` and `openapi.yaml` together, so they say the same thing.
2. Run `npm run contract:lint` and `npm run contract:types`.
3. Commit both files and the new types in one pull request.
4. Merge only when the frontend and the backend both approve.
