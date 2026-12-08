# Resolve web

The Next.js front end of [Resolve](../README.md): inbox, ticket view with the Copilot panel, approvals, AI activity
and usage. Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4.

## Run

```bash
cp .env.example .env.local   # API_URL=http://127.0.0.1:8000 (the Laravel API)
npm install
npm run dev                  # open http://localhost:3000 (use localhost, not 127.0.0.1)
```

Without the API: `RESOLVE_MOCK_API=1 npm run dev` serves everything from `src/mocks/` (demo logins
`maya@kestrel.test` / `tom@kestrel.test`, password `password`). Mock mode refuses to start or build in production.

Checks: `npx eslint`, `npx tsc --noEmit`, `npm run build`.

## How it talks to the API

- The browser never sees the API token. `POST /api/auth/login` (a Route Handler) signs in against Laravel and keeps
  the Sanctum token in an httpOnly cookie.
- Browser calls go to `/api/proxy/<path>`, which adds the token and forwards to `${API_URL}/api/<path>`. Only the
  areas in `docs/api-contract.md` are allowed (`tickets`, `refunds`, `ai-actions`, `copilot`, `me`); anything else
  is a 404 before any upstream call. Writes must come from the same origin.
- Server Components read through `src/lib/api/server.ts`; all upstream calls go through `src/lib/api/upstream.ts`
  (timeouts, error mapping, HTML error pages never passed through).
- `src/proxy.ts` sends signed-out visitors to `/login`.

## Layout

```
src/app/(app)/      tickets, tickets/[id], approvals, activity, usage
src/app/api/        auth/login, auth/logout, proxy/[...path]
src/components/     ui, shell, tickets, ticket, copilot, customer, approvals, activity, usage
src/lib/            api/ (server, client, upstream, bff), types.ts, session.ts, format.ts
src/mocks/          in-memory fixtures for RESOLVE_MOCK_API=1
```
