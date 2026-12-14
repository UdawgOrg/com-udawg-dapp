/** ==============================================================
 * 📤 Send result type
 * ---------------------------------------------------------------
 * What signing and broadcasting a transaction in TronLink ended in.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/** The outcome of one wallet transaction. */
export type SendResult =
  | { status: "sent"; txid: string }
  | {
      status: "failed";
      reason: "no-wallet" | "wrong-network" | "rejected" | "broadcast";
      message: string;
    };
