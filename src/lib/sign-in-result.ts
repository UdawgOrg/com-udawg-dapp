/** ==============================================================
 * 🔐 Sign-in result type
 * ---------------------------------------------------------------
 * What a TronLink sign-in attempt ended in.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import type { SessionView } from "./session-view";

/** What a sign-in attempt ended in. A failure carries a sentence for the page. */
export type SignInResult =
  | { status: "signed-in"; session: SessionView }
  | {
      status: "failed";
      reason: "missing" | "locked" | "rejected" | "unsupported" | "server";
      message: string;
    };
