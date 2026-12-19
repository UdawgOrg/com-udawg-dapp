/** ==============================================================
 * 📈 Price history point
 * ---------------------------------------------------------------
 * Raw or UTC-bucketed reserve/price point returned by
 * `GET /v1/dapp/tokenomics/history` (D13, D14).
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

export interface PriceHistoryPoint {
  bucketStart: string;
  capturedAt: string;
  trxReserveSun: string;
  totalSupplyBase: string;
  hodlSupplyBase: string;
  priceSunPerTrillion: string;
  minPriceSunPerTrillion: string;
  maxPriceSunPerTrillion: string;
  sampleCount: number;
}
