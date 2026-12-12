/** ==============================================================
 * 🔌 Connect button
 * ---------------------------------------------------------------
 * Connects TronLink and shows the visitor's address. Without the
 * extension it links to the TronLink download page. It never signs
 * anything and never stores the address.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

"use client";

import { useState } from "react";
import {
  connectTronLink,
  shortAddress,
  TRONLINK_DOWNLOAD_URL,
  type ConnectResult,
  type TronLinkWindow,
} from "@/lib/tronlink";

const MESSAGES: Record<Exclude<ConnectResult["status"], "connected">, string> = {
  missing: "TronLink is not installed.",
  locked: "Unlock TronLink and try again.",
  rejected: "TronLink did not connect.",
};

/**
 * The wallet button in the header.
 *
 * @returns The button, the address, or a link to install TronLink.
 */
export function ConnectButton() {
  const [result, setResult] = useState<ConnectResult | undefined>();
  const [busy, setBusy] = useState(false);

  async function connect() {
    setBusy(true);
    setResult(await connectTronLink(window as TronLinkWindow));
    setBusy(false);
  }

  if (result?.status === "connected") {
    return (
      <span className="wallet" title={result.address}>
        {shortAddress(result.address)}
      </span>
    );
  }
  if (result?.status === "missing") {
    return (
      <a className="wallet" href={TRONLINK_DOWNLOAD_URL} target="_blank" rel="noreferrer">
        Get TronLink
      </a>
    );
  }
  return (
    <span className="wallet-group">
      <button type="button" className="wallet" onClick={() => void connect()} disabled={busy}>
        {busy ? "Connecting…" : "Connect TronLink"}
      </button>
      {result ? (
        <span className="wallet-note" role="status">
          {MESSAGES[result.status]}
        </span>
      ) : null}
    </span>
  );
}
