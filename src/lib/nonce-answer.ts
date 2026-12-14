/** ==============================================================
 * 🎟️ Nonce answer type
 * ---------------------------------------------------------------
 * What POST auth.udawg.com/v1/auth/tron/nonce returns: the
 * single-use nonce and the login message TronLink signs.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/** Answer of POST /v1/auth/tron/nonce. */
export interface NonceAnswer {
  nonce: string;
  message: string;
}
