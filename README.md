# Adveshta Web (auth client)

React 19 + TypeScript + Vite + Tailwind 4 client for **Adveshta.Api**: login, workspace selection, full session handling, and permission-based UI.

## Run

```bash
cp .env.example .env        # VITE_API_URL=http://localhost:5174
npm install
npm run dev                 # http://localhost:5173 (the API allows CORS from this origin)
```

API: `cd ../../Adveshta.Api && dotnet run` (dev seeds `admin@adveshta.local` / `Admin@12345`).

## Flow

`login` -> user-level token (stage `authenticated`) -> `GET /auth/workspaces` -> `POST /auth/select-workspace`
-> workspace-scoped token (stage `tenant_scoped`) -> app. See `AUTH_FLOW.md` for the rationale.

## Structure

| Path | Purpose |
|---|---|
| `src/auth/store.ts` | Zustand store: stage, user, workspace, roles, permissions (source of truth for the stage) |
| `src/auth/AuthProvider.tsx` | Boot/restore session, hydrate from `GET /auth/me`, cross-tab logout sync |
| `src/auth/useAuth.ts` | Actions: `login`, `register`, `selectWorkspace`, `logout` |
| `src/auth/Guard.tsx` / `RequireAccess.tsx` / `Can.tsx` | Route stage guard, route permission gate, inline permission gate |
| `src/auth/permissions.ts` | Permission keys (mirror `Adveshta.Api/Setup/Permissions.cs`) |
| `src/lib/api/client.ts` | Axios + token attach + 401 -> single-flight refresh -> retry once |
| `src/lib/api/session.ts` | Token storage (localStorage when "keep me signed in", else sessionStorage) |

## Token handling

- The API returns the refresh token in the response body, so tokens live in web storage (XSS caveat: keep the app free of unsanitised HTML).
- Refresh tokens **rotate**, and the API revokes all sessions if an old one is replayed. The client therefore never spends one twice: refreshes are single-flight per tab and serialised across tabs with a Web Lock.
- Hiding UI by permission is only UX; the API enforces every permission.
