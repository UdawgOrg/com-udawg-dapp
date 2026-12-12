/** ==============================================================
 * 🔌 Connect result type
 * ---------------------------------------------------------------
 * What a TronLink connect attempt ended in.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/** What a connect attempt ended in. */
export type ConnectResult =
  | { status: "connected"; address: string }
  | { status: "missing" }
  | { status: "rejected"; message: string }
  | { status: "locked" };
