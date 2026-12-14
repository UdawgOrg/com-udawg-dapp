/** ==============================================================
 * 📄 Profile page
 * ---------------------------------------------------------------
 * The signed-in user's profile (DAPP-01); see ProfileView.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { ProfileView } from "@/components/profile-view";
import { pageFor } from "@/lib/nav";

const page = pageFor("/profile/");

export const metadata = { title: `${page.label} · UpDawg dapp` };

export default function ProfilePage() {
  return (
    <main className="page">
      <h1>{page.label}</h1>
      <ProfileView />
    </main>
  );
}
