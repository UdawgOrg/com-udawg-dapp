/** ==============================================================
 * 🧪 Indexed burns and price history chart (dapp #18)
 * ---------------------------------------------------------------
 * Tests BigInt parsing/formatting for cumulative burns and unminted
 * buy-fee bounds, range/bucket query builder, and normalized SVG
 * chart geometry computed from bigint bounds (D14). No network.
 *
 * HOW TO RUN:
 *   npm run vitest:run
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { afterEach, describe, expect, it, vi } from "vitest";
import type { PriceHistoryPoint } from "../../src/lib/price-history-point";
import type { SupplyTotals } from "../../src/lib/supply-totals";
import {
  buildHistoryPath,
  buildPriceChart,
  burnsSection,
  parsePriceHistory,
  parseSupplyTotals,
  readPriceHistory,
  readSupplyTotals,
} from "../../src/lib/tokenomics-indexed";

const SAMPLE_TOTALS: SupplyTotals = {
  network: "mainnet",
  burnedToZeroBase: "10000000",
  donatedToPoolBase: "2500000",
  permanentBurnedBase: "7500000",
  directBurnedBase: "3000000",
  sellBurnedBase: "4500000",
  buyFeeUnmintedMinBase: "1234567",
  buyFeeUnmintedMaxBase: "1234568",
  eventCount: 1234,
  cursorTimestampMs: 1_700_000_000_000,
  earliestIndexedAt: "2026-11-20T00:00:00.000Z",
  completeFromGenesis: false,
  retentionNote: "Limited retention window.",
};

const SAMPLE_POINTS: PriceHistoryPoint[] = [
  {
    bucketStart: "2026-12-18T00:00:00.000Z",
    capturedAt: "2026-12-18T00:30:00.000Z",
    trxReserveSun: "1000000000",
    totalSupplyBase: "1000000000000",
    hodlSupplyBase: "0",
    priceSunPerTrillion: "9007199254740993000",
    minPriceSunPerTrillion: "9007199254740992000",
    maxPriceSunPerTrillion: "9007199254740994000",
    sampleCount: 3,
  },
  {
    bucketStart: "2026-12-18T01:00:00.000Z",
    capturedAt: "2026-12-18T01:55:00.000Z",
    trxReserveSun: "1100000000",
    totalSupplyBase: "1000000000000",
    hodlSupplyBase: "0",
    priceSunPerTrillion: "9007199254740995000",
    minPriceSunPerTrillion: "9007199254740993000",
    maxPriceSunPerTrillion: "9007199254740996000",
    sampleCount: 5,
  },
];

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("burnsSection", () => {
  it("formats cumulative burns, pool returns, and unminted buy-fee bounds", () => {
    const section = burnsSection(SAMPLE_TOTALS);
    const map = Object.fromEntries(section.rows);
    expect(map["Permanent burns"]).toBe("7.5 UDAWG");
    expect(map["Direct burns"]).toBe("3 UDAWG");
    expect(map["Sell burns (net of pool return)"]).toBe("4.5 UDAWG");
    expect(map["Returned to HODL pool (0 net change)"]).toBe("2.5 UDAWG");
    expect(map["Total sent to zero address"]).toBe("10 UDAWG");
    expect(map["Unminted buy fees (bounds)"]).toBe("1.234567 – 1.234568 UDAWG");
    expect(map["Indexed transactions"]).toBe("1,234");
  });

  it("shows a single unminted value when min equals max", () => {
    const section = burnsSection({
      ...SAMPLE_TOTALS,
      buyFeeUnmintedMinBase: "5000000",
      buyFeeUnmintedMaxBase: "5000000",
    });
    const map = Object.fromEntries(section.rows);
    expect(map["Unminted buy fees (bounds)"]).toBe("5 UDAWG");
  });
});

describe("price history helpers", () => {
  it("builds ranged/bucketed query paths with ISO bounds", () => {
    const now = new Date("2026-12-19T00:00:00.000Z");
    expect(buildHistoryPath("24h", now)).toBe(
      "/v1/dapp/tokenomics/history?bucket=1h&limit=24&from=2026-12-18T00%3A00%3A00.000Z&to=2026-12-19T00%3A00%3A00.000Z",
    );
    expect(buildHistoryPath("all", now)).toBe("/v1/dapp/tokenomics/history?bucket=1d&limit=500");
  });

  it("computes bigint-safe min, max, latest labels and normalized SVG coordinates", () => {
    expect(buildPriceChart([])).toBeNull();
    const chart = buildPriceChart(SAMPLE_POINTS);
    expect(chart).not.toBeNull();
    expect(chart?.minLabel).toBe("9,007,199,254,740,992,000 sun / 1T base");
    expect(chart?.maxLabel).toBe("9,007,199,254,740,996,000 sun / 1T base");
    expect(chart?.latestLabel).toBe("9,007,199,254,740,995,000 sun / 1T base");
    expect(chart?.startLabel).toBe("2026-12-18 00:00 UTC");
    expect(chart?.endLabel).toBe("2026-12-18 01:55 UTC");
    expect(chart?.polyline).toMatch(/^0,\d+ 1000,\d+$/);

    // Single flat point centers vertically and horizontally without divide-by-zero.
    const singlePoint = SAMPLE_POINTS[0];
    expect(singlePoint).toBeDefined();
    const flat = buildPriceChart(singlePoint ? [singlePoint] : []);
    expect(flat?.polyline).toBe("500,90");
  });

  it("reads supplyTotals and history via apiFetch", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ supplyTotals: SAMPLE_TOTALS }))
      .mockResolvedValueOnce(
        Response.json({
          network: "mainnet",
          bucket: "1h",
          from: null,
          to: null,
          limit: 168,
          maxPoints: 500,
          source: "snapshot",
          truncated: false,
          points: SAMPLE_POINTS,
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(readSupplyTotals()).resolves.toEqual(SAMPLE_TOTALS);
    const history = await readPriceHistory("7d", new Date("2026-12-19T00:00:00.000Z"));
    expect(history.points).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("malformed indexed payloads (dapp #29)", () => {
  const SAMPLE_HISTORY = {
    network: "mainnet",
    bucket: "1h",
    from: null,
    to: null,
    limit: 168,
    maxPoints: 500,
    source: "snapshot",
    truncated: false,
    points: SAMPLE_POINTS,
  };

  it("accepts valid totals, and treats a missing or null supplyTotals as not indexed", () => {
    expect(parseSupplyTotals(SAMPLE_TOTALS)).toEqual(SAMPLE_TOTALS);
    expect(parseSupplyTotals(null)).toBeNull();
    expect(parseSupplyTotals(undefined)).toBeNull();
  });

  it.each([
    ["a decimal amount", { permanentBurnedBase: "1.5" }],
    ["a negative amount", { sellBurnedBase: "-1" }],
    ["an empty amount", { directBurnedBase: "" }],
    ["a number amount", { burnedToZeroBase: 10_000_000 }],
    ["a null amount", { donatedToPoolBase: null }],
    ["a missing amount", { buyFeeUnmintedMaxBase: undefined }],
    ["a fractional eventCount", { eventCount: 1.5 }],
    ["a negative eventCount", { eventCount: -1 }],
    ["a string eventCount", { eventCount: "12" }],
    ["an unsafe eventCount", { eventCount: Number.MAX_SAFE_INTEGER + 1 }],
    ["a null retentionNote", { retentionNote: null }],
    ["a missing completeFromGenesis", { completeFromGenesis: undefined }],
  ])("rejects supplyTotals with %s", (_label, patch) => {
    expect(() => parseSupplyTotals({ ...SAMPLE_TOTALS, ...patch })).toThrow(TypeError);
  });

  it("rejects a supplyTotals that is not an object", () => {
    expect(() => parseSupplyTotals("1000")).toThrow(TypeError);
    expect(() => parseSupplyTotals([SAMPLE_TOTALS])).toThrow(TypeError);
  });

  it("accepts a valid history and rejects a missing points array", () => {
    expect(parsePriceHistory(SAMPLE_HISTORY).points).toHaveLength(2);
    expect(() => parsePriceHistory({ ...SAMPLE_HISTORY, points: null })).toThrow(TypeError);
    expect(() => parsePriceHistory(null)).toThrow(TypeError);
  });

  it.each([
    ["a malformed price", { priceSunPerTrillion: "12abc" }],
    ["a null low", { minPriceSunPerTrillion: null }],
    ["a number high", { maxPriceSunPerTrillion: 9 }],
    ["a missing bucketStart", { bucketStart: undefined }],
    ["a null capturedAt", { capturedAt: null }],
  ])("rejects a history point with %s", (_label, patch) => {
    const points = [SAMPLE_POINTS[0], { ...SAMPLE_POINTS[1], ...patch }];
    expect(() => parsePriceHistory({ ...SAMPLE_HISTORY, points })).toThrow(TypeError);
  });

  it("rejects malformed payloads in the readers, so each card falls back instead of crashing", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        Response.json({ supplyTotals: { ...SAMPLE_TOTALS, permanentBurnedBase: "oops" } }),
      )
      .mockResolvedValueOnce(Response.json({ supplyTotals: null }))
      .mockResolvedValueOnce(
        Response.json({
          ...SAMPLE_HISTORY,
          points: [{ ...SAMPLE_POINTS[0], priceSunPerTrillion: null }],
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(readSupplyTotals()).rejects.toThrow(TypeError);
    await expect(readSupplyTotals()).resolves.toBeNull();
    await expect(readPriceHistory("24h")).rejects.toThrow(TypeError);
  });
});
