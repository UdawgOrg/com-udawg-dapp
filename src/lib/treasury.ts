/** ==============================================================
 * 🏦 Treasury type
 * ---------------------------------------------------------------
 * The UDAWG v1 treasury: the `owner` address that receives 60% of
 * every fee, and its UDAWG balance.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/** The owner and its balance; owner is null once ownership is renounced. */
export interface Treasury {
  owner: string | null;
  /** UDAWG base units. */
  balance: bigint;
}
