/** ==============================================================
 * 📊 Tokenomics
 * ---------------------------------------------------------------
 * The tokenomics dashboard (DAPP-04, D13): reserve, supply, the
 * HODL pool, price, the treasury balance and energy sponsorship.
 * Reads go through the paced node reader; every amount stays a
 * bigint and is formatted only for display (D14).
 *
 * HOW TO RUN:
 *   import { readTreasury, readEnergyView, tokenomicsRows } from "@/lib/tokenomics";
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import {
  ENERGY_METRICS,
  addressOf,
  parseSponsorship,
  readEnergyMetrics,
  readUdawgV1Account,
  type EnergyMetric,
  type UdawgV1State,
} from "@udawgorg/contracts";
import { formatBaseUnits, formatSun, formatUdawgBase } from "./amount";
import type { EnergyView } from "./energy-view";
import type { NodeReader } from "./node-reader";
import type { ProfileSection } from "./profile-section";
import { formatFeePoints, udawgPerTrxBase } from "./reserve-rows";
import { ZERO_ADDRESS_HEX, hexToBase58, wordToHexAddress } from "./tron-address";
import type { Treasury } from "./treasury";
import { shortAddress } from "./tronlink";
import { TRON_NETWORK } from "./tron-network";

export type { EnergyView, Treasury };

/**
 * Reads the treasury: v1's `owner()` and its UDAWG balance.
 *
 * @param reader - The node reader.
 * @returns The owner (null when renounced) and its balance.
 */
export async function readTreasury(reader: NodeReader): Promise<Treasury> {
  const token = addressOf(TRON_NETWORK.name, "UdawgV1");
  const answer = await reader.transactionBuilder.triggerConstantContract(token, "owner()", {}, []);
  const word = answer.constant_result?.[0];
  if (answer.result.result !== true || word === undefined) {
    throw new Error(answer.result.message ?? "owner() could not be read");
  }
  const hex = wordToHexAddress(word);
  if (hex === ZERO_ADDRESS_HEX) return { owner: null, balance: 0n };
  const owner = hexToBase58(hex);
  const { balance } = await readUdawgV1Account(reader, TRON_NETWORK.name, owner);
  return { owner, balance };
}

const metric = (samples: readonly EnergyMetric[], name: string, key: string, value: string) =>
  samples.find((s) => s.name === name && s.labels[key] === value);

/**
 * Turns the energy samples for mainnet into the dashboard's view.
 *
 * @param samples - From `readEnergyMetrics`.
 * @param sponsorAccount - The configured D15 sponsor, or null.
 * @returns The view for UDAWG v1.
 */
export function energyViewFrom(
  samples: readonly EnergyMetric[],
  sponsorAccount: string | null,
): EnergyView {
  const contract = "UdawgV1";
  const percent = metric(samples, ENERGY_METRICS.consumeUserResourcePercent, "contract", contract);
  const cap = metric(samples, ENERGY_METRICS.originEnergyLimit, "contract", contract);
  const accounts = samples
    .filter((s) => s.name === ENERGY_METRICS.sponsorLimit)
    .map((s) => {
      const account = s.labels.account ?? "";
      const used = metric(samples, ENERGY_METRICS.sponsorUsed, "account", account);
      return { account, limit: BigInt(s.value), used: BigInt(used?.value ?? "0") };
    });
  return {
    userPercent: percent ? BigInt(percent.value) : null,
    originEnergyLimit: cap ? BigInt(cap.value) : null,
    accounts,
    sponsorAccount,
  };
}

/**
 * Reads the energy sponsorship picture for mainnet.
 *
 * @param reader - The node reader.
 * @returns The view.
 */
export async function readEnergyView(reader: NodeReader): Promise<EnergyView> {
  const config = parseSponsorship();
  const samples = await readEnergyMetrics(reader, TRON_NETWORK.name, config);
  return energyViewFrom(samples, config.mainnet?.sponsorAccount ?? null);
}

/**
 * Formats part / whole as a percentage with two decimals, from bigint.
 *
 * @param part - The part.
 * @param whole - The whole.
 * @returns For example "12.34%", or "—" when the whole is 0.
 */
export function formatShare(part: bigint, whole: bigint): string {
  if (whole <= 0n) return "—";
  return `${formatBaseUnits((part * 10_000n) / whole, 2)}%`;
}

/** Plain-language summary of who pays the energy. */
function whoPays(percent: bigint): string {
  if (percent >= 100n) return "Users pay all of it";
  if (percent <= 0n) return "The creator pays all of it";
  return `Users pay ${percent.toString()}%, the creator the rest`;
}

/**
 * Builds the dashboard cards.
 *
 * @param state - The live UDAWG v1 state.
 * @param treasury - The treasury, or undefined when it could not be read.
 * @param energy - The energy view, or undefined when it could not be read.
 * @returns The sections in display order.
 */
export function tokenomicsRows(
  state: UdawgV1State,
  treasury: Treasury | undefined,
  energy: EnergyView | undefined,
): ProfileSection[] {
  const perTrx = udawgPerTrxBase(state);
  const unread = "Could not be read";
  const sections: ProfileSection[] = [
    {
      title: "Reserve and price",
      rows: [
        ["TRX reserve", `${formatSun(state.reserve)} TRX`],
        ["UDAWG per 1 TRX of reserve", perTrx === null ? "—" : `${formatUdawgBase(perTrx)} UDAWG`],
      ],
    },
    {
      title: "Supply and HODL pool",
      rows: [
        ["Total supply", `${formatUdawgBase(state.totalSupply)} UDAWG`],
        ["Circulating", `${formatUdawgBase(state.circulatingSupply)} UDAWG`],
        ["HODL reward pool", `${formatUdawgBase(state.hodlSupply)} UDAWG`],
        ["Pool share of supply", formatShare(state.hodlSupply, state.totalSupply)],
      ],
    },
    {
      title: "Fees and where they go",
      rows: [
        ["Buy fee", formatFeePoints(state.buyFee)],
        ["Sell fee", formatFeePoints(state.sellFee)],
        ["Of each fee", "60% treasury · 20% HODL pool · 20% burned"],
      ],
    },
  ];
  if (treasury === undefined) {
    sections.push({ title: "Treasury", rows: [["Owner", unread]] });
  } else if (treasury.owner === null) {
    sections.push({
      title: "Treasury",
      rows: [["Owner", "Renounced: each fee is burned in full"]],
    });
  } else {
    sections.push({
      title: "Treasury",
      rows: [
        ["Owner", shortAddress(treasury.owner)],
        ["Balance", `${formatUdawgBase(treasury.balance)} UDAWG`],
        ["Share of supply", formatShare(treasury.balance, state.totalSupply)],
      ],
    });
  }
  if (energy === undefined) {
    sections.push({ title: "Energy sponsorship", rows: [["Who pays energy", unread]] });
  } else {
    const rows: [string, string][] = [
      ["Who pays energy", energy.userPercent === null ? unread : whoPays(energy.userPercent)],
      [
        "Creator cap per transaction",
        energy.originEnergyLimit === null
          ? unread
          : `${formatBaseUnits(energy.originEnergyLimit, 0)} energy`,
      ],
      ...energy.accounts.map((a): [string, string] => [
        `Energy used in 24 h by ${shortAddress(a.account)}`,
        `${formatBaseUnits(a.used, 0)} of ${formatBaseUnits(a.limit, 0)}`,
      ]),
      [
        "Sponsor account",
        energy.sponsorAccount === null ? "Not set up yet" : shortAddress(energy.sponsorAccount),
      ],
    ];
    sections.push({ title: "Energy sponsorship", rows });
  }
  return sections;
}
