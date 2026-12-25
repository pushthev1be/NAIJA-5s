"""python hands.py 0.json 1.json 2.json -> keeper-hands.js, from footballer.py --hands (one file per build). build.sh runs it."""
import json, os, sys
H = [json.load(open(f)) for f in sys.argv[1:4]]
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'keeper-hands.js'), 'w', newline='\n') as f:
    f.write("// Where the ball sits in a keeper's gloves in every picture of every move: [px in front, px down the pitch, px up], for the three builds.\n"
            "// Measured from the drawings, so the ball never floats. Do not edit: art/blender/hands.py writes it.\nexport const HANDS = [\n" + ',\n'.join('  ' + json.dumps(h, separators=(',', ':')) for h in H) + ',\n];\n')
