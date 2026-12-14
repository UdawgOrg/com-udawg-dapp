---
com-udawg-dapp: minor
---

I added the Proof-of-Reserve explorer on `/reserve/`. It reads the TRX reserve, the total, circulating and HODL supplies, the fees and the claim period straight from the UDAWG v1 contract through `@udawgorg/contracts`, as `bigint`. A read-only node reader stays inside TronGrid's rate limit.
