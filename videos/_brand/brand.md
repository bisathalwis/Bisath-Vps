# The brand

Rewritten 23 Dec 2026. The first version, from the same day, put the red button in every "vanish" video. The creator said:
"Dont make every video like a template video." YouTube's policy agrees, so the button is no longer the brand.

**In one line:** the same curious character, a completely different story every time.

## What stays the same
1. **The host** (`PRESETS.host`): glasses, beard, black polo, and the same playful, curious personality.
2. **The look:** yellow `#FFD43B`, navy `#12142B`, red `#FF3B4E`, white; Inter Black; the CGI quality; the smooth camera.
3. **The promise:** big questions, a look inside, true answers.

## What must change every time
Story shape, first line, last line, viewer question, tune and main place. The rules and the log are in
`videos/_style/variety-rules.md`. The red button and its two sounds are a rare guest, at most 1 video in 6.

## The name
At least 15 other YouTube channels are called Curious Frame or nearly that, so people can land on the wrong one.
"One Big Button" was suggested on 23 Dec and **withdrawn the same day**: it would tie the channel to one repeated story.
Keep Curious Frame until a name about the character or curiosity is found. The creator decides.

## Files (`v2/`)
`avatar.png` (profile picture), `banner.jpg` (YouTube banner), `sound_press.wav` and `sound_gone.wav` (button episodes only).
Rebuild: `node videos/_brand/scene/shoot.cjs videos/_brand/scene/shots.json videos/_brand/scene/out`, then
`python3 videos/_brand/make_brand_v2.py`.

## Channel description (pasted by hand in YouTube Studio)
YouTube's reviewers read this. Never write that every video does the same thing.

```
Big questions, taken apart in 3D.

One video asks what breaks if mosquitoes vanish. The next falls through the centre of the Earth. Another is the true story of a man who cut his own elevator rope.

New story every time, with the facts checked.

💬 Ask me something. The best questions become episodes.
```

## The road to millions (honest version)
Nobody can promise a million views. Most Shorts, ours included, stop near 1,200. What we control:

| Lever | Now | Aim |
|---|---|---|
| Stayed to watch | 80 % (ep 18) and 74 % (ep 5) on our best two; most others were never written down | 75 % or more on every episode, and written down every time |
| Tries | About 1 strong idea a week | 2-3 a week, each passing the four tests in `videos/_style/hooks.md` |
| Places | YouTube, Instagram | Add TikTok with the same file |
| Subscribers per 1,000 views | About 0.8 on 20 Dec (50 from 62,064 views) | 2 or more. This is the brand's score |

Look back after 6 episodes with 6 different story shapes, and make more of the shapes that held people.
