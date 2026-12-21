/** ==============================================================
 * 🧪 Audit notice tests
 * ---------------------------------------------------------------
 * Pins the UDAWG v2 external-audit disclosure to a single constant,
 * verifies it renders with the contracts README link, and checks that
 * the shared footer (and therefore every page) includes it.
 *
 * HOW TO RUN:
 *   npm run vitest:run
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AuditNotice } from "../../src/components/audit-notice";
import { SiteFooter } from "../../src/components/site-footer";
import { AUDIT_STATUS_URL, UDAWG_V2_AUDIT_NOTICE } from "../../src/lib/audit";

const SRC_ROOT = path.resolve(import.meta.dirname, "../../src");

describe("AuditNotice", () => {
  it("renders the single-source disclosure text and Audit status link", () => {
    const html = renderToStaticMarkup(AuditNotice());

    expect(html).toContain(UDAWG_V2_AUDIT_NOTICE);
    expect(html).toContain(`href="${AUDIT_STATUS_URL}"`);
    expect(html).toContain("Audit status");
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("is rendered inside SiteFooter so every page displays it", () => {
    const html = renderToStaticMarkup(SiteFooter());
    expect(html).toContain(UDAWG_V2_AUDIT_NOTICE);
    expect(html).toContain(`href="${AUDIT_STATUS_URL}"`);
  });

  it("keeps RootLayout rendering SiteFooter", () => {
    const layout = fs.readFileSync(path.join(SRC_ROOT, "app", "layout.tsx"), "utf8");
    expect(layout).toContain("<SiteFooter />");
  });
});
