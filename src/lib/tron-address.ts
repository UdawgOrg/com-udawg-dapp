/** ==============================================================
 * 🏷️ TRON addresses
 * ---------------------------------------------------------------
 * Converts between a base58check TRON address (`T…`) and the
 * 21-byte hex form (`41…`) that ABI words and the node use, with
 * no SDK. Decoding refuses anything that is not exactly what
 * encoding would produce: no leading `1` padding, 25 bytes, the
 * 0x41 prefix, and a matching 4-byte double-SHA-256 checksum.
 *
 * HOW TO RUN:
 *   import { base58ToHex, hexToBase58, wordToHexAddress } from "@/lib/tron-address";
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { sha256 } from "./sha256";

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

/** The hex form of the zero address, which v1 treats as "no owner". */
export const ZERO_ADDRESS_HEX = `41${"0".repeat(40)}`;

const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

const fromHex = (hex: string): Uint8Array =>
  Uint8Array.from(hex.match(/../g) ?? [], (pair) => parseInt(pair, 16));

/** The first 4 bytes of SHA-256(SHA-256(payload)), as hex. */
const checksumOf = (payloadHex: string): string =>
  toHex(sha256(sha256(fromHex(payloadHex))).slice(0, 4));

/**
 * Decodes a base58check TRON address to its 21-byte hex form.
 *
 * @param address - For example `TFLBD1LgA9aqeJqiiUnHAd9q3CUpqvop3k`.
 * @returns 42 hex characters starting with `41`.
 * @throws {RangeError} When it is not a valid base58check TRON address.
 */
export function base58ToHex(address: string): string {
  const refuse = () => new RangeError(`not a base58 TRON address: ${address}`);
  // A leading "1" is a zero byte in base58; a TRON address starts with 0x41, so it has none.
  if (address.startsWith("1")) throw refuse();
  let value = 0n;
  for (const char of address) {
    const digit = ALPHABET.indexOf(char);
    if (digit < 0) throw refuse();
    value = value * 58n + BigInt(digit);
  }
  const hex = value.toString(16).padStart(50, "0");
  if (hex.length !== 50 || !hex.startsWith("41")) throw refuse();
  const payload = hex.slice(0, 42);
  if (checksumOf(payload) !== hex.slice(42)) throw refuse();
  return payload;
}

/**
 * Encodes a 21-byte hex address (`41…`) as base58check.
 *
 * @param hex - 42 hex characters starting with `41`.
 * @returns The `T…` address.
 * @throws {RangeError} When the hex is not a TRON address.
 */
export function hexToBase58(hex: string): string {
  const clean = hex.toLowerCase();
  if (!/^41[0-9a-f]{40}$/.test(clean)) throw new RangeError(`not a hex TRON address: ${hex}`);
  let value = BigInt(`0x${clean}${checksumOf(clean)}`);
  let text = "";
  while (value > 0n) {
    text = (ALPHABET[Number(value % 58n)] ?? "") + text;
    value /= 58n;
  }
  return text;
}

/**
 * Reads an address from a 32-byte ABI word.
 *
 * @param word - 64 hex characters, as in `constant_result`.
 * @returns The hex form (`41…`).
 */
export function wordToHexAddress(word: string): string {
  if (!/^[0-9a-fA-F]{64}$/.test(word)) throw new RangeError("not a 32-byte ABI word");
  return `41${word.slice(24).toLowerCase()}`;
}
