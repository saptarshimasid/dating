# VYBEME — Setup, Deployment & Security Guide

## Quick Local Development

```bash
npm install
npm run build:packages
npm run dev
```

- Web App: http://localhost:3000
- NestJS API v1: http://localhost:4000/api/v1
- OpenAPI / Swagger UI: http://localhost:4000/api/docs
- Health & Adapter Status: http://localhost:4000/api/v1/health

### Seeded Development Accounts (Password: `Vybeme@2026`)
| Role | Email | Portal |
| --- | --- | --- |
| Member | `marcus@vybeme.app` | `/app` |
| Creator / Host | `elena@vybeme.app` | `/creator` |
| Agency Owner | `agency@vybeme.app` | `/agency` |
| Moderator | `mod@vybeme.app` | `/admin` (Moderation only) |
| Finance Admin | `finance@vybeme.app` | `/admin` (Finance only) |
| Super Admin | `admin@vybeme.app` | `/admin` (Full governance) |

## Docker Infrastructure (PostgreSQL, Redis, MinIO, LiveKit)

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
npx prisma migrate deploy --schema=database/prisma/schema.prisma
```

## Security & Performance Highlights

- **Strict 18+ Enforcement**: Server-side DOB check blocks underage registration before user creation.
- **Separated RBAC**: `MODERATOR` holds zero `FIN_*` permissions; `FINANCE_ADMIN` holds zero `MOD_*` permissions; verified by automated unit tests.
- **Atomic Financial Ledger**: Idempotent virtual gift transactions, authoritative server-side call billing ticks, withdrawal holds, and HMAC-SHA256 webhook verification.
- **Agency Isolation**: Non-super-admin agency queries strictly verify `agency.ownerId === me.id` or membership.
- **Session Hardening**: Scrypt salted password hashes, timing-safe signature comparisons, short-lived JWT access tokens, and single-use rotated refresh tokens.
- **Privacy**: Coarse city/region labels only — exact GPS coordinates are never exposed.
- **Motion Accessibility**: Global `MotionConfig reducedMotion="user"`, CSS `prefers-reduced-motion` rules, and Lenis motion opt-out.
