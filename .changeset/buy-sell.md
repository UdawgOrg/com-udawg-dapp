---
com-udawg-dapp: minor
---

I added buy and sell on `/trade/` with the live fee tier and the 108-TRX bonus, quoted with the contract's own `bigint` maths. TronLink signs every transaction, and the page stops before signing when the price fell by more than 1%, because UDAWG v1 has no minimum-out. The holder reward card shows the balance and the claimable reward, and claims it.
