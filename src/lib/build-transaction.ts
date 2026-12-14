/** ==============================================================
 * 🧱 Build-transaction type
 * ---------------------------------------------------------------
 * A function that builds one unsigned transaction for an address
 * with a @udawgorg/contracts builder on TronLink's node.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import type { TronWebLike } from "@udawgorg/contracts";

/** Builds the unsigned transaction for `from` on TronLink's node. */
export type BuildTransaction = (tronWeb: TronWebLike, from: string) => Promise<unknown>;
