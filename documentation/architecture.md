# VYBEME — System & Monorepo Architecture

```mermaid
flowchart TD
    Web["Next.js App Router (Public + User + Creator + Agency + Admin)"]
    API["NestJS Modular REST API v1 (:4000)"]
    WS["Socket.IO WebSocket Gateway"]
    LK["LiveKit / WebRTC SFU"]
    PG[("PostgreSQL (Prisma ORM)")]
    RD[("Redis (Presence / Queues / PubSub)")]
    S3[("S3 / MinIO Object Storage")]
    PAY["Payments (Razorpay / Cashfree / IAP)"]
    AI["OpenAI / Translation / Moderation"]

    Web -->|REST HTTPS + JWT| API
    Web -->|WSS Socket.IO| WS
    Web -->|Media Streams| LK
    API --> PG
    API --> RD
    API --> S3
    API --> PAY
    API --> AI
    API --> LK
    WS --> RD
```

## Interconnected Applications

All four applications share identity, RBAC permissions, atomic wallet infrastructure, design tokens, and OpenAPI/Zod contracts inside a single maintainable monorepo:
- **Public Marketing Website** (`/`, `/about`, `/how-it-works`, `/discover`, `/live`, `/features`, `/become-creator`, `/safety`, `/guidelines`, `/help`, `/contact`, `/privacy`, `/terms`, `/login`, `/register`)
- **Authenticated User Application** (`/onboarding`, `/app/*`)
- **Creator & Host Studio** (`/creator`)
- **Agency Management Portal** (`/agency`)
- **Administration & Governance Console** (`/admin`)

## Adapter Honesty Policy

Unconfigured third-party integrations NEVER fabricate live responses:
- `DATA_STORE_MODE=auto`: Uses clearly labeled local dev persistence when PostgreSQL is omitted; switch to `postgres` in staging/production.
- `LIVEKIT_API_KEY`: Generates real HMAC-SHA256 LiveKit room tokens when set; otherwise exposes `mediaMode: "webrtc-dev-preview"`.
- `PAYMENT_MODE=dev_sandbox`: Simulates server-side verification without charging money; production finalizes exclusively via HMAC-verified provider webhooks (`Razorpay`, `Cashfree`, `Apple IAP`, `Google Play`).
- `OPENAI_API_KEY`: Switches AI services between `openai` and `dev_heuristic`.
