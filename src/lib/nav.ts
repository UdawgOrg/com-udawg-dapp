/** ==============================================================
 * 🧭 Navigation
 * ---------------------------------------------------------------
 * The dapp's pages and the backlog issue that fills each one, so
 * the header, the home page and the placeholders stay in step.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/** One page of the dapp. */
export interface NavPage {
  href: string;
  label: string;
  summary: string;
  issue: { id: string; number: number };
}

/** The repository the issues live in. */
export const ISSUES_URL = "https://github.com/UdawgOrg/com-udawg-dapp/issues";

/** The pages after Home, in header order. */
export const NAV_PAGES: readonly NavPage[] = [
  {
    href: "/reserve/",
    label: "Reserve",
    summary:
      "The Proof-of-Reserve explorer: the TRX reserve, total supply and HODL supply, read from the chain.",
    issue: { id: "DAPP-02", number: 2 },
  },
  {
    href: "/trade/",
    label: "Trade",
    summary:
      "Buy and sell UDAWG with live fee tiers, and claim holder rewards, all signed in TronLink.",
    issue: { id: "DAPP-03", number: 3 },
  },
  {
    href: "/tokenomics/",
    label: "Tokenomics",
    summary:
      "Where UDAWG stands: reserve, supply, the HODL pool, fees, the treasury balance and who pays the energy.",
    issue: { id: "DAPP-04", number: 4 },
  },
  {
    href: "/profile/",
    label: "Profile",
    summary:
      "Your linked Telegram name, RP, XP and level, the imported bot ledger and your wallet balance.",
    issue: { id: "DAPP-01", number: 1 },
  },
];

/**
 * Finds a page by its path.
 *
 * @param href - The path, for example `/reserve/`.
 * @returns The page.
 * @throws {Error} When no page has that path.
 */
export function pageFor(href: string): NavPage {
  const page = NAV_PAGES.find((p) => p.href === href);
  if (!page) throw new Error(`no dapp page at ${href}`);
  return page;
}
