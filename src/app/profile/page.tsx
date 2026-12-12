/** ==============================================================
 * 📄 Profile page
 * ---------------------------------------------------------------
 * Placeholder until its backlog issue ships; see src/lib/nav.ts.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { ComingSoon } from "@/components/coming-soon";
import { pageFor } from "@/lib/nav";

const page = pageFor("/profile/");

export const metadata = { title: `${page.label} · UpDawg dapp` };

export default function ProfilePage() {
  return <ComingSoon page={page} />;
}
