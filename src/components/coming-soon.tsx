/** ==============================================================
 * 🚧 Coming soon
 * ---------------------------------------------------------------
 * A placeholder for a page whose backlog issue is still open.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { ISSUES_URL, type NavPage } from "@/lib/nav";

/**
 * Explains what a page will show and links its issue.
 *
 * @param props - The page from NAV_PAGES.
 * @param props.page - The page to describe.
 * @returns The placeholder main element.
 */
export function ComingSoon({ page }: { page: NavPage }) {
  return (
    <main className="page">
      <h1>{page.label}</h1>
      <p>{page.summary}</p>
      <p className="note">
        Coming with{" "}
        <a href={`${ISSUES_URL}/${String(page.issue.number)}`}>
          {page.issue.id} (#{page.issue.number})
        </a>
        .
      </p>
    </main>
  );
}
