/** ==============================================================
 * 📈 Price history chart card
 * ---------------------------------------------------------------
 * Displays the ranged, UTC-bucketed reserve price series from
 * `GET /v1/dapp/tokenomics/history` as a dependency-free SVG
 * polyline computed from exact `bigint` bounds (D13, D14).
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

"use client";

import { useEffect, useState } from "react";
import type { PriceHistoryResponse } from "@/lib/price-history-response";
import {
  HISTORY_RANGES,
  buildPriceChart,
  readPriceHistory,
  type HistoryRangeKey,
} from "@/lib/tokenomics-indexed";

type HistoryLoad =
  { state: "error"; forKey: string } | { state: "ok"; forKey: string; data: PriceHistoryResponse };

export function PriceHistoryCard({ refreshKey }: { refreshKey: number }) {
  const [range, setRange] = useState<HistoryRangeKey>("7d");
  const [load, setLoad] = useState<HistoryLoad | null>(null);
  const requestKey = `${range}:${String(refreshKey)}`;

  useEffect(() => {
    let live = true;
    readPriceHistory(range)
      .then((data) => {
        if (live) setLoad({ state: "ok", forKey: requestKey, data });
      })
      .catch(() => {
        if (live) setLoad({ state: "error", forKey: requestKey });
      });
    return () => {
      live = false;
    };
  }, [range, requestKey]);

  const current = load !== null && load.forKey === requestKey ? load : null;
  const chart = current?.state === "ok" ? buildPriceChart(current.data.points) : null;

  return (
    <section className="card chart-card" aria-label="Price history">
      <div className="chart-header">
        <h2>Price history (indexed)</h2>
        <div className="chart-controls" role="group" aria-label="Price history range">
          {HISTORY_RANGES.map((preset) => (
            <button
              key={preset.key}
              type="button"
              className="wallet"
              aria-pressed={range === preset.key}
              onClick={() => {
                setRange(preset.key);
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {current === null ? <p className="note">Loading price history…</p> : null}
      {current?.state === "error" ? (
        <p className="note" role="status">
          Price history could not be loaded right now.
        </p>
      ) : null}
      {current?.state === "ok" && chart === null ? (
        <p className="note">No reserve snapshots indexed for this range yet.</p>
      ) : null}
      {current?.state === "ok" && chart !== null ? (
        <>
          <div className="chart-frame">
            <svg
              viewBox="0 0 1000 180"
              role="img"
              aria-label={`Price trend from ${chart.startLabel} to ${chart.endLabel}`}
              preserveAspectRatio="none"
            >
              <polyline
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={chart.polyline}
              />
            </svg>
          </div>
          <dl className="facts chart-summary">
            <div>
              <dt>Latest</dt>
              <dd>{chart.latestLabel}</dd>
            </div>
            <div>
              <dt>Range low</dt>
              <dd>{chart.minLabel}</dd>
            </div>
            <div>
              <dt>Range high</dt>
              <dd>{chart.maxLabel}</dd>
            </div>
            <div>
              <dt>Window</dt>
              <dd>
                {chart.startLabel} → {chart.endLabel}
              </dd>
            </div>
          </dl>
          {current.data.truncated ? (
            <p className="note">
              Showing the most recent buckets within the API scan limit for this window.
            </p>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
