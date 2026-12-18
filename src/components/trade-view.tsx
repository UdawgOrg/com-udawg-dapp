/** ==============================================================
 * 💱 Trade view
 * ---------------------------------------------------------------
 * Buy and sell UDAWG v1 with the live fee tier, and see and claim
 * the holder reward (DAPP-03). Quotes use the contract's own
 * bigint maths on the live state. Before TronLink signs, the page
 * re-reads the state and stops if the quote fell by more than 1%,
 * because v1 has no minimum-out. TronLink signs every transaction.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

"use client";

import {
  buildUdawgV1Buy,
  buildUdawgV1ClaimReward,
  buildUdawgV1Sell,
  readUdawgV1Account,
  readUdawgV1State,
  type UdawgV1Account,
  type UdawgV1State,
} from "@udawgorg/contracts";
import { useEffect, useState } from "react";
import { formatSun, formatUdawgBase } from "@/lib/amount";
import { formatFeePoints } from "@/lib/reserve-rows";
import {
  parseTradeAmount,
  pendingReward,
  quoteMoved,
  quoteTrade,
  type TradeQuote,
  type TradeSide,
} from "@/lib/trade";
import { connectTronLink, shortAddress, type TronLinkWindow } from "@/lib/tronlink";
import { createNodeReader } from "@/lib/tron-node";
import { signAndSend, walletTronWeb, type SendResult } from "@/lib/wallet";
import { TRON_NETWORK, explorerTx } from "../lib/tron-network";

/** One reader for the page, so every read shares its pacing queue. */
const reader = createNodeReader();

/** Unix seconds now. */
const nowSeconds = (): bigint => BigInt(Math.floor(Date.now() / 1000));

/** Quotes, or explains why it cannot. */
function safeQuote(
  state: UdawgV1State | undefined,
  side: TradeSide,
  input: bigint | undefined,
): TradeQuote | undefined {
  if (!state || input === undefined) return undefined;
  try {
    return quoteTrade(state, side, input);
  } catch {
    return undefined;
  }
}

/**
 * The trade page body.
 *
 * @returns The trade form, the live fees and the holder reward.
 */
export function TradeView() {
  const [state, setState] = useState<UdawgV1State | undefined>();
  const [stateError, setStateError] = useState(false);
  const [side, setSide] = useState<TradeSide>("buy");
  const [text, setText] = useState("");
  const [address, setAddress] = useState<string | undefined>();
  const [account, setAccount] = useState<UdawgV1Account | undefined>();
  // When the account was read, in unix seconds; the reward is shown as of then.
  const [readAt, setReadAt] = useState(0n);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | undefined>();
  const [sent, setSent] = useState<SendResult | undefined>();

  useEffect(() => {
    let live = true;
    readUdawgV1State(reader, TRON_NETWORK.name)
      .then((s) => {
        if (live) setState(s);
      })
      .catch(() => {
        if (live) setStateError(true);
      });
    return () => {
      live = false;
    };
  }, []);

  const input = parseTradeAmount(text);
  const quote = safeQuote(state, side, input);
  const overBalance =
    side === "sell" && account !== undefined && input !== undefined && input > account.balance;
  const reward = state && account ? pendingReward(state, account, readAt) : undefined;

  async function loadAccount(): Promise<void> {
    const wallet = walletTronWeb(window as TronLinkWindow);
    if (!wallet) return;
    setAddress(wallet.address);
    try {
      const read = await readUdawgV1Account(wallet.tronWeb, TRON_NETWORK.name, wallet.address);
      setReadAt(nowSeconds());
      setAccount(read);
    } catch {
      setAccount(undefined);
    }
  }

  async function connect(): Promise<void> {
    const result = await connectTronLink(window as TronLinkWindow);
    if (result.status === "connected") {
      await loadAccount();
    } else {
      setNote(
        result.status === "missing" ? "TronLink is not installed." : "TronLink did not connect.",
      );
    }
  }

  async function trade(): Promise<void> {
    if (!quote) return;
    setBusy(true);
    setNote(undefined);
    setSent(undefined);
    try {
      const fresh = await readUdawgV1State(reader, TRON_NETWORK.name);
      setState(fresh);
      const freshQuote = quoteTrade(fresh, quote.side, quote.input);
      if (quoteMoved(quote, freshQuote)) {
        setNote(
          "The price moved by more than 1% since you looked. Check the new quote and try again.",
        );
        return;
      }
      const result = await signAndSend(window as TronLinkWindow, (tw, from) =>
        quote.side === "buy"
          ? buildUdawgV1Buy(tw, TRON_NETWORK.name, from, quote.input)
          : buildUdawgV1Sell(tw, TRON_NETWORK.name, from, quote.input),
      );
      setSent(result);
      if (result.status === "sent") {
        setText("");
        await loadAccount();
      }
    } catch {
      setNote("The chain could not be read right now. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function claim(): Promise<void> {
    setBusy(true);
    setSent(undefined);
    const result = await signAndSend(window as TronLinkWindow, (tw, from) =>
      buildUdawgV1ClaimReward(tw, TRON_NETWORK.name, from),
    );
    setSent(result);
    if (result.status === "sent") await loadAccount();
    setBusy(false);
  }

  if (stateError)
    return <p role="alert">The chain could not be read right now. Reload to try again.</p>;
  if (!state) return <p className="note">Reading the live price and fees…</p>;

  return (
    <ul className="cards">
      <li className="card">
        <h2>{side === "buy" ? "Buy UDAWG" : "Sell UDAWG"}</h2>
        <div className="wallet-group" role="group" aria-label="Side">
          {(["buy", "sell"] as const).map((s) => (
            <button
              key={s}
              type="button"
              className="wallet"
              aria-pressed={side === s}
              onClick={() => {
                setSide(s);
                setSent(undefined);
                setNote(undefined);
              }}
            >
              {s === "buy" ? "Buy" : "Sell"}
            </button>
          ))}
        </div>
        <label className="field">
          <span>{side === "buy" ? "You pay (TRX)" : "You sell (UDAWG)"}</span>
          <input
            inputMode="decimal"
            autoComplete="off"
            value={text}
            placeholder={side === "buy" ? "108" : "1000000"}
            onChange={(e) => {
              setText(e.target.value);
            }}
          />
        </label>
        {text !== "" && input === undefined ? (
          <p className="wallet-note">Enter a positive amount with at most 6 decimals.</p>
        ) : null}
        {quote ? (
          <dl className="facts">
            <div>
              <dt>You get about</dt>
              <dd>
                {quote.side === "buy"
                  ? `${formatUdawgBase(quote.out)} UDAWG`
                  : `${formatSun(quote.out)} TRX`}
              </dd>
            </div>
            <div>
              <dt>Fee ({formatFeePoints(side === "buy" ? state.buyFee : state.sellFee)})</dt>
              <dd>{formatUdawgBase(quote.tax)} UDAWG</dd>
            </div>
            {quote.bonus ? (
              <div>
                <dt>108-TRX bonus</dt>
                <dd>+1% included</dd>
              </div>
            ) : null}
          </dl>
        ) : null}
        {overBalance ? <p className="wallet-note">That is more than your balance.</p> : null}
        <p className="note">
          UDAWG v1 has no minimum-out, so the dapp re-checks the price just before you sign and
          stops if it fell by more than 1%.
        </p>
        {address ? (
          <button
            type="button"
            className="wallet"
            disabled={busy || !quote || overBalance}
            onClick={() => void trade()}
          >
            {busy
              ? "Waiting for TronLink…"
              : side === "buy"
                ? "Buy in TronLink"
                : "Sell in TronLink"}
          </button>
        ) : (
          <button type="button" className="wallet" onClick={() => void connect()}>
            Connect TronLink
          </button>
        )}
        {note ? (
          <p className="wallet-note" role="alert">
            {note}
          </p>
        ) : null}
        {sent?.status === "sent" ? (
          <p role="status">
            Sent.{" "}
            <a href={explorerTx(sent.txid)} target="_blank" rel="noreferrer">
              View it on Tronscan
            </a>
            .
          </p>
        ) : null}
        {sent?.status === "failed" ? (
          <p className="wallet-note" role="alert">
            {sent.message}
          </p>
        ) : null}
      </li>
      <li className="card">
        <h2>Live fee tier</h2>
        <dl className="facts">
          <div>
            <dt>Buy fee</dt>
            <dd>{formatFeePoints(state.buyFee)}</dd>
          </div>
          <div>
            <dt>Sell fee</dt>
            <dd>{formatFeePoints(state.sellFee)}</dd>
          </div>
          <div>
            <dt>TRX reserve</dt>
            <dd>{formatSun(state.reserve)} TRX</dd>
          </div>
        </dl>
        <p className="note">
          The fee tier follows the reserve, so it changes as TRX comes in and goes out.
        </p>
      </li>
      <li className="card">
        <h2>Holder reward</h2>
        {address && account ? (
          <>
            <dl className="facts">
              <div>
                <dt>Wallet</dt>
                <dd title={address}>{shortAddress(address)}</dd>
              </div>
              <div>
                <dt>Balance</dt>
                <dd>{formatUdawgBase(account.balance)} UDAWG</dd>
              </div>
              <div>
                <dt>Claimable now</dt>
                <dd>{formatUdawgBase(reward?.minted ?? 0n)} UDAWG</dd>
              </div>
            </dl>
            <button
              type="button"
              className="wallet"
              disabled={busy || !reward || reward.minted === 0n}
              onClick={() => void claim()}
            >
              Claim reward in TronLink
            </button>
          </>
        ) : (
          <p className="note">
            Connect TronLink to see your balance and the reward from the HODL pool (
            {formatUdawgBase(state.hodlSupply)} UDAWG now).
          </p>
        )}
      </li>
    </ul>
  );
}
