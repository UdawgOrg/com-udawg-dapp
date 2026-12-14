/** ==============================================================
 * 🔐 SSO with auth.udawg.com
 * ---------------------------------------------------------------
 * Signs in with TronLink (AUTH-02): the dapp asks auth.udawg.com
 * for a nonce, TronLink signs the login message (signMessageV2),
 * and auth.udawg.com checks it and sets the HttpOnly .udawg.com
 * cookie. The dapp never sees or stores the token. It also reads
 * the session and signs out (AUTH-05).
 *
 * HOW TO RUN:
 *   import { fetchSession, signInWithTronLink, signOut } from "@/lib/sso";
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { apiFetch, AUTH_URL } from "./api";
import { ApiError } from "./api-error";
import type { NonceAnswer } from "./nonce-answer";
import type { SessionView } from "./session-view";
import type { SignInResult } from "./sign-in-result";
import { connectTronLink, detectTronLink, type TronLinkWindow } from "./tronlink";

export type { SessionView, SignInResult };

/** Sentences for the auth answers a person can act on. */
const SERVER_MESSAGES: Readonly<Record<number, string>> = {
  401: "The signature did not match or the sign-in expired. Try again.",
  403: "This account is banned.",
  409: "This wallet matches more than one bot account. Contact support to link it.",
};

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

/**
 * Reads the current session.
 *
 * @param base - Auth base URL.
 * @returns The session, or null when signed out.
 * @throws {ApiError} On any answer other than 2xx or 401.
 */
export async function fetchSession(base = AUTH_URL): Promise<SessionView | null> {
  try {
    const answer = await apiFetch<{ session: SessionView }>("/v1/session", {}, base);
    return answer.session;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

/**
 * Signs in with TronLink and sets the .udawg.com cookie.
 *
 * @param win - The browser window (or a stand-in in tests).
 * @param base - Auth base URL.
 * @returns The outcome; never throws.
 */
export async function signInWithTronLink(
  win: TronLinkWindow | undefined,
  base = AUTH_URL,
): Promise<SignInResult> {
  const connected = await connectTronLink(win);
  if (connected.status === "missing") {
    return { status: "failed", reason: "missing", message: "TronLink is not installed." };
  }
  if (connected.status === "locked") {
    return { status: "failed", reason: "locked", message: "Unlock TronLink and try again." };
  }
  if (connected.status === "rejected") {
    return { status: "failed", reason: "rejected", message: "TronLink did not connect." };
  }
  const tronWeb = detectTronLink(win)?.tronWeb;
  const trx = tronWeb ? tronWeb.trx : undefined;
  const sign = trx?.signMessageV2;
  if (!sign) {
    return {
      status: "failed",
      reason: "unsupported",
      message: "This TronLink cannot sign messages. Update it and try again.",
    };
  }
  try {
    const { nonce, message } = await apiFetch<NonceAnswer>(
      "/v1/auth/tron/nonce",
      json({ address: connected.address }),
      base,
    );
    let signature: string;
    try {
      signature = await sign.call(trx, message);
    } catch {
      return { status: "failed", reason: "rejected", message: "The signature was cancelled." };
    }
    const verified = await apiFetch<{ ok: boolean; session: SessionView }>(
      "/v1/auth/tron/verify",
      json({ address: connected.address, signature, nonce }),
      base,
    );
    return { status: "signed-in", session: verified.session };
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 0;
    return {
      status: "failed",
      reason: "server",
      message: SERVER_MESSAGES[status] ?? "auth.udawg.com could not be reached. Try again.",
    };
  }
}

/**
 * Signs out: auth.udawg.com deletes the session and clears the cookie.
 *
 * @param base - Auth base URL.
 */
export async function signOut(base = AUTH_URL): Promise<void> {
  await apiFetch<{ ok: boolean }>("/v1/auth/logout", { method: "POST" }, base);
}
