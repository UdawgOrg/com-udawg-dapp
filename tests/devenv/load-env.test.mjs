/** ==============================================================
 * 🧪 Env loader and env check tests
 * ---------------------------------------------------------------
 * Hermetic tests for `.devenv/lib/load-env.mjs` (file order and
 * "existing values win") and for the committed `.envs/` samples,
 * using a temp folder for the loader. No real env file is needed.
 *
 * HOW TO RUN:
 *   npm run vitest:run
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { envFilesFor, loadEnv } from "../../.devenv/lib/load-env.mjs";
import { repoRoot } from "../../.devenv/lib/tool-lib.mjs";
import { checkEnv } from "../../.devenv/tools/env/check.mjs";

const KEYS = ["UDAWG_T_A", "UDAWG_T_B", "UDAWG_T_C"];

describe("loadEnv", () => {
  let root = "";
  let savedMode;

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "dapp-env-"));
    mkdirSync(path.join(root, ".envs"));
    savedMode = process.env.NODE_ENV;
    for (const key of KEYS) {
      Reflect.deleteProperty(process.env, key);
    }
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
    if (savedMode === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = savedMode;
    }
    for (const key of KEYS) {
      Reflect.deleteProperty(process.env, key);
    }
  });

  it("lists the mode file first, then .env.local, then .env", () => {
    expect(envFilesFor("development")).toEqual([".env.development.local", ".env.local", ".env"]);
  });

  it("loads only existing files, the first value wins, and the shell wins over files", () => {
    process.env.NODE_ENV = "test";
    process.env.UDAWG_T_C = "shell";
    writeFileSync(path.join(root, ".envs", ".env.test.local"), "UDAWG_T_A=mode\n");
    writeFileSync(
      path.join(root, ".envs", ".env"),
      "UDAWG_T_A=base\nUDAWG_T_B=base\nUDAWG_T_C=base\n",
    );
    expect(loadEnv(root)).toEqual([".env.test.local", ".env"]);
    expect(process.env.UDAWG_T_A).toBe("mode");
    expect(process.env.UDAWG_T_B).toBe("base");
    expect(process.env.UDAWG_T_C).toBe("shell");
  });

  it("loads nothing when .envs/ is empty", () => {
    expect(loadEnv(root)).toEqual([]);
  });
});

describe("committed .envs samples", () => {
  it("pass env:check", () => {
    const result = checkEnv(repoRoot);
    expect(result.errors).toEqual([]);
    expect(result.keys).toBeGreaterThanOrEqual(5);
  });
});
