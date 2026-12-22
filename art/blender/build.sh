#!/usr/bin/env bash
# Re-render every player sprite and rebuild public/sprites/retro. Needs Blender 3.6 and Python with Pillow + numpy.
set -e; cd "$(dirname "$0")"
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 3.6/blender.exe}"
rm -rf raw   # renders only, safe to rebuild
# Eight heads on three builds in two sizes, eight card portraits, seven coaches; JOBS Blenders at a time.
{ for b in 1 0 2; do for h in 0 1 2 3 4 5 6 7; do echo hero $h $b; echo small $h $b; done; done
  for h in 0 1 2 3 4 5 6 7; do echo card $h 0; done; for h in 0 1 2 3 4 5 6; do echo coach $h 0; done; } |
  B="$B" xargs -P "${JOBS:-4}" -L 1 bash -c '"$B" -b --factory-startup -P footballer.py -- --set $0 --hair $1 --build $2 > "raw_$0$1$2.log" 2>&1'
! grep -h -E "Error|Traceback" raw_*.log; rm raw_*.log
python pack_sprites.py
