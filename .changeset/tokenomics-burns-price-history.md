---
"com-udawg-dapp": minor
---

📊 I added the indexed cumulative burns and unminted buy-fee card (from `GET /v1/dapp/tokenomics` `supplyTotals`, showing the retention caveat when incomplete from genesis) and a dependency-free SVG price history chart with `24h`, `7d`, `30d`, and `All` UTC bucket presets (from `GET /v1/dapp/tokenomics/history`) on `/tokenomics/`. Both fail independently so live chain reads still render if the API is unreachable.
