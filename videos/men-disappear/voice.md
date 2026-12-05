# Stage 2: voice-over (your ElevenLabs take, edited for pace)

**Voice:** your own ElevenLabs recording (`voice/elevenlabs-original.wav`, 58.7 s), used as recorded.

**Listen:** `voice/full.mp3` (47.2 s). It's the voice alone, placed where each line will sit in the video.

**What I did to it:** all of it is cuts. Nothing is sped up, slowed down or pitch-shifted.
1. **Dead air cut: 58.7 s became 47.2 s.**
   - Pauses between lines went from about 0.6–1.5 s down to 0.10–0.14 s.
   - Pauses inside a line are capped at 0.24 s after a full stop or question mark, and 0.20 s elsewhere.
   - **The comic beats keep a little more room** (0.26–0.34 s), so the jokes land:
     - "people... | gone. | Including me!"
     - "We're fine. | We're in a waiting room."
     - "94% empty. | Overnight."
     - "electricians... | gone."
     - "Impossible, right? | Wrong."
     - "has no males. | None."
     - "the twist: | when a Komodo dragon does it... | the babies are all boys."
     - "hug your dad today. | Because tomorrow..."
   - Only truly silent audio was removed, with 6 ms fades at every cut so there are no clicks. The biggest cuts were the long gaps after "So," (about 0.9 s) and before "Wrong." and "Nature".
2. **No lines dropped.** Every line earns its place, and the twist starts at 40.2 s (85 % in). That's later than episode 4's, but the animal facts at 25–40 s are mini-twists of their own, one every 4 s.
3. **Levels:** one volume level per line and a safety limiter. The final mix goes to −16 LUFS with peaks at or below −2 dBFS.
4. **Caption timing:** speech-to-text bunched "Including me" and "Planes stop" onto single instants. I read their real times off the audio, so the word-by-word captions stay in sync.

**Checks:**
- **Words:** every scripted word is there, all 121.
  - "Leonie" was heard as "Leoni" and "male" as "mail". Both sound the same, so they're fine.
- **Gaps:** none over 0.13 s. The voice covers 97 % of the video, and the first word is at 0.00 s.
- **Pace:** about 2.7 spoken words a second.
  - The pacing gate reads 2.56, because it counts "19", "94%", "97", "100", "2016" and "2022" as one word each.
  - n3 ("Prisons? 94% empty. Overnight.") and n4 ("...electricians... gone.") read slow for the same reason, plus their deliberate pauses.
- **The 0.57 s pause after "twist"** is your scripted dramatic pause, a breath, not silence, so I kept it.
- **Energy:**

  | Line | Pitch | Range | Punch |
  |---|---|---|---|
  | n0 (opening) | 200 Hz | 13.8 st | **7.6 dB** (joint highest) |
  | n5 ("Wrong. Plan B!") | **222 Hz** | 14.0 st | **7.6 dB** |
  | n10 (hug your dad) | 186 Hz | 10.0 st | 7.3 dB |
  | n3 (prisons) | 174 Hz | 12.1 st | 7.3 dB |
  | n4 (electricians) | 173 Hz | **5.4 st** | **5.1 dB** (flattest) |
  | Median | 174 Hz | 10.9 st | 5.7 dB |

  - The opening has the joint-highest punch (7.6 dB, above the 6.5 dB hook target) and a wide 13.8 st range, so it reads as the peak. This take's start is stronger than episode 4's (6.1 dB).
  - The "Wrong!" line matches it and is pitched higher. That's fine: it's the trap snapping shut.
  - n4 is the one flat line, under the 6 st and 5.5 dB targets. The whispered "gone" is soft on purpose, but "Power cut?" could hit harder.
  - n1 (5.4 dB) is the deadpan "waiting room" line. Soft is right for it.

**Optional re-take of n4 only** (your call). I'd drop it in with the same edit, and nothing else changes.
```
[excited] Power CUT? [shouting] In AMERICA, ninety-seven out of a HUNDRED electricians... [whispers] gone.
```

| Key | Start (s) | Line |
|---|---|---|
| n0 |  0.00 | Every man on Earth just vanished! Four billion people... gone. Including me! |
| n1 |  5.49 | Relax. We're fine. We're in a waiting room. |
| n2 |  8.11 | But down there? Planes stop. 19 out of 20 airline pilots are men. |
| n3 | 13.05 | Prisons? 94% empty. Overnight. |
| n4 | 16.04 | Power cut? In America, 97 out of 100 electricians... gone. |
| n5 | 20.88 | And babies? Impossible, right? Wrong. Nature already has a plan B. |
| n6 | 25.23 | In 2016, a shark called Leonie had babies. No male at all. |
| n7 | 29.64 | In New Mexico, a whole species of lizard has no males. None. |
| n8 | 33.82 | And in 2022, scientists made a mouse from a single egg. It grew up... and had babies. |
| n9 | 40.24 | But here's the twist: when a Komodo dragon does it... the babies are all boys. |
| n10 | 44.62 | So hug your dad today. Because tomorrow... |
