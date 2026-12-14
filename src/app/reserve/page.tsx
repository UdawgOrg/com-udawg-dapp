/** ==============================================================
 * 📄 Reserve page
 * ---------------------------------------------------------------
 * The Proof-of-Reserve explorer (DAPP-02); see ReserveView.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { ReserveView } from "@/components/reserve-view";
import { pageFor } from "@/lib/nav";

const page = pageFor("/reserve/");

export const metadata = { title: `${page.label} · UpDawg dapp` };

export default function ReservePage() {
  return (
    <main className="page">
      <h1>{page.label}</h1>
      <p>{page.summary}</p>
      <ReserveView />
    </main>
  );
}
