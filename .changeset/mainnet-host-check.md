---
com-udawg-dapp: patch
---

I made the mainnet check on `/trade/` parse TronLink's node URL and trim it. It now refuses loopback and private hosts (`0.0.0.0`, `[::1]`, `10.x`, `172.16–31.x`, `192.168.x`, `*.local`) as well as the test networks. I also fixed "and stop" to "and stops" in the price note.
