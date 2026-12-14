/** ==============================================================
 * 💱 Trade
 * ---------------------------------------------------------------
 * Buy and sell on UDAWG v1 (DAPP-03). Quotes come from the same
 * bigint maths as the contract (`udawgV1QuoteBuy`/`Sell` in
 * @udawgorg/contracts) on the live state. v1 has no minimum-out,
 * so before TronLink signs, the dapp re-reads the state and stops
 * when the quote fell by more than the allowed move.
 *
 * HOW TO RUN:
 *   import { quoteTrade, quoteMoved, parseTradeAmount } from "@/lib/trade";
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import {
  UDAWG_V1_BONUS_STEP_SUN,
  udawgV1PendingReward,
  udawgV1QuoteBuy,
  udawgV1QuoteSell,
  type UdawgV1Account,
  type UdawgV1Reward,
  type UdawgV1State,
} from "@udawgorg/contracts";
import type { TradeQuote } from "./trade-quote";
import type { TradeSide } from "./trade-side";

export type { TradeQuote, TradeSide };

/** The most a quote may fall between showing it and signing, in points of 10000 (1%). */
export const MAX_QUOTE_MOVE_POINTS = 100n;

const DECIMALS = 6;

/**
 * Parses a typed amount with up to 6 decimals into base units (sun or UDAWG base).
 *
 * @param text - What the user typed, e.g. "108" or "0.5".
 * @returns The amount in base units, or undefined when it is not a positive amount.
 */
export function parseTradeAmount(text: string): bigint | undefined {
  const t = text.trim().replace(/,/g, "");
  const match = /^(\d{1,40})(?:\.(\d{1,6}))?$/.exec(t);
  if (!match) return undefined;
  const whole = match[1] ?? "0";
  const fraction = (match[2] ?? "").padEnd(DECIMALS, "0");
  const value = BigInt(whole + fraction);
  return value > 0n ? value : undefined;
}

/**
 * Quotes a trade on the live state.
 *
 * @param state - The live UDAWG v1 state.
 * @param side - Buy or sell.
 * @param input - Sun for a buy, UDAWG base units for a sell.
 * @returns The quote.
 * @throws {Error} When the state cannot price it (empty reserve, amount past the supply).
 */
export function quoteTrade(state: UdawgV1State, side: TradeSide, input: bigint): TradeQuote {
  if (side === "buy") {
    const { out, tax } = udawgV1QuoteBuy(state, input);
    return { side, input, out, tax, bonus: input % UDAWG_V1_BONUS_STEP_SUN === 0n };
  }
  const { out, tax } = udawgV1QuoteSell(state, input);
  return { side, input, out, tax, bonus: false };
}

/**
 * Tells whether a fresh quote fell too far below the one the user saw.
 *
 * @param shown - The quote on screen.
 * @param fresh - The quote on the state read just before signing.
 * @param maxMovePoints - The allowed fall in points of 10000.
 * @returns True when the trade should stop and show the new quote.
 */
export function quoteMoved(
  shown: TradeQuote,
  fresh: TradeQuote,
  maxMovePoints = MAX_QUOTE_MOVE_POINTS,
): boolean {
  return fresh.out * 10_000n < shown.out * (10_000n - maxMovePoints);
}

/**
 * The holder reward the account could claim now.
 *
 * @param state - The live state.
 * @param account - The account's balance and last claim.
 * @param nowSeconds - Unix seconds.
 * @returns The pending reward.
 */
export function pendingReward(
  state: UdawgV1State,
  account: UdawgV1Account,
  nowSeconds: bigint,
): UdawgV1Reward {
  if (state.claimPeriod === 0n || state.totalSupply === 0n) {
    return { fromPool: 0n, inflation: 0n, minted: 0n };
  }
  return udawgV1PendingReward(state, account, nowSeconds);
}
