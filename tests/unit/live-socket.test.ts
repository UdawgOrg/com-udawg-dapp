/** ==============================================================
 * 🧪 Live socket tests
 * ---------------------------------------------------------------
 * Pins the socket URL, the event parser, and reconnect with a
 * capped backoff, using a fake WebSocket.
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
  liveSocketUrl,
  MAX_BACKOFF_MS,
  parseLiveEvent,
  subscribeLive,
} from "../../src/lib/live-socket";
import type { LiveEvent } from "../../src/lib/live-event";

class FakeSocket {
  static made: FakeSocket[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((m: { data: unknown }) => void) | null = null;
  onclose: (() => void) | null = null;
  closed = false;
  constructor(readonly url: string) {
    FakeSocket.made.push(this);
  }
  close(): void {
    this.closed = true;
  }
}

describe("liveSocketUrl", () => {
  it("maps the API origin to its socket", () => {
    expect(liveSocketUrl("https://api.udawg.com")).toBe("wss://api.udawg.com/v1/ws");
    expect(liveSocketUrl("http://localhost:4001")).toBe("ws://localhost:4001/v1/ws");
  });
});

describe("parseLiveEvent", () => {
  it("keeps reserve, price and profile events only", () => {
    const reserve = JSON.stringify({
      channel: "reserve",
      data: { network: "mainnet", trxReserveSun: "123" },
      emittedAt: "2026-12-18T00:00:00.000Z",
    });
    expect(parseLiveEvent(reserve)?.data.trxReserveSun).toBe("123");
    expect(parseLiveEvent(JSON.stringify({ type: "pong" }))).toBeNull();
    expect(parseLiveEvent("not json")).toBeNull();
    expect(parseLiveEvent(42)).toBeNull();
  });
});

describe("subscribeLive", () => {
  it("delivers events and reconnects with a capped backoff until stopped", () => {
    FakeSocket.made = [];
    const waits: number[] = [];
    const runs: (() => void)[] = [];
    const seen: LiveEvent[] = [];
    const stop = subscribeLive((event) => seen.push(event), {
      url: "wss://api.example/v1/ws",
      socket: FakeSocket as unknown as new (url: string) => WebSocket,
      schedule: (run, ms) => {
        waits.push(ms);
        runs.push(run);
      },
    });
    const first = FakeSocket.made[0];
    first?.onmessage?.({
      data: JSON.stringify({ channel: "price", data: { network: "mainnet" } }),
    });
    expect(seen.map((e) => e.channel)).toEqual(["price"]);
    for (let i = 0; i < 7; i += 1) {
      FakeSocket.made.at(-1)?.onclose?.();
      runs.shift()?.();
    }
    expect(waits[0]).toBe(1000);
    expect(Math.max(...waits)).toBe(MAX_BACKOFF_MS);
    stop();
    expect(FakeSocket.made.at(-1)?.closed).toBe(true);
    FakeSocket.made.at(-1)?.onclose?.();
    expect(runs).toHaveLength(0);
  });
});
