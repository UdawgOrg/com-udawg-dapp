---
com-udawg-dapp: minor
---

I added the tokenomics dashboard on `/tokenomics/` (DAPP-04). It shows the reserve and price, the supply and HODL pool, the fees and where they go, the treasury balance from v1's `owner()`, and who pays the energy for UDAWG v1, all read live from mainnet. The node reader now encodes address arguments and reads contract settings and account resources, with every write method still refused.
