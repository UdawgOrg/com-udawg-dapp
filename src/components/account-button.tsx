/** ==============================================================
 * 👤 Account button
 * ---------------------------------------------------------------
 * Shows who is signed in through the .udawg.com cookie (read from
 * auth.udawg.com on load) with a sign-out button, or a link to
 * /login/ when nobody is. It never stores the address or a token.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchSession, signOut, type SessionView } from "@/lib/sso";
import { shortAddress } from "@/lib/tronlink";

/**
 * The account control in the header.
 *
 * @returns The signed-in address with Sign out, or a Sign in link.
 */
export function AccountButton() {
  const [session, setSession] = useState<SessionView | null | undefined>();

  useEffect(() => {
    let live = true;
    fetchSession()
      .then((s) => {
        if (live) setSession(s);
      })
      .catch(() => {
        if (live) setSession(null);
      });
    return () => {
      live = false;
    };
  }, []);

  async function leave() {
    try {
      await signOut();
    } finally {
      setSession(null);
      window.location.assign("/");
    }
  }

  if (session === undefined) {
    return <span className="wallet-note">…</span>;
  }
  if (session === null) {
    return (
      <Link className="wallet" href="/login/">
        Sign in
      </Link>
    );
  }
  const label = session.primaryAddress ?? session.name;
  return (
    <span className="wallet-group">
      <Link className="wallet" href="/profile/" title={label}>
        {session.primaryAddress ? shortAddress(session.primaryAddress) : session.name}
      </Link>
      <button type="button" className="wallet" onClick={() => void leave()}>
        Sign out
      </button>
    </span>
  );
}
