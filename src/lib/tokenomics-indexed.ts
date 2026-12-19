/** ==============================================================
 * 🔢 Indexed tokenomics feed helpers
 * ---------------------------------------------------------------
 * Reads cumulative burns and unminted buy-fee totals from
 * `GET /v1/dapp/tokenomics` and ranged price history from
 * `GET /v1/dapp/tokenomics/history`. Every amount stays a bigint
 * and is formatted only for display (D14).
 *
 * Both readers check the payload first (`parseSupplyTotals`,
 * `parsePriceHistory`), so a malformed amount rejects and the card
 * shows its fallback note instead of throwing during render.
 *
 * HOW TO RUN:
 *   import { readSupplyTotals, readPriceHistory, burnsSection, buildPriceChart } from "@/lib/tokenomics-indexed";
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { apiFetch } from "./api";
import { formatBaseUnits, formatUdawgBase, parseBaseUnits } from "./amount";
import type { PriceHistoryPoint } from "./price-history-point";
import type { PriceHistoryResponse } from "./price-history-response";
import type { ProfileSection } from "./profile-section";
import type { SupplyTotals } from "./supply-totals";

export type HistoryRangeKey = "24h" | "7d" | "30d" | "all";

export const HISTORY_RANGES: readonly {
  key: HistoryRangeKey;
  label: string;
  bucket: "1h" | "1d";
  limit: number;
  windowMs: number | null;
}[] = [
  { key: "24h", label: "24h", bucket: "1h", limit: 24, windowMs: 24 * 3_600_000 },
  { key: "7d", label: "7d", bucket: "1h", limit: 168, windowMs: 7 * 86_400_000 },
  { key: "30d", label: "30d", bucket: "1d", limit: 30, windowMs: 30 * 86_400_000 },
  { key: "all", label: "All", bucket: "1d", limit: 500, windowMs: null },
];

const CHART_WIDTH = 1000;
const CHART_HEIGHT = 180;
const CHART_PAD_Y = 16;

/**
 * Builds the `GET /v1/dapp/tokenomics/history` path for a range preset.
 */
export function buildHistoryPath(rangeKey: HistoryRangeKey, now: Date = new Date()): string {
  const fallback = {
    key: "7d" as const,
    label: "7d",
    bucket: "1h" as const,
    limit: 168,
    windowMs: 7 * 86_400_000,
  };
  const preset = HISTORY_RANGES.find((r) => r.key === rangeKey) ?? fallback;
  const params = new URLSearchParams();
  params.set("bucket", preset.bucket);
  params.set("limit", String(preset.limit));
  if (preset.windowMs !== null) {
    params.set("from", new Date(now.getTime() - preset.windowMs).toISOString());
    params.set("to", now.toISOString());
  }
  return `/v1/dapp/tokenomics/history?${params.toString()}`;
}

const SUPPLY_AMOUNT_FIELDS = [
  "burnedToZeroBase",
  "donatedToPoolBase",
  "permanentBurnedBase",
  "directBurnedBase",
  "sellBurnedBase",
  "buyFeeUnmintedMinBase",
  "buyFeeUnmintedMaxBase",
] as const;

const POINT_AMOUNT_FIELDS = [
  "trxReserveSun",
  "totalSupplyBase",
  "hodlSupplyBase",
  "priceSunPerTrillion",
  "minPriceSunPerTrillion",
  "maxPriceSunPerTrillion",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireAmount(record: Record<string, unknown>, field: string, where: string): void {
  const value = record[field];
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw new TypeError(`${where}.${field} is not a whole base-unit string`);
  }
}

function requireString(record: Record<string, unknown>, field: string, where: string): void {
  if (typeof record[field] !== "string") {
    throw new TypeError(`${where}.${field} is not a string`);
  }
}

/**
 * Checks an API `supplyTotals` value before it reaches the burns card.
 *
 * @param raw - The `supplyTotals` field from `GET /v1/dapp/tokenomics`.
 * @returns The totals, or `null` when the API has not indexed any yet.
 * @throws TypeError when an amount is not a whole non-negative decimal string,
 *   `eventCount` is not a non-negative safe integer, or a text field is missing.
 */
export function parseSupplyTotals(raw: unknown): SupplyTotals | null {
  if (raw === null || raw === undefined) return null;
  if (!isRecord(raw)) throw new TypeError("supplyTotals is not an object");
  for (const field of SUPPLY_AMOUNT_FIELDS) requireAmount(raw, field, "supplyTotals");
  const count = raw.eventCount;
  if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) {
    throw new TypeError("supplyTotals.eventCount is not a non-negative whole number");
  }
  requireString(raw, "network", "supplyTotals");
  requireString(raw, "retentionNote", "supplyTotals");
  if (typeof raw.completeFromGenesis !== "boolean") {
    throw new TypeError("supplyTotals.completeFromGenesis is not a boolean");
  }
  return raw as unknown as SupplyTotals;
}

/**
 * Checks an API price history response before it reaches the chart.
 *
 * @param raw - The body of `GET /v1/dapp/tokenomics/history`.
 * @returns The response with every point checked.
 * @throws TypeError when `points` is not an array, or a point has a malformed
 *   amount or a missing `bucketStart` / `capturedAt` string.
 */
export function parsePriceHistory(raw: unknown): PriceHistoryResponse {
  if (!isRecord(raw)) throw new TypeError("price history is not an object");
  const points = raw.points;
  if (!Array.isArray(points)) throw new TypeError("price history points is not an array");
  points.forEach((point: unknown, index) => {
    const where = `points[${String(index)}]`;
    if (!isRecord(point)) throw new TypeError(`${where} is not an object`);
    for (const field of POINT_AMOUNT_FIELDS) requireAmount(point, field, where);
    requireString(point, "bucketStart", where);
    requireString(point, "capturedAt", where);
  });
  return raw as unknown as PriceHistoryResponse;
}

/**
 * Reads cumulative burn and unminted buy-fee totals from `com-udawg-api`.
 * A malformed payload rejects, so the card shows its fallback note.
 */
export async function readSupplyTotals(): Promise<SupplyTotals | null> {
  const data = await apiFetch<unknown>("/v1/dapp/tokenomics?limit=1");
  return parseSupplyTotals(isRecord(data) ? data.supplyTotals : undefined);
}

/**
 * Reads ranged, UTC-bucketed price history from `com-udawg-api`.
 * A malformed payload rejects, so the card shows its fallback note.
 */
export async function readPriceHistory(
  rangeKey: HistoryRangeKey,
  now: Date = new Date(),
): Promise<PriceHistoryResponse> {
  return parsePriceHistory(await apiFetch<unknown>(buildHistoryPath(rangeKey, now)));
}

/**
 * Formats cumulative burns and unminted buy-fee bounds into a dashboard card.
 */
export function burnsSection(totals: SupplyTotals): ProfileSection {
  const permanent = parseBaseUnits(totals.permanentBurnedBase);
  const direct = parseBaseUnits(totals.directBurnedBase);
  const sell = parseBaseUnits(totals.sellBurnedBase);
  const donated = parseBaseUnits(totals.donatedToPoolBase);
  const toZero = parseBaseUnits(totals.burnedToZeroBase);
  const unmintedMin = parseBaseUnits(totals.buyFeeUnmintedMinBase);
  const unmintedMax = parseBaseUnits(totals.buyFeeUnmintedMaxBase);
  const unmintedLabel =
    unmintedMin === unmintedMax
      ? `${formatUdawgBase(unmintedMin)} UDAWG`
      : `${formatUdawgBase(unmintedMin)} – ${formatUdawgBase(unmintedMax)} UDAWG`;

  return {
    title: "Burns and unminted fees (indexed)",
    rows: [
      ["Permanent burns", `${formatUdawgBase(permanent)} UDAWG`],
      ["Direct burns", `${formatUdawgBase(direct)} UDAWG`],
      ["Sell burns (net of pool return)", `${formatUdawgBase(sell)} UDAWG`],
      ["Returned to HODL pool (0 net change)", `${formatUdawgBase(donated)} UDAWG`],
      ["Total sent to zero address", `${formatUdawgBase(toZero)} UDAWG`],
      ["Unminted buy fees (bounds)", unmintedLabel],
      ["Indexed transactions", formatBaseUnits(BigInt(totals.eventCount), 0)],
    ],
  };
}

/**
 * Computes exact BigInt summary stats and normalized SVG coordinates for a price chart.
 * JavaScript `number` only holds the final viewBox pixel positions (`0..1000` / `0..180`).
 */
export function buildPriceChart(points: readonly PriceHistoryPoint[]): {
  polyline: string;
  minLabel: string;
  maxLabel: string;
  latestLabel: string;
  startLabel: string;
  endLabel: string;
} | null {
  if (points.length === 0) return null;

  const parsed = points.map((p) => ({
    point: p,
    price: parseBaseUnits(p.priceSunPerTrillion),
    low: parseBaseUnits(p.minPriceSunPerTrillion),
    high: parseBaseUnits(p.maxPriceSunPerTrillion),
  }));

  const firstItem = parsed[0];
  const lastIndex = parsed.length - 1;
  const lastItem = parsed[lastIndex];
  if (firstItem === undefined || lastItem === undefined) return null;

  let min = firstItem.low;
  let max = firstItem.high;
  for (const item of parsed) {
    if (item.low < min) min = item.low;
    if (item.high > max) max = item.high;
    if (item.price < min) min = item.price;
    if (item.price > max) max = item.price;
  }
  const span = max - min;
  const usableHeight = BigInt(CHART_HEIGHT - 2 * CHART_PAD_Y);

  const coords = parsed.map((item, idx) => {
    const x = lastIndex === 0 ? CHART_WIDTH / 2 : Math.round((idx * CHART_WIDTH) / lastIndex);
    const offset = span === 0n ? usableHeight / 2n : ((item.price - min) * usableHeight) / span;
    const y = CHART_HEIGHT - CHART_PAD_Y - Number(offset);
    return `${String(x)},${String(y)}`;
  });

  return {
    polyline: coords.join(" "),
    minLabel: `${formatBaseUnits(min, 0)} sun / 1T base`,
    maxLabel: `${formatBaseUnits(max, 0)} sun / 1T base`,
    latestLabel: `${formatBaseUnits(lastItem.price, 0)} sun / 1T base`,
    startLabel: firstItem.point.bucketStart.slice(0, 16).replace("T", " ") + " UTC",
    endLabel: lastItem.point.capturedAt.slice(0, 16).replace("T", " ") + " UTC",
  };
}
