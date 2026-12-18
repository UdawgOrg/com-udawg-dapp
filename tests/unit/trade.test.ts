/** ==============================================================
 * 🧪 Trade and wallet transactions (DAPP-03)
 * ---------------------------------------------------------------
 * Amount parsing, quotes on the contract maths, the price-move
 * guard, the holder reward, and building, signing and sending a
 * transaction through a stubbed TronLink. No network.
 *
 * HOW TO RUN:
 *   npm run vitest:run
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import {
  buildUdawgV1Buy,
  udawgV1QuoteBuy,
  udawgV1QuoteSell,
  type UdawgV1State,
} from "@udawgorg/contracts";
import { describe, expect, it, vi } from "vitest";
import { parseTradeAmount, pendingReward, quoteMoved, quoteTrade } from "../../src/lib/trade";
import type { TronLinkWindow } from "../../src/lib/tronlink";
import { isMainnetHost, isNetworkHost, signAndSend } from "../../src/lib/wallet";

const ADDRESS = "TFLBD1LgA9aqeJqiiUnHAd9q3CUpqvop3k";
const STATE: UdawgV1State = {
  reserve: 35_344_813_538n,
  totalSupply: 237_306_173_086_546_737_202_386_842n,
  circulatingSupply: 237_306_173_086_546_737_202_386_842n,
  hodlSupply: 1_000_000_000_000n,
  buyFee: 50n,
  sellFee: 500n,
  claimPeriod: 86_400n,
};

describe("parseTradeAmount", () => {
  it("reads whole and decimal amounts as base units", () => {
    expect(parseTradeAmount("108")).toBe(108_000_000n);
    expect(parseTradeAmount(" 0.5 ")).toBe(500_000n);
    expect(parseTradeAmount("1,000,000.000001")).toBe(1_000_000_000_001n);
    expect(parseTradeAmount("240000000000000000000")).toBe(240_000_000_000_000_000_000_000_000n);
  });

  it("refuses zero, negatives, too many decimals and junk", () => {
    for (const bad of ["", "0", "0.000000", "-1", "1.0000001", "1e6", "abc", ".5", "1."]) {
      expect(parseTradeAmount(bad)).toBeUndefined();
    }
  });
});

describe("quoteTrade", () => {
  it("matches the contract maths for a buy and flags the 108-TRX bonus", () => {
    const q = quoteTrade(STATE, "buy", 108_000_000n);
    const raw = udawgV1QuoteBuy(STATE, 108_000_000n);
    expect(q).toEqual({
      side: "buy",
      input: 108_000_000n,
      out: raw.out,
      tax: raw.tax,
      bonus: true,
    });
    expect(quoteTrade(STATE, "buy", 100_000_000n).bonus).toBe(false);
  });

  it("matches the contract maths for a sell", () => {
    const amount = 1_000_000_000_000_000_000_000n;
    const raw = udawgV1QuoteSell(STATE, amount);
    expect(quoteTrade(STATE, "sell", amount)).toEqual({
      side: "sell",
      input: amount,
      out: raw.out,
      tax: raw.tax,
      bonus: false,
    });
  });

  it("throws when the state cannot price it", () => {
    expect(() => quoteTrade({ ...STATE, reserve: 0n }, "buy", 1n)).toThrow();
    expect(() => quoteTrade(STATE, "sell", STATE.totalSupply * 2n)).toThrow();
  });
});

describe("quoteMoved", () => {
  const shown = quoteTrade(STATE, "buy", 100_000_000n);

  it("allows a fall of up to 1% and stops past it", () => {
    // Exactly 1% lower, rounded up so it is not below the line.
    const onePercentLower = (shown.out * 9_900n + 9_999n) / 10_000n;
    expect(quoteMoved(shown, { ...shown, out: onePercentLower })).toBe(false);
    expect(quoteMoved(shown, { ...shown, out: onePercentLower - 1n })).toBe(true);
    expect(quoteMoved(shown, { ...shown, out: (shown.out * 9_899n) / 10_000n })).toBe(true);
    expect(quoteMoved(shown, { ...shown, out: shown.out * 2n })).toBe(false);
  });
});

describe("pendingReward", () => {
  it("is zero for an account that never claimed and for an empty period", () => {
    expect(pendingReward(STATE, { balance: 10n, prevClaim: 0n }, 1_800_000_000n).minted).toBe(0n);
    expect(
      pendingReward({ ...STATE, claimPeriod: 0n }, { balance: 10n, prevClaim: 1n }, 2n).minted,
    ).toBe(0n);
  });

  it("grows with time held", () => {
    const account = { balance: STATE.totalSupply / 2n, prevClaim: 1_800_000_000n };
    const day = pendingReward(STATE, account, 1_800_086_400n);
    expect(day.fromPool).toBe(STATE.hodlSupply / 2n);
    expect(day.minted).toBe(day.fromPool + day.inflation);
  });
});

describe("isNetworkHost", () => {
  it("matches mainnet with isMainnetHost and Shasta by its label", () => {
    expect(isNetworkHost("https://api.trongrid.io", "mainnet")).toBe(true);
    expect(isNetworkHost("https://api.shasta.trongrid.io", "mainnet")).toBe(false);
    expect(isNetworkHost("https://api.shasta.trongrid.io", "shasta")).toBe(true);
    expect(isNetworkHost("https://api.trongrid.io", "shasta")).toBe(false);
    expect(isNetworkHost("https://nile.trongrid.io", "shasta")).toBe(false);
    expect(isNetworkHost(undefined, "shasta")).toBe(false);
  });
});

describe("isMainnetHost", () => {
  it("tells mainnet from test networks", () => {
    expect(isMainnetHost("https://api.trongrid.io")).toBe(true);
    expect(isMainnetHost("https://api.nileex.io")).toBe(false);
    expect(isMainnetHost("https://nile.trongrid.io")).toBe(false);
    expect(isMainnetHost("https://api.shasta.trongrid.io")).toBe(false);
    expect(isMainnetHost(undefined)).toBe(false);
  });

  it("trims the host and refuses blank, non-http and malformed values", () => {
    expect(isMainnetHost("  https://api.trongrid.io  ")).toBe(true);
    expect(isMainnetHost("https://API.TronGrid.io.")).toBe(true);
    expect(isMainnetHost("   ")).toBe(false);
    expect(isMainnetHost("api.trongrid.io")).toBe(false);
    expect(isMainnetHost("ftp://api.trongrid.io")).toBe(false);
  });

  it("refuses loopback, unspecified and private hosts", () => {
    for (const host of [
      "http://localhost:8090",
      "http://node.localhost",
      "http://tron.local",
      "http://127.0.0.1:8090",
      "http://0.0.0.0:8090",
      "http://[::1]:8090",
      "http://10.0.0.5",
      "http://172.16.1.1",
      "http://172.31.255.255",
      "http://192.168.1.10",
      "http://169.254.0.1",
    ]) {
      expect(isMainnetHost(host)).toBe(false);
    }
    expect(isMainnetHost("http://172.32.0.1")).toBe(true);
  });

  it("matches test network names as labels, not inside other words", () => {
    expect(isMainnetHost("https://nile.example.com")).toBe(false);
    expect(isMainnetHost("https://tron-testnet.example.com")).toBe(false);
    expect(isMainnetHost("https://api.nileriver.example")).toBe(true);
  });
});

describe("signAndSend", () => {
  function tronLink(
    overrides: {
      host?: string;
      sign?: () => Promise<unknown>;
      send?: () => Promise<{ result?: boolean; txid?: string; code?: string }>;
      build?: { result: boolean; message?: string };
    } = {},
  ) {
    const triggerSmartContract = vi.fn(() =>
      Promise.resolve({
        result: overrides.build ?? { result: true },
        transaction: { raw_data: "unsigned" },
      }),
    );
    const sign = vi.fn(overrides.sign ?? (() => Promise.resolve({ raw_data: "signed" })));
    const sendRawTransaction = vi.fn(
      overrides.send ?? (() => Promise.resolve({ result: true, txid: "ab".repeat(32) })),
    );
    const win: TronLinkWindow = {
      tronLink: {
        request: () => Promise.resolve({ code: 200 }),
        tronWeb: {
          defaultAddress: { base58: ADDRESS },
          fullNode: { host: overrides.host ?? "https://api.trongrid.io" },
          transactionBuilder: {
            triggerSmartContract,
            triggerConstantContract: () => Promise.reject(new Error("unused")),
          },
          trx: { sign, sendRawTransaction },
        },
      },
    };
    return { win, triggerSmartContract, sign, sendRawTransaction };
  }

  const buy = (sun: bigint) => (tw: Parameters<typeof buildUdawgV1Buy>[0], from: string) =>
    buildUdawgV1Buy(tw, "mainnet", from, sun);

  it("builds the buy with the TRX as call value, signs it in TronLink and sends it", async () => {
    const t = tronLink();
    const result = await signAndSend(t.win, buy(108_000_000n));

    expect(result).toEqual({ status: "sent", txid: "ab".repeat(32) });
    expect(t.triggerSmartContract).toHaveBeenCalledWith(
      ADDRESS,
      "buy()",
      { callValue: 108_000_000 },
      [],
      ADDRESS,
    );
    expect(t.sign).toHaveBeenCalledWith({ raw_data: "unsigned" });
    expect(t.sendRawTransaction).toHaveBeenCalledWith({ raw_data: "signed" });
  });

  it("refuses without a wallet or off mainnet, before building anything", async () => {
    await expect(signAndSend({}, buy(1n))).resolves.toMatchObject({ reason: "no-wallet" });
    const nile = tronLink({ host: "https://nile.trongrid.io" });
    await expect(signAndSend(nile.win, buy(1n))).resolves.toMatchObject({
      reason: "wrong-network",
    });
    expect(nile.triggerSmartContract).not.toHaveBeenCalled();
  });

  it("reports a cancelled signature, a refused build and a refused broadcast", async () => {
    const cancelled = tronLink({ sign: () => Promise.reject(new Error("Confirmation declined")) });
    await expect(signAndSend(cancelled.win, buy(1n))).resolves.toMatchObject({
      reason: "rejected",
    });
    expect(cancelled.sendRawTransaction).not.toHaveBeenCalled();

    const refusedBuild = tronLink({
      build: { result: false, message: "balance is not sufficient" },
    });
    await expect(signAndSend(refusedBuild.win, buy(1n))).resolves.toMatchObject({
      reason: "broadcast",
      message: expect.stringContaining("balance is not sufficient") as string,
    });

    const refusedSend = tronLink({
      send: () => Promise.resolve({ result: false, code: "BANDWITH_ERROR" }),
    });
    await expect(signAndSend(refusedSend.win, buy(1n))).resolves.toEqual({
      status: "failed",
      reason: "broadcast",
      message: "The network refused it (BANDWITH_ERROR).",
    });
  });
});
