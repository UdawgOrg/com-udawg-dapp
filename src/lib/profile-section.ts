/** ==============================================================
 * 🧾 Profile section type
 * ---------------------------------------------------------------
 * One card of the profile page: a title and label/value rows.
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/** One card of the profile: a title and label/value rows. */
export interface ProfileSection {
  title: string;
  rows: [string, string][];
}
