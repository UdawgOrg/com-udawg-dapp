/** ==============================================================
 * 🦶 Site footer
 * ---------------------------------------------------------------
 * Links back to udawg.com and states that the dapp never holds keys.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { AuditNotice } from "./audit-notice";

/**
 * The footer shown on every page.
 *
 * @returns The footer element.
 */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <AuditNotice />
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
