/** ==============================================================
 * 🧪 TronLink helper tests
 * ---------------------------------------------------------------
 * Checks detection, connect outcomes and the short address with a
 * stand-in for the injected `window.tronLink`.
 *
 * HOW TO RUN:
 *   npm run vitest:run
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { describe, expect, it, vi } from "vitest";
import {
  connectTronLink,
  detectTronLink,
  shortAddress,
  type TronLinkProvider,
} from "../../src/lib/tronlink";

const ADDRESS = "TFLBD1LgA9aqeJqiiUnHAd9q3CUpqvop3k";

function provider(overrides: Partial<TronLinkProvider> = {}): TronLinkProvider {
  return {
    request: vi.fn(() => Promise.resolve({ code: 200 })),
    tronWeb: { defaultAddress: { base58: ADDRESS } },
    ...overrides,
  };
}

describe("detectTronLink", () => {
  it("finds the injected provider", () => {
    const p = provider();
    expect(detectTronLink({ tronLink: p })).toBe(p);
  });

  it("returns undefined without the extension", () => {
    expect(detectTronLink({})).toBeUndefined();
    expect(detectTronLink(undefined)).toBeUndefined();
  });
});

describe("connectTronLink", () => {
  it("connects and returns the address", async () => {
    await expect(connectTronLink({ tronLink: provider() })).resolves.toEqual({
      status: "connected",
      address: ADDRESS,
    });
  });

  it("reports a missing extension", async () => {
    await expect(connectTronLink({})).resolves.toEqual({ status: "missing" });
  });

  it("reports a rejected request", async () => {
    const p = provider({
      request: () => Promise.resolve({ code: 4001, message: "User rejected" }),
    });
    await expect(connectTronLink({ tronLink: p })).resolves.toEqual({
      status: "rejected",
      message: "User rejected",
    });
  });

  it("reports a thrown request without throwing", async () => {
    const p = provider({ request: () => Promise.reject(new Error("boom")) });
    await expect(connectTronLink({ tronLink: p })).resolves.toEqual({
      status: "rejected",
      message: "boom",
    });
  });

  it("reports a locked wallet when no account is shared", async () => {
    const p = provider({ request: () => Promise.resolve(""), tronWeb: false });
    await expect(connectTronLink({ tronLink: p })).resolves.toEqual({ status: "locked" });
  });

  it("ignores an address that is not base58", async () => {
    const p = provider({ tronWeb: { defaultAddress: { base58: "0xabc" } } });
    await expect(connectTronLink({ tronLink: p })).resolves.toEqual({ status: "locked" });
  });
});

describe("shortAddress", () => {
  it("keeps the first six and last four characters", () => {
    expect(shortAddress(ADDRESS)).toBe("TFLBD1…op3k");
  });
});
