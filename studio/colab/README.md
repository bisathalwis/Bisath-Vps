# Render on a free graphics card (Google Colab)

Open the page, works on a tablet too:
https://colab.research.google.com/github/bisathalwis/Bisath-Vps/blob/ccr-8403c48f-9r9twp/studio/colab/render.ipynb

1. Sign in with Google. Press **Runtime → Run all**. If it warns that the page is not made by Google, press **Run anyway**.
2. `mode = test` draws 30 frames and says how long the whole video would take.
3. `mode = full` makes the finished MP4. Allow Google Drive: the frames and the video are saved in `Bisath-Videos`.
4. If Colab stops, press **Run all** again. It carries on from the last saved frames.

**Rules**
- One Google account only: Colab forbids several accounts to get more time.
- A free card is not promised every day, and one session is 12 hours at most.
- Finish a video on the machine it was started on. Frames from two kinds of machine differ slightly and would flicker.
- The page reads the public repo. If the repo is made private, step 2 needs a new way in: ask Claude.

**Files:** `render.ipynb` (the page), `render_colab.py` (does the work), `probe.js` (finds settings that really use the card).

**Checked on 23 Dec 2026, without a card:** the download, the drawing (same picture as the normal render), carrying on from saved frames and the MP4. **With a card:** the test run on a free T4 worked the same day.

**First full video:** `elevator-ropes`, 24 Dec 2026, 1,335 frames on a T4 in about 50 minutes. Emoji in on-screen tags came out as empty boxes, so the script now installs the emoji font. To let Claude fetch the MP4: Drive → Share → Anyone with the link (the Drive connector stops at 10 MB).
