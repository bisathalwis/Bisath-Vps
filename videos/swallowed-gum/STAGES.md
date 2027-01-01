# Episode 32 — `swallowed-gum` (*Swallowed Gum: The 7-Year Lie*)

| Stage | Status | Notes |
|---|---|---|
| 1. Script | ✅ Approved | `script.md` — Mayo Clinic verified facts (gum base indigestible, sugar melts, peristalsis clears it in 1–3 days). |
| 2. Voice | ✅ Mastered (`54.81 s`) | Clean zero-tag user take (139 Whisper-aligned words, 0 pitch/speed edit, 0 TTS). Mix: **`55.36 s`**, **`-16.5 LUFS` / `-5.1 dBFS` peak**. |
| 3. Storyboard & Check | ✅ Verified (Rule 29 + Rule 30 — Full 14 Pillars + Flying Cameras) | **`0 problem frames of 139`**, **0 shader/page errors**, **live `SAMPLES=8` per-object motion blur verified** (`f0390`, `f1335`), **zero ghost bleed** at portal joins. All 14 Rule 30 pillars active: procedural geo, GPU instancing, PBR materials, Poly Haven CC0 PBR texturing (`tile`/`oak`/`walnut`), planar floor reflections, arm & foot IK, particle sims (acid splash + sugar + toilet splash), dual-lobe SSS, volumetric daylight shafts, `objectMotionBlur: true`, unchanged MakeHuman HD sculpted host, GPU cloth sim + collision guard, minimal modern set dressing, and always-flying dynamic cameras. |
| 4. Final Video & Publish | ⏳ Ready for Colab re-render | `render.ipynb` defaulted to `episode = "swallowed-gum"`. Re-render on Colab and inspect before scheduling on Creasion. |
