/** ==============================================================
 * 🧾 Profile rows
 * ---------------------------------------------------------------
 * Turns the /v1/dapp/profile answer into labelled rows. RP and XP
 * stay exact decimal strings; TRX and UDAWG amounts are parsed as
 * bigint base units and formatted with 6 decimals (D14). The
 * imported bot balance stays apart from the TronLink balance.
 *
 * HOW TO RUN:
 *   import { profileRows } from "@/lib/profile-rows";
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { formatSun, formatUdawgBase, parseBaseUnits } from "./amount";
import type { DappProfile } from "./dapp-profile";
import type { ProfileSection } from "./profile-section";

export type { ProfileSection };

const NONE = "—";

const sun = (v: string | null) => (v === null ? NONE : `${formatSun(parseBaseUnits(v))} TRX`);
const udawg = (v: string | null) =>
  v === null ? NONE : `${formatUdawgBase(parseBaseUnits(v))} UDAWG`;

/**
 * Builds the profile cards.
 *
 * @param profile - The /v1/dapp/profile answer.
 * @returns The sections in display order.
 */
export function profileRows(profile: DappProfile): ProfileSection[] {
  const telegram = profile.user.linkedProviders.find((l) => l.provider === "telegram");
  const sections: ProfileSection[] = [
    {
      title: "Account",
      rows: [
        ["Name", profile.user.name ?? NONE],
        ["Wallet", profile.user.primaryAddress ?? NONE],
        ["Telegram", profile.legacy?.name ?? (telegram ? `#${telegram.providerId}` : "Not linked")],
      ],
    },
    {
      title: "Points",
      rows: [
        ["RP", profile.pointLedger.rp],
        ["XP", profile.pointLedger.xp],
        ["Ledger entries", String(profile.pointLedger.entryCount)],
      ],
    },
  ];
  sections.push(
    profile.legacy === null
      ? { title: "Imported bot ledger", rows: [["Status", "No bot account matched this wallet"]] }
      : {
          title: "Imported bot ledger",
          rows: [
            ["Level", String(profile.legacy.level)],
            ["RP", profile.legacy.rp],
            ["XP", profile.legacy.xp],
            ["Bot wallet balance", `${profile.legacy.botWalletBalanceTRX} TRX`],
          ],
        },
  );
  sections.push({
    title: "TronLink wallet (live)",
    rows: profile.liveChain.available
      ? [
          ["TRX", sun(profile.liveChain.trxBalanceSun)],
          ["UDAWG", udawg(profile.liveChain.udawgBalanceBase)],
          ["Pending HODL reward", udawg(profile.liveChain.pendingRewardBase)],
        ]
      : [["Status", "The chain could not be read right now"]],
  });
  return sections;
}
