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
 *   const result = await signAndSend(window, (tw, from) => buildUdawgV1Buy(tw, TRON_NETWORK.name, from, sun));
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
import type { Network } from "@udawgorg/contracts";
import { TRON_NETWORK } from "./tron-network";

export type { BuildTransaction, SendResult, WalletTronWeb };

/**
 * Tells whether TronLink's node is TRON mainnet (not Nile or Shasta).
 *
 * @param host - `tronWeb.fullNode.host`.
 * @returns True for a mainnet node.
 */
export function isMainnetHost(host: string | undefined): boolean {
  const name = hostnameOf(host);
  if (name === undefined) return false;
  if (TEST_NETWORK.test(name)) return false;
  return !isLocalOrPrivate(name);
}

/**
 * Tells whether TronLink's node is on the given network: mainnet by
 * {@link isMainnetHost}, Shasta by a `shasta` label in the hostname.
 *
 * @param host - `tronWeb.fullNode.host`.
 * @param network - The network this build runs on.
 * @returns True when the node is on that network.
 */
export function isNetworkHost(host: string | undefined, network: Network): boolean {
  if (network === "mainnet") return isMainnetHost(host);
  const name = hostnameOf(host);
  return name !== undefined && SHASTA.test(name);
}

/** The Shasta label in a node's hostname. */
const SHASTA = /(^|[.-])shasta([.-]|$)/;

/** Names of TRON test networks in a node's hostname. */
const TEST_NETWORK = /(^|[.-])(nile|nileex|shasta|testnet)([.-]|$)/;

/** The lower-case hostname of a node URL, or undefined when it is not an http(s) URL. */
function hostnameOf(host: string | undefined): string | undefined {
  const text = host?.trim();
  if (!text) return undefined;
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    return url.hostname.toLowerCase().replace(/\.$/, "") || undefined;
  } catch {
    return undefined;
  }
}

/** True for loopback, unspecified, link-local and private hosts. */
function isLocalOrPrivate(name: string): boolean {
  if (name === "localhost" || name.endsWith(".localhost") || name.endsWith(".local")) return true;
  if (name.startsWith("[")) return true; // every IPv6 literal: no public TRON node is addressed that way
  const octets = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(name);
  if (!octets) return false;
  const a = Number(octets[1]);
  const b = Number(octets[2]);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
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
  if (!isNetworkHost(tronWeb.fullNode?.host, TRON_NETWORK.name)) {
    return {
      status: "failed",
      reason: "wrong-network",
      message: `Switch TronLink to ${TRON_NETWORK.label}, where this UDAWG v1 lives.`,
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
