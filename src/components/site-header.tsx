/** ==============================================================
 * 🧭 Site header
 * ---------------------------------------------------------------
 * The top bar: brand, the dapp pages and the TronLink button.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import Link from "next/link";
import { NAV_PAGES } from "@/lib/nav";
import { ConnectButton } from "./connect-button";

/**
 * The header shown on every page.
 *
 * @returns The header element.
 */
export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="brand" aria-label="UpDawg dapp home">
        UpDawg <span className="brand-tag">dapp</span>
      </Link>
      <nav aria-label="Main">
        <ul>
          {NAV_PAGES.map((page) => (
            <li key={page.href}>
              <Link href={page.href}>{page.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <ConnectButton />
    </header>
  );
}
