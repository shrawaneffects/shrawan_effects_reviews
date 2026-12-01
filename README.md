# Shrawan Effects – AI Google Review Generator

Minimal, policy-compliant AI Google Review Generator built with Next.js (static export for `/reviews/`) and an isolated Laravel API backend (`POST /api/reviews/generate`) using OpenAI.

## Local Development & Preview

1. Copy `.env.example` to `.env`:
   - Set `OPENAI_API_KEY=` with your server-side OpenAI key (never commit `.env`).
2. Install dependencies:
   ```powershell
   npm.cmd install
   ```
3. Run tests and static export build:
   ```powershell
   npm.cmd run typecheck
   npm.cmd run test:api
   npm.cmd run build
   ```
4. Preview the static export (`out/`) + local API together at `http://127.0.0.1:3000/reviews/`:
   ```powershell
   npm.cmd run preview
   ```
   Or run hot-reloading Next.js dev mode + local API:
   ```powershell
   npm.cmd run dev
   ```

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for ServerByt cPanel shared hosting deployment, Laravel integration, verification, and rollback steps.
