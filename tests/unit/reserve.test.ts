/** ==============================================================
 * 🧪 Proof-of-Reserve explorer (DAPP-02)
 * ---------------------------------------------------------------
 * The read-only node reader against a stubbed full node, read
 * through @udawgorg/contracts, and the bigint explorer rows. No
 * network.
 *
 * HOW TO RUN:
 *   npm run vitest:run
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { readUdawgV1State, type UdawgV1State } from "@udawgorg/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatFeePoints,
  formatPeriod,
  reserveRows,
  udawgPerTrxBase,
} from "../../src/lib/reserve-rows";
import { createNodeReader, suspendedMs } from "../../src/lib/tron-node";

const TOKEN = "TFLBD1LgA9aqeJqiiUnHAd9q3CUpqvop3k";
const FAST = { gapMs: 0, backoffMs: [] };
const word = (value: bigint) => value.toString(16).padStart(64, "0");

const VIEWS: Record<string, bigint> = {
  "reserve()": 35_346_000_000n,
  "totalSupply()": 240_000_000_000_000_000_000_000_000n,
  "circulatingSupply()": 239_000_000_000_000_000_000_000_000n,
  "hodlSupply()": 1_000_000_000_000_000_000_000_000n,
  "buyFees()": 50n,
  "sellFees()": 500n,
  "claimPeriod()": 2_592_000n,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubNode(status = 200) {
  const bodies: Record<string, unknown>[] = [];
  const fetchMock = vi.fn((url: URL, init: RequestInit) => {
    const body = JSON.parse(init.body as string) as Record<string, unknown>;
    bodies.push({ url: url.toString(), ...body });
    if (status !== 200) return Promise.resolve(new Response(null, { status }));
    const value = VIEWS[body.function_selector as string];
    return Promise.resolve(
      Response.json(
        value === undefined
          ? { result: { result: false, message: "unknown" } }
          : { result: { result: true }, constant_result: [word(value)] },
      ),
    );
  });
  vi.stubGlobal("fetch", fetchMock);
  return bodies;
}

describe("createNodeReader", () => {
  it("reads the UDAWG v1 state through @udawgorg/contracts", async () => {
    const bodies = stubNode();
    const state = await readUdawgV1State(createNodeReader(undefined, FAST), "mainnet");

    expect(state).toEqual({
      reserve: VIEWS["reserve()"],
      totalSupply: VIEWS["totalSupply()"],
      circulatingSupply: VIEWS["circulatingSupply()"],
      hodlSupply: VIEWS["hodlSupply()"],
      buyFee: 50n,
      sellFee: 500n,
      claimPeriod: 2_592_000n,
    });
    expect(bodies).toHaveLength(7);
    expect(bodies[0]).toMatchObject({
      url: "https://api.trongrid.io/wallet/triggerconstantcontract",
      contract_address: TOKEN,
      owner_address: TOKEN,
      parameter: "",
      visible: true,
    });
  });

  it("turns a node error into a failed read", async () => {
    stubNode(503);
    await expect(readUdawgV1State(createNodeReader(undefined, FAST), "mainnet")).rejects.toThrow(
      /node answered 503/,
    );
  });

  it("encodes uint256 and address arguments and refuses anything else", async () => {
    const bodies = stubNode();
    const reader = createNodeReader("https://nile.trongrid.io");
    await reader.transactionBuilder.triggerConstantContract(TOKEN, "reserve()", {}, [
      { type: "uint256", value: "255" },
    ]);
    expect(bodies[0]).toMatchObject({
      url: "https://nile.trongrid.io/wallet/triggerconstantcontract",
      parameter: word(255n),
    });
    await reader.transactionBuilder.triggerConstantContract(TOKEN, "balanceOf(address)", {}, [
      { type: "address", value: TOKEN },
    ]);
    // The word is the 20 address bytes after the 0x41 prefix, left-padded.
    expect(String(bodies[1]?.parameter)).toMatch(/^0{24}[0-9a-f]{40}$/);
    await expect(
      reader.transactionBuilder.triggerConstantContract(TOKEN, "flag(bool)", {}, [
        { type: "bool", value: "true" },
      ]),
    ).rejects.toThrow(/unsupported read parameter type bool/);
  });

  it("runs one call at a time and retries a rate limit", async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        calls += 1;
        inFlight += 1;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await Promise.resolve();
        inFlight -= 1;
        if (calls % 2 === 1) return new Response(null, { status: 429 });
        return Response.json({ result: { result: true }, constant_result: [word(7n)] });
      }),
    );
    const state = await readUdawgV1State(
      createNodeReader(undefined, { gapMs: 0, backoffMs: [0, 0] }),
      "mainnet",
    );
    expect(state.reserve).toBe(7n);
    expect(maxInFlight).toBe(1);
    expect(calls).toBe(14);
  });

  it("gives up after the last backoff", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 429 }))),
    );
    await expect(
      readUdawgV1State(createNodeReader(undefined, { gapMs: 0, backoffMs: [0] }), "mainnet"),
    ).rejects.toThrow(/node answered 429/);
  });

  it("fails a call that the node never answers", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: URL, init: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init.signal?.addEventListener("abort", () => {
              reject(init.signal?.reason as Error);
            });
          }),
      ),
    );
    await expect(
      readUdawgV1State(createNodeReader(undefined, { ...FAST, timeoutMs: 20 }), "mainnet"),
    ).rejects.toThrow(/node timed out/);
  });

  it("reports an unreachable node", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))),
    );
    await expect(readUdawgV1State(createNodeReader(undefined, FAST), "mainnet")).rejects.toThrow(
      /node unreachable/,
    );
  });

  it("reads how long the node is suspended", () => {
    expect(suspendedMs('{"Error":"... the query server is suspended for 5 s. ..."}')).toBe(5_000);
    expect(suspendedMs("Too Many Requests")).toBe(0);
  });

  it("never builds a transaction", async () => {
    await expect(
      createNodeReader().transactionBuilder.triggerSmartContract(TOKEN, "buy()", {}, [], TOKEN),
    ).rejects.toThrow(/read-only/);
  });
});

describe("reserveRows", () => {
  const state: UdawgV1State = {
    reserve: VIEWS["reserve()"] ?? 0n,
    totalSupply: VIEWS["totalSupply()"] ?? 0n,
    circulatingSupply: VIEWS["circulatingSupply()"] ?? 0n,
    hodlSupply: VIEWS["hodlSupply()"] ?? 0n,
    buyFee: 50n,
    sellFee: 500n,
    claimPeriod: 2_592_000n,
  };

  it("shows exact amounts past Number range", () => {
    const rows = Object.fromEntries(
      reserveRows(state).map((s) => [s.title, Object.fromEntries(s.rows)]),
    );
    expect(rows.Reserve?.["TRX reserve"]).toBe("35,346 TRX");
    expect(rows.Supply?.["Total supply"]).toBe("240,000,000,000,000,000,000 UDAWG");
    expect(rows.Supply?.["HODL reward pool"]).toBe("1,000,000,000,000,000,000 UDAWG");
    expect(rows["Fees and rewards"]).toEqual({
      "Buy fee": "0.5%",
      "Sell fee": "5%",
      "Full reward share after": "30 days",
    });
  });

  it("computes how much UDAWG 1 TRX of reserve stands for", () => {
    // 2.4e26 base units × 1e6 sun ÷ 35,346e6 sun.
    expect(udawgPerTrxBase(state)).toBe((state.totalSupply * 1_000_000n) / state.reserve);
    expect(udawgPerTrxBase({ reserve: 0n, totalSupply: 10n })).toBeNull();
    expect(udawgPerTrxBase({ reserve: 2_000_000n, totalSupply: 6_000_000n })).toBe(3_000_000n);
  });

  it("formats fees and periods", () => {
    expect(formatFeePoints(0n)).toBe("0%");
    expect(formatFeePoints(1234n)).toBe("12.34%");
    expect(formatPeriod(86_400n)).toBe("1 day");
    expect(formatPeriod(108_000n)).toBe("1 day 6 h");
  });
});
