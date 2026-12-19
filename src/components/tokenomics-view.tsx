/** ==============================================================
 * 📊 Tokenomics view
 * ---------------------------------------------------------------
 * The tokenomics dashboard (DAPP-04, D13): reserve, supply, the
 * HODL pool, price, fees, the treasury balance and who pays the
 * energy, read live from TRON mainnet through the paced reader.
 * The treasury and energy cards fail on their own, so one bad
 * read never hides the rest.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

"use client";

import { readUdawgV1State, type UdawgV1State } from "@udawgorg/contracts";
import { useCallback, useEffect, useState } from "react";
import { PriceHistoryCard } from "@/components/price-history-card";
import type { SupplyTotals } from "@/lib/supply-totals";
import {
  readEnergyView,
  readTreasury,
  tokenomicsRows,
  type EnergyView,
  type Treasury,
} from "@/lib/tokenomics";
import { burnsSection, readSupplyTotals } from "@/lib/tokenomics-indexed";
import { createNodeReader } from "@/lib/tron-node";
import { TRON_NETWORK } from "../lib/tron-network";

/** One reader for the page, so every read shares its pacing queue. */
const reader = createNodeReader();

type Load =
  | { state: "loading" }
  | { state: "error" }
  | {
      state: "ok";
      data: UdawgV1State;
      treasury: Treasury | undefined;
      energy: EnergyView | undefined;
      supplyTotals: SupplyTotals | null | undefined;
      at: Date;
    };

/** Reads everything; only the chain state read is required. */
async function readAll(): Promise<Load> {
  const data = await readUdawgV1State(reader, TRON_NETWORK.name);
  const treasury = await readTreasury(reader).catch(() => undefined);
  const energy = await readEnergyView(reader).catch(() => undefined);
  const supplyTotals = await readSupplyTotals().catch(() => undefined);
  return { state: "ok", data, treasury, energy, supplyTotals, at: new Date() };
}

/**
 * The tokenomics page body.
 *
 * @returns The dashboard cards and a Refresh button.
 */
export function TokenomicsView() {
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [reading, setReading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(async () => {
    setReading(true);
    setRefreshKey((k) => k + 1);
    try {
      setLoad(await readAll());
    } catch {
      setLoad({ state: "error" });
    } finally {
      setReading(false);
    }
  }, []);

  useEffect(() => {
    let live = true;
    readAll()
      .then((next) => {
        if (live) setLoad(next);
      })
      .catch(() => {
        if (live) setLoad({ state: "error" });
      });
    return () => {
      live = false;
    };
  }, []);

  return (
    <>
      {load.state === "loading" ? <p className="note">Reading the chain…</p> : null}
      {load.state === "error" ? <p role="alert">The chain could not be read right now.</p> : null}
      {load.state === "ok" ? (
        <>
          <ul className="cards">
            {tokenomicsRows(load.data, load.treasury, load.energy).map((section) => (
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
            <li className="card">
              <h2>Burns and unminted fees (indexed)</h2>
              {load.supplyTotals === undefined ? (
                <p className="note">Could not be read from the indexed API right now.</p>
              ) : load.supplyTotals === null ? (
                <p className="note">Burn history is not indexed yet.</p>
              ) : (
                <>
                  <dl className="facts">
                    {burnsSection(load.supplyTotals).rows.map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="note">
                    {load.supplyTotals.completeFromGenesis
                      ? "Indexed from UDAWG v1 genesis."
                      : load.supplyTotals.retentionNote}
                  </p>
                </>
              )}
            </li>
          </ul>
          <PriceHistoryCard refreshKey={refreshKey} />
          <p className="note">
            Read at {load.at.toLocaleTimeString()}. Moving UDAWG between holders, the treasury
            included, never changes the price: only buys, sells and burns do.
          </p>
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
