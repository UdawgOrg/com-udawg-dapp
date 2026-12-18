/** ==============================================================
 * 📡 Live socket
 * ---------------------------------------------------------------
 * Subscribes to `wss://api.udawg.com/v1/ws` (DAPP-05), where
 * com-udawg-api pushes `reserve`, `price` and `profile` events after
 * each reserve index. The dapp uses an event as a cue to read the
 * chain again, so the numbers on screen still come from the
 * contract. It reconnects with a capped backoff and never throws
 * into the page.
 *
 * HOW TO RUN:
 *   import { subscribeLive } from "@/lib/live-socket";
 *   const stop = subscribeLive((event) => console.log(event.channel));
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import type { LiveEvent } from "./live-event";
import { API_URL } from "./api";

/** Longest wait between two reconnects. */
export const MAX_BACKOFF_MS = 30_000;

/**
 * The socket URL for an API origin.
 *
 * @param apiUrl - Such as `https://api.udawg.com`.
 * @returns Such as `wss://api.udawg.com/v1/ws`.
 */
export function liveSocketUrl(apiUrl: string = API_URL): string {
  const url = new URL("/v1/ws", apiUrl);
  url.protocol = url.protocol === "http:" ? "ws:" : "wss:";
  return url.toString();
}

/**
 * Parses one socket message, ignoring anything that is not an event.
 *
 * @param text - The raw message.
 * @returns The event, or `null` for pongs and junk.
 */
export function parseLiveEvent(text: unknown): LiveEvent | null {
  if (typeof text !== "string") return null;
  try {
    const body = JSON.parse(text) as { channel?: unknown; data?: unknown; emittedAt?: unknown };
    if (body.channel !== "reserve" && body.channel !== "price" && body.channel !== "profile") {
      return null;
    }
    if (typeof body.data !== "object" || body.data === null) return null;
    return {
      channel: body.channel,
      data: body.data as LiveEvent["data"],
      emittedAt: typeof body.emittedAt === "string" ? body.emittedAt : "",
    };
  } catch {
    return null;
  }
}

/**
 * Keeps a socket open and hands every event to `onEvent`.
 *
 * @param onEvent - Called once per event.
 * @param options - Overrides for tests.
 * @param options.url - Socket URL, default from NEXT_PUBLIC_API_URL.
 * @param options.socket - WebSocket constructor.
 * @param options.schedule - Timer used for reconnects.
 * @returns A function that closes the socket for good.
 */
export function subscribeLive(
  onEvent: (event: LiveEvent) => void,
  options: {
    url?: string;
    socket?: new (url: string) => WebSocket;
    schedule?: (run: () => void, ms: number) => unknown;
  } = {},
): () => void {
  const Socket = options.socket ?? globalThis.WebSocket;
  const schedule = options.schedule ?? ((run, ms) => setTimeout(run, ms));
  const url = options.url ?? liveSocketUrl();
  let stopped = false;
  let backoff = 1000;
  let current: WebSocket | null = null;

  const open = (): void => {
    if (stopped || typeof Socket !== "function") return;
    const socket = new Socket(url);
    current = socket;
    socket.onopen = () => {
      backoff = 1000;
    };
    socket.onmessage = (message: MessageEvent) => {
      const event = parseLiveEvent(message.data);
      if (event) onEvent(event);
    };
    socket.onclose = () => {
      if (stopped) return;
      schedule(open, backoff);
      backoff = Math.min(backoff * 2, MAX_BACKOFF_MS);
    };
  };

  open();
  return () => {
    stopped = true;
    current?.close();
  };
}
