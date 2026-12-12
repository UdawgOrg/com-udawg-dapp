/** ==============================================================
 * 🏠 Home page
 * ---------------------------------------------------------------
 * The dapp's landing page: what it does and where each part lives.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import Link from "next/link";
import { NAV_PAGES } from "@/lib/nav";

export default function Page() {
  return (
    <main className="page">
      <h1>UpDawg dapp</h1>
      <p>
        Check the UDAWG Proof-of-Reserve, trade against the reserve, and see your profile. Connect
        TronLink to start; it signs every transaction, and nothing leaves your wallet without your
        approval.
      </p>
      <ul className="cards">
        {NAV_PAGES.map((page) => (
          <li key={page.href} className="card">
            <h2>
              <Link href={page.href}>{page.label}</Link>
            </h2>
            <p>{page.summary}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
