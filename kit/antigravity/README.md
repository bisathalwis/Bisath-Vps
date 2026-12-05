# What-if Studio: setup for Google Antigravity

This folder is the complete studio behind the "What if?" Shorts. It holds the 3D engine, your 3D character, episode 3 as a working template, the tools, and a rulebook that teaches the Antigravity agent how to work like the previous agent did, including every mistake it made before.

## What's inside

| Path | What it is |
|---|---|
| `AGENTS.md` | **The agent's brain.** Antigravity loads it on every request: the job, the ten commandments, how to talk to you, and how to keep its memory up to date |
| `.agents/rules/` | Always-on rules: `10-house-rules` (your standing orders, in your words), `20-how-to-think`, `30-engine`, `40-mistakes-log` |
| `.agents/workflows/` | Slash commands: `/new-episode`, `/voice`, `/storyboard`, `/final-video`, `/publish-pack`, `/self-review`, `/fix-feedback` |
| `docs/STATUS.md` | Where things stand right now |
| `docs/STYLE-GUIDE.md` | The full, older style guide, for deep detail |
| `docs/reference-analysis/` | The shot-by-shot analysis of the reference Shorts |
| `videos/earth-stops-spinning/` | Episode 3: the script, the voice, the storyboard, the publish pack and the full `build/` (the template for every new episode) |
| `videos/host-character/` | Your 3D character's look tests |
| `videos/WHAT-IF.md` | The series format, the episode table and the topic backlog |
| `tools/` | Setup, new episode, transcribe, energy check, retention check, contact sheet, and the one-command final render |

The final MP4 of episode 3 isn't in the zip, to keep it small; it's in your repo.

## 1. Install (once)

You need **Node 18+**, **Python 3.10+** and **ffmpeg**:

| Platform | Command |
|---|---|
| Windows (PowerShell) | `winget install OpenJS.NodeJS.LTS Python.Python.3.12 Gyan.FFmpeg`, then reopen the terminal |
| macOS | `brew install node python ffmpeg` |
| Linux | `sudo apt install nodejs npm python3 python3-pip ffmpeg` (Node must be 18+) |

Then unzip this folder somewhere without spaces in the path (for example `C:\studio\whatif-studio` or `~/whatif-studio`), and run:

```
python tools/setup.py
```

Setup installs the Python and Node packages, downloads Chromium for rendering and the speech-to-text model (about 300 MB in all), and renders one test frame. It should end with `OK. Open …/f0038.jpg`. Open that image: you should see the backyard and the big red STOP button.

On macOS and Linux, use `python3` wherever this guide says `python`.

## 2. Open it in Antigravity

1. **File, then Open Folder,** and choose the unzipped `whatif-studio` folder. It must be the workspace root, so that `AGENTS.md` and `.agents/` are picked up.
2. Open the agent panel's **⋯ menu, then Customizations.**
   - Under Rules you should see the four files from `.agents/rules`.
   - Under Workflows you should see the seven slash commands.
   - If an older Antigravity version shows nothing, rename the folder `.agents` to `.agent` and reopen.
3. **Agent settings:**
   - Use **Planning** mode, not Fast. It plans, then shows its work.
   - Pick the strongest model on offer.
   - Let it run terminal commands. Renders are long, so "auto" or "request review" both work, but "always ask" gets tiring during renders.
   - It must be able to **open images**, because checking rendered frames is how it catches mistakes.

## 3. Your first message (copy and paste it)

```
Read AGENTS.md, then every file in .agents/rules, then docs/STATUS.md and videos/WHAT-IF.md.
Run python tools/setup.py if it hasn't been run. Then tell me in 5 bullets what you understood
about my channel, my rules and the mistakes you must never repeat — and give me 10 numbered
"What if?" ideas for episode 4, with me (PRESETS.host) as the main character.
```

The agent should answer with the stage rules, the voice rules, the piano-only music, no hard cuts, you as the hero, and so on. If it gets any of them wrong, correct it, and it will save the correction to its rules.

## 4. Making an episode

| You say | It does |
|---|---|
| `/new-episode` (or just pick a number) | Researches the facts, writes the script, gives you the **copy-paste ElevenLabs script** (plain and v3-tagged), then STOPS |
| *(you record it in ElevenLabs and drop the file in the chat, or save it as `videos/<slug>/voice/elevenlabs-original.wav`)* | `/voice`: cuts the dead air (never speeds it up), checks every word and the energy, then STOPS |
| `Approve` | `/storyboard`: builds the 3D world and the camera, runs the checker, sends `storyboard.jpg`, then STOPS |
| `Approve` | `/final-video`: renders (30–45 min, so keep the computer awake and plugged in), mixes the piano and SFX, fixes the loudness, makes the thumbnail, and **pastes `publish.md`**, then STOPS |
| "the start is boring", "the music hurts" and so on | `/fix-feedback`: fixes the cause and **saves it as a permanent rule** |

## 5. Using your GitHub repo instead

If you'd rather open your existing repo in Antigravity (it has all the episodes), copy these into the repo root: `AGENTS.md`, `.agents/`, `tools/` and `docs/`. They don't clash with anything there. Commit them, and the agent will commit each stage as it goes.

## Tips

- **Speed:** a render uses about half your CPU cores. A 43 s episode took about 45 min on 4 workers in the cloud; a modern laptop is similar or faster.
- **Disk:** each episode's frames take about 300 MB in `build/_work/`. You can delete that folder once you've approved the video.
- **Privacy:** your reference photo is not in this kit, and the rules forbid uploading your photo or voice anywhere.
- **Teaching the agent:** if it does something you don't like, say so plainly, and add "never again" if it's a permanent rule. It writes your words into `.agents/rules/10-house-rules.md`, and you can open and edit those files yourself at any time.
