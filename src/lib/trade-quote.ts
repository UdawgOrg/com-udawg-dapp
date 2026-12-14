/** ==============================================================
 * 💱 Trade quote type
 * ---------------------------------------------------------------
 * A quote for one buy or sell on UDAWG v1, in bigint base units.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import type { TradeSide } from "./trade-side";

/** A quote: what goes in, what comes out, and the fee. */
export interface TradeQuote {
  side: TradeSide;
  /** Sun for a buy, UDAWG base units for a sell. */
  input: bigint;
  /** UDAWG base units for a buy, sun for a sell. */
  out: bigint;
  /** The fee in UDAWG base units. */
  tax: bigint;
  /** True when a buy is a whole multiple of 108 TRX and gets the 1% bonus. */
  bonus: boolean;
}
