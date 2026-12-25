#!/usr/bin/env bash
# Re-render every player sprite and rebuild public/sprites/retro. Needs Blender 5.3 (3.6 draws the same) and Python with Pillow + numpy.
set -e; cd "$(dirname "$0")"
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
rm -rf raw   # renders only, safe to rebuild
# Fourteen heads on three builds in two sizes, fourteen card portraits, seven coaches, ten star runs on every head,
# and for the walk out (entrance.py) every man again, five children and fourteen close-ups; JOBS Blenders at a time.
{ for b in 1 0 2; do for h in {0..13}; do echo hero $h $b; echo small $h $b; echo entry $h $b; done; done
  for h in {0..13}; do echo face $h 0; done; for h in 0 1 7 8 13; do echo kid $h 0; done
  for h in {0..13}; do echo card $h 0; done; for h in 0 1 2 3 4 5 6; do echo coach $h 0; done
  for s in dart power spring bull waltz maestro stroller colossus beast raider; do for h in {0..13}; do echo small $h 1 $s; done; done; } |
  B="$B" xargs -P "${JOBS:-4}" -L 1 bash -c '"$B" -b --factory-startup -P footballer.py -- --set $0 --hair $1 --build $2 ${3:+--style $3} > "raw_$0-$1-$2$3.log" 2>&1'
! grep -h -E "Error|Traceback" raw_*.log; rm raw_*.log
python pack_sprites.py
# Where the ball sits in the keeper's gloves, measured from the same poses
for b in 0 1 2; do "$B" -b --factory-startup -P footballer.py -- --set small --build $b --hands "raw/hands$b.json" > /dev/null; done
python hands.py raw/hands0.json raw/hands1.json raw/hands2.json
