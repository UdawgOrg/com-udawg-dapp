/** ==============================================================
 * 👛 Wallet transactions
 * ---------------------------------------------------------------
 * Builds an unsigned transaction with @udawgorg/contracts on
 * TronLink's own node, has TronLink sign it (the user approves
 * it there), and broadcasts it. The dapp never holds a key (D2).
 * It refuses to build anything unless TronLink is on mainnet,
 * where UDAWG v1 lives.
 *
 * HOW TO RUN:
 *   import { walletTronWeb, signAndSend } from "@/lib/wallet";
 *   const result = await signAndSend(window, (tw, from) => buildUdawgV1Buy(tw, "mainnet", from, sun));
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import type { TronWebLike } from "@udawgorg/contracts";
import type { BuildTransaction } from "./build-transaction";
import type { SendResult } from "./send-result";
import { detectTronLink, selectedAddress, type TronLinkWindow } from "./tronlink";
import type { WalletTronWeb } from "./wallet-tron-web";

export type { BuildTransaction, SendResult, WalletTronWeb };

/**
 * Tells whether TronLink's node is TRON mainnet (not Nile or Shasta).
 *
 * @param host - `tronWeb.fullNode.host`.
 * @returns True for a mainnet node.
 */
export function isMainnetHost(host: string | undefined): boolean {
  if (host === undefined || host === "") return false;
  return !/nile|shasta|testnet|localhost|127\.0\.0\.1/i.test(host);
}

/**
 * Returns TronLink's tronWeb when it can build and sign, with the selected address.
 *
 * @param win - The browser window (or a stand-in in tests).
 * @returns The wallet and its address, or undefined.
 */
export function walletTronWeb(win: TronLinkWindow | undefined):
  | {
      tronWeb: WalletTronWeb & { transactionBuilder: TronWebLike["transactionBuilder"] };
      address: string;
    }
  | undefined {
  const provider = detectTronLink(win);
  const tronWeb = provider?.tronWeb;
  const address = provider ? selectedAddress(provider) : undefined;
  if (!tronWeb || !address || !tronWeb.transactionBuilder) return undefined;
  return { tronWeb: { ...tronWeb, transactionBuilder: tronWeb.transactionBuilder }, address };
}

/**
 * Builds, signs in TronLink, and broadcasts one transaction.
 *
 * @param win - The browser window.
 * @param build - Builds the unsigned transaction.
 * @returns The outcome; never throws.
 */
export async function signAndSend(
  win: TronLinkWindow | undefined,
  build: BuildTransaction,
): Promise<SendResult> {
  const provider = detectTronLink(win);
  const tronWeb = provider?.tronWeb;
  const address = provider ? selectedAddress(provider) : undefined;
  const trx = tronWeb ? tronWeb.trx : undefined;
  if (
    !tronWeb ||
    !address ||
    !tronWeb.transactionBuilder ||
    !trx?.sign ||
    !trx.sendRawTransaction
  ) {
    return { status: "failed", reason: "no-wallet", message: "Connect and unlock TronLink first." };
  }
  if (!isMainnetHost(tronWeb.fullNode?.host)) {
    return {
      status: "failed",
      reason: "wrong-network",
      message: "Switch TronLink to TRON Mainnet, where UDAWG v1 lives.",
    };
  }
  let unsigned: unknown;
  try {
    unsigned = await build({ transactionBuilder: tronWeb.transactionBuilder }, address);
  } catch (error) {
    return {
      status: "failed",
      reason: "broadcast",
      message: `The transaction could not be built: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
  let signed: unknown;
  try {
    signed = await trx.sign.call(trx, unsigned);
  } catch {
    return {
      status: "failed",
      reason: "rejected",
      message: "The signature was cancelled in TronLink.",
    };
  }
  try {
    const answer = await trx.sendRawTransaction.call(trx, signed);
    if (answer.result === true && typeof answer.txid === "string") {
      return { status: "sent", txid: answer.txid };
    }
    return {
      status: "failed",
      reason: "broadcast",
      message: `The network refused it${answer.code ? ` (${answer.code})` : ""}.`,
    };
  } catch {
    return { status: "failed", reason: "broadcast", message: "The transaction could not be sent." };
  }
}
