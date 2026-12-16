# Fix plan: everyone-gone (full video v1 → v2)

I measured all 14,500 frames of v1: brightness, detail and the change from each frame to the next. Then I looked at every place the numbers flagged. The picture `qa-problems.jpg` shows examples of each problem.

## What went wrong

### 1. Black frames (the main glitch): 101 frames in 45 places, plus about 60 dark-grey frames
- **Where:** 3:26–3:34, the dog shot, flickers black about 3 times a second. At 6:36–6:38 it flickers about 10 times a second. Before several ⏩ presses and joins, the scene goes black for up to 0.9 s: 0:57, 1:13, 1:42, 2:08, 2:17, 2:21, 3:26, 5:32, 5:43, 6:16, 6:35, 7:15.
- **Cause:** a camera bug. When a shot runs past its last camera keyframe, the camera code overwrites its own stored keyframe instead of copying it. The camera then flies further away with every frame, out of the set into empty space.
- **Why it looked random:** the damage builds up as frames are rendered. So the same frame can be fine when rendered alone and black inside the full render.
- **Why the checks missed it:** they render frames one at a time, separately, so the damage never builds up.
- **The fix:** a 1-line change (copy the keyframe instead of returning it). I tested it on 8 frames that were black, and all 8 now render correctly.

### 2. Glitchy transitions
- **The whip joins (34 of them):** the blur is fake. It's a 2D smear made of 12 stacked copies of the flat picture, so it looks like striped ghost copies rather than a fast camera move, and the new picture still pops in.
- Several joins jump hard where the black frames run into them: 1:13, 2:08, 4:31, 5:35, 5:43, 6:35 and 6:44.

### 3. Dead space: the thing the line names can't be seen
- **6:52–6:55, "buried, or covered in forest":** the camera rises into the cloud layer. For 2.7 s there is only fog, and the buried city is never shown.
- **4:17, Hashima, "the inside":** the camera passes through a wall, so the screen is dark grey, then grey, then white.
- **5:50, "alone":** the camera clips through an object, leaving a hard-edged grey block.
- **6:03, "down":** the screen is white fog.

## The fix plan

1. **The camera bug:** apply the 1-line fix. This removes all the black and flicker frames and the camera jumps they cause.
2. **Real whip transitions:** replace the fake 2D smear with a real 3D camera whip.
   - In the last ~0.25 s of the outgoing shot, the camera itself pans fast. That's rendered with 10–12 motion-blur samples, so it's a true blur with no stripes.
   - At the swap there's a very short bright flash, about 2 frames. The new shot starts already mid-pan and settles.
   - Joins that read better as a white flash or a dark dip will use those instead.
   - White flashes get a full-white hold of at least 2 frames, so nothing pops through.
3. **Reframe the 4 dead-space shots** so the named thing is always in view:
   - **6:52:** the camera stays below the clouds. Ruined buildings poke out of soil and trees: "buried" shows the city sinking into the ground, and "covered in forest" shows trees growing over it.
   - **4:17:** we look *into* the Hashima block through a broken window. The camera does not go through the wall.
   - **5:50 and 6:03:** move the camera path off the object, and pull it out of the fog.
4. **New automatic frame check** (`frame_qa.py`), run after every render, before encoding. It flags:
   - black or flat frames;
   - sudden jumps outside a join;
   - joins that change too hard;
   - stretches over 0.3 s with no detail.

   The focus check will also render frames **in sequence**, the way the real render does, so a bug that builds up shows. I'll add this to the house rules so it can't happen again.
5. **Preview before the long render:** I'll render a ~40 s reel of every fixed spot, both transitions and reframed shots, at full quality. That takes about 30 minutes. I send it to you, and the full render starts only after you approve it.
6. **Then the full re-render:** about 10–11 h. After that:
   - run the frame check (the target is 0 problems);
   - encode the 55.7 MB copy for GitHub and the high-quality copy for you;
   - re-cut the 4 Shorts. The subway and Moon Shorts also contain black frames.

Nothing about the look, the voice, the music or the timing changes. The thumbnail stays as it is.
