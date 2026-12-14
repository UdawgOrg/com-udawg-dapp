/** ==============================================================
 * 🔐 Login panel
 * ---------------------------------------------------------------
 * Signs in with TronLink and the .udawg.com cookie. When
 * auth.udawg.com sent the user here for Sign in with Udawg
 * (?return_to=…/oauth2/authorize), it goes back there afterwards;
 * any other return address is ignored.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { returnToFromSearch } from "@/lib/return-to";
import { fetchSession, signInWithTronLink, type SignInResult } from "@/lib/sso";
import { TRONLINK_DOWNLOAD_URL, type TronLinkWindow } from "@/lib/tronlink";

/** The query string does not change while the page is open. */
const noSubscription = () => () => undefined;

/**
 * The sign-in panel on /login/.
 *
 * @returns The panel.
 */
export function LoginPanel() {
  // Read from the URL in the browser only; the static export renders without it.
  const returnTo = useSyncExternalStore(
    noSubscription,
    () => returnToFromSearch(window.location.search),
    () => undefined,
  );
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SignInResult | undefined>();

  useEffect(() => {
    const target = returnToFromSearch(window.location.search);
    // Already signed in: go straight on.
    fetchSession()
      .then((session) => {
        if (session !== null) window.location.replace(target ?? "/profile/");
      })
      .catch(() => undefined);
  }, []);

  async function signIn() {
    setBusy(true);
    const outcome = await signInWithTronLink(window as TronLinkWindow);
    setResult(outcome);
    setBusy(false);
    if (outcome.status === "signed-in") {
      window.location.replace(returnTo ?? "/profile/");
    }
  }

  return (
    <div className="card login">
      {returnTo ? (
        <p>An app asked you to sign in with UpDawg. You choose what it may see on the next page.</p>
      ) : null}
      <p>
        TronLink signs a one-time message to prove the wallet is yours. It never sends a transaction
        and costs nothing.
      </p>
      <button type="button" className="wallet" onClick={() => void signIn()} disabled={busy}>
        {busy ? "Waiting for TronLink…" : "Sign in with TronLink"}
      </button>
      {result?.status === "failed" ? (
        <p className="wallet-note" role="alert">
          {result.message}{" "}
          {result.reason === "missing" ? (
            <a href={TRONLINK_DOWNLOAD_URL} target="_blank" rel="noreferrer">
              Get TronLink
            </a>
          ) : null}
        </p>
      ) : null}
      {result?.status === "signed-in" ? <p role="status">Signed in. Taking you on…</p> : null}
    </div>
  );
}
