/** ==============================================================
 * 👤 Profile view
 * ---------------------------------------------------------------
 * Loads GET api.udawg.com/v1/dapp/profile with the .udawg.com
 * cookie and shows the linked Telegram name, live RP and XP, the
 * imported bot ledger (level, RP, XP, TRX bot balance) and the
 * live TronLink balances. Every amount is a bigint (D14).
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import type { DappProfile } from "@/lib/dapp-profile";
import { profileRows } from "@/lib/profile-rows";

type Load =
  | { state: "loading" }
  | { state: "signed-out" }
  | { state: "error" }
  | { state: "ok"; profile: DappProfile };

/**
 * The profile page body.
 *
 * @returns The profile, a sign-in link, or an error.
 */
export function ProfileView() {
  const [load, setLoad] = useState<Load>({ state: "loading" });

  useEffect(() => {
    let live = true;
    apiFetch<DappProfile>("/v1/dapp/profile")
      .then((profile) => {
        if (live) setLoad({ state: "ok", profile });
      })
      .catch((error: unknown) => {
        if (!live) return;
        setLoad({
          state: error instanceof ApiError && error.status === 401 ? "signed-out" : "error",
        });
      });
    return () => {
      live = false;
    };
  }, []);

  if (load.state === "loading") return <p className="note">Loading your profile…</p>;
  if (load.state === "signed-out") {
    return (
      <p>
        <Link className="wallet" href="/login/">
          Sign in with TronLink
        </Link>{" "}
        to see your profile.
      </p>
    );
  }
  if (load.state === "error")
    return <p role="alert">The profile could not be loaded. Try again.</p>;

  return (
    <ul className="cards">
      {profileRows(load.profile).map((section) => (
        <li key={section.title} className="card">
          <h2>{section.title}</h2>
          <dl className="facts">
            {section.rows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}
