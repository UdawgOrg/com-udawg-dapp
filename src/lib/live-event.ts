/** ==============================================================
 * 📡 Live event
 * ---------------------------------------------------------------
 * One message on `wss://api.udawg.com/v1/ws`. Amounts inside `data`
 * are decimal strings (D14); the dapp reads only `network` from it
 * and takes the numbers from the chain.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/** A reserve, price or profile event from com-udawg-api. */
export interface LiveEvent {
  readonly channel: "reserve" | "price" | "profile";
  readonly data: Readonly<Record<string, unknown>>;
  /** ISO time the API sent it. */
  readonly emittedAt: string;
}
