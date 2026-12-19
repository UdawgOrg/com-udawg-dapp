---
"com-udawg-dapp": patch
---

## 🛡️ Malformed indexed data no longer crashes `/tokenomics/`

- [🐛 What broke](#-what-broke)
- [✅ What I changed](#-what-i-changed)
- [🔀 Flow](#-flow)

### 🐛 What broke

When `com-udawg-api` sent a malformed amount, or a missing or non-string field, the burns card and the price history chart threw while rendering. The throw happened outside their `.catch(...)` guards, so the whole page went down.

### ✅ What I changed

`readSupplyTotals()` and `readPriceHistory()` now check the payload with `parseSupplyTotals()` and `parsePriceHistory()` before it reaches a card. Every amount must be a whole, non-negative decimal string, `eventCount` must be a non-negative safe integer, and the text fields must be strings. Anything else rejects the read, so each card shows its own fallback note and the rest of the page keeps rendering.

### 🔀 Flow

```mermaid
flowchart LR
  A[apiFetch] --> B{parse payload}
  B -- valid --> C[card renders]
  B -- malformed --> D[read rejects]
  D --> E[card fallback note]
```
