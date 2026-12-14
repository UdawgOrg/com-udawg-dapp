/** ==============================================================
 * 📄 Tokenomics page
 * ---------------------------------------------------------------
 * The tokenomics dashboard (DAPP-04); see TokenomicsView.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { TokenomicsView } from "@/components/tokenomics-view";
import { pageFor } from "@/lib/nav";

const page = pageFor("/tokenomics/");

export const metadata = { title: `${page.label} · UpDawg dapp` };

export default function TokenomicsPage() {
  return (
    <main className="page">
      <h1>{page.label}</h1>
      <p>{page.summary}</p>
      <TokenomicsView />
    </main>
  );
}
