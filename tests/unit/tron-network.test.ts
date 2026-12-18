/** ==============================================================
 * 🧪 Dapp TRON network (D25)
 * ---------------------------------------------------------------
 * Pins resolveTronNetwork and the Tronscan links: a blank, unknown or
 * local network fails instead of reading mainnet.
 *
 * HOW TO RUN:
 *   npm run vitest:run
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { describe, expect, it } from "vitest";
import {
  explorerContract,
  explorerTx,
  resolveTronNetwork,
  TRON_NETWORK,
} from "../../src/lib/tron-network";

describe("resolveTronNetwork", () => {
  it("resolves mainnet and shasta in any case", () => {
    expect(resolveTronNetwork("mainnet").fullHost).toBe("https://api.trongrid.io");
    expect(resolveTronNetwork(" Shasta ").explorer).toBe("https://shasta.tronscan.org");
  });

  it("lets a node URL override the default, and ignores a blank one", () => {
    expect(resolveTronNetwork("shasta", "https://node.example").fullHost).toBe(
      "https://node.example",
    );
    expect(resolveTronNetwork("shasta", "  ").fullHost).toBe("https://api.shasta.trongrid.io");
  });

  it("refuses blank, unknown and local", () => {
    expect(() => resolveTronNetwork(undefined)).toThrow(/must be mainnet or shasta/);
    expect(() => resolveTronNetwork("nile")).toThrow(/must be mainnet or shasta/);
    expect(() => resolveTronNetwork("local")).toThrow(/not supported by the dapp/);
  });
});

describe("explorer links", () => {
  it("use the build's network, mainnet in tests", () => {
    expect(TRON_NETWORK.name).toBe("mainnet");
    expect(explorerTx("abc")).toBe("https://tronscan.org/#/transaction/abc");
    expect(explorerContract("TFLBD1LgA9aqeJqiiUnHAd9q3CUpqvop3k")).toBe(
      "https://tronscan.org/#/contract/TFLBD1LgA9aqeJqiiUnHAd9q3CUpqvop3k",
    );
  });
});
