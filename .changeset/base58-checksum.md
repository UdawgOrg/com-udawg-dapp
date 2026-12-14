---
com-udawg-dapp: patch
---

I made TRON address decoding strict. `base58ToHex` now refuses leading `1` padding and checks the 4-byte double-SHA-256 checksum, so an address with a typo is refused instead of read. Both directions use one small synchronous SHA-256.
