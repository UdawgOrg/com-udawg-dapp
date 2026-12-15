---
"com-udawg-dapp": minor
---

I added the `.envs/` layout: five documented samples for every variable the dapp reads (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_AUTH_URL`, `NEXT_PUBLIC_TRON_NODE_URL`, `NEXT_PUBLIC_ANALYTICS`, `PORT`, `NPM_DIST_TAG`), `npm run env:init` (also run by `prepare`) and `npm run env:check` (now part of `npm run check`). `next.config.ts` loads `.envs/` with Node's built-in `process.loadEnvFile` before Next inlines the `NEXT_PUBLIC_*` values, and `npm run nextjs:dev` starts on `PORT` (3002 locally) against the local api and auth.
