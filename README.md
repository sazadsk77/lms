# LMS v3 — Multi-School Learning Management System

Enterprise multi-school Learning Management System frontend built with React, Vite, strict TypeScript, Tailwind CSS, TanStack Query, React Router, and Axios, connected strictly to the authoritative PHP REST API (`https://lms.childinfo.in/lms_v3`).

## Governance & Documentation
- Master rules and session protocol: [AGENTS.md](./AGENTS.md)
- Roadmap (18 active phases): [docs/MASTER_ROADMAP.md](./docs/MASTER_ROADMAP.md)
- Verified OpenAPI specification: [docs/api/openapi.json](./docs/api/openapi.json) (`46` paths, `63` operations)
- Deferred features: [docs/DEFERRED_FEATURES.md](./docs/DEFERRED_FEATURES.md)

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` if custom overrides are needed (never commit `.env`):
   ```bash
   cp .env.example .env
   ```
3. Start development server (`http://localhost:5173`):
   ```bash
   npm run dev
   ```

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server on port `5173` |
| `npm run build` | Run TypeScript project build and Vite production bundle |
| `npm run preview` | Preview production bundle locally |
| `npm run lint` | Run ESLint across the repository |
| `npm run typecheck` | Run strict TypeScript type checking (`tsc --noEmit`) |
| `npm run test` | Run Vitest unit & component tests |
| `npm run test:coverage` | Run Vitest with v8 coverage report |
| `npm run test:e2e` | Run Playwright browser smoke tests |
| `npm run format` | Format `src/` and `tests/` with Prettier |
| `npm run format:check` | Check Prettier formatting |
