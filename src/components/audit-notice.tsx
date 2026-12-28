/** ==============================================================
 * 🛡️ Audit notice
 * ---------------------------------------------------------------
 * Disclosure that UDAWG v2 is not externally audited yet, linking to
 * the contracts README "Audit status" section. No page renders it
 * while UDAWG v2 is deferred (D17); the footer shows it again once
 * v2 is deployed.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { AUDIT_STATUS_URL, UDAWG_V2_AUDIT_NOTICE } from "../lib/audit";

/**
 * Renders the UDAWG v2 audit-status disclosure notice.
 *
 * @returns An aside element with the disclosure and README link.
 */
export function AuditNotice() {
  return (
    <aside className="audit-notice" role="note" aria-label="UDAWG v2 audit status">
      {UDAWG_V2_AUDIT_NOTICE}{" "}
      <a href={AUDIT_STATUS_URL} target="_blank" rel="noopener noreferrer">
        Audit status
      </a>
      .
    </aside>
  );
}
