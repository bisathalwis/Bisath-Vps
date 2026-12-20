> **Superseded.** The current studio is `studio/` at the repo root: it has the newest engine
> (episode 21), the updated rulebook, and tested `setup.sh`, `doctor.sh`, `new-episode.sh` and
> `make.sh`. Start at `studio/README.md`. Everything below is kept only for history.

# Flow Shorts Kit

> **For Google Antigravity, use `whatif-studio-antigravity.zip`** (built by `build_antigravity_zip.sh` from `kit/antigravity/`). It is the current setup: the "What if?" lane, the creator as the 3D host, the creator's own voice-overs, and the full rulebook and mistakes log. The older kit below predates all of that.

This kit turns a topic into a finished 60-second vertical animated explainer, built as code. There are no AI video services involved. It works with any coding agent that can run shell commands and view images: Gemini, Claude, or others.

## What's inside

| Path | What it is |
|---|---|
| `AGENT_INSTRUCTIONS.md` | **Give this to the agent first.** It covers how to think, the workflow, the verification loop and the glitch-prevention rules. |
| `SKILL.md` | Style rules for the format: continuous camera, no cuts, captions, story formula |
| `reference/analysis/` | Shot-by-shot analysis of the reference shorts |
| `template/` | Complete working project ("Why Ships Kept a Cat"): Three.js scenes, rigs with IK, physics, camera, checker, audio |
| `example/` | Concept, script and camera-path documents for the template video |
| `setup.sh` | Installs everything: Node deps, Chromium for Playwright, Kokoro voices, faster-whisper (voice check), Piper fallback and numpy |
| `make.sh` | One command runs check → render → audio mix → encode |

## Requirements

- Linux or macOS (on Windows, use WSL)
- Node 18 or newer
- Python 3.10 or newer
- ffmpeg
- about 2 GB free disk

## Quick start

```bash
bash setup.sh                 # once
bash make.sh template out.mp4 # re-renders the example video (~30–40 min on 4 CPU workers)
```

## Using it with Gemini (or another agent)

1. Upload or unzip the kit into the agent's workspace.
2. Start with a message like this:

   > Read `AGENT_INSTRUCTIONS.md`, then `SKILL.md`, then `reference/analysis/README.md`. Run `setup.sh` and render one test frame of the template. Then make a new 60 s video about: **<your topic>**. Follow the workflow and the verification loop exactly, and report the check results with the video.

3. The agent needs:
   - **Shell access**, to run node, python and ffmpeg
   - **File editing**
   - **The ability to look at rendered images**, which is how it reviews contact sheets

   Without image viewing it cannot check its own work.
