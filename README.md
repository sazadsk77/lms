## lms 
local setup with the api connected 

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
