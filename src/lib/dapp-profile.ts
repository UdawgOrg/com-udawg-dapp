/** ==============================================================
 * 👤 Dapp profile type
 * ---------------------------------------------------------------
 * The answer of GET api.udawg.com/v1/dapp/profile (API-02). Every
 * amount is a decimal string; the page reads it with
 * parseBaseUnits as a bigint (D14).
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/** The profile the dapp shows. */
export interface DappProfile {
  user: {
    userId: string;
    primaryAddress: string | null;
    telegramUserId: string | null;
    name: string | null;
    linkedProviders: { provider: string; providerId: string; linkedAt: string | null }[];
  };
  /** Live RP and XP from platform.pointLedger. */
  pointLedger: { rp: string; xp: string; entryCount: number };
  /** The imported bot ledger from legacy.users, or null when none matched. */
  legacy: {
    name: string | null;
    rp: string;
    xp: string;
    level: number;
    botWalletBalanceTRX: string;
    depositsTrx: string;
    withdrawTrx: string;
  } | null;
  /** Live TronLink wallet read on chain. */
  liveChain: {
    available: boolean;
    address: string | null;
    trxBalanceSun: string | null;
    udawgBalanceBase: string | null;
    pendingRewardBase: string | null;
    error?: string;
  };
}
