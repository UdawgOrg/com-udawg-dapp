/** ==============================================================
 * 📡 Node reader type
 * ---------------------------------------------------------------
 * What `createNodeReader` returns: the read side of TronWeb that
 * @udawgorg/contracts needs for views and energy metrics. Every
 * write method rejects; TronLink signs instead (D2).
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import type { TronWebEnergyLike } from "@udawgorg/contracts";

/** A read-only TronWeb stand-in over the node HTTP API. */
export type NodeReader = TronWebEnergyLike;
