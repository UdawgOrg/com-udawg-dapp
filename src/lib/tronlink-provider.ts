/** ==============================================================
 * 🔗 TronLink provider type
 * ---------------------------------------------------------------
 * The part of the injected `window.tronLink` the dapp uses.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/** The part of the injected `window.tronLink` the shell uses. */
export interface TronLinkProvider {
  ready?: boolean;
  request: (args: {
    method: "tron_requestAccounts";
  }) => Promise<{ code: number; message?: string } | "" | undefined>;
  tronWeb?:
    | {
        defaultAddress?: { base58?: string | false };
        /** TIP-191 message signing; TronLink shows the text before it signs. */
        trx?: { signMessageV2?: (message: string) => Promise<string> };
      }
    | false;
}
