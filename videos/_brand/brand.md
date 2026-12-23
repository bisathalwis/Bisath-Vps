# The brand

Written 23 Dec 2026, after the creator asked for "millions of views" and "a brand so people know about us".

**In one line:** one person, one red button, one thing gone. *Would you press it?*

## Why the button
- Our best video (ep 18, 23.8K views) ends on it, and viewers answered in button words: "I would press it a billion times nonstop", "I would press it but only if...", "Kill them all", "No".
- In one search for mosquito-vanishing Shorts, ours had the most views of 19; 16 of the other 18 stopped under 1,800. Same topic, so something in how we made it worked. We can't prove which part.
- Other channels use buttons too. The button alone isn't ours. **This host + this button + these colours + the vote**, every time, can be.
- Brand research (Jenni Romaniuk, *Building Distinctive Brand Assets*) judges a brand sign on two things: how many people link it to you, and whether they link it only to you. Changing the signs is what weakens them. So: pick few, repeat always.

## Five things that never change
1. **The host** (`PRESETS.host`): glasses, beard, black polo. Face on screen in the first 3 seconds.
2. **The red button** on its yellow-and-black striped box (`makeButton`). Pressed in the first 2 seconds, back at the end.
3. **Colours:** yellow `#FFD43B`, navy `#12142B`, red `#FF3B4E`, white. Font: Inter Black.
4. **Two sounds** (`v2/sound_press.wav`, `v2/sound_gone.wav`): press = two soft piano notes up; gone = the same two notes down.
5. **The question: "Would you press it?"** Like = yes, comment NO = no. Same words every time.

Everything else (topic, place, joke, twist) must be new every time.

**Exception:** true-story episodes ("They Laughed") keep 1, 3 and 4 only.

## The name problem
**"Curious Frame" is not ours alone.** One YouTube search found at least 15 other channels called Curious Frame or nearly that (gum and braces, cricket, film theories, miniature engines...), some bigger than us. Anyone who remembers our name and searches it can land on someone else.

| Name | Checked 23 Dec 2026 | Verdict |
|---|---|---|
| **One Big Button** | `@onebigbutton` not in use on YouTube; no channel of that name in the top 20 results | **Recommended.** Says what the show is. Watch out: "Big Button" is a UK video agency, so look at trademarks before spending money on the name |
| Big Red Maybe | `@bigredmaybe` not in use | Funny, but harder to explain |
| Curious Frame | 15+ others | Keep only if you love it |
| Earth Minus One | 3+ channels, same format | Taken |
| Anything with "Poof" | free | No: an insult for gay men in British English |
| Anything with "What If" | dozens | Lost in the crowd |

Not checked: Instagram, TikTok, and legal trademark searches. At 75 subscribers a change costs little; later it costs a lot. YouTube allows a name change twice in 14 days and holds the old handle for 14 days ([names](https://support.google.com/youtube/answer/2657964), [handles](https://support.google.com/youtube/answer/15920820)).

**The creator decides. Nothing has been renamed.**

## Files (`v2/`)
| File | Where |
|---|---|
| `avatar.png` | Profile picture on YouTube and Instagram. Works with any name |
| `banner_one-big-button.jpg` / `banner_curious-frame.jpg` | YouTube banner, for whichever name wins |
| `sound_press.wav`, `sound_gone.wav` | In every episode's mix, under the voice |

This replaces the plain look from 5 Dec (no characters) if approved; those files are kept. Rebuild: `node videos/_brand/scene/shoot.cjs videos/_brand/scene/shots.json videos/_brand/scene/out`, then `python3 videos/_brand/make_brand_v2.py` and `make_sounds.py`.

## Set by hand in YouTube Studio (no tool of ours can)
1. **Customisation, Profile:** picture, banner, and name if you choose to change it.
2. **Description.** The live one starts at "Stay curious" and never says what the channel is. Paste:

```
One red button. Every video, I press it and one thing disappears from the world. Then science sends the bill.

Mosquitoes. Spiders. Every man on Earth. What breaks first, and would you still press it?

3D animated. Real facts, sources in every description.

💬 Tell me what to delete next. The best comments become episodes.
```
3. **Related video** on ep 21 and ep 22: point both to the mosquito video (ep 18).
4. **Playlist** "Would you press it?": mosquitoes, spiders, men, women, bees, then every new one.

## The road to millions (honest version)
Nobody can promise a million views. Most Shorts, ours included, stop near 1,200. What we control:

| Lever | Now | Aim |
|---|---|---|
| Stayed to watch | 80 % (ep 18) and 74 % (ep 5) on our best two; most others were never written down | 75 % or more on every episode, and written down every time |
| Tries | About 1 strong idea a week | 2-3 a week, each passing the four tests in `videos/_style/hooks.md` |
| Places | YouTube, Instagram | Add TikTok with the same file |
| Subscribers per 1,000 views | About 0.8 on 20 Dec (50 from 62,064 views) | 2 or more. This is the brand's score |

Look back after 6 button episodes. If "stayed to watch" and subscribers per 1,000 views haven't moved, change the format, not just the topic.
