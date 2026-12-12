/** ==============================================================
 * 🧱 Root layout
 * ---------------------------------------------------------------
 * Shared shell for every page: header with the TronLink button,
 * the page, and the footer. The tracker loads only when the build
 * sets NEXT_PUBLIC_ANALYTICS=1, which DAPP-05 turns on (D19).
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { AnalyticsScript } from "./analytics-script";
import "./globals.css";

export const metadata = {
  title: "UpDawg dapp",
  description: "The UpDawg DeFi and Proof-of-Reserve portal. TronLink signs every transaction.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        {children}
        <SiteFooter />
        <AnalyticsScript />
      </body>
    </html>
  );
}
