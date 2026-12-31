---
description: Start a new "What if?" episode — topic ideas, then Stage 1 (script), then STOP for approval
---

# /new-episode: from topic to an approved script

1. **Read the memory.**
   - Read `docs/STATUS.md` and `videos/WHAT-IF.md`.
   - If an earlier episode is still waiting for approval, mention it in one line, then carry on.
2. **Pick the topic.**
   - If the creator didn't name one, run live **Uplika `search_youtube_videos`** (`format: "shorts"`, `period: "1y"`, `order: "viewCount"`, `country: "US"`, Rule 19) and offer **10 numbered ideas** ranked by small-channel growth ratio, comment-argument potential, and likes. Each idea gets:
     - a title;
     - the Frame-1 visual contradiction & hook;
     - the unpaid "wait… what?" loop chain + true twist;
     - the harmless **tribe-war / myth-bust comment debate** + **like identity hook**;
     - real Uplika numbers (top views, views-to-subs ratio).
   - Then STOP and wait for a number.
3. **Research the facts.**
   - Web-search every number and claim, and keep the sources.
   - Look for a **true twist**: a real event, a real measurement, or a real object that proves it.
   - Label anything hypothetical as such.
4. **Create the folder:** run `bash studio/new-episode.sh <slug> "<Title>"`. It copies the episode 21 build, writes a fresh `STAGES.md` and `script.md`, and shares the node modules and texture pack by symlink.
5. **Write `videos/<slug>/script.md`.** Model it on `videos/mosquito-rewire/script.md`. It contains:
   - the format line;
   - the length: **120–140 words**, which is about 40–46 s at the creator's Google AI Studio pace of about 3.1 words a second;
   - a table of lines (`n0`, `n1`, …) with a rough start time, the line, and **what's on screen**.
     - `n0` is the shocking answer to "you" plus a trap question. **It's the most energetic line.**
     - Then a new number every 4–5 s.
     - The twist at about 70 %.
     - The last line runs straight into `n0` (the loop).
   - "Voice-over: copy-paste for Google AI Studio" in two versions:
     - **plain:** numbers as words, "!" for punch, "?!" on the hook, "..." for beats;
     - **Eleven v3 audio tags:** `<excited>`, `<gasps>`, `<whispers>`, `<laughs>`, `<dramatic pause>`, and so on, with the opening tagged the most excited.
   - "The numbers, worked out", with the arithmetic.
   - "Facts behind each claim", with the sources.
   - **Two alternative stories**, one line each.
   - **The hero is the host** (`PRESETS.host`), from episode 4 on.
6. **Self-check the script (Curiosity, Likes & Comment Arguments):**
   - Would a viewer swipe at any line? Rewrite it.
   - **Frame 1 = visual contradiction**, not polite setup (start mid-weirdness / mid-mistake).
   - **Open an unpaid "why?" loop every 4–6 s** (close one mystery and open the next in the same breath — never feel "finished" before the end).
   - **Show the proof physically** (an object transforming, breaking, tilting, or leaking — never lecture over a static prop).
   - **One screenshot-worthy "Aha!" payoff frame** that earns a reflex like or share.
   - **Identity-linked like prompt** (*"Like if you still eat it anyway"* > *"Like and subscribe"*).
   - **Built-in comment argument:** harmless tribe war (*Team A vs. B vs. C*) or childhood/family myth-bust + **1 unspoken visual Easter egg** in the background (e.g., odd clock time `2:47`, hidden prop clue) sharp viewers will point out.
   - Does the last line run mid-motion straight back into `n0` (invisible loop)?
   - Is every number sourced? Is there no copied wording from any reference?
7. **Update the records.**
   - `STAGES.md`: Stage 1 is "Waiting for your approval".
   - `videos/WHAT-IF.md`: add the episode row.
   - `docs/STATUS.md`: update it.
   - Commit, if this is a git repo.
8. **Reply** with:
   - the title and hook;
   - the full line table;
   - **the copy-paste voice script, both versions, in code blocks** so the creator can paste them into Google AI Studio;
   - the facts.

   Then **STOP**. Say: "Record it in Google AI Studio (Gemini TTS, voice Rasalgethi) and send me the file. Make the start the most energetic part."
