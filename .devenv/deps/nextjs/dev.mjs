#!/usr/bin/env node

/** ==============================================================
 * 🧪 Next.js dev
 * ---------------------------------------------------------------
 * Starts the Next.js dev server with hot reload. It loads
 * `./.envs/` first (Node's built-in `process.loadEnvFile`), so the
 * `NEXT_PUBLIC_*` values and `PORT` come from
 * `.envs/.env.development.local` (local port 3002). When `PORT` is
 * set and no `--port`/`-p` is forwarded, it passes `--port $PORT`.
 * Extra flags (for example `--port 3005`) go after `--`.
 *
 * HOW TO RUN:
 *   npm run nextjs:dev
 *   npm run nextjs:dev -- --port 3005
 *   node .devenv/deps/nextjs/dev.mjs
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `nextjs:dev` — local dev server.
 *
 * @module nextjs-dev
 */

import { loadEnv } from "../../lib/load-env.mjs";
import { forwardedArgs, runTool } from "../../lib/tool-lib.mjs";

loadEnv();

const forwarded = forwardedArgs();
const hasPort = forwarded.some(
  (arg) => arg === "--port" || arg === "-p" || arg.startsWith("--port="),
);
const port = process.env.PORT?.trim();
const portArgs = port && !hasPort ? ["--port", port] : [];

process.exitCode = runTool({
  label: "nextjs:dev",
  bin: "next",
  args: ["dev", ...portArgs].concat(forwarded),
});
