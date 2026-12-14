/** ==============================================================
 * 👛 Wallet tronWeb type
 * ---------------------------------------------------------------
 * The part of TronLink's injected `tronWeb` the dapp uses: the
 * selected address, message signing for sign-in, and building,
 * signing and broadcasting a transaction. TronLink shows every
 * signature to the user first; the dapp never holds a key (D2).
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import type { TronWebLike } from "@udawgorg/contracts";

/** TronLink's injected tronWeb, as far as the dapp uses it. */
export interface WalletTronWeb {
  defaultAddress?: { base58?: string | false };
  /** The node TronLink talks to; tells mainnet from Nile or Shasta. */
  fullNode?: { host?: string };
  transactionBuilder?: TronWebLike["transactionBuilder"];
  trx?: {
    /** TIP-191 message signing; TronLink shows the text before it signs. */
    signMessageV2?: (message: string) => Promise<string>;
    /** Signs a transaction after the user approves it in TronLink. */
    sign?: (transaction: unknown) => Promise<unknown>;
    /** Broadcasts a signed transaction. */
    sendRawTransaction?: (
      signed: unknown,
    ) => Promise<{ result?: boolean; txid?: string; code?: string; message?: string }>;
  };
}
