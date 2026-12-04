# Stage 2: voice-over (for your approval)

**Narrator:** Storyteller E, the steady high-energy house voice (our own synthetic voice). Every narrator line sits at one fixed pitch, about 185–195 Hz, so the voice doesn't change between lines.

**Characters:**
- **Gamer kid:** `am_puck`.
- **Investor:** `bm_george`, a made-up character.

Both were re-voiced with Chatterbox for the same natural feel.

**Length:** 68.0 s. That's 189 words at one steady pace (1.15×) for every line.

**Tight cut, for the 60–65 s goal:**

At this narrator's natural pace (about 3 words per second), the approved 215 words came to about 73 s even with the speed-up. So five lines were trimmed, without dropping any story beat:

| Line | Approved | Now |
|---|---|---|
| n2 | First, you need a company. So in 1993, you start one in a Denny's booth. | In 1993, you start a chip company in a Denny's booth. |
| n3 | ...So you fly to Japan and talk Sega into a $5 million lifeline. | ...You're almost broke... until Sega throws you a $5 million lifeline. |
| n4 | Now you need a hit. So you bet everything on one chip... | So you bet everything on one chip... |
| n8 | ...two of your gaming cards, at his parents' house... | ...two of your gaming cards... |
| n9 | Now every AI lab needs you. So in 2016, you drive... | So in 2016, you drive... |

If you'd rather keep any of the cut words, say which ones. Each restored line adds about 1–2 s.

**Checks:**
- **Clipping:** 0 clipped samples.
- **Crackle:** mostly 0–8 bursts per line; the highest is 17, on n5.
- **Speech check:** every word was checked by speech-to-text.

One flag is a measurement miss. `voice_qa` reports "no break" in "Game chips? For science?", but the audio has a 0.1–0.15 s pause there.

**Fixed in the house voice kit while making this** (these apply to every future video):
- Rubberband was eating the first ~30 ms of each line, which swallowed short words like "So" and "It". Lines are now padded before processing.
- Each line had a tiny end blip; it is now trimmed on a loudness envelope.
- Takes whose first word is swallowed are rejected.
- There is now one pace for all lines and a per-video pitch target.

| Key | Start (s) | Length (s) | Speaker | Mood | Line |
|---|---|---|---|---|---|
| n1 |  0.00 | 5.41 | Narrator | sly | You're Jensen Huang. You sell chips for video games... and you're about to win the AI race. |
| n2 |  5.58 | 3.19 | Narrator | neutral | In 1993, you start a chip company in a Denny's booth. |
| n3 |  8.94 | 5.27 | Narrator | amused | Your first chip flops. You're almost broke... until Sega throws you a $5 million lifeline. |
| n4 | 14.38 | 5.81 | Narrator | excited | So you bet everything on one chip... and it sells about a million in four months. |
| kid | 20.36 | 1.45 | Gamer kid | excited | Whoa! It's so smooth! |
| n5 | 21.98 | 3.85 | Narrator | sly | Then you notice something weird: your chip does thousands of tiny sums at once. |
| n6 | 26.00 | 4.59 | Narrator | proud | So in 2006, you launch CUDA, so scientists can use game chips too. |
| n7 | 30.76 | 2.94 | Narrator | deadpan | It costs a fortune. Investors think it's a mistake. |
| inv | 33.87 | 1.65 | Investor | deadpan | Game chips? For science? |
| n8 | 35.69 | 7.32 | Narrator | excited | Then, 2012. A student trains an AI on two of your gaming cards... and it crushes the world's biggest image contest. |
| n9 | 43.18 | 6.46 | Narrator | proud | So in 2016, you drive the first AI supercomputer to a tiny lab called OpenAI... yourself. |
| n10 | 49.81 | 5.43 | Narrator | excited | Six years later, that lab launches ChatGPT... on tens of thousands of your chips. |
| n11 | 55.41 | 5.33 | Narrator | sly | Now everyone wants in. In a gold rush, don't dig for gold... sell the shovels. |
| n12 | 60.91 | 4.30 | Narrator | proud | In 2025, you become the first company ever worth $5 trillion. |
| n13 | 65.38 | 2.38 | Narrator | warm | And it all started with chips for video games. |

**File:** `voice/full.mp3`, the whole voice track at its real timings.
