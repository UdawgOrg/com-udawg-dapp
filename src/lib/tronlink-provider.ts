/** ==============================================================
 * 🔗 TronLink provider type
 * ---------------------------------------------------------------
 * The part of the injected `window.tronLink` the dapp uses.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import type { WalletTronWeb } from "./wallet-tron-web";

/** The part of the injected `window.tronLink` the shell uses. */
export interface TronLinkProvider {
  ready?: boolean;
  request: (args: {
    method: "tron_requestAccounts";
  }) => Promise<{ code: number; message?: string } | "" | undefined>;
  tronWeb?: WalletTronWeb | false;
}
