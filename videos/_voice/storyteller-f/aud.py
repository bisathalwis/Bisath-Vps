import sys, numpy as np, soundfile as sf, torch
from chatterbox.tts import ChatterboxTTS
S = sys.argv[1]
m = ChatterboxTTS.from_pretrained(device='cpu')
L = ["Jump in here, and thirty-eight minutes later, you pop out on the other side of the Earth. So why hasn't anyone done it?",
     "The catch? The core is about six thousand degrees. As hot as the Sun's surface."]
for k in sys.argv[2].split(','):
    for i, line in enumerate(L):
        torch.manual_seed(7 + i)
        w = m.generate(line, audio_prompt_path=f'{S}/vf/ref_{k}.wav', exaggeration=0.8, cfg_weight=0.4, temperature=0.8)
        x = w.squeeze().numpy(); x = x / max(1e-9, np.abs(x).max()) * 0.89
        sf.write(f'{S}/vf/aud_{k}_{i}.wav', x, m.sr, subtype='PCM_24')
        print(k, i, f'{len(x)/m.sr:.2f}s', flush=True)
