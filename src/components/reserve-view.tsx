/** ==============================================================
 * 🏦 Reserve view
 * ---------------------------------------------------------------
 * The Proof-of-Reserve explorer: reads reserve(), totalSupply(),
 * circulatingSupply(), hodlSupply() and the fees straight from
 * the UDAWG v1 contract through @udawgorg/contracts and a public
 * node, with no UpDawg server in between. Visitors can check the
 * numbers themselves on Tronscan. Reads are paced for the public
 * node's rate limit, so the first load can take a few seconds.
 * A reserve event on wss://api.udawg.com/v1/ws (DAPP-05) triggers a
 * fresh read; the numbers still come from the contract.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

"use client";

import { addressOf, readUdawgV1State, type UdawgV1State } from "@udawgorg/contracts";
import { useCallback, useEffect, useState } from "react";
import { subscribeLive } from "@/lib/live-socket";
import { reserveRows } from "@/lib/reserve-rows";
import { createNodeReader } from "@/lib/tron-node";
import { TRON_NETWORK, explorerContract } from "../lib/tron-network";

type Load =
  { state: "loading" } | { state: "error" } | { state: "ok"; data: UdawgV1State; at: Date };

const TOKEN = addressOf(TRON_NETWORK.name, "UdawgV1");

/** One reader for the page, so every read shares its pacing queue. */
const reader = createNodeReader();

/**
 * The reserve page body.
 *
 * @returns The live reserve cards, or an error with a retry.
 */
export function ReserveView() {
  const [load, setLoad] = useState<Load>({ state: "loading" });
  // One read at a time: Refresh is off until the current read settles.
  const [reading, setReading] = useState(false);

  const refresh = useCallback(async () => {
    setReading(true);
    try {
      const data = await readUdawgV1State(reader, TRON_NETWORK.name);
      setLoad({ state: "ok", data, at: new Date() });
    } catch {
      setLoad({ state: "error" });
    } finally {
      setReading(false);
    }
  }, []);

  useEffect(() => {
    let live = true;
    readUdawgV1State(reader, TRON_NETWORK.name)
      .then((data) => {
        if (live) setLoad({ state: "ok", data, at: new Date() });
      })
      .catch(() => {
        if (live) setLoad({ state: "error" });
      });
    return () => {
      live = false;
    };
  }, []);

  // A reserve event from com-udawg-api (DAPP-05) means the contract moved:
  // read it again, unless a read is already running.
  useEffect(() => {
    let busy = false;
    return subscribeLive((event) => {
      if (event.channel !== "reserve" || event.data.network !== TRON_NETWORK.name || busy) return;
      busy = true;
      readUdawgV1State(reader, TRON_NETWORK.name)
        .then((data) => {
          setLoad({ state: "ok", data, at: new Date() });
        })
        .catch(() => undefined)
        .finally(() => {
          busy = false;
        });
    });
  }, []);

  return (
    <>
      <p className="note">
        Read live from the UDAWG v1 contract{" "}
        <a href={explorerContract(TOKEN)} target="_blank" rel="noreferrer">
          {TOKEN}
        </a>{" "}
        on TRON mainnet.
      </p>
      {load.state === "loading" ? <p className="note">Reading the chain…</p> : null}
      {load.state === "error" ? <p role="alert">The chain could not be read right now.</p> : null}
      {load.state === "ok" ? (
        <>
          <ul className="cards">
            {reserveRows(load.data).map((section) => (
              <li key={section.title} className="card">
                <h2>{section.title}</h2>
                <dl className="facts">
                  {section.rows.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          <p className="note">Read at {load.at.toLocaleTimeString()}.</p>
        </>
      ) : null}
      {load.state !== "loading" ? (
        <button type="button" className="wallet" onClick={() => void refresh()} disabled={reading}>
          {reading ? "Reading…" : "Refresh"}
        </button>
      ) : null}
    </>
  );
}
