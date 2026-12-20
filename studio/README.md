# The studio

Everything needed to keep making "What if?" Shorts on your own computer, without me.

Each video is **built as code**, not generated: a Three.js 3D world rendered frame by frame in a headless
Chromium, a numpy music-and-SFX score, your own voice-over, and ffmpeg. There is no AI video service in the
chain, nothing to subscribe to, and no per-video cost. Episode 21 (`videos/mosquito-rewire`) was made with
exactly what is in this folder.

---

## Read this part first — what the studio can and cannot do

**It cannot make a new episode by pressing a button.** Be clear about that before you plan around it.

Every episode's 3D world — the sets, the camera path, the timing of every beat — is a hand-written file,
`build/lib/world.js`, about 600 lines of JavaScript. Episode 21's is in the template as a complete worked
example. Somebody has to rewrite it for each new topic. That somebody is a **coding assistant** (Claude Code,
Gemini in Antigravity, Cursor, Copilot — any agent that can run shell commands, edit files and *look at
images*), working from `brain/`, which holds every rule and every mistake made over 21 episodes.

So the honest split is:

| | Who |
|---|---|
| Decide the topic, approve each stage, record the voice, upload | **You** |
| Write the script, rewrite `world.js` and `audio.py`, check its own frames | **Your coding assistant** |
| Install, render, mix, encode, measure loudness, QA every frame, build covers | **These scripts** |

An assistant that cannot view images cannot do this job — it will produce videos with the camera inside a wall
and tell you they are fine. Insist on one that can see what it rendered.

---

## Install once

You need **Node 18+**, **Python 3.10+** and **ffmpeg**.

| | |
|---|---|
| macOS | `brew install node python ffmpeg` |
| Ubuntu / WSL | `sudo apt install nodejs npm python3 python3-pip ffmpeg` |
| Windows | Use WSL (Ubuntu). The renderer wants a Linux-ish shell. |

Then:

```bash
bash studio/setup.sh
```

It installs three.js and Playwright, downloads Chromium, installs the Python packages, and renders one test
frame. It ends by naming a JPG — **open it**. You should see the host at the pond at dusk. If anything looks
wrong later, run `bash studio/doctor.sh`.

---

## Make an episode

```bash
bash studio/new-episode.sh ants-carry-you "What If Ants Carried You To Work?"
```

That creates `videos/ants-carry-you/` with the engine, a `STAGES.md` tracker and an empty `script.md`.
Then the four stages, **stopping for your approval after each one**:

**1 — Script.** The assistant writes `script.md`: the beat sheet, the lines, and the voice text to paste into
Google AI Studio. Lines of 9 words or fewer, present tense, first person, every number true.
Tell it at this point whether the video is *for the channel* or *personal* — personal means no SEO work.

**2 — Voice.** You record it in Google AI Studio (Gemini TTS, voice **Rasalgethi**) and save the WAV.
Then:

```bash
cd videos/ants-carry-you/build
mkdir -p _work && python3 split_voice.py ~/Downloads/your-take.wav
```

That cuts the silences, sets the gains, adds 6 ms fades and writes `audio/vo/n*.wav`, `events.json` and
`voice/full.mp3`. **It never changes the speed or the pitch** — that rule is wired into the script
(`RATE, FMIN, FMAX = 5.0, 1.0, 1.0`). Check it with `python3 voice_qa.py`.

**3 — Storyboard.** The assistant rewrites `build/lib/world.js` for this episode, then:

```bash
cd videos/ants-carry-you/build
node render.js check _work/contact.json 0-1500:5 3   # must end with 0 pass-throughs and 0 focus misses
python3 make_storyboard.py                           # a grid of 15 stills for you to approve
```

**4 — Video.** One command does the rest:

```bash
bash studio/make.sh ants-carry-you 4        # 4 = CPU workers
```

Render → mix → encode → it measures loudness **on the finished MP4** and re-tunes the gain until it hits
−16 LUFS with true peak under −2 dBFS → then frame QA on all ~1500 frames. On 4 cores, allow 2–3 hours.
Leave it running; it prints progress.

Then covers and the publish pack:

```bash
cd videos/ants-carry-you/build
CLEAN=1 STILL=1 node render.js render _work/th 30,900,1400 1   # clean stills, no captions
python3 make_thumbnail.py                                       # 3 test covers A/B/C
```

---

## What's in here

| Path | What it is |
|---|---|
| `setup.sh` | Install everything. Run once. |
| `doctor.sh` | Health check: programs, packages, texture pack, cores, disk, and a test render. |
| `new-episode.sh` | Start an episode from the template. |
| `make.sh` | Stage 4 in one command, loudness-corrected and QA'd. |
| `fetch-assets.sh` | Re-download the CC0 texture pack if it ever goes missing. |
| `template/` | The engine, and episode 21 as a complete working example. |
| `template/lib/` | `human.js` (your 3D host), `core.js`, `nature.js`, `props.js`, `real.js`, `town.js`, `mq/` (the mosquito sets and models). |
| `brain/` | The rulebook your assistant reads: `AGENTS.md`, `rules/`, `workflows/`. |
| `tools/` | `make_video.py` (Stage 4), `frame_qa.py`, `pace_check.py`, `sheet.py`, `whatif_thumb.py` (the cover template), `voice_check.py`, `transcribe.py`, `deflicker.py`, `energy.py`, `retention_check.py`. |
| `assets/` | The CC0 photo textures and HDR skies (shared by every episode — never copied). |

New episodes **share** `template/node_modules` and `assets/` by symlink, so each one costs a few hundred KB
instead of 60 MB.

---

## Before you share this studio with anyone

`template/audio/vo/` holds **your own voice recording** from episode 21 — it ships with the template so a new
episode renders straight away and proves the engine works. If you ever send the studio to another person, or
publish it, delete `studio/template/audio/vo/` and `videos/*/voice/` first. Your reference photo is not in the
repo at all and must stay out: the host is code (`PRESETS.host` in `lib/human.js`), not a photo.

## Rules that are not negotiable

These came from you over 21 episodes. They are in `brain/rules/10-house-rules.md` in full; the ones that bite
hardest:

- **Four stages, stop after each.** Never render before the storyboard is approved.
- **Never synthesise, clone, stretch or pitch-shift the voice.** You record it; the tools only cut, gain and fade.
- **No hard cuts.** Joins hide inside a white flash, a dark dip or a whip, and the camera keeps moving through them.
- **Nothing is done until somebody has looked at it.** Render the frames and open them.
- **Soft felt piano only**, ducked 70 % under the voice; −16 LUFS, true peak ≤ −2 dBFS, measured on the MP4.
- **True facts only.** Label speculation. No logos, brands or real people's likenesses.
- **Characters never sink into objects.** The contact check must report 0 pass-throughs, props included.
- **Never re-render a delivered video.** Fixes go into the next episode; sound-only fixes remux with `-c:v copy`.
- **Your photo never goes in the repo and your voice never goes to an outside service.** The host is code
  (`PRESETS.host` in `lib/human.js`), not a photo.

---

## If something breaks

| Symptom | Fix |
|---|---|
| `doctor.sh` fails on a program | Install it, reopen the terminal, run again. |
| Chromium won't install | Ubuntu/WSL: `sudo npx playwright install-deps chromium` |
| The test frame is blank or black | A JS error. Run `cd template && node render.js render ../_smoke 930 1` and read the `[pageerror]` lines. |
| Render crashed halfway | `bash studio/make.sh <slug> 4 --resume` — it renders only what's missing. |
| "no space left on device" | Delete old `build/_work/frames` folders; each is about 2 GB. |
| Textures missing / everything grey | `bash studio/fetch-assets.sh` |
| Loudness won't settle | `python3 tools/make_video.py videos/<slug> --skip-render --gain 1.7` and let it re-tune. |

---

## Where the real knowledge lives

`brain/rules/40-mistakes-log.md` is the most valuable file here. It is every mistake made across 21 episodes
and how not to repeat it — the camera ending up inside a wall, the host sinking into furniture, the loudness
drifting after AAC encoding, the voice joins clicking. Any new assistant should read it before touching
anything, and should **add to it** whenever you correct them.
