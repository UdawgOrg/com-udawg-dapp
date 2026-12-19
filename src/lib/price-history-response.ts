/** ==============================================================
 * 📊 Price history response
 * ---------------------------------------------------------------
 * Envelope returned by `GET /v1/dapp/tokenomics/history` (D13).
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import type { PriceHistoryPoint } from "./price-history-point";

export interface PriceHistoryResponse {
  network: string;
  bucket: "1m" | "1h" | "1d" | null;
  from: string | null;
  to: string | null;
  limit: number;
  maxPoints: number;
  source: "snapshot" | "none";
  truncated: boolean;
  points: PriceHistoryPoint[];
}
