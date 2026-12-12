/** ==============================================================
 * 🪟 TronLink window type
 * ---------------------------------------------------------------
 * The globals TronLink adds to `window`.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import type { TronLinkProvider } from "./tronlink-provider";

/** The globals TronLink adds to `window`. */
export interface TronLinkWindow {
  tronLink?: TronLinkProvider;
}
