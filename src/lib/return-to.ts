/** ==============================================================
 * ↩️ Sign-in return address
 * ---------------------------------------------------------------
 * auth.udawg.com sends a signed-out user of Sign in with Udawg to
 * /login/?return_to=<authorize URL> (AUTH-06). After TronLink
 * sign-in the dapp goes back there, but only to the authorize
 * endpoint on the auth origin, so the page can never be used as
 * an open redirect.
 *
 * HOW TO RUN:
 *   import { safeReturnTo } from "@/lib/return-to";
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { AUTH_URL } from "./api";

/** The only path a sign-in may return to. */
export const AUTHORIZE_PATH = "/oauth2/authorize";

/**
 * Checks a `return_to` value.
 *
 * @param raw - The raw query value, or null.
 * @param authUrl - The auth service base URL.
 * @returns The URL to go back to, or undefined when it is not the auth authorize endpoint.
 */
export function safeReturnTo(raw: string | null, authUrl = AUTH_URL): string | undefined {
  if (raw === null || raw === "" || raw.length > 4096) return undefined;
  try {
    const target = new URL(raw);
    const auth = new URL(authUrl);
    if (
      target.origin === auth.origin &&
      target.pathname === AUTHORIZE_PATH &&
      target.username === "" &&
      target.password === ""
    ) {
      return target.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

/**
 * Reads and checks `return_to` from a query string.
 *
 * @param search - `window.location.search`.
 * @param authUrl - The auth service base URL.
 * @returns The safe URL, or undefined.
 */
export function returnToFromSearch(search: string, authUrl = AUTH_URL): string | undefined {
  return safeReturnTo(new URLSearchParams(search).get("return_to"), authUrl);
}
