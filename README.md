<!--
 Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 SPDX-License-Identifier: Apache-2.0
-->

# 💎 UpDawg dapp (`com-udawg-dapp`)

This repo is `dapp.udawg.com`, the UpDawg DeFi and Proof-of-Reserve portal. I built it from [`com-udawg-tpl-nextjs`](https://github.com/UdawgOrg/com-udawg-tpl-nextjs), so it is a Next.js 16 static export (`output: "export"`, D12) with no server code and no API routes. It is 100% non-custodial (D2): TronLink signs every transaction in the visitor's browser, and the dapp never holds a key. The design lives in `com-udawg-infra` (`manuals/PLAN.md` DAPP-01 to DAPP-05).

Today it is the app shell: the pages, the header with the TronLink button, and the release pipeline. Each page names the issue that fills it.

## 📑 Table of Contents

- [💎 UpDawg dapp (`com-udawg-dapp`)](#-updawg-dapp-com-udawg-dapp)
  - [📑 Table of Contents](#-table-of-contents)
  - [🧭 1. Pages](#-1-pages)
  - [🔗 2. TronLink](#-2-tronlink)
  - [📈 3. Analytics](#-3-analytics)
  - [🧪 4. Scripts](#-4-scripts)
  - [🌿 5. Git Flow](#-5-git-flow)
  - [🐳 6. Release and Image](#-6-release-and-image)
  - [📁 7. Layout](#-7-layout)

## 🧭 1. Pages

| Path        | What it will show                                                                       | Issue   |
| :---------- | :-------------------------------------------------------------------------------------- | :------ |
| `/`         | What the dapp does, with a card per page                                                | shell   |
| `/reserve/` | The Proof-of-Reserve explorer: `reserve()`, `totalSupply()`, `hodlSupply()` as `bigint` | DAPP-02 |
| `/trade/`   | `buy()` and `sell()` with live fee tiers, and the holder reward view                    | DAPP-03 |
| `/profile/` | Telegram name, RP, XP, level, the imported bot ledger and the TronLink balance          | DAPP-01 |

`src/lib/nav.ts` holds the pages and their issues, so the header, the home cards and the placeholders stay in step. DAPP-04 (tokenomics) adds its page when it starts.

## 🔗 2. TronLink

`src/lib/tronlink.ts` finds the `window.tronLink` that the extension injects, asks it for accounts with `tron_requestAccounts`, and reads the base58 address. No SDK is loaded, so the page keeps `script-src 'self'` from the NGINX CSP in `TEMPLATES.md`.

Sign-in lives on `/login/` (`src/lib/sso.ts`). The dapp asks `auth.udawg.com` for a nonce (`POST /v1/auth/tron/nonce`), TronLink signs the login message with `signMessageV2`, and `POST /v1/auth/tron/verify` checks it and sets the `HttpOnly` `.udawg.com` cookie. The dapp never sees the token. The header reads `GET /v1/session` and shows the address with **Sign out** (`POST /v1/auth/logout`), or a **Sign in** link.

`/login/` is also `OAUTH_LOGIN_URL` for Sign in with Udawg (AUTH-06). When `return_to` is `https://auth.udawg.com/oauth2/authorize?…`, the page goes back there after sign-in; any other target is ignored, so it is never an open redirect (`src/lib/return-to.ts`).

`/profile/` reads `GET api.udawg.com/v1/dapp/profile` with the cookie and shows the name, wallet and Telegram link, live RP and XP, the imported bot ledger (level, RP, XP, bot TRX balance) and the live TronLink TRX, UDAWG and pending HODL reward. Every amount is a `bigint` (D14).

`/reserve/` is the Proof-of-Reserve explorer (DAPP-02). It reads `reserve()`, `totalSupply()`, `circulatingSupply()`, `hodlSupply()`, the fees and `claimPeriod()` straight from the UDAWG v1 contract through `readUdawgV1State` in `@udawgorg/contracts`. `src/lib/tron-node.ts` is a read-only `TronWebLike` over the node HTTP API (`NEXT_PUBLIC_TRON_NODE_URL`, default `https://api.trongrid.io`, already in the CSP), so no SDK is loaded and nothing goes through an UpDawg server. TronGrid allows 300 request credits a second without a key, so the reader runs one call at a time, 250 ms apart, and waits out a 429.

`/trade/` is buy and sell with the live fee tier, and the holder reward (DAPP-03). Quotes use `udawgV1QuoteBuy` and `udawgV1QuoteSell` from `@udawgorg/contracts` on the live state, with the 1% bonus on whole multiples of 108 TRX. UDAWG v1 has no minimum-out, so just before TronLink signs, the page re-reads the state and stops when the quote fell by more than 1% (`src/lib/trade.ts`). `src/lib/wallet.ts` builds the unsigned transaction with the package's builders on TronLink's own node, has TronLink sign it, and broadcasts it. It refuses unless TronLink is on mainnet. The holder card reads the balance and last claim through TronLink and offers `claimReward()` when something is claimable.

`/tokenomics/` is the tokenomics dashboard (DAPP-04, D13). It shows the reserve and price, the supply and the HODL pool with its share, the fee tier and where each fee goes, and the treasury: v1's `owner()` and its UDAWG balance and share of supply. It also shows who pays the energy (D15): UDAWG v1's `consume_user_resource_percent` and `origin_energy_limit`, and each paying account's 24-hour use, through `readEnergyMetrics` from `@udawgorg/contracts`. The treasury and energy cards fail on their own, so one bad read never hides the rest. Burns and price history need an indexed event history, so they wait for the `com-udawg-api` socket (DAPP-05).

## 📈 3. Analytics

The cookieless tracker loads only when the build sets `NEXT_PUBLIC_ANALYTICS=1` (D19). The shell builds without it; DAPP-05 turns it on once `com-udawg-analytics` serves the script.

## 🧪 4. Scripts

Every command runs through `npm run` or a `.devenv` script. To run the dapp locally, I run `npm run setup`, then `npm run dev`.

Settings live in `.envs/`. `npm run setup` (through `prepare`) runs `npm run env:init`, which creates the real files from the committed `*.sample` files and never overwrites one. `.envs/.env.development.local` points the dev server at the local api (`http://localhost:4001`) and auth (`http://localhost:4000`) and starts it on port 3002. `next.config.ts` loads `.envs/` with Node's built-in `process.loadEnvFile`, so the `NEXT_PUBLIC_*` values are set before Next inlines them, and a value from the shell or the Docker build wins. `.envs/.env.sample` documents every variable; see `com-udawg-infra` `manuals/LOCAL-DEV-GUIDE.md` §3.

| Script                                     | What it does                                                                                                      |
| :----------------------------------------- | :---------------------------------------------------------------------------------------------------------------- |
| `npm run nextjs:dev`                       | Dev server with hot reload on `PORT` from `.envs/` (3002 locally), or `-- --port <n>`.                            |
| `npm run nextjs:build`                     | Static export into `out/`. Fails if `out/index.html` is missing.                                                  |
| `npm run nextjs:start`                     | Serves `out/` on `http://localhost:3000` the way NGINX does, prefetch files included.                             |
| `npm run nextjs:typegen`                   | Writes the route, page and layout types into `.next/types` without a full build.                                  |
| `npm run nextjs:info`                      | Prints the system and Next.js versions a Next.js bug report asks for.                                             |
| `npm run dev` / `build` / `start` / `lint` | The `create-next-app` names for `nextjs:dev`, `nextjs:build`, `nextjs:start`, `eslint:lint`.                      |
| `npm run check`                            | `tsc:typecheck`, `prettier:check`, `eslint:lint`, `layout:check`, `env:check`, `vitest:run`, then `nextjs:build`. |
| `npm run env:init`                         | Creates the real `.envs/` files from the samples and fills `{{TOKENS}}`; never overwrites (`-- --dry-run`).       |
| `npm run env:check`                        | Checks the `.envs/` samples (doc blocks, no secrets, real files gitignored) and any real files.                   |
| `npm run npm:deps:add -- <spec>`           | Adds or upgrades a dependency and its lockfile entry (`-- --save-dev <spec>` for tooling).                        |
| `npm run npm:deps:outdated`                | Lists dependencies that are behind; `-- --strict` fails when any are.                                             |
| `npm run npm:deps:update`                  | Moves dependencies to the newest version in their major.                                                          |
| `npm run npm:deps:remove -- <name>`        | Removes a dependency and its lockfile entry.                                                                      |
| `npm run docker:assets:build`              | Builds the `assets` image as `<package name>:local` (`-- --analytics`, `-- --tag <ref>`).                         |
| `npm run docker:assets:verify`             | Copies `/out` out of the image and checks `index.html`, `404.html`, `_next/` and the three page folders.          |
| `npm run docker:assets:push -- --tag <r>`  | Pushes the image to its registry, and `:latest` with `--latest`. Log in first.                                    |
| `npm run git:develop:publish`              | First push of `develop` to `origin` on a new repo. Skips when it already exists.                                  |
| `npm run gh:project:status -- <n> <col>`   | Moves issue `<n>` to a column on the UpDawg Platform board. `gf:*:start` does this by itself.                     |
| `npm run gh:pr:checks -- <n> --watch`      | Waits for a pull request's checks and fails if one fails.                                                         |
| `npm run gh:pr:edit` / `gh:comment:create` | Edits a pull request (title, body, assignee) or posts a comment.                                                  |
| `npm run gh:run:watch -- <workflow> <ref>` | Waits for the newest run of a workflow on a branch or tag and fails if it fails.                                  |
| `npm run gf:release:backmerge`             | After a release, PR from `main` into `develop`, checks, merge commit (`-- --no-merge` to stop).                   |
| `npm run clean:out` / `npm run clean:next` | Removes `out/` or `.next/`.                                                                                       |

## 🌿 5. Git Flow

`main` holds released versions and `develop` holds the next one. Work starts from an issue, runs on a `feature/<issue>-<slug>` branch, and lands in `develop` through a pull request merged with a merge commit. A release branch bumps the version with Changesets, merges into `main`, and is tagged `v<version>`.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"git0": "#2563eb", "git1": "#16a34a", "git2": "#ea580c", "git3": "#9333ea", "gitBranchLabel0": "#ffffff", "gitBranchLabel1": "#ffffff", "gitBranchLabel2": "#ffffff", "gitBranchLabel3": "#ffffff"}}}%%
gitGraph
    commit id: "Initial commit"
    branch develop
    checkout develop
    branch feature/5-docs
    checkout feature/5-docs
    commit id: "feat: ..."
    checkout develop
    merge feature/5-docs id: "Merge PR"
    branch release/0.1.0
    checkout release/0.1.0
    commit id: "changeset:version"
    checkout main
    merge release/0.1.0 tag: "v0.1.0"
    checkout develop
    merge main id: "gf:release:backmerge"
```

```bash
npm run gf:feature:start -- <issue>-<slug>             # branch off develop, card to In Progress
npm run changeset:add                                  # skip only for docs and chores
npm run check                                          # the same gate as CI
npm run gf:feature:publish -- --body-file .git/pr-body.md
npm run gf:feature:finish -- --allow-unapproved --pr <n> --merge
npm run gf:release:start -- <x.y.z>                    # then npm run changeset:version
npm run gf:release:publish
npm run gf:release:finish -- --allow-unapproved --pr <n> --merge
npm run git:tag:version -- --push                      # on main: starts release.yml
npm run gh:run:watch -- release.yml v<x.y.z>
npm run gf:release:backmerge                           # PR main → develop, merge commit
```

`gf:release:finish` merges the release into `main` and deletes the release branch, but does not touch `develop`. `gf:release:backmerge` opens a pull request from `main` into `develop` (or reuses the open one), waits for its checks, and merges it with a merge commit, so `develop` carries the version and the CHANGELOG entry. Pull request checks use `npm run gh:pr:checks -- <n> --watch`, and `gh:pr:edit` and `gh:comment:create` change a PR or post a comment without a raw `gh` command.

Publishing takes the PR title and assignees from the linked issue when the body has no `#` heading.

## 🐳 6. Release and Image

`ci.yml` runs `npm run check` on every pull request and on pushes to `main` and `develop`. A `v*` tag runs `release.yml`: `npm run check`, `docker:assets:build`, `docker:assets:verify`, and `docker:assets:push` to `ghcr.io/udawgorg/com-udawg-dapp:<tag>` and `:latest`, then the GitHub Release. The image is `FROM scratch` with only `/out`, which NGINX serves from a read-only volume on `com-udawg-edge-vps-1`.

## 📁 7. Layout

```text
src/
├── app/
│   ├── layout.tsx              # header, footer, metadata, AnalyticsScript
│   ├── page.tsx                # home
│   ├── reserve/ trade/ profile/ login/
│   ├── analytics-script.tsx    # NEXT_PUBLIC_ANALYTICS=1 only
│   └── globals.css             # light and dark from the system setting
├── components/                 # header and footer, account button, login panel, profile view, coming soon
└── lib/
    ├── tronlink.ts             # detect and connect TronLink (types in tronlink-*.ts, connect-result.ts)
    ├── sso.ts                  # TronLink sign-in, session, sign-out with auth.udawg.com
    ├── return-to.ts            # the only return target: auth /oauth2/authorize
    ├── profile-rows.ts         # /v1/dapp/profile as bigint-formatted rows
    ├── tron-node.ts            # read-only, paced reader: views, contract settings, energy
    ├── tron-address.ts         # strict base58check ⇄ hex TRON addresses, no SDK
    ├── sha256.ts               # synchronous SHA-256 for the address checksum
    ├── tokenomics.ts           # treasury, energy sponsorship and the dashboard rows
    ├── reserve-rows.ts         # UDAWG v1 state as bigint-formatted rows
    ├── trade.ts                # amount parsing, quotes, the 1% price-move guard, the reward
    ├── wallet.ts               # build, sign in TronLink, broadcast (mainnet only)
    ├── nav.ts                  # pages and their issues
    ├── amount.ts               # bigint format for sun and UDAWG base units
    └── api.ts · api-error.ts   # apiFetch for api.udawg.com (credentials: "include")
tests/unit/                     # vitest for src/lib
```
