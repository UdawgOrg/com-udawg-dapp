/** ==============================================================
 * 🧪 SSO, return address and profile rows (DAPP-01)
 * ---------------------------------------------------------------
 * TronLink sign-in against stubbed auth.udawg.com answers, the
 * session read and sign-out, the return_to guard for Sign in with
 * Udawg, and the bigint profile rows. No network, no browser.
 *
 * HOW TO RUN:
 *   npm run vitest:run
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { afterEach, describe, expect, it, vi } from "vitest";
import type { DappProfile } from "../../src/lib/dapp-profile";
import { profileRows } from "../../src/lib/profile-rows";
import { returnToFromSearch, safeReturnTo } from "../../src/lib/return-to";
import { fetchSession, signInWithTronLink, signOut } from "../../src/lib/sso";
import type { TronLinkProvider } from "../../src/lib/tronlink";

const ADDRESS = "TFLBD1LgA9aqeJqiiUnHAd9q3CUpqvop3k";
const SESSION = {
  userId: "65f0c0ffee0000000000abcd",
  primaryAddress: ADDRESS,
  telegramUserId: "420001",
  name: "Alpha Pup",
  role: "user",
  status: "active",
  expiresAt: "2026-12-21T00:00:00.000Z",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

function wallet(signMessageV2?: (m: string) => Promise<string>): { tronLink: TronLinkProvider } {
  return {
    tronLink: {
      request: () => Promise.resolve({ code: 200 }),
      tronWeb: {
        defaultAddress: { base58: ADDRESS },
        ...(signMessageV2 ? { trx: { signMessageV2 } } : {}),
      },
    },
  };
}

function authServer(verifyStatus = 200) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchMock = vi.fn((url: string, init: RequestInit) => {
    calls.push({ url, init });
    if (url.endsWith("/v1/auth/tron/nonce")) {
      return Promise.resolve(
        Response.json({ nonce: "ab".repeat(16), message: "Sign in to UpDawg" }),
      );
    }
    if (url.endsWith("/v1/auth/tron/verify")) {
      return Promise.resolve(
        verifyStatus === 200
          ? Response.json({ ok: true, legacyMatched: true, session: SESSION })
          : Response.json({ error: "x" }, { status: verifyStatus }),
      );
    }
    return Promise.resolve(new Response(null, { status: 404 }));
  });
  vi.stubGlobal("fetch", fetchMock);
  return calls;
}

describe("signInWithTronLink", () => {
  it("asks for a nonce, signs the message in TronLink and verifies it", async () => {
    const calls = authServer();
    const sign = vi.fn(() => Promise.resolve("0xsig"));
    const result = await signInWithTronLink(wallet(sign));

    expect(result).toEqual({ status: "signed-in", session: SESSION });
    expect(sign).toHaveBeenCalledWith("Sign in to UpDawg");
    expect(calls.map((c) => c.url)).toEqual([
      "https://auth.udawg.com/v1/auth/tron/nonce",
      "https://auth.udawg.com/v1/auth/tron/verify",
    ]);
    expect(JSON.parse(calls[1]?.init.body as string)).toEqual({
      address: ADDRESS,
      signature: "0xsig",
      nonce: "ab".repeat(16),
    });
    expect(calls.every((c) => c.init.credentials === "include")).toBe(true);
  });

  it("reports a missing extension, an old TronLink and a cancelled signature", async () => {
    authServer();
    await expect(signInWithTronLink({})).resolves.toMatchObject({ reason: "missing" });
    await expect(signInWithTronLink(wallet())).resolves.toMatchObject({ reason: "unsupported" });
    await expect(
      signInWithTronLink(wallet(() => Promise.reject(new Error("User rejected")))),
    ).resolves.toMatchObject({ reason: "rejected", message: "The signature was cancelled." });
  });

  it("explains the refusals a person can act on", async () => {
    authServer(409);
    await expect(signInWithTronLink(wallet(() => Promise.resolve("0x")))).resolves.toMatchObject({
      reason: "server",
      message: "This wallet matches more than one bot account. Contact support to link it.",
    });
    authServer(500);
    await expect(signInWithTronLink(wallet(() => Promise.resolve("0x")))).resolves.toMatchObject({
      message: "auth.udawg.com could not be reached. Try again.",
    });
  });
});

describe("session and sign-out", () => {
  it("reads the session and treats 401 as signed out", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(Response.json({ session: SESSION }))),
    );
    await expect(fetchSession()).resolves.toEqual(SESSION);
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 401 }))),
    );
    await expect(fetchSession()).resolves.toBeNull();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 503 }))),
    );
    await expect(fetchSession()).rejects.toMatchObject({ status: 503 });
  });

  it("signs out with a credentialed POST to auth", async () => {
    const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(() =>
      Promise.resolve(Response.json({ ok: true })),
    );
    vi.stubGlobal("fetch", fetchMock);
    await signOut();
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("https://auth.udawg.com/v1/auth/logout");
    expect(init?.method).toBe("POST");
    expect(init?.credentials).toBe("include");
  });
});

describe("return_to", () => {
  const authorize = "https://auth.udawg.com/oauth2/authorize?client_id=udawg_x&state=1";

  it("accepts only the auth authorize endpoint", () => {
    expect(safeReturnTo(authorize)).toBe(authorize);
    expect(returnToFromSearch(`?return_to=${encodeURIComponent(authorize)}`)).toBe(authorize);
  });

  it("refuses every other target", () => {
    for (const bad of [
      null,
      "",
      "/profile/",
      "https://evil.example/oauth2/authorize",
      "https://auth.udawg.com.evil.example/oauth2/authorize",
      "https://auth.udawg.com/oauth2/token",
      "http://auth.udawg.com/oauth2/authorize",
      "https://x@auth.udawg.com/oauth2/authorize",
      "javascript:alert(1)",
    ]) {
      expect(safeReturnTo(bad)).toBeUndefined();
    }
  });
});

describe("profileRows", () => {
  const profile: DappProfile = {
    user: {
      userId: "u",
      primaryAddress: ADDRESS,
      telegramUserId: "420001",
      name: "Alpha Pup",
      linkedProviders: [{ provider: "telegram", providerId: "420001", linkedAt: null }],
    },
    pointLedger: { rp: "12.5", xp: "300", entryCount: 4 },
    legacy: {
      name: "Alpha Pup TG",
      rp: "1000.25",
      xp: "99999",
      level: 7,
      botWalletBalanceTRX: "123.456789",
      depositsTrx: "500",
      withdrawTrx: "376.543211",
    },
    liveChain: {
      available: true,
      address: ADDRESS,
      trxBalanceSun: "1500000",
      udawgBalanceBase: "240000000000000000000000000000",
      pendingRewardBase: "1",
    },
  };

  it("shows exact amounts, including balances past Number range", () => {
    const rows = Object.fromEntries(
      profileRows(profile).map((s) => [s.title, Object.fromEntries(s.rows)]),
    );
    expect(rows.Account?.Telegram).toBe("Alpha Pup TG");
    expect(rows["Imported bot ledger"]).toEqual({
      Level: "7",
      RP: "1000.25",
      XP: "99999",
      "Bot wallet balance": "123.456789 TRX",
    });
    expect(rows["TronLink wallet (live)"]?.TRX).toBe("1.5 TRX");
    expect(rows["TronLink wallet (live)"]?.UDAWG).toBe("240,000,000,000,000,000,000,000 UDAWG");
    expect(rows["TronLink wallet (live)"]?.["Pending HODL reward"]).toBe("0.000001 UDAWG");
  });

  it("says when no bot account matched or the chain is down", () => {
    const rows = profileRows({
      ...profile,
      legacy: null,
      liveChain: { ...profile.liveChain, available: false },
    });
    expect(rows[2]?.rows).toEqual([["Status", "No bot account matched this wallet"]]);
    expect(rows[3]?.rows).toEqual([["Status", "The chain could not be read right now"]]);
  });
});
