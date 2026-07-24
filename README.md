# MailPilot AI — Local AI Email Automation

A full-stack email operations assistant built with React, Express, PostgreSQL, Ollama, and ChromaDB. Customer content stays on your machine; no paid AI API is required.

## What is included

- JWT register/login with bcrypt password hashing
- Gmail OAuth inbox sync and Gmail SMTP sending
- Automatic attachment download and PDF order extraction
- Ollama email summaries, intent detection, drafts, and email generation
- `nomic-embed-text` embeddings and isolated per-user Chroma collections
- RAG chat over PDF, DOCX, TXT, and Markdown knowledge
- Searchable order management, dashboard analytics, prompt templates, and activity logs
- Scheduled Gmail sync with `node-cron`
- Responsive React SaaS interface

## Windows prerequisites

Install Node.js 20+, PostgreSQL 15+, Python 3.10+, and [Ollama for Windows](https://ollama.com/download/windows). This project intentionally uses no Docker.

Open PowerShell and prepare the local AI models:

```powershell
ollama pull llama3.2
ollama pull nomic-embed-text
```

Install ChromaDB locally (the free open-source server):

```powershell
py -m pip install chromadb
chroma run --path .\chroma-data --port 8000
```

Keep Chroma and Ollama running in their own terminals. Ollama normally starts with Windows; if needed, run `ollama serve`.

## Setup

1. Create a PostgreSQL database:

   ```sql
   CREATE DATABASE ai_email_assistant;
   ```

2. Copy the environment template and edit its values:

   ```powershell
   Copy-Item .env.example .env
   ```

   The backend loads the root `.env` when commands are run from this directory. Set a random `JWT_SECRET` of at least 32 characters and adjust `DATABASE_URL`.

3. Install, generate Prisma Client, migrate, and seed:

   ```powershell
   npm install
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```

4. Start both applications:

   ```powershell
   npm run dev
   ```

Open `http://localhost:5173`. Seed login: `demo@example.com` / `Demo123!`.

## Gmail setup

1. Create a project in Google Cloud Console, enable the Gmail API, and configure an OAuth consent screen.
2. Create a **Web application** OAuth client. Add `http://localhost:4000/api/email/oauth/callback` as an authorized redirect URI.
3. Put the client ID and secret in `.env`, restart the API, then use **Settings → Connect Gmail**.
4. After consent, copy `refresh_token` from the callback response into `GMAIL_REFRESH_TOKEN` and restart.
5. For SMTP sending, enable Google 2-Step Verification, create an app password, then set `GMAIL_USER` and `GMAIL_APP_PASSWORD`.

Google may only return a refresh token on the first consent. The authorization endpoint uses `prompt=consent`; revoke prior app access if a new token is still not returned.

## REST API

All routes except health and auth require `Authorization: Bearer <token>`.

| Area | Endpoints |
|---|---|
| Health/Auth | `GET /api/health`, `POST /api/auth/register`, `POST /api/auth/login` |
| Dashboard | `GET /api/dashboard` |
| Gmail | `GET /api/email`, `POST /api/email/sync`, `GET /api/email/oauth/url`, `GET /api/email/oauth/callback`, `POST /api/email/send` |
| Orders | `GET /api/orders?q=&status=`, `PATCH /api/orders/:id/status` |
| AI | `POST /api/ai/chat`, `POST /api/ai/generate-email`, `POST /api/ai/respond` |
| Knowledge | `GET /api/knowledge`, `POST /api/knowledge` (multipart `file`), `DELETE /api/knowledge/:id` |
| Workspace | `GET /api/logs`, `GET/POST /api/templates`, `DELETE /api/templates/:id`, `GET /api/me` |

## Architecture

`backend/src/modules` contains domain modules. Authentication and orders demonstrate the explicit repository/service boundary; integration-heavy modules expose dedicated services around Gmail, SMTP, Ollama, Chroma, document extraction, and RAG. Routes handle validation and HTTP concerns. Prisma is the persistence boundary, and global middleware handles auth and errors.

Knowledge documents are chunked with overlap, embedded by Ollama, and stored in a Chroma collection scoped to the authenticated user. Chat embeds the question, retrieves the closest chunks, and instructs the local chat model to answer from that context.

## Production notes

- Use HTTPS, a reverse proxy, and a strong secret; restrict CORS via `APP_URL`.
- Store Gmail OAuth credentials encrypted per user for a multi-tenant deployment. The included environment-based credentials are intended for a single local Gmail integration.
- Add refresh-token rotation, rate limiting, malware scanning, and a durable job queue before exposing the service publicly.
- Back up PostgreSQL, `uploads`, and `chroma-data` together.

## Useful commands

```powershell
npm run typecheck
npm run build
npm run db:generate
npm run db:migrate
npm run db:seed
```
