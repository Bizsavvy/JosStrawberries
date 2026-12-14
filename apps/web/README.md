# apps/web

This folder is for the frontend: the landing page, the farmer app, the owner app and the admin app. The frontend developer owns it.

The frontend stack is not chosen yet. When it is, follow these steps:

1. Delete this README.
2. Make the app in this folder with the tool for the chosen stack. Use npm, and do not make a new git repository.
3. Delete `apps/web/package-lock.json` if the tool made one. The repository keeps one lock file, in the root.
4. In the repository root, run `npm install`.
5. Make an `.env.example` file in `apps/web` with the variables below.
6. Write a new README here with the commands to run, test and deploy the frontend.

## Routes

One app serves all four surfaces:

| Route | Surface |
| --- | --- |
| `/` | Landing page |
| `/farmer` | Farmer app |
| `/owner` | Owner app |
| `/admin` | Admin app |

## API types

Import the API types from the contract package:

```ts
import type { paths, components } from '@jos-sg/contract';

type Booking = components['schemas']['Booking'];
```

Run `npm run contract:types` in the repository root first, if `packages/contract/generated/schema.d.ts` does not exist yet.

## Variables for .env.example

Some stacks need a prefix on variables that the browser reads, for example `VITE_` or `NEXT_PUBLIC_`. Add the prefix that the chosen stack needs.

```
API_BASE_URL=http://localhost:3000/api/v1
SOCKET_URL=http://localhost:3000
```
