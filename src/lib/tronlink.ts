/** ==============================================================
 * 🔗 TronLink
 * ---------------------------------------------------------------
 * Finds the TronLink extension the browser injects and asks it for
 * the visitor's account. The dapp never holds a key: TronLink signs
 * every transaction in the browser (D2). No SDK is loaded, so the
 * page keeps `script-src 'self'`.
 *
 * HOW TO RUN:
 *   import { connectTronLink, detectTronLink } from "@/lib/tronlink";
 *   const result = await connectTronLink(window);
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import type { ConnectResult } from "./connect-result";
import type { TronLinkProvider } from "./tronlink-provider";
import type { TronLinkWindow } from "./tronlink-window";

export type { ConnectResult, TronLinkProvider, TronLinkWindow };

/** Where a visitor without the extension can get it. */
export const TRONLINK_DOWNLOAD_URL = "https://www.tronlink.org/";

/** A TRON base58 address: `T` and 33 base58 characters. */
const BASE58_ADDRESS = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;

/**
 * Returns the injected TronLink provider, if there is one.
 *
 * @param win - The browser window (or a stand-in in tests).
 * @returns The provider, or undefined when TronLink is not installed.
 */
export function detectTronLink(win: TronLinkWindow | undefined): TronLinkProvider | undefined {
  const provider = win?.tronLink;
  return provider && typeof provider.request === "function" ? provider : undefined;
}

/**
 * Reads the selected account from TronLink, if it shares one.
 *
 * @param provider - The injected provider.
 * @returns The base58 address, or undefined.
 */
export function selectedAddress(provider: TronLinkProvider): string | undefined {
  const address = provider.tronWeb ? provider.tronWeb.defaultAddress?.base58 : undefined;
  return typeof address === "string" && BASE58_ADDRESS.test(address) ? address : undefined;
}

/**
 * Asks TronLink for the visitor's account.
 *
 * @param win - The browser window (or a stand-in in tests).
 * @returns The outcome; never throws.
 */
export async function connectTronLink(win: TronLinkWindow | undefined): Promise<ConnectResult> {
  const provider = detectTronLink(win);
  if (!provider) return { status: "missing" };
  try {
    const answer = await provider.request({ method: "tron_requestAccounts" });
    if (answer && typeof answer === "object" && answer.code !== 200) {
      return {
        status: "rejected",
        message: answer.message ?? `TronLink answered ${String(answer.code)}`,
      };
    }
  } catch (error) {
    return { status: "rejected", message: error instanceof Error ? error.message : String(error) };
  }
  const address = selectedAddress(provider);
  return address ? { status: "connected", address } : { status: "locked" };
}

/**
 * Shortens an address for a button label.
 *
 * @param address - A base58 address.
 * @returns For example `TFLBD1…op3k`.
 */
export function shortAddress(address: string): string {
  return address.length > 12 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
}
