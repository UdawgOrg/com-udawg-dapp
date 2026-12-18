---
"com-udawg-dapp": minor
---

📡 DAPP-05: the release image now loads the cookieless tracker from `https://udawg.com/analytics/script.js` (`--analytics`, D19), and the reserve page listens on `wss://api.udawg.com/v1/ws`. A `reserve` event triggers a fresh contract read, so the numbers still come from the chain. The socket reconnects with a backoff capped at 30 seconds.
