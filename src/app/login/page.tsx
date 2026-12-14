/** ==============================================================
 * 🔐 Login page
 * ---------------------------------------------------------------
 * TronLink sign-in for the dapp and for Sign in with Udawg
 * (OAUTH_LOGIN_URL on com-udawg-auth points here).
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { LoginPanel } from "@/components/login-panel";

export const metadata = { title: "Sign in · UpDawg dapp" };

export default function LoginPage() {
  return (
    <main className="page">
      <h1>Sign in</h1>
      <LoginPanel />
    </main>
  );
}
