/** ==============================================================
 * 🔥 Cumulative supply totals
 * ---------------------------------------------------------------
 * Shape returned in `supplyTotals` from `GET /v1/dapp/tokenomics`
 * (D13, D14). Every token amount stays a decimal string until
 * parsed with `parseBaseUnits`.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

export interface SupplyTotals {
  /** Active TRON network (`mainnet` or `shasta`). */
  network: string;
  /** Sum of all `Transfer(from, 0x0, value)` events (includes donations and sell pool returns). */
  burnedToZeroBase: string;
  /** Sum of `donateReward()` and sell `FEE/5` returns to `hodlSupply` (net supply change 0). */
  donatedToPoolBase: string;
  /** Net permanent supply reductions (`burnedToZeroBase - donatedToPoolBase`). */
  permanentBurnedBase: string;
  /** Direct `burn()` amounts (subset of `permanentBurnedBase`). */
  directBurnedBase: string;
  /** Net burned portion of `sell()` calls (subset of `permanentBurnedBase`). */
  sellBurnedBase: string;
  /** Lower bound on unminted `0.2 × buy fee` across indexed `buy()` calls. */
  buyFeeUnmintedMinBase: string;
  /** Upper bound on unminted `0.2 × buy fee` across indexed `buy()` calls. */
  buyFeeUnmintedMaxBase: string;
  /** Number of unique supply transactions indexed. */
  eventCount: number;
  /** Last indexed confirmed block timestamp in epoch milliseconds, or `null`. */
  cursorTimestampMs: number | null;
  /** Earliest indexed event timestamp ISO string, or `null`. */
  earliestIndexedAt: string | null;
  /** False until verified against an archive event source from genesis (2022-10-01). */
  completeFromGenesis: boolean;
  /** Retention window caveat from the API indexer. */
  retentionNote: string;
}
