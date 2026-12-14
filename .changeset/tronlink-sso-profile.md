---
com-udawg-dapp: minor
---

I added TronLink sign-in on `/login/` with the `.udawg.com` session from `auth.udawg.com`, a header that shows the signed-in wallet with Sign out, and the live profile page (Telegram name, RP, XP, the imported bot ledger and the TronLink balances, all as `bigint`). `/login/` also serves Sign in with Udawg: it returns only to `auth.udawg.com/oauth2/authorize`.
