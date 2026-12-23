# VYBEME — *Meet Beyond the Moment.*

Premium AI-powered dating, 1-to-1 video calling, live streaming, PK battles, Party Rooms, virtual gifting, and creator monetization platform for adults aged 18+.

## Monorepo Layout

- `apps/web` — Next.js App Router frontend (Public site, User App, Creator Studio, Agency Portal, Super Admin Console)
- `services/api` — NestJS modular REST API v1 + Socket.IO WebSocket Gateway + Swagger OpenAPI
- `packages/config` — Brand tokens, RBAC permission matrix, catalogs, creator levels, recharge packages
- `packages/types` — Shared TypeScript contracts & WebSocket event payloads
- `packages/validation` — Shared Zod schemas (18+ gate, onboarding, gifts, messaging, reports, withdrawals)
- `database/` — Normalized PostgreSQL Prisma schema (`35+` tables), SQL DDL migration, seed script
- `infrastructure/` — Docker Compose (PostgreSQL, Redis, MinIO, LiveKit)
- `documentation/` — Architecture, WebSocket contracts, setup, deployment & security guides

## Run Locally

```bash
npm install
npm run build:packages
npm run dev
```

Run automated security & financial invariant tests:

```bash
npm test
```

See [documentation/setup-guide.md](documentation/setup-guide.md) for seeded demo accounts, Swagger docs, and Docker infrastructure setup.
