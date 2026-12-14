/** ==============================================================
 * ⚡ Energy view type
 * ---------------------------------------------------------------
 * Who pays the energy for UDAWG v1 calls today (D15), from the
 * on-chain settings and the paying accounts' 24-hour use.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/** The energy sponsorship picture for one contract. */
export interface EnergyView {
  /** Share of energy the caller pays, 0–100, or null when not read. */
  userPercent: bigint | null;
  /** The most energy the creator pays per transaction. */
  originEnergyLimit: bigint | null;
  /** Each paying account's energy from staked TRX and its use in the last 24 hours. */
  accounts: { account: string; limit: bigint; used: bigint }[];
  /** The D15 sponsor account, or null while none is set up. */
  sponsorAccount: string | null;
}
