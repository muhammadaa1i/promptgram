# PromptGram frontend

React 19 + Vite + TypeScript, TanStack Query. Spec: `docs/frontend.md`.
Needs Node 22.22.2 or newer on 22, 24.15 or newer on 24, or 26+ (jsdom 31
sets the floor; `npm ci` refuses older ones). The Docker image has it.

| Command             | Does                                                                         |
| ------------------- | ---------------------------------------------------------------------------- |
| `npm run dev`       | Vite on :5173; `/api` goes to `$API_PROXY` (default `http://localhost:8000`) |
| `npm run build`     | type-check, then build into `dist/`                                          |
| `npm run lint`      | ESLint (no warnings) and Prettier check                                      |
| `npm run format`    | Prettier write                                                               |
| `npm run typecheck` | `tsc -b`                                                                     |
| `npm test`          | Vitest, once (`test:watch` to keep it running)                               |
| `npm run coverage`  | Vitest with coverage; fails under 70%                                        |
| `npm run check`     | lint + typecheck + coverage: what CI runs                                    |

Docker (`frontend/Dockerfile`): target `dev` runs Vite for `make dev`;
target `prod` is nginx serving `dist/`, proxying `/api/` to `api:8000` and
falling back to `index.html` for screen paths.
