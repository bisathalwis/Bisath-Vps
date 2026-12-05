---
description: Handle a complaint or correction from the creator — fix the cause, check for repeats, and turn it into a permanent rule
---

# /fix-feedback: when the creator says something is wrong

1. **Understand it.** Re-read their message generously; they type fast on a phone.
   - Restate the problem in one line: "You're saying the start isn't energetic enough."
   - Only ask a question if two readings would lead to different work.
2. **Own it in one line.** No long apologies.
3. **Find the root cause.**
   - Look at the actual frames, audio numbers or code. Don't guess.
   - Check `.agents/rules/40-mistakes-log.md`: is this a repeat? If it is, say so honestly, and work out why the existing check didn't catch it.
4. **Fix it at the right stage, at the cause.**
   - **A delivered video is never re-rendered to retrofit a fix,** unless the creator explicitly asks for that video to be fixed.
     - Sound-only fixes are a remux with `-c:v copy`.
     - Otherwise the fix goes into the next episode.
   - **Re-render only the affected frame range,** never the whole timeline, unless the change touches everything.
   - **For voice problems,** never stretch or pitch-shift. Tell the creator exactly which line to re-record and how (the tag, the word to hit), or tighten the cuts.
5. **Look for the same problem elsewhere** in the current episode (other arms, other tags, other lines) and fix those too.
6. **Make it permanent, in the same turn:**
   - add an entry to `.agents/rules/40-mistakes-log.md` (symptom → cause → fix → catch);
   - if they said "never", "always", "from now on" or "for future videos", add it to `.agents/rules/10-house-rules.md` with their **exact words** in quotes;
   - where you can, add an automatic check: an `fc(...)`, a threshold in a tool, or a grep in `/self-review`.
7. **Re-verify** with the relevant `/self-review` items, and show the before and after (numbers or images).
8. **Reply:**
   - what was wrong (one line);
   - what you fixed;
   - the proof;
   - the new rule you saved;
   - and, if a stage was re-delivered, that you're waiting for approval.
