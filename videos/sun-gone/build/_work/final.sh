set -e
cd "$(dirname "$0")/.."
J=$(ffmpeg -hide_banner -i _work/mix.wav -af loudnorm=I=-16:TP=-2.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i _work/mix.wav -af loudnorm=I=-16:TP=-2.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true -ar 48000 _work/mix_ln.wav
ffmpeg -v error -y -framerate 30 -i _work/full/f%04d.jpg -i _work/mix_ln.wav -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart _work/sun-gone-HQ.mp4
echo HQ_DONE
ffmpeg -v error -y -framerate 30 -i _work/full/f%04d.jpg -c:v libx264 -preset slow -b:v 800k -pass 1 -passlogfile _work/p2 -pix_fmt yuv420p -an -f mp4 /dev/null
ffmpeg -v error -y -framerate 30 -i _work/full/f%04d.jpg -i _work/mix_ln.wav -c:v libx264 -preset slow -b:v 800k -pass 2 -passlogfile _work/p2 -pix_fmt yuv420p -c:a aac -b:a 128k -ar 48000 -shortest -movflags +faststart _work/sun-gone-repo.mp4
echo ALL_DONE
