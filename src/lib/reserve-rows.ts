/** ==============================================================
 * 🏦 Reserve rows
 * ---------------------------------------------------------------
 * Turns the live UDAWG v1 state into labelled rows for the
 * Proof-of-Reserve explorer. Every number is a bigint (D14):
 * the TRX reserve in sun, supplies in UDAWG base units, fees in
 * points of 10000, and the UDAWG that 1 TRX of reserve stands for.
 *
 * HOW TO RUN:
 *   import { reserveRows } from "@/lib/reserve-rows";
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { SUN_PER_TRX, udawgV1ExchangeValue, type UdawgV1State } from "@udawgorg/contracts";
import { formatBaseUnits, formatSun, formatUdawgBase } from "./amount";
import type { ProfileSection } from "./profile-section";

/**
 * The UDAWG that 1 TRX of the reserve stands for: total supply × 1 TRX ÷ reserve,
 * the contract's own exchange value (udawgV1ExchangeValue).
 *
 * @param state - The live state.
 * @returns UDAWG base units per 1 TRX, or null for an empty reserve.
 */
export function udawgPerTrxBase(
  state: Pick<UdawgV1State, "reserve" | "totalSupply">,
): bigint | null {
  return state.reserve > 0n ? udawgV1ExchangeValue(state, SUN_PER_TRX) : null;
}

/**
 * Formats points of 10000 as a percentage, e.g. 50n → "0.5%".
 *
 * @param points - The fee in points of 10000.
 * @returns The percentage string.
 */
export function formatFeePoints(points: bigint): string {
  return `${formatBaseUnits(points, 2)}%`;
}

/**
 * Formats a period in seconds as whole days and hours.
 *
 * @param seconds - The period.
 * @returns For example "30 days" or "1 day 6 h".
 */
export function formatPeriod(seconds: bigint): string {
  const days = seconds / 86_400n;
  const hours = (seconds % 86_400n) / 3_600n;
  const d = days === 1n ? "1 day" : `${days.toString()} days`;
  return hours === 0n ? d : `${d} ${hours.toString()} h`;
}

/**
 * Builds the explorer cards.
 *
 * @param state - The live UDAWG v1 state.
 * @returns The sections in display order.
 */
export function reserveRows(state: UdawgV1State): ProfileSection[] {
  const perTrx = udawgPerTrxBase(state);
  return [
    {
      title: "Reserve",
      rows: [
        ["TRX reserve", `${formatSun(state.reserve)} TRX`],
        ["UDAWG per 1 TRX of reserve", perTrx === null ? "—" : `${formatUdawgBase(perTrx)} UDAWG`],
      ],
    },
    {
      title: "Supply",
      rows: [
        ["Total supply", `${formatUdawgBase(state.totalSupply)} UDAWG`],
        ["Circulating", `${formatUdawgBase(state.circulatingSupply)} UDAWG`],
        ["HODL reward pool", `${formatUdawgBase(state.hodlSupply)} UDAWG`],
      ],
    },
    {
      title: "Fees and rewards",
      rows: [
        ["Buy fee", formatFeePoints(state.buyFee)],
        ["Sell fee", formatFeePoints(state.sellFee)],
        ["Full reward share after", formatPeriod(state.claimPeriod)],
      ],
    },
  ];
}
