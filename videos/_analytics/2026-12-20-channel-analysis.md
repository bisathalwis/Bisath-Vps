# Curious Frame — channel analysis, 20 Dec 2026

Source: **Uplika**, connected to `@curiousframe_studio` today. Pulled live view/like/comment counts for all
**45** videos on the channel. Uplika exposes only those three metrics per video — no retention, impressions,
CTR, traffic sources or subscriber attribution. Those live in YouTube Studio (vidIQ could pull them, but its
credits are at 0 until 2 Jan 2027).

## The headline numbers

| | |
|---|---|
| Videos on the channel | 45 |
| Total views | **62,064** |
| Total likes | 1,179 |
| Total comments | **26** |
| Median views (live videos) | 1,340 |
| Subscribers | ~50 |

**The mosquito video has kept climbing: 10,082 views, 340 likes, 15 comments** — up from 7.4K/193 when you
last checked. It is now 16 % of everything the channel has ever done.

---

## 1. Seven videos are hidden, three are public and failing. Verified 20 Dec.

I probed every one of the ten directly: YouTube's oEmbed endpoint (200 = public, 403 = private or unlisted,
404 = deleted) plus the thumbnail server `i.ytimg.com/vi/<id>/hqdefault.jpg` (unlisted videos still serve a
thumbnail; private ones 404). Two known-public videos were used as controls and both came back clean.

### 1a. Seven are PRIVATE — a visibility toggle is the whole fix

| Date | Uplika views | oEmbed | Thumb | Video |
|---|---|---|---|---|
| 18 Dec | 0 | 403 | 404 | What If You Had Rock Powers? |
| 18 Dec | 0 | 403 | 404 | What If You Mailed Yourself? |
| 18 Dec | 0 | 403 | 404 | What If I Cloned Myself (homework)? |
| 18 Dec | 0 | 403 | 404 | What If You Replaced Your WiFi With a Pigeon? |
| 18 Dec | 0 | 403 | 404 | What If I Stopped Sleeping? |
| 19 Nov | 44 | 403 | 404 | My Phone Rang at 3:12 AM… ep 2 |
| 13 Nov | 4 | 403 | 404 | What Happens When Earth Gets a Second Sun? |

Both signals agree on all seven, so these are **Private**, not Unlisted. The two with non-zero counts (44 and 4)
were almost certainly public for a while and were set private later.

**Do today:** YouTube Studio → Content → set those seven to Public. Do not re-upload; just flip visibility.
At the channel's median of ~1,340 views each, the five from 18 Dec alone are about **6,700 views sitting idle.**
Publish them a few days apart, not all at once, so they don't compete with each other.

### 1b. Three are genuinely PUBLIC and still failing — a different problem

| Date | Views | ID | Video | What's actually wrong |
|---|---|---|---|---|
| 6 Dec | **6** | `GQR-aM8AOpg` | What If You Stood on the Moon Without a Suit? | **The anomaly.** Public, indexed, thumbnail serving — and 6 views. A healthy Short never does this. Check in Studio for "Made for kids" (kills suggestions and Shorts feed), an age restriction, or a copyright/claim block. |
| 17 Dec | 84 | `lrNUPsr6QTQ` | What If Every Human Disappeared Tomorrow? | The long 16:9 upload. Not a bug — a format mismatch on a Shorts-only audience. Nothing to fix; just don't repeat it. |
| 5 Dec 25 | 0 | `sbx0XxSLxhI` | The MOST Motivational Facts About MEN | Public, a year old, never got traffic. From before the channel's current run. Leave it or unlist it. |

So the earlier read — "ten videos are earning nothing, check visibility" — was two thirds right. Seven need one
click. **Moon Without a Suit is the one to actually investigate**, because it is the only video that is public,
healthy-looking and still dead, which means something on the video's own settings is suppressing it.

---

## 2. The real problem: a hard ceiling at ~1,300 views

**25 of the 35 live videos (71 %) land between 1,100 and 1,550 views.** Not spread out — clustered.

That pattern is diagnostic. YouTube gives every Short the same small first push. If the audience signal is
good it expands; if not, it stops. Landing in a tight band at ~1,300 again and again means the videos are
reaching the end of the first push and **not triggering expansion** — nearly every single time.

What that rules out: it is not a quality problem, a topic problem or a thumbnail problem. Those would scatter
the numbers. A tight band means the decision is being made at the same point every video — the **first 1–2
seconds and the swipe-away rate**, which is exactly where Shorts decides.

Only four videos ever escaped: 10,082 · 7,550 · 3,818 · 3,507.

---

## 3. What the four breakouts have in common

| Views | Video | Why it escaped |
|---|---|---|
| 10,082 | Every Mosquito Disappeared | Everyone has an opinion + a **binary vote** (press it / don't) |
| 7,550 | Every Man Disappeared | Everyone has an opinion + instantly argued about |
| 3,818 | Charge Phone With Lightning | A number nobody can guess |
| 3,507 | How Many Ants to Carry You | A number nobody can guess |

Two engines: **"take a side"** (10K, 7.5K) and **"guess the number"** (3.8K, 3.5K). Taking a side is worth
about 2.5× more.

The control case is useful: **"Every Woman Disappeared" got 1,241** — same format, one day earlier, and it
stayed at the ceiling. So it is not the word "disappeared". It is whether the viewer can *take a side and
want to say so*.

---

## 4. Your biggest unused asset: the story style

Likes per 1,000 views, by format (live videos):

| Format | Videos | Median views | Likes / 1,000 |
|---|---|---|---|
| Story ("The Man Who…", "Why Dams Curve") | 12 | 1,329 | **26.6** |
| What if? | 14 | 1,402 | 15.5 |
| Horror | 6 | 498 | 17.9 |

The November story videos have the best like rates on the channel — **Cut His Own Elevator Rope 44.7/1k,
Leaning Tower 36.2/1k, Train Wheels 33.4/1k** — on tiny reach.

The what-if format gets **reach**. The story format gets **approval**. They have barely been combined.

And the one video that did both — the mosquito, **33.7 likes/1k at 10,082 views** — is the best thing the
channel has ever made. That is the recipe, demonstrated.

---

## 5. Comments are dead, and that is the growth loop

**26 comments across 45 videos. 15 of them are on one video.**

Twenty-nine videos have zero comments despite most of them ending with a "comment X" line. The CTA only
worked once — on the mosquito, where it was a real binary with stakes ("comment ERASE").

This matters more than it looks: **one of those 15 comments became episode 21.** The comment loop is the only
thing on this channel that has demonstrably produced a better video. It is worth engineering deliberately.

---

## 6. Conversion is the strategic problem

62,064 views → ~50 subscribers is roughly **0.08 %**. A healthy Shorts channel converts 0.1–0.5 %.

The channel is not short of views. It is short of reasons to subscribe. Nothing in the videos says *what you
get if you follow* — there is no recurring character promise, no series name said out loud, no "next week".

---

## 7. Posting cadence is working against you

5 videos on 18 Dec. 2 on 13 Dec, 2 on 5 Dec, 2 on 4 Dec, 2 on 27 Nov, 2 on 17 Nov.

Shorts from the same channel compete with each other in the same feed. Stacking five in a day splits one
push five ways. The five on 18 Dec got zero — possibly for the visibility reason above, but the cadence
would have hurt them anyway.

**One a day, maximum. Three a week is fine** if each one is a vote video.

---

## What to do, in order

1. **Today — set the seven private videos to Public** (verified private in §1a). Biggest, cheapest win
   available: the five from 18 Dec alone are ~6,700 views already earned and not collected. Space them a few
   days apart. Then **check Moon Without a Suit's settings in Studio** — it is public and still dead, which
   points at "Made for kids", an age restriction or a claim.
2. **Make every episode a vote.** Not "comment your thoughts" — a real binary where both sides are
   defensible and the viewer wants to be counted. That is the one thing both 10K videos share.
3. **Put the story style inside the what-if format.** The November videos prove you can write for 26 likes
   per 1,000. The mosquito proves it survives at scale. Episode 21 already does this.
4. **Fix the first 1.5 seconds.** The 1,300 ceiling is decided there. The cold open must be mid-action with
   the question already stated — no setup, no title card.
5. **Say the subscribe promise out loud.** "Your questions become the videos" is already true and already
   proven. Put it in the video, not just the description.
6. **Slow down to one a day.**
7. **Reply to every comment within an hour.** 26 comments is small enough to answer personally, and the
   mosquito thread shows where that leads.

## What this analysis cannot see

Uplika gives views, likes and comments only. Not available here: retention curves, swipe-away points,
impressions, CTR, traffic sources, or which videos actually produced the 50 subscribers. The ~1,300 ceiling
diagnosis is inferred from the distribution, not measured directly — to confirm it, open YouTube Studio and
compare the retention graph of the mosquito video against any ceiling video. If the difference is in the
first two seconds, point 4 is the whole game.
