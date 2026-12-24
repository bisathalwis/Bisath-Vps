"""Render an episode on a free Google Colab graphics card. Used by render.ipynb (open it in Colab and press Run all).

    python render_colab.py <slug> --mode test|full --root <repo> [--save <Drive folder>] [--workers 2] [--software]

test : 30 frames spread over the video. Shows the real speed and a contact sheet; writes nothing to the repo.
full : every frame, then the sound mix, the MP4 and its loudness check (studio/tools/make_video.py).
       Finished frames are copied to --save every 60 frames. If Colab stops, run it again: it carries on from there.

Never mix frames from two kinds of machine in one video: small differences in shading would flicker.
The save folder is therefore tied to one version of the episode and one graphics card; if either changes, it starts a new folder.
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
NODE_PKGS = ["three@0.169.0", "playwright@1.49.1"]


def run(cmd, check=True, quiet=False, **kw):
    r = subprocess.run([str(c) for c in cmd], text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, **kw)
    if r.returncode and check:
        print(r.stdout[-3000:])
        sys.exit(f"This step failed: {' '.join(str(c) for c in cmd)[:160]}")
    if not quiet and r.stdout.strip():
        print(r.stdout.strip()[-800:])
    return r.stdout


def install(software):
    """Node 20, Chrome and the graphics-card driver files. Only touches this throwaway machine."""
    node = shutil.which("node")
    if not node or int(re.search(r"v(\d+)", run([node, "-v"], quiet=True)).group(1)) < 18:
        print("Installing Node.js ...")
        run(["npm", "install", "-g", "n"], quiet=True)
        run(["n", "20"], quiet=True)
    tools = Path(os.environ.get("COLAB_NODE_DIR", "/content/node"))
    if not (tools / "node_modules" / "three").exists():
        print("Installing the 3D library ...")
        tools.mkdir(parents=True, exist_ok=True)
        (tools / "package.json").write_text('{"private": true}')
        run(["npm", "install", "--no-audit", "--no-fund", *NODE_PKGS], cwd=tools, quiet=True, env={**os.environ, "PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD": "1"})
    chrome = os.environ.get("CHROME") or shutil.which("google-chrome-stable") or shutil.which("google-chrome")
    if not chrome:
        print("Installing Chrome ...")
        run(["curl", "-fsSL", "-o", "/tmp/chrome.deb", "https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb"], quiet=True)
        run(["apt-get", "update", "-qq"], check=False, quiet=True)
        run(["apt-get", "install", "-y", "-qq", "/tmp/chrome.deb"], quiet=True)
        chrome = shutil.which("google-chrome-stable")
    if "NotoColorEmoji" not in run(["fc-list"], check=False, quiet=True):   # without it, emoji in the on-screen tags come out as empty boxes
        print("Installing the emoji font ...")
        run(["apt-get", "update", "-qq"], check=False, quiet=True)
        run(["apt-get", "install", "-y", "-qq", "fonts-noto-color-emoji"], quiet=True)
    return tools, chrome


def probe(tools, chrome, software):
    env = {**os.environ, "NODE_PATH": str(tools / "node_modules")}
    r = subprocess.run(["node", str(HERE / "probe.js"), chrome or "", "software" if software else "gpu"], text=True, capture_output=True, env=env)
    print(r.stderr.strip()[-600:])
    try:
        return json.loads(r.stdout.strip().splitlines()[-1])
    except (IndexError, json.JSONDecodeError):
        return {"ok": False, "renderer": r.stderr[-200:]}


def graphics(tools, chrome, software):
    """Colab's card starts with its calculating half only. Add the drawing half that matches the driver exactly."""
    if software:
        return probe(tools, chrome, True)
    ver = run(["nvidia-smi", "--query-gpu=driver_version", "--format=csv,noheader"], check=False, quiet=True).strip().splitlines()
    if not ver or not re.match(r"\d+\.\d+", ver[0]):
        sys.exit("There is no graphics card on this machine.\nIn Colab: Runtime > Change runtime type > T4 GPU > Save, then Run all again.\n"
                 "If T4 GPU is greyed out, Google has none free for you right now. Try again in some hours.")
    ver = ver[0].strip()
    print("Graphics driver", ver)
    p = probe(tools, chrome, False)
    if p["ok"]:
        return p
    print("Adding the drawing part of the driver ...")
    run(["apt-get", "install", "-y", "-qq", "libvulkan1", "vulkan-tools", "libegl1", "libgles2"], check=False, quiet=True)
    for base in ("https://us.download.nvidia.com/tesla", "https://us.download.nvidia.com/XFree86/Linux-x86_64"):      # exactly the same version: the only sure match
        f = Path("/tmp/nvidia.run")
        if subprocess.run(["curl", "-fsSL", "-o", str(f), f"{base}/{ver}/NVIDIA-Linux-x86_64-{ver}.run"]).returncode == 0:
            run(["sh", f, "--silent", "--no-kernel-modules", "--no-questions", "--no-x-check", "--no-nouveau-check", "--no-systemd", "--no-check-for-alternate-installs"], check=False, quiet=True)
            run(["ldconfig"], check=False, quiet=True)
            p = probe(tools, chrome, False)
            if p["ok"]:
                return p
    major = ver.split(".")[0]
    for pkg in (f"libnvidia-gl-{major}-server", f"libnvidia-gl-{major}"):                                              # Google's own recipe
        run(["apt-get", "install", "-y", "-qq", pkg], check=False, quiet=True)
        p = probe(tools, chrome, False)
        if p["ok"]:
            return p
    print(run(["vulkaninfo", "--summary"], check=False, quiet=True)[-1500:])
    sys.exit(f"The browser could not use the graphics card (it said: {p['renderer']}).\nPlease copy ALL the text above and send it to Claude.")


def prepare(root, slug, tools):
    """link the 3D library into the episode, and let render.js take its browser settings from here"""
    b = root / "videos" / slug / "build"
    if not (b / "render.js").exists():
        sys.exit(f"There is no episode called '{slug}'.")
    nm = b / "node_modules"
    if nm.is_symlink() or not nm.exists():
        if nm.is_symlink():
            nm.unlink()
        nm.symlink_to(tools / "node_modules")
    if not (b / "assets").exists():
        sys.exit("The episode's pictures and models are missing (build/assets).")
    s = (b / "render.js").read_text()
    if "GL_LAUNCH" not in s:
        s, n = re.subn(r"chromium\.launch\(\{.*?\}\)", "chromium.launch(JSON.parse(process.env.GL_LAUNCH))", s, count=1, flags=re.S)
        if n != 1:
            sys.exit("render.js looks different from what I expected. Please tell Claude.")
        (b / "render.js").write_text(s)
    return b


def render(b, out, frames, workers, env):
    out.mkdir(parents=True, exist_ok=True)
    p = subprocess.Popen(["node", "render.js", "render", str(out), ",".join(map(str, frames)), str(workers)], cwd=b, env=env, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    log = []
    for line in p.stdout:
        if "GL Driver Message" in line or "GPU stall" in line:
            continue
        log.append(line)
    if p.wait():
        print("".join(log)[-2500:])
        sys.exit("The render stopped with an error. Please copy the text above and send it to Claude.")
    return "".join(log)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--mode", choices=["test", "full"], default="test")
    ap.add_argument("--root", type=Path, required=True)
    ap.add_argument("--save", type=Path)
    ap.add_argument("--workers", type=int, default=2)
    ap.add_argument("--software", action="store_true", help="no graphics card (only for checking this script)")
    ap.add_argument("--frames", type=int, default=30, help="how many frames the test draws")
    a = ap.parse_args()
    root = a.root.resolve()
    tools, chrome = install(a.software)
    gpu = graphics(tools, chrome, a.software)
    if not gpu["ok"]:
        sys.exit(f"The browser could not draw: {gpu['renderer']}")
    print("Drawing with:", gpu["renderer"])
    b = prepare(root, a.slug, tools)
    env = {**os.environ, "GL_LAUNCH": json.dumps(gpu["launch"])}
    total = round(float(json.loads((b / "events.json").read_text())["scene_end"]) * 30)

    if a.mode == "test":
        out = b / "_work" / "colab_test"
        shutil.rmtree(out, ignore_errors=True)
        pick = sorted({round((k + 0.5) * total / a.frames) for k in range(a.frames)})
        print(f"Drawing {len(pick)} test frames ...", flush=True)
        few = pick[:: max(1, len(pick) // 4)][:4]
        t0 = time.time()
        render(b, out, few, a.workers, env)                                  # a short warm-up run: shows how long loading takes, so it does not count as drawing time
        t1 = time.time()
        render(b, out, pick, a.workers, env)
        load = t1 - t0
        dt = time.time() - t1
        per = max(0.01, (dt - load) / max(1, len(pick) - len(few))) if len(pick) > len(few) else dt / len(pick)
        run([sys.executable, root / "studio" / "tools" / "sheet.py", out, out / "sheet.jpg", 10], quiet=True)
        print(f"\nTEST DONE: {len(pick)} frames, {per:.2f} s a frame.")
        print(f"The whole video ({total} frames) would take about {per * total / 60 + total / 60 * load / 60:.0f} minutes.")
        print("SHEET", out / "sheet.jpg")
        return

    frames = b / "_work" / "frames"
    frames.mkdir(parents=True, exist_ok=True)
    save = None
    if a.save:
        assets = (b / "assets").resolve().relative_to(root)                 # the exact code, models and pictures this render uses
        rev = run(["git", "-C", root, "rev-parse", f"HEAD:videos/{a.slug}/build", f"HEAD:{assets.as_posix()}"], quiet=True).strip()
        save = a.save / a.slug / ("frames-" + hashlib.sha1(f"{rev}|{gpu['renderer']}".encode()).hexdigest()[:10])
        save.mkdir(parents=True, exist_ok=True)
        for z in sorted(save.glob("*.zip")):
            try:
                zipfile.ZipFile(z).extractall(frames)
            except zipfile.BadZipFile:                              # Colab stopped while it was being copied
                z.unlink()
    good = lambda f: (frames / f"f{f:04d}.jpg").exists() and (frames / f"f{f:04d}.jpg").stat().st_size > 10_000
    todo = [f for f in range(total) if not good(f)]
    print(f"{total - len(todo)} of {total} frames are already done.", flush=True)
    t0, n0 = time.time(), len(todo)
    while todo:
        part, todo = todo[:60], todo[60:]
        render(b, frames, part, a.workers, env)
        if save:
            tmp = b / "_work" / "part.zip"
            with zipfile.ZipFile(tmp, "w", zipfile.ZIP_STORED) as z:
                for f in part:
                    z.write(frames / f"f{f:04d}.jpg", f"f{f:04d}.jpg")
            shutil.copy(tmp, save / f"{part[0]:04d}-{part[-1]:04d}.zip")
        done = n0 - len(todo)
        print(f"{total - len(todo)}/{total} frames, about {(time.time() - t0) / done * len(todo) / 60:.0f} minutes left", flush=True)
    print("All frames are drawn. Mixing the sound and making the video ...", flush=True)
    r = subprocess.run([sys.executable, str(root / "studio" / "tools" / "make_video.py"), str(root / "videos" / a.slug), "--skip-render"])
    if r.returncode:
        sys.exit("Making the video failed. Please copy the text above and send it to Claude.")
    mp4 = root / "videos" / a.slug / f"{a.slug}.mp4"
    if a.save:
        shutil.copy(mp4, a.save / mp4.name)
        print("VIDEO", a.save / mp4.name)
    else:
        print("VIDEO", mp4)
    print("SHEET", b / "_work" / "final_sheet.jpg")


if __name__ == "__main__":
    main()
