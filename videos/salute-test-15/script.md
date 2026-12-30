# Script — salute-test-15 (15.0 s, loop)

Target: first word at `0.00 s`, ≥ 3.0 words/sec, ≥ 75% voice coverage, no gap > 0.6 s, tail ≤ 0.3 s.

| Key | Voice | Text |
|---|---|---|
| `n1` | `am_michael` | This warship's best greeting... was blasting its own cannons! |
| `cap` | `bm_george` | Fire! Empty every gun! |
| `n2` | `am_michael` | No cannonballs. Just smoke! Back then, reloading a heavy gun took minutes. |
| `n3` | `am_michael` | So firing every shot into the sky proved your deck was completely harmless. |
| `n4` | `am_michael` | That peaceful trick became the gun salute... and it's why... |

**Word count:** 48 words (3.20 words/sec over 15.0 s).
**Loop:** `n4` runs directly back into `n1`: *"...and it's why... This warship's best greeting... was blasting its own cannons!"*
