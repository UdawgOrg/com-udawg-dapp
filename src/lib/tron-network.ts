/** ==============================================================
 * ⛓️ TRON network of this build (D25)
 * ---------------------------------------------------------------
 * Picks mainnet or Shasta from NEXT_PUBLIC_TRON_NETWORK. A blank or
 * unknown value fails the build instead of falling back to mainnet.
 * `local` is refused: `@udawgorg/contracts` has no local address book.
 *
 * HOW TO RUN:
 *   import { TRON_NETWORK, explorerTx } from "./tron-network";
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import type { Network } from "@udawgorg/contracts";
import type { DappNetwork } from "./dapp-network";

/** The fixed rows, matching `@udawgorg/core` `TRON_NETWORKS`. */
export const TRON_NETWORKS: Readonly<Record<Network, DappNetwork>> = {
  mainnet: {
    name: "mainnet",
    label: "TRON Mainnet",
    fullHost: "https://api.trongrid.io",
    explorer: "https://tronscan.org",
  },
  shasta: {
    name: "shasta",
    label: "the Shasta Testnet",
    fullHost: "https://api.shasta.trongrid.io",
    explorer: "https://shasta.tronscan.org",
  },
};

/**
 * Resolves the network from build-time values.
 *
 * @param name - `NEXT_PUBLIC_TRON_NETWORK`.
 * @param fullHost - `NEXT_PUBLIC_TRON_NODE_URL`, which overrides the node when set.
 * @returns The network.
 * @throws When the name is blank, unknown or `local`.
 * @example
 * ```ts
 * resolveTronNetwork("shasta").explorer; // "https://shasta.tronscan.org"
 * ```
 */
export function resolveTronNetwork(name: string | undefined, fullHost?: string): DappNetwork {
  const key = (name ?? "").trim().toLowerCase();
  if (key === "local") {
    throw new Error(
      'NEXT_PUBLIC_TRON_NETWORK=local is not supported by the dapp: @udawgorg/contracts has no local address book. Use "shasta".',
    );
  }
  if (key !== "mainnet" && key !== "shasta") {
    throw new Error(`NEXT_PUBLIC_TRON_NETWORK must be mainnet or shasta; got "${name ?? ""}"`);
  }
  const base = TRON_NETWORKS[key];
  return { ...base, fullHost: fullHost?.trim() || base.fullHost };
}

/** The network of this build. Next.js inlines both values. */
export const TRON_NETWORK: DappNetwork = resolveTronNetwork(
  process.env.NEXT_PUBLIC_TRON_NETWORK,
  process.env.NEXT_PUBLIC_TRON_NODE_URL,
);

/**
 * Links a transaction on this network's Tronscan.
 *
 * @param txid - The transaction id.
 * @returns The Tronscan URL.
 */
export const explorerTx = (txid: string): string =>
  `${TRON_NETWORK.explorer}/#/transaction/${txid}`;

/**
 * Links a contract on this network's Tronscan.
 *
 * @param address - The contract address.
 * @returns The Tronscan URL.
 */
export const explorerContract = (address: string): string =>
  `${TRON_NETWORK.explorer}/#/contract/${address}`;
