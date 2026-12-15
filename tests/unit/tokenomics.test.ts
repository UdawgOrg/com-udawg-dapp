/** ==============================================================
 * 🧪 Tokenomics dashboard (DAPP-04)
 * ---------------------------------------------------------------
 * TRON address conversion, the reader's address arguments and
 * energy endpoints, the treasury and energy reads on a stubbed
 * node, and the dashboard rows. No network.
 *
 * HOW TO RUN:
 *   npm run vitest:run
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { ENERGY_METRICS, type UdawgV1State } from "@udawgorg/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  energyViewFrom,
  formatShare,
  readEnergyView,
  readTreasury,
  tokenomicsRows,
} from "../../src/lib/tokenomics";
import {
  ZERO_ADDRESS_HEX,
  base58ToHex,
  hexToBase58,
  wordToHexAddress,
} from "../../src/lib/tron-address";
import { createNodeReader } from "../../src/lib/tron-node";

const TOKEN = "TFLBD1LgA9aqeJqiiUnHAd9q3CUpqvop3k";
const CREATOR = "TWKUfeAWJTsXjhoQx4p3spP3ySSsR2oZhd";
const FAST = { gapMs: 0, backoffMs: [] };

const STATE: UdawgV1State = {
  reserve: 35_344_813_538n,
  totalSupply: 237_306_173_086_546_737_202_386_842n,
  circulatingSupply: 237_306_173_086_546_737_202_386_842n,
  hodlSupply: 0n,
  buyFee: 50n,
  sellFee: 500n,
  claimPeriod: 86_400n,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("TRON addresses", () => {
  it("round-trips a base58 address through hex", () => {
    for (const address of [TOKEN, CREATOR]) {
      const hex = base58ToHex(address);
      expect(hex).toMatch(/^41[0-9a-f]{40}$/);
      expect(hexToBase58(hex)).toBe(address);
    }
  });

  it("refuses values that are not TRON addresses", () => {
    expect(() => base58ToHex("T0O")).toThrow(RangeError);
    expect(() => base58ToHex("1111111111111111111111111")).toThrow(RangeError);
    expect(() => hexToBase58("42".padEnd(42, "0"))).toThrow(RangeError);
  });

  it("refuses leading 1 padding, which decodes to the same bytes", () => {
    expect(() => base58ToHex(`1${TOKEN}`)).toThrow(RangeError);
    expect(() => base58ToHex(`11${CREATOR}`)).toThrow(RangeError);
  });

  it("refuses an address whose checksum does not match", () => {
    // Same length and prefix, one character changed: the checksum no longer matches.
    const typo = `${TOKEN.slice(0, 10)}${TOKEN[10] === "a" ? "b" : "a"}${TOKEN.slice(11)}`;
    expect(typo).toHaveLength(TOKEN.length);
    expect(() => base58ToHex(typo)).toThrow(RangeError);
    const last = TOKEN.at(-1) === "k" ? "m" : "k";
    expect(() => base58ToHex(`${TOKEN.slice(0, -1)}${last}`)).toThrow(RangeError);
  });

  it("reads an address from an ABI word", () => {
    const word = `${"0".repeat(24)}df37e95d07bc14d5d3e4139824c363b2c70c2767`;
    expect(wordToHexAddress(word)).toBe("41df37e95d07bc14d5d3e4139824c363b2c70c2767");
    expect(wordToHexAddress("0".repeat(64))).toBe(ZERO_ADDRESS_HEX);
    expect(() => wordToHexAddress("abc")).toThrow(RangeError);
  });
});

/** A stub node: answers by path, and records each request body. */
function stubNode(answers: Record<string, (body: Record<string, unknown>) => unknown>) {
  const calls: { path: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((url: URL, init: RequestInit) => {
      const body = JSON.parse(init.body as string) as Record<string, unknown>;
      calls.push({ path: url.pathname, body });
      const selector = typeof body.function_selector === "string" ? body.function_selector : "";
      const answer = answers[`${url.pathname} ${selector}`.trim()];
      if (!answer) return Promise.resolve(new Response("{}", { status: 404 }));
      return Promise.resolve(Response.json(answer(body)));
    }),
  );
  return calls;
}

const word = (value: bigint) => value.toString(16).padStart(64, "0");

describe("readTreasury", () => {
  it("reads owner() and the owner's balance with an address argument", async () => {
    const ownerHex = base58ToHex(CREATOR);
    const calls = stubNode({
      "/wallet/triggerconstantcontract owner()": () => ({
        result: { result: true },
        constant_result: [`${"0".repeat(22)}${ownerHex}`],
      }),
      "/wallet/triggerconstantcontract balanceOf(address)": () => ({
        result: { result: true },
        constant_result: [word(1_234_567_890n)],
      }),
      "/wallet/triggerconstantcontract prevClaimOf(address)": () => ({
        result: { result: true },
        constant_result: [word(0n)],
      }),
    });

    await expect(readTreasury(createNodeReader("https://node.test", FAST))).resolves.toEqual({
      owner: CREATOR,
      balance: 1_234_567_890n,
    });
    const balanceCall = calls.find((c) => c.body.function_selector === "balanceOf(address)");
    expect(balanceCall?.body.parameter).toBe(ownerHex.slice(2).padStart(64, "0"));
  });

  it("reports a renounced owner without reading a balance", async () => {
    const calls = stubNode({
      "/wallet/triggerconstantcontract owner()": () => ({
        result: { result: true },
        constant_result: ["0".repeat(64)],
      }),
    });
    await expect(readTreasury(createNodeReader("https://node.test", FAST))).resolves.toEqual({
      owner: null,
      balance: 0n,
    });
    expect(calls).toHaveLength(1);
  });

  it("fails when owner() cannot be read", async () => {
    stubNode({});
    await expect(readTreasury(createNodeReader("https://node.test", FAST))).rejects.toThrow(
      /node answered 404/,
    );
  });
});

describe("readEnergyView", () => {
  it("reads UDAWG v1's settings and the creator's 24-hour use", async () => {
    const calls = stubNode({
      "/wallet/getcontract": () => ({
        origin_address: CREATOR,
        consume_user_resource_percent: 100,
        origin_energy_limit: 10_000_000,
      }),
      "/wallet/getaccountresource": () => ({ EnergyLimit: 203, EnergyUsed: 50 }),
    });

    await expect(readEnergyView(createNodeReader("https://node.test", FAST))).resolves.toEqual({
      userPercent: 100n,
      originEnergyLimit: 10_000_000n,
      accounts: [{ account: CREATOR, limit: 203n, used: 50n }],
      sponsorAccount: null,
    });
    expect(calls.map((c) => c.body)).toEqual([
      { value: TOKEN, visible: true },
      { address: CREATOR, visible: true },
    ]);
  });

  it("keeps the reader read-only", async () => {
    const reader = createNodeReader("https://node.test", FAST);
    await expect(reader.transactionBuilder.updateSetting(TOKEN, 0, CREATOR)).rejects.toThrow(
      /read-only/,
    );
    await expect(reader.transactionBuilder.updateEnergyLimit(TOKEN, 0, CREATOR)).rejects.toThrow(
      /read-only/,
    );
    expect(() => reader.address.fromHex("41abc")).toThrow(/base58/);
  });
});

describe("energyViewFrom", () => {
  it("leaves values it did not get as null", () => {
    expect(energyViewFrom([], null)).toEqual({
      userPercent: null,
      originEnergyLimit: null,
      accounts: [],
      sponsorAccount: null,
    });
    const view = energyViewFrom(
      [{ name: ENERGY_METRICS.sponsorLimit, labels: { account: CREATOR }, value: "7" }],
      CREATOR,
    );
    expect(view.accounts).toEqual([{ account: CREATOR, limit: 7n, used: 0n }]);
  });
});

describe("formatShare", () => {
  it("is a bigint percentage with two decimals", () => {
    expect(formatShare(1n, 3n)).toBe("33.33%");
    expect(formatShare(0n, 3n)).toBe("0%");
    expect(formatShare(5n, 0n)).toBe("—");
  });
});

describe("tokenomicsRows", () => {
  const rows = (sections: ReturnType<typeof tokenomicsRows>) =>
    Object.fromEntries(sections.map((s) => [s.title, Object.fromEntries(s.rows)]));

  it("shows the treasury and who pays the energy", () => {
    const r = rows(
      tokenomicsRows(
        STATE,
        { owner: CREATOR, balance: STATE.totalSupply / 4n + 1n },
        {
          userPercent: 100n,
          originEnergyLimit: 10_000_000n,
          accounts: [{ account: CREATOR, limit: 203n, used: 50n }],
          sponsorAccount: null,
        },
      ),
    );
    expect(r["Reserve and price"]?.["TRX reserve"]).toBe("35,344.813538 TRX");
    expect(r["Supply and HODL pool"]?.["Pool share of supply"]).toBe("0%");
    expect(r.Treasury?.["Share of supply"]).toBe("25%");
    expect(r["Energy sponsorship"]?.["Who pays energy"]).toBe("Users pay all of it");
    expect(r["Energy sponsorship"]?.["Creator cap per transaction"]).toBe("10,000,000 energy");
    expect(r["Energy sponsorship"]?.["Sponsor account"]).toBe("Not set up yet");
    expect(Object.values(r["Energy sponsorship"] ?? {})).toContain("50 of 203");
  });

  it("says so when the treasury or energy could not be read, or the owner renounced", () => {
    const missing = rows(tokenomicsRows(STATE, undefined, undefined));
    expect(missing.Treasury?.Owner).toBe("Could not be read");
    expect(missing["Energy sponsorship"]?.["Who pays energy"]).toBe("Could not be read");

    const renounced = rows(
      tokenomicsRows(
        STATE,
        { owner: null, balance: 0n },
        {
          userPercent: 20n,
          originEnergyLimit: null,
          accounts: [],
          sponsorAccount: null,
        },
      ),
    );
    expect(renounced.Treasury?.Owner).toMatch(/Renounced/);
    expect(renounced["Energy sponsorship"]?.["Who pays energy"]).toBe(
      "Users pay 20%, the creator the rest",
    );
  });
});
