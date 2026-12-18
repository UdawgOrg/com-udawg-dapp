/** ==============================================================
 * 🛰️ TRON node reader
 * ---------------------------------------------------------------
 * A read-only TronWeb stand-in for @udawgorg/contracts that calls
 * the full node HTTP API (`/wallet/triggerconstantcontract`,
 * `/wallet/getcontract`, `/wallet/getaccountresource`) with fetch, so visitors without TronLink can still read the chain
 * and no SDK is loaded (`script-src 'self'`). It cannot build a
 * transaction: TronLink does that (D2). The public node rate-limits
 * callers without a key (HTTP 429), so calls run one at a time and
 * a 429 is retried with a short backoff.
 *
 * HOW TO RUN:
 *   import { createNodeReader } from "@/lib/tron-node";
 *   const state = await readUdawgV1State(createNodeReader(), TRON_NETWORK.name);
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import type { TronParameter } from "@udawgorg/contracts";
import type { NodeReader } from "./node-reader";
import { base58ToHex } from "./tron-address";
import { TRON_NETWORK } from "./tron-network";

/** The public node the dapp reads from (D25); the CSP allows it in connect-src. */
export const TRON_NODE_URL = TRON_NETWORK.fullHost;

/**
 * Encodes view arguments as ABI words. Reads need only uint256 and address
 * arguments; anything else is refused rather than guessed.
 *
 * @param parameter - The view arguments.
 * @returns The hex parameter string.
 */
function encodeParameters(parameter: TronParameter[]): string {
  return parameter
    .map((p) => {
      if (p.type === "uint256") return BigInt(p.value).toString(16).padStart(64, "0");
      if (p.type === "address") return base58ToHex(p.value).slice(2).padStart(64, "0");
      throw new Error(`unsupported read parameter type ${p.type}`);
    })
    .join("");
}

/** How the reader paces itself against the node's rate limit. */
export interface NodePacing {
  /** Minimum gap between two calls (ms). */
  readonly gapMs: number;
  /** The wait before each retry after HTTP 429 (ms); its length is the retry count. */
  readonly backoffMs: readonly number[];
  /** Give up on one call after this long (ms); defaults to NODE_TIMEOUT_MS. */
  readonly timeoutMs?: number;
}

/** A node that accepts the connection but never answers fails after this long. */
export const NODE_TIMEOUT_MS = 10_000;

/**
 * TronGrid allows 300 request credits a second without a key, and a constant
 * call costs about 60, so the reader keeps about four calls a second and, after
 * a 429, waits as long as the node says it is suspended.
 */
export const DEFAULT_PACING: NodePacing = {
  gapMs: 250,
  backoffMs: [1_000, 2_000, 4_000],
  timeoutMs: NODE_TIMEOUT_MS,
};

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Reads "suspended for N s" from a 429 answer.
 *
 * @param body - The answer text.
 * @returns The suspension in ms, or 0 when it is not given.
 */
export function suspendedMs(body: string): number {
  const match = /suspended for (\d{1,3}) s/.exec(body);
  return match?.[1] === undefined ? 0 : Number(match[1]) * 1_000;
}

/**
 * Builds a read-only TronWeb stand-in over the node HTTP API.
 *
 * @param baseUrl - Full node base URL.
 * @param pacing - Gap between calls and the 429 backoff.
 * @returns A reader whose write methods always reject.
 */
export function createNodeReader(
  baseUrl = TRON_NODE_URL,
  pacing: NodePacing = DEFAULT_PACING,
): NodeReader {
  // One call at a time, at least gapMs apart.
  let queue: Promise<unknown> = Promise.resolve();
  let lastStart = 0;
  const post = async (path: string, body: string): Promise<Response> => {
    for (let attempt = 0; ; attempt += 1) {
      const gap = lastStart + pacing.gapMs - Date.now();
      if (gap > 0) await pause(gap);
      lastStart = Date.now();
      const response = await fetch(new URL(path, baseUrl), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: AbortSignal.timeout(pacing.timeoutMs ?? NODE_TIMEOUT_MS),
      });
      const wait = pacing.backoffMs[attempt];
      if (response.status !== 429 || wait === undefined) return response;
      await pause(Math.max(wait, suspendedMs(await response.text())));
    }
  };
  const serial = (path: string, body: string): Promise<Response> => {
    const next = queue.then(() => post(path, body));
    queue = next.catch(() => undefined);
    return next;
  };
  // A node JSON read for the energy helpers; they throw on a failed read.
  const read = async (path: string, payload: Record<string, unknown>): Promise<unknown> => {
    let response: Response;
    try {
      response = await serial(path, JSON.stringify({ ...payload, visible: true }));
    } catch (error) {
      const timedOut = error instanceof DOMException && error.name === "TimeoutError";
      throw new Error(timedOut ? "node timed out" : "node unreachable", { cause: error });
    }
    if (!response.ok) throw new Error(`node answered ${String(response.status)}`);
    return response.json();
  };
  const readOnly = () =>
    Promise.reject(new Error("the node reader is read-only; sign in TronLink"));
  return {
    trx: {
      // Asked with visible: true, so addresses come back in base58.
      getContract: (address) =>
        read("/wallet/getcontract", { value: address }) as ReturnType<
          NodeReader["trx"]["getContract"]
        >,
      getAccountResources: (address) =>
        read("/wallet/getaccountresource", { address }) as ReturnType<
          NodeReader["trx"]["getAccountResources"]
        >,
    },
    address: {
      // Reads ask for visible: true, so a base58 address passes through as it is.
      fromHex(value) {
        if (value.startsWith("T")) return value;
        throw new Error("the node reader expects base58 addresses");
      },
    },
    transactionBuilder: {
      triggerSmartContract: readOnly,
      updateSetting: readOnly,
      updateEnergyLimit: readOnly,
      async triggerConstantContract(contractAddress, functionSelector, _options, parameter) {
        const body = JSON.stringify({
          owner_address: contractAddress,
          contract_address: contractAddress,
          function_selector: functionSelector,
          parameter: encodeParameters(parameter),
          visible: true,
        });
        let response: Response;
        try {
          response = await serial("/wallet/triggerconstantcontract", body);
        } catch (error) {
          const timedOut = error instanceof DOMException && error.name === "TimeoutError";
          return {
            result: { result: false, message: timedOut ? "node timed out" : "node unreachable" },
          };
        }
        if (!response.ok) {
          return { result: { result: false, message: `node answered ${String(response.status)}` } };
        }
        return (await response.json()) as {
          result: { result?: boolean; message?: string };
          constant_result?: string[];
        };
      },
    },
  };
}
