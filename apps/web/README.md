# apps/web

This folder is the frontend: the landing page, the farmer app, the owner app and the admin app, in one single-page app. The frontend developer owns it.

## Stack

| Part | Tool |
| --- | --- |
| Build and dev server | Vite, React, TypeScript |
| Routes | React Router |
| Server data | TanStack Query |
| API client | openapi-fetch, typed from `packages/contract/openapi.yaml` |
| Mock API | MSW (Mock Service Worker), in the browser |
| Styles | Tailwind CSS v4, with the design tokens in `src/index.css` |
| Components | shadcn/ui (Radix), restyled to the design system, in `src/components/ui` |
| Icons | Lucide |

## Run it

Run these commands in the repository root:

1. `npm install`
2. `npm run contract:types`, to make the API types from the contract.
3. Copy `apps/web/.env.example` to `apps/web/.env`.
4. `npm run web:dev`, then open http://localhost:5173.

With `VITE_USE_MOCKS=true` in `.env`, the app needs no backend. MSW answers the API calls in the browser with the data in `src/mocks/data.ts`. To use the real API, set `VITE_USE_MOCKS=false` and set `VITE_API_BASE_URL` to the backend.

| Command (root) | What it does |
| --- | --- |
| `npm run web:dev` | Starts the dev server on port 5173 |
| `npm run web:build` | Type-checks, then builds to `apps/web/dist` |
| `npm run web:preview` | Serves the build, to check it before a deploy |
| `npm run web:typecheck` | Type-checks only |

## Routes

| Route | Area |
| --- | --- |
| `/` | Landing page |
| `/farmer` | Farmer app |
| `/owner` | Owner app |
| `/admin` | Admin app |
| `/design-system` | Every token and component on one page. Not linked from the app. |

Add each screen as a child of its area in `src/app/router.tsx`. The pages in `src/pages` are placeholders that only prove the data path works. Replace them with the designs.

## Folders

| Folder | What it holds |
| --- | --- |
| `src/app` | Router, area layout, route error page |
| `src/pages` | One folder for each area |
| `src/components/ui` | Design system components (restyled shadcn/ui) |
| `src/components` | Product components: `FloatingTabBar`, `StatusBadge`, `Wordmark`, `QueryState` |
| `scripts` | `shadcn-px.mjs`, which converts new shadcn components to the design scale |
| `src/lib` | API client, log-in tokens, query client, types, money and time format, status words, `cn` |
| `src/mocks` | MSW handlers and seed data |

## Design system

The rules are in [docs/design/design-system.md](../../docs/design/design-system.md). In short:

- Spacing base is 1 px, so `p-17` is 17 px. Use only 4, 6, 10, 17, 27, 44, 72, 116.
- Text sizes are `text-13`, `text-16`, `text-20`, `text-26`, `text-33`, `text-42`, `text-53`. Tailwind's default sizes (`text-sm` and so on) are turned off.
- Import `cn` from `@/lib/utils`, not from the `cn` package.
- To add a shadcn component, run these in `apps/web`, then restyle the file:

  ```powershell
  npx shadcn@latest add <name>
  node scripts/shadcn-px.mjs src/components/ui/<name>.tsx
  ```

## Call the API

```tsx
import { useQuery } from '@tanstack/react-query';
import { api, unwrap } from '../lib/api';

const unit = useQuery({
  queryKey: ['unit', id],
  queryFn: () => unwrap(api.GET('/units/{id}', { params: { path: { id } } })),
});
```

- `api` takes paths, parameters and bodies from the contract. A wrong field is a TypeScript error.
- `unwrap` returns the data, or throws an `ApiError` with the contract's error shape. `error.fieldErrors` maps field names to messages, for forms.
- Short type names, such as `Booking` and `Unit`, are in `src/lib/types.ts`.
- Money comes as whole kobo. Show it with `formatMoney`. Times come in UTC. Show them with `formatDateTime`, which uses West Africa Time.

## Log-in tokens

After log-in, register or a phone check, call `setTokens` from `src/lib/auth.ts`. The access token stays in memory. The refresh token is kept in `localStorage`, so a reload keeps the user logged in. When a call returns 401, the client refreshes the tokens once and sends the call again. If the refresh fails, it ends the session. Use `onSessionEnded` to send the user to the log-in page.

## Mocks

- Log in with any phone number from `src/mocks/data.ts` and any password of 8 or more characters. The phone code is always `123456`.
- The mocks do not check roles. Without a log-in, `/owner` routes act as the owner Amina (Plateau Cold Hub), and `/bookings` acts as the farmer Musa.
- When a screen needs an endpoint that is not mocked yet, add a handler in `src/mocks/handlers.ts`. The browser console shows a warning for each call that no handler answers.
- Data changes, such as a new account, last until the page reloads.

## Deploy on Render

Make a Render static site from this repository:

| Setting | Value |
| --- | --- |
| Root directory | Empty |
| Build command | `npm ci && npm run contract:types && npm run web:build` |
| Publish directory | `apps/web/dist` |
| Rewrite rule | Source `/*`, destination `/index.html`, action Rewrite. Without it, a reload on `/farmer` gives 404. |
| Build filters | `apps/web/**` and `packages/contract/**` |
| Environment | `VITE_API_BASE_URL`, `VITE_SOCKET_URL`, `VITE_USE_MOCKS` |

Vite puts the `VITE_` values into the built files, so they are public. Never put a secret in them. The backend must add the site's address to `CORS_ORIGINS`.
