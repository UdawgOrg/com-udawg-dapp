/** ==============================================================
 * 📄 Trade page
 * ---------------------------------------------------------------
 * Buy, sell and the holder reward (DAPP-03); see TradeView.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { TradeView } from "@/components/trade-view";
import { pageFor } from "@/lib/nav";

const page = pageFor("/trade/");

export const metadata = { title: `${page.label} · UpDawg dapp` };

export default function TradePage() {
  return (
    <main className="page">
      <h1>{page.label}</h1>
      <p>{page.summary}</p>
      <TradeView />
    </main>
  );
}
