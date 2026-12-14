/** ==============================================================
 * 🪪 Session view type
 * ---------------------------------------------------------------
 * What GET auth.udawg.com/v1/session returns for the signed-in
 * user. The dapp keeps it in memory only.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/** The signed-in user, as com-udawg-auth reports it. */
export interface SessionView {
  userId: string;
  primaryAddress: string | null;
  telegramUserId: string | null;
  name: string;
  role: "user" | "moderator" | "superadmin";
  status: "active" | "banned";
  expiresAt: string;
}
