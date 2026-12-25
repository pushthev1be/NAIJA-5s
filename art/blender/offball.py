"""What a player does without the ball: asking for it, keeping an eye on it, and living with a miss.
footballer.py turns these into sprites; index.html (offBallPose, regretPose) decides who does what and when.
Angles are in degrees: hip/arm + = forward, knee/elb + = bent, out = arm away from the body, lean/head + = forward/down."""
import math
S = lambda t: math.sin(t * math.tau)

def moves(keys, gait, jog, sprint):
    A = {}
    # ── asking for it ──
    base = gait(*jog, 40, 94, 13, .11, sway=9, twist=11, head=-7, pump=12)
    # Arm straight up and waving, chin round to the man on the ball; the other arm still runs.
    A['runcall'] = [p | dict(armL=170 + 8 * S(i / 8 + .25), outL=-30 + 24 * S(i / 8), elbL=0, roll=-9, twist=p['twist'] * .5 + 6, hturn=20, head=-12, lean=5) for i, p in enumerate(base)]
    fast = gait(*sprint, 66, 96, 15, .17, sway=12, twist=15, head=-6)
    # Going already: the arm says where he wants it, out in front of him.
    A['runpoint'] = [p | dict(armR=94 + 5 * S(i / 16), outR=2, elbR=2, twist=p['twist'] * .4 + 12, hturn=22, head=-6) for i, p in enumerate(fast)]
    # To feet: knees soft, both palms out in front, fingers calling it in.
    A['beckon'] = [dict(hipR=26, kneeR=36, hipL=8, kneeL=30, lean=13, head=-10, spread=11, armR=42 + 13 * S(i / 10), armL=42 + 13 * S(i / 10), elbR=34 - 30 * S(i / 10), elbL=34 - 30 * S(i / 10), outR=24, outL=24,
                        roll=2 * S(i / 10)) for i in range(10)]
    # Head on a swivel: a look over one shoulder, back to the ball, then the other, on his toes the whole time.
    A['scan'] = keys(16, [(0, dict(hipR=20, kneeR=28, hipL=0, kneeL=24, lean=9, head=-6, armR=8, armL=2, outR=20, outL=20, elbR=44, elbL=44, spread=9)),
                          (.20, dict(hipR=18, kneeR=32, hipL=4, kneeL=22, lean=8, head=-4, hturn=72, twist=34, armR=16, armL=-8, outR=22, outL=22, elbR=48, elbL=40, spread=9)),
                          (.36, dict(hipR=18, kneeR=32, hipL=4, kneeL=22, lean=8, head=-4, hturn=72, twist=34, armR=16, armL=-8, outR=22, outL=22, elbR=48, elbL=40, spread=9)),
                          (.52, dict(hipR=12, kneeR=26, hipL=8, kneeL=30, lean=10, head=-6, armR=4, armL=6, outR=20, outL=20, elbR=44, elbL=44, spread=9)),
                          (.72, dict(hipR=6, kneeR=22, hipL=16, kneeL=32, lean=8, head=-4, hturn=-72, twist=-34, armR=-8, armL=16, outR=22, outL=22, elbR=40, elbL=48, spread=9)),
                          (.86, dict(hipR=6, kneeR=22, hipL=16, kneeL=32, lean=8, head=-4, hturn=-72, twist=-34, armR=-8, armL=16, outR=22, outL=22, elbR=40, elbL=48, spread=9)),
                          (1, dict(hipR=20, kneeR=28, hipL=0, kneeL=24, lean=9, head=-6, armR=8, armL=2, outR=20, outL=20, elbR=44, elbL=44, spread=9))], True)
    # ── without it ──
    # Backing off: hips low, up on the toes, feet reaching behind him while his chest stays on the ball.
    A['backpedal'] = gait([(0, -20), (.20, 4), (.42, 34), (.55, 40), (.75, 14), (.90, -14)], [(0, 34), (.20, 38), (.42, 26), (.55, 58), (.75, 78), (.90, 50)], 16, 66, 17, .03, sway=5, twist=5, head=-15, out=34, pump=8)
    # Side on: wide, together, wide. The feet never cross.
    A['sidestep'] = [dict(hipR=32 + 7 * S(i / 12), kneeR=58 + 12 * S(i / 12), hipL=32 - 7 * S(i / 12), kneeL=58 - 12 * S(i / 12), spreadR=15 + 12 * S(i / 12 + .25), spreadL=15 + 12 * S(i / 12 + .25), lean=19, head=-15,
                          armR=22, armL=22, outR=42 + 9 * S(i / 12 + .25), outL=42 + 9 * S(i / 12 + .25), elbR=50, elbL=50, air=.05 * max(0, -S(i / 12 + .25))) for i in range(12)]
    # ── so close ──
    up = dict(hipR=12, kneeR=24, hipL=-4, kneeL=18, lean=10, head=-8, armR=10, armL=-6, outR=20, outL=20, elbR=40, elbL=40, spread=6)
    top = dict(lean=-13, head=-24, armR=166, armL=166, outR=-64, outL=-64, elbR=118, elbL=118, hipR=2, hipL=-10, kneeR=10, kneeL=14, spread=8)
    # The man who hit it: up on his toes watching it, hands slapped on to his head, bends back at the sky, then folds with his hands on his knees.
    bent = dict(hipR=46, kneeR=26, hipL=46, kneeL=26, lean=44, head=30, armR=74, armL=74, outR=12, outL=12, elbR=8, elbL=8, spread=12)
    A['gutted'] = keys(24, [(0, up), (.14, dict(up, air=.10, lean=2, armR=60, armL=60, outR=60, outL=60, elbR=70, elbL=70)), (.27, top), (.50, dict(top, lean=-17, roll=5)), (.72, bent), (1, dict(bent, lean=47, head=38))])
    # On to his knees, fists into the turf.
    knees = dict(hipR=4, kneeR=92, hipL=4, kneeL=92, lean=-12, head=-20, armR=166, armL=166, outR=-64, outL=-64, elbR=118, elbL=118, spread=10)
    A['sink'] = keys(24, [(0, up), (.16, dict(top, lean=-6)), (.38, knees), (.54, dict(knees, lean=-16)), (.70, dict(knees, hipR=40, hipL=40, lean=36, head=26, armR=120, armL=120, elbR=20, elbL=20, outR=16, outL=16)),
                          (.78, dict(knees, hipR=52, hipL=52, kneeR=112, kneeL=112, lean=48, head=34, armR=70, armL=70, elbR=6, elbL=6, outR=14, outL=14)), (1, dict(knees, hipR=48, hipL=48, kneeR=108, kneeL=108, lean=46, head=40, armR=72, armL=72, elbR=8, elbL=8, outR=14, outL=14))])
    # Swings a boot at the turf and throws his arm down at it.
    A['rue'] = keys(22, [(0, up), (.20, dict(hipR=-34, kneeR=78, hipL=10, kneeL=20, lean=6, head=-4, armR=-30, armL=60, outR=40, outL=60, elbR=40, elbL=20, twist=-14)),
                         (.38, dict(hipR=52, kneeR=6, ankR=30, hipL=-6, kneeL=16, lean=-4, head=12, armR=96, armL=-30, outR=20, outL=50, elbR=60, elbL=30, twist=16)),
                         (.54, dict(hipR=20, kneeR=20, hipL=-4, kneeL=16, lean=16, head=26, armR=-24, armL=-8, outR=30, outL=30, elbR=6, elbL=40, twist=-10)),
                         (.76, dict(hipR=4, kneeR=8, hipL=-6, kneeL=8, lean=4, head=30, armR=26, armL=26, outR=36, outL=36, elbR=98, elbL=98, spread=8)), (1, dict(hipR=4, kneeR=8, hipL=-6, kneeL=8, lean=2, head=-22, armR=26, armL=26, outR=36, outL=36, elbR=98, elbL=98, spread=8))])
    # A team-mate: arms flung out as it goes past, then on his head, and he turns away.
    A['ooh'] = keys(22, [(0, up), (.18, dict(up, lean=4, head=-14, armR=50, armL=50, outR=84, outL=84, elbR=18, elbL=18, air=.05)), (.40, top), (.66, dict(top, lean=6, head=20, twist=16)), (1, dict(top, lean=9, head=26, twist=26, hturn=12))])
    # Another gets on with it: big claps over his head, come on, again.
    A['spur'] = [dict(armR=152, armL=152, outR=6 - 48 * max(0, S(i / 6)), outL=6 - 48 * max(0, S(i / 6)), elbR=14, elbL=14, hipR=8, hipL=-6, kneeR=12, kneeL=8, lean=2, head=-12, spread=7) for i in range(12)]
    # The defenders got away with it: breath out, fist clenched low.
    A['phew'] = keys(18, [(0, dict(up, lean=14)), (.25, dict(hipR=26, kneeR=44, hipL=20, kneeL=44, lean=26, head=4, armR=60, armL=30, outR=26, outL=34, elbR=112, elbL=70, spread=13)),
                          (.45, dict(hipR=30, kneeR=52, hipL=26, kneeL=52, lean=20, head=-14, armR=14, armL=20, outR=30, outL=36, elbR=104, elbL=90, spread=14)), (.62, dict(hipR=24, kneeR=40, hipL=18, kneeL=40, lean=20, head=-8, armR=40, armL=24, outR=28, outL=34, elbR=112, elbL=84, spread=13)),
                          (.80, dict(hipR=30, kneeR=52, hipL=26, kneeL=52, lean=20, head=-14, armR=14, armL=20, outR=30, outL=36, elbR=104, elbL=90, spread=14)), (1, dict(hipR=10, kneeR=16, hipL=0, kneeL=14, lean=8, head=-6, armR=8, armL=6, outR=18, outL=18, elbR=40, elbL=40, spread=8))])
    return A
SIDE_FRONT = 'gutted sink rue ooh spur phew beckon scan'
ALL_ROUND = 'runcall runpoint backpedal sidestep'
