<div align="center">

# 📰 Hills & Quills — Backend

**A production-grade news & content publishing platform for the Uttarakhand region (Garhwal & Kumaon).**

Built by **BasicTech** as a bespoke engagement for a regional media client, showcased here with permission.

[![Node](https://img.shields.io/badge/Node.js-22.x-339933?logo=node.js&logoColor=white)](#)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](#)
[![Express](https://img.shields.io/badge/Express-5.x-000000?logo=express&logoColor=white)](#)
[![MySQL](https://img.shields.io/badge/MySQL-8.x-4479A1?logo=mysql&logoColor=white)](#)
[![Jest](https://img.shields.io/badge/Jest-30-C21325?logo=jest&logoColor=white)](#)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)](#)
[![Azure](https://img.shields.io/badge/Azure-Blob%20Storage-0078D4?logo=microsoftazure&logoColor=white)](#)

</div>

---

## 📖 About the Project

**Hills & Quills** is a full-featured, multi-role news publishing platform commissioned by a regional media house covering the hills of **Uttarakhand**. The system powers everything from an author's first keystroke to a reader's daily scroll:

- **Authors** draft articles, upload cover images, tag content, and submit for review.
- **Editors & Super-admins** triage a submission queue, approve/reject with reasons, curate *Top News*, and manage authors, ads, and web stories.
- **Readers** consume the public site — trending pieces, region-filtered feeds (Garhwal / Kumaon), full-text search, tag pages, and swipeable Instagram-style **web stories**.
- **Advertisers** get slot-managed ad placements integrated into the same catalog.

The backend is the single source of truth: a **TypeScript + Express 5** service on **MySQL 8**, backed by an aggressive test suite, structured logging, layered caching, and cloud-native storage on **Azure Blob** (with Cloudinary fallback).

> This repository is a **public showcase** of BasicTech's engineering approach. The client (a working newsroom) authorized publication of this reference implementation to demonstrate our delivery quality. Business-sensitive data, secrets, and proprietary content have been stripped.

---

## ✨ Highlights

| | |
|---|---|
| 🧱 **Layered clean architecture** | Routes → Controllers → Repositories → MySQL, with explicit `IRepository` interfaces per aggregate. |
| 🧪 **TDD with 16K+ LOC of tests** | Unit + integration tests co-located with source; ~2× more test code than production code. |
| 🐳 **Real-DB integration tests** | Testcontainers spins up an ephemeral MySQL 8 per test suite — no mocks lying about SQL. |
| 🎯 **Result-typed error handling** | `neverthrow` `Result<T, RequestError>` end-to-end — no throw-and-pray. |
| 🛡️ **Zod-validated requests** | Every route input is parsed & typed at the edge; the rest of the code trusts its arguments. |
| 🔐 **Role-based JWT auth** | Access + refresh tokens, `super`/`editor` admin tiers, and per-author ownership checks. |
| ⚡ **LRU + route cache** | Hot public endpoints memoized behind a middleware; cache-aware invalidation on writes. |
| 🚦 **Rate limiting & CORS** | `express-rate-limit` at the app edge; configurable origin allow-list. |
| ☁️ **Cloud storage** | Azure Blob primary, Cloudinary secondary, Multer streaming for cover images & story slides. |
| 📈 **Structured logs** | Winston child loggers scoped per module (`@article.repository`, etc.) for grep-friendly diagnostics. |
| 🐋 **One-command Docker stack** | `docker-compose up` gives you API + MySQL + seed data. |

---

## 🏛️ Architecture

### High-level system view

```mermaid
flowchart LR
    subgraph Clients
        WEB["🖥️  Public Web / SSR"]
        CMS["✍️  Author & Admin CMS"]
        MOB["📱  Mobile Web Stories"]
    end

    subgraph Edge["Edge Layer"]
        RL["Rate Limit\n(express-rate-limit)"]
        CORS["CORS + Cookies"]
    end

    subgraph API["Hills & Quills API — Express 5 + TS"]
        direction TB
        R["Routes\n(Zod-validated)"]
        C["Controllers\n(orchestration)"]
        S["Services\n(email, jwt, upload)"]
        REPO["Repositories\n(neverthrow Result<T,E>)"]
        MW["Middleware\n(auth · cache · error · upload)"]
    end

    subgraph Data
        DB[("MySQL 8\narticles · authors · admins\nads · web_stories · tags\narticle_views")]
        CACHE[["LRU Cache\n(hot public reads)"]]
    end

    subgraph Cloud["External Services"]
        BLOB[("Azure Blob\nStorage")]
        CDN[("Cloudinary")]
        SMTP[("SMTP\nnodemailer")]
    end

    WEB --> RL
    CMS --> RL
    MOB --> RL
    RL --> CORS --> R
    R --> MW --> C
    C --> S
    C --> REPO
    REPO --> DB
    C -.reads.-> CACHE
    S --> BLOB
    S --> CDN
    S --> SMTP
```

### Request lifecycle

```mermaid
sequenceDiagram
    autonumber
    participant Client
    participant Edge as Rate-limit / CORS
    participant Route as Router + Zod
    participant Auth as auth.middleware
    participant Ctrl as Controller
    participant Repo as Repository
    participant DB as MySQL

    Client->>Edge: HTTP request
    Edge->>Route: Pass allowed traffic
    Route->>Route: validateRequest(schema)
    Route->>Auth: authenticate / requireAdmin
    Auth->>Ctrl: attach req.user
    Ctrl->>Repo: call typed method
    Repo->>DB: parameterized SQL
    DB-->>Repo: RowDataPacket / ResultSetHeader
    Repo-->>Ctrl: Result<T, RequestError>
    Ctrl-->>Client: successResponse(...) or ERRORS.X
```

### Domain model (simplified)

```mermaid
erDiagram
    AUTHORS ||--o{ ARTICLES : "writes"
    ADMINS  ||--o{ ARTICLES : "moderates"
    ARTICLES ||--o{ ARTICLE_TAGS : "has"
    TAGS ||--o{ ARTICLE_TAGS : "labels"
    ARTICLES ||--|| ARTICLE_VIEWS : "counts"
    ARTICLES }o--|| REGIONS : "belongs to"
    WEB_STORIES ||--o{ WEB_STORY_TAGS : "has"
    ADS ||--|| SLOTS : "occupies"

    ARTICLES {
        int id PK
        int author_id FK
        text title
        longtext content
        varchar category
        varchar region
        enum status "draft|pending|approved|rejected"
        text rejection_reason
        datetime publish_date
    }
    AUTHORS {
        int id PK
        varchar email
        varchar password_hash
        text about
        varchar profession
        bool is_active
    }
    ADMINS {
        int id PK
        varchar email
        varchar password_hash
        enum role "super|editor"
    }
```

### Folder structure

```
src/
├── app.ts                    # Express bootstrap, route mounting, health checks
├── config/                   # Env parsing & typed configuration
├── database/                 # Pool, schema DDL (01-tables.sql), seed (02-data.sql)
├── models/                   # Table names, DDL constants & TS interfaces
├── repositories/             # SQL access layer — one file per aggregate, all Result-typed
├── controller/               # HTTP orchestration, no SQL, no framework leakage
├── routes/                   # Express routers + per-route Zod schemas
├── middleware/               # auth · cache · error · rate-limit · upload · validate-request
├── services/                 # Side-effect boundaries (email, JWT, cloud storage)
├── utils/                    # logger, response envelope, ERRORS catalog, jwt helpers
├── types/                    # Shared enums: Region, Category, Status, …
└── __tests__/
    └── integration/          # End-to-end tests booting the router + testcontainers MySQL
```

Every layer has a single, explicit responsibility. Controllers never touch SQL; repositories never touch `req`/`res`. That boundary is what makes the test pyramid work.

---

## 🧪 Test-Driven Development

TDD wasn't a marketing bullet on this project — it's how the code was actually written. The repo currently ships **~11K lines of test code against ~5.7K lines of production code (nearly 2:1)**, and every domain aggregate has three layers of coverage.

### The test pyramid we actually built

```mermaid
flowchart TB
    subgraph Layer3["🔺 Integration — src/__tests__/integration/"]
        I1["Full router bootstrapped in-process\n+ real MySQL via Testcontainers\n+ real JWT + bcrypt round-trip"]
    end
    subgraph Layer2["🔸 Route tests — *.route.test.ts"]
        R1["Supertest hits mounted routers\nZod validation exercised\nAuth middleware exercised"]
    end
    subgraph Layer1["🔹 Repository tests — *.repository.test.ts"]
        DB1["Real MySQL 8 in Docker (Testcontainers)\nSchema created from model DDL\nSeeded & reset per test"]
    end
    subgraph Layer0["🟢 Controller tests — *.controller.test.ts"]
        U1["Repositories mocked\nBusiness logic & error mapping\nZero I/O — fastest feedback"]
    end
    Layer0 --> Layer1 --> Layer2 --> Layer3
```

| Layer | File pattern | What it proves | Tools |
|---|---|---|---|
| **Controller (unit)** | `src/controller/*.test.ts` | Business rules, ownership checks, Result → HTTP mapping | Jest, mocked repositories |
| **Repository (integration)** | `src/repositories/*.test.ts` | The SQL is actually correct against real MySQL — indices, joins, FKs, fulltext | Jest + **Testcontainers** MySQL 8 |
| **Route (integration)** | `src/routes/*.test.ts` | Zod schemas, middleware pipeline, HTTP semantics | Jest + **Supertest** |
| **End-to-end** | `src/__tests__/integration/*.ts` | Full slice: router → controller → repo → real DB with JWT-signed requests | Jest + Supertest + Testcontainers |

### The workflow, per feature

1. **Red** — Write a route or repository test describing the new behavior. Run it. Watch it fail with a clear reason.
2. **Green** — Add the model / DDL / SQL / controller code just to pass the failing test.
3. **Refactor** — Extract, dedupe, tighten types. Re-run the suite; nothing should regress.
4. **Cover the edges** — Adverse paths (auth denied, ownership mismatch, DB error, invalid input) each get their own test, all mapped through the `ERRORS` catalog.
5. **Promote** — Once repo + controller tests are green, an end-to-end integration test in `__tests__/integration/` locks the contract.

### Why Testcontainers?

Mocking `mysql2` felt cheap and lied about production behavior — foreign keys, ENUMs, `FULLTEXT` search, `ON UPDATE CURRENT_TIMESTAMP`, and index-driven queries only tell the truth against a real MySQL server. Every repository suite:

1. Spins up `mysql:latest` in Docker
2. Applies the exact DDL from `models/*.model.ts` (same code that provisions prod)
3. Seeds deterministic fixtures per test
4. Resets tables between cases

That means a green repository test is a real guarantee, not a mock's opinion.

### Running the suite

```bash
npm test                            # full suite (spins up MySQL containers)
npm test -- article                 # only tests matching "article"
npm test -- --coverage              # with coverage report
```

> Testcontainers requires a running Docker daemon.

---

## 🛠️ Tech Stack

**Runtime & language:** Node.js 22, TypeScript 5.8, ESM-first, `tsx` for zero-build dev loop.

**HTTP:** Express 5, `express-rate-limit`, `cors`, `cookie-parser`, `multer` (+ `multer-storage-cloudinary`).

**Data:** MySQL 8 via `mysql2/promise` pool. Full-text indexes on articles. Hand-written SQL — no ORM tax.

**Validation & errors:** `zod` at every route boundary; `neverthrow` for domain results; a single `ERRORS` catalog for consistent client-facing shapes.

**Auth:** `jsonwebtoken` (access + refresh), `bcryptjs` (cost-12 hashes), role-scoped middleware (`authenticate`, `requireAdmin`, super vs. editor).

**Caching:** `lru-cache` behind a `cacheMiddleware` for hot public reads (trending, top news, region feeds).

**Storage:** Azure Blob Storage primary, Cloudinary secondary, streamed uploads.

**Email:** `nodemailer` for author onboarding, password resets, and moderation notifications.

**Observability:** `winston` structured logs with per-module child loggers.

**Testing:** Jest 30, `ts-jest` (ESM preset), `supertest`, `testcontainers`.

**Tooling:** ESLint 9 + `@typescript-eslint`, Prettier, Docker & Docker Compose.

---

## 🚀 Getting Started

### Prerequisites

- Docker & Docker Compose *(recommended)*
- Or Node.js 22+ and a local MySQL 8 instance

### One-shot: Docker Compose

```bash
docker-compose up --build
```

This provisions two containers:

- **`mysql_db`** — MySQL 8, pre-loaded with schema (`src/database/01-tables.sql`) and seed data (`src/database/02-data.sql`).
- **`hills-quills-backend`** — the API on `http://localhost:3000` with hot reload via `tsx watch`.

Health check: [`http://localhost:3000/health`](http://localhost:3000/health).

### Local development (without Docker)

```bash
npm install
cp .env.example .env             # then fill in values
npm run dev                      # tsx watch — hot reload
# or
npm run build && npm start       # tsc → dist/ → node
```

### Environment variables

Create `.env` in the project root:

```bash
# Server
PORT=3000
CORS_ORIGIN=*

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=user
DB_PASSWORD=password
DB_NAME=hills_quills

# Auth
JWT_SECRET=change-me
JWT_EXPIRES_IN=36w

# Storage (Azure primary, Cloudinary optional fallback)
AZURE_STORAGE_CONNECTION_STRING=...
CONTAINER_NAME=images
FILE_CREATION_SECRET_KEY=...

# Email
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=...
SMTP_PASSWORD=...
```

> ⚠️ The `docker-compose.yml` in this repo contains **placeholder secrets for local development only**. Never reuse them in production; rotate any credentials before deploying.

---

## 🔗 API Surface (excerpt)

Full contracts live alongside each router in `src/routes/`. A high-level map:

### Public — no auth

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/articles/public` | Paginated approved articles |
| `GET` | `/api/articles/public/search?query=` | Full-text article search |
| `GET` | `/api/articles/public/top` | Curated top news |
| `GET` | `/api/articles/public/trending` | Trending (by views + recency) |
| `GET` | `/api/articles/public/region/:region` | Region-filtered feed (Garhwal / Kumaon / …) |
| `GET` | `/api/articles/public/tag/:tag` | Tag-filtered feed |
| `GET` | `/api/web_stories/public` | Web stories feed |
| `GET` | `/api/ads/active` | Active ad slots |

### Author — JWT (author role)

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/author/signup` · `/login` · `/refresh` | Onboarding & sessions |
| `POST` | `/api/articles` | Create draft |
| `PATCH` | `/api/articles/:id` | Update owned draft |
| `POST` | `/api/articles/:id/submit` | Submit for review |
| `GET` | `/api/articles/mine` | Author's own articles |

### Admin — JWT (super / editor)

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/admin/login` · `/signup` (super only) | Admin sessions |
| `POST` | `/api/articles/admin/bulk/approve` | Bulk approve pending |
| `POST` | `/api/articles/admin/bulk/delete` | Bulk delete |
| `POST` | `/api/articles/admin/bulk/top` | Mark as top news |
| `DELETE` | `/api/articles/admin/bulk/top` | Unmark top news |
| `POST` | `/api/articles/:id/reject` | Reject with reason |
| `*` | `/api/ads/*`, `/api/web_stories/*`, `/api/tags/*` | Full CRUD for ancillary content |

---

## 🧭 Engineering Principles Baked In

- **Fail loudly at the edge, quietly inside.** Zod parses input once; the rest of the code trusts its types.
- **Explicit over clever.** Hand-written SQL beats a leaky ORM. Every query is grep-able.
- **Errors are values.** `Result<T, RequestError>` from `neverthrow` — no thrown exceptions crossing layer boundaries.
- **The database is the contract.** Repository integration tests hit a real MySQL; if the schema drifts, tests scream.
- **Small pure controllers.** Controllers translate HTTP ↔ domain; they don't compute business rules mid-request.
- **Cache reads, never writes.** Public GETs are memoized; any mutation invalidates the impacted keys.
- **Every route is documented in code.** The Zod schema *is* the OpenAPI spec — no drift possible.

---

## 🗺️ Roadmap

- OpenAPI generation from the existing Zod schemas
- Soft-delete (`is_deleted`) with restore endpoints
- District-level (below region) taxonomy
- Read-replica routing for the public feed
- CI matrix: Node 22 / 24 × MySQL 8 / 9
- Playwright-based end-to-end tests against a staged deployment

---

## 🏢 About BasicTech

**Hills & Quills** was designed, built, tested, and shipped by **[BasicTech](https://basictech.co)** — a boutique product-engineering consultancy that helps ambitious teams ship production software they can trust.

We specialize in:

- 🧠 **Product-minded backend engineering** — TypeScript, Node.js, Go, Python.
- 🧪 **Testing culture** — TDD, real-database integration tests, CI you can actually rely on.
- ☁️ **Cloud-native delivery** — Azure, AWS, GCP, Kubernetes, Docker.
- 🧭 **From zero to launch** — greenfield MVPs, legacy modernization, and everything between.

If you'd like something like this built for your team, we'd love to talk.
📧 **pranavpandey1998developer@gmail.com** — or open an issue on this repo and we'll get back to you.

---

## 📄 License

Released under the **MIT License**. See [`LICENSE`](./LICENSE) for details.

The client granted BasicTech permission to publish this reference implementation. Client branding, real content, and production credentials have been removed.

---

<div align="center">

**Built with care in the hills. 🏔️**

</div>
