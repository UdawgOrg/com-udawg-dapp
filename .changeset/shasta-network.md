---
"com-udawg-dapp": minor
---

## ⛓️ One TRON network per build (D25)

### 🗂️ Table Of Contents

- [⚙️ NEXT_PUBLIC_TRON_NETWORK](#️-next_public_tron_network)
- [👛 TronLink check](#-tronlink-check)
- [⚠️ Upgrade notes](#️-upgrade-notes)

### ⚙️ NEXT_PUBLIC_TRON_NETWORK

I moved the dapp to `@udawgorg/contracts` 0.2.0 and replaced every hardcoded `"mainnet"` with the build's network. `NEXT_PUBLIC_TRON_NETWORK` picks the address book, the node, the Tronscan links and the live reserve events.

```mermaid
%%{init: {"theme": "base"}}%%
flowchart LR
  env["⚙️ NEXT_PUBLIC_TRON_NETWORK"] --> net["⛓️ TRON_NETWORK"]
  net --> book["📒 address book"]
  net --> node["🛰️ node · NEXT_PUBLIC_TRON_NODE_URL"]
  net --> scan["🔎 Tronscan links"]
  net --> guard["👛 TronLink network check"]
  env -. "blank · unknown · local" .-> fail["⛔ the build fails"]
  classDef violet fill:#6d28d9,stroke:#4c1d95,color:#ffffff
  classDef sky fill:#38bdf8,stroke:#0369a1,color:#0c1a2b
  classDef red fill:#ef4444,stroke:#b91c1c,color:#ffffff
  class env,net violet
  class book,node,scan,guard sky
  class fail red
```

| Build       | Network   | UDAWG v1                             | Tronscan                      |
| :---------- | :-------- | :----------------------------------- | :---------------------------- |
| production  | `mainnet` | `TFLBD1LgA9aqeJqiiUnHAd9q3CUpqvop3k` | `https://tronscan.org`        |
| development | `shasta`  | `TBLUAJ22D6TagPUXjqi5UmqEYx9RdfkiAX` | `https://shasta.tronscan.org` |

### 👛 TronLink check

Signing now asks TronLink to be on the build's network. A Shasta build refuses a mainnet wallet, and a mainnet build still refuses every test network.

### ⚠️ Upgrade notes

- The image defaults to `mainnet`. Pass `--build-arg NEXT_PUBLIC_TRON_NETWORK=shasta` for a dev build.
- `NEXT_PUBLIC_TRON_NODE_URL` is now empty by default, which means the TronGrid node of the network.
