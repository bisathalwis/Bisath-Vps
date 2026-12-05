import sys, numpy as np, soundfile as sf
def pitch(x, sr):
    out = []
    n = int(0.04 * sr)
    for i in range(0, len(x) - n, n // 2):
        f = x[i:i + n]
        if np.sqrt(np.mean(f ** 2)) < 0.02: continue
        f = f - f.mean(); ac = np.correlate(f, f, 'full')[n - 1:]
        lo, hi = int(sr / 300), int(sr / 60)
        k = lo + np.argmax(ac[lo:hi])
        if ac[k] > 0.4 * ac[0]: out.append(sr / k)
    return np.median(out)
from kokoro_onnx import Kokoro
S = sys.argv[1]
kok = Kokoro(f'{S}/kokoro/kokoro-v1.0.onnx', f'{S}/kokoro/voices-v1.0.bin')
V = np.load(f'{S}/kokoro/voices-v1.0.bin')
text = ("Okay, picture this. You drop a coin from the roof, and it never stops falling. "
        "Sounds impossible, right? Well, here's the crazy part. It actually works.")
mixes = {
  'f1': [('am_onyx', 0.6), ('am_fenrir', 0.4)],
  'f2': [('am_michael', 0.5), ('am_onyx', 0.5)],
  'f3': [('am_fenrir', 0.6), ('am_eric', 0.4)],
  'f4': [('am_adam', 0.5), ('am_onyx', 0.5)],
}
for k, mix in mixes.items():
    style = sum(V[v] * w for v, w in mix)
    x, sr = kok.create(text, voice=style, speed=1.05, lang='en-us')
    sf.write(f'{S}/vf/ref_{k}.wav', x, sr)
    print(k, mix, f'{len(x)/sr:.1f}s', 'median pitch %.0f Hz' % pitch(x, sr))
