---
com-udawg-dapp: patch
---

I give every node read on `/reserve/` a 10-second deadline, so a node that never answers shows "The chain could not be read right now." instead of loading forever. Refresh is disabled while a read is running, so repeated clicks no longer queue extra reads against the rate limit.
