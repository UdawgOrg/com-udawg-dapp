/** ==============================================================
 * ⛓️ Dapp network type
 * ---------------------------------------------------------------
 * One row of the TRON network table this build reads and signs on.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import type { Network } from "@udawgorg/contracts";

/** A TRON network the dapp can run on (D25). */
export interface DappNetwork {
  /** The `@udawgorg/contracts` network name. */
  readonly name: Network;
  /** The name TronLink shows, for the switch-network message. */
  readonly label: string;
  /** The full node the dapp reads from. */
  readonly fullHost: string;
  /** The Tronscan base URL for this network. */
  readonly explorer: string;
}
