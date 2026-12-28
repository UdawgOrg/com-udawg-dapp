/** ==============================================================
 * 🦶 Site footer
 * ---------------------------------------------------------------
 * Links back to udawg.com and states that the dapp never holds keys.
 * It shows no UDAWG v2 audit notice while v2 is deferred (D17); the
 * `AuditNotice` component returns here once v2 is deployed.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * The footer shown on every page.
 *
 * @returns The footer element.
 */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        Non-custodial: TronLink signs every transaction in your browser, and the dapp never holds a
        key.
      </p>
      <p>
        <a href="https://udawg.com/">udawg.com</a> ·{" "}
        <a href="https://udawg.com/blackpaper/">Blackpaper</a>
      </p>
    </footer>
  );
}
