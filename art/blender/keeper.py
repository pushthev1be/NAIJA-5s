"""Keeper moves: sideways dives, lunge, low stop, one-hand save, smother, gather, getting up, throw and punt.
Studied from slow-motion footage: he goes off ONE foot, chest square to the ball, the top leg swings up,
and he lands hands, shoulder, hip with his legs still in the air.

Every dive is written to his RIGHT (towards the camera on the pitch); mirror() gives the other way.
Extra joints used here: side = whole body tipped to his right, y = pelvis moved to his right, bend = spine sideways,
hside / hturn = head tipped and turned, cam = seen from higher up (degrees), grip = which hand has the ball
(0 both, 1 right, -1 left), drop = the ball on its way from hand to boot. footballer.py draws them, keeper_scene.py opens them in Blender.
"""
FLIPS = ('twist', 'roll', 'sway', 'side', 'bend', 'y', 'hside', 'hturn', 'face', 'tilt', 'grip')
def mirror(poses):
    swap = lambda k: k[:-1] + {'R': 'L', 'L': 'R'}[k[-1]] if k[-1] in 'RL' else k
    return [{swap(k): -v if k in FLIPS else v for k, v in p.items()} for p in poses]

SET = dict(hipR=46, kneeR=74, hipL=46, kneeL=74, spreadR=17, spreadL=17, lean=26, head=-20, armR=30, armL=30, outR=42, outL=42, elbR=52, elbL=52)
HOLD = dict(armR=48, armL=48, elbR=62, elbL=62, outR=-14, outL=-14, hipR=6, hipL=-8, kneeR=8, kneeL=10, lean=5, spreadR=3, spreadL=3)
# on his side with the ball hugged in, top knee up to guard himself
HUG = dict(side=88, y=.30, cam=45, hipR=42, kneeR=74, hipL=70, kneeL=96, spreadR=0, spreadL=6, lean=30, head=14, armR=70, armL=62, outR=-12, outL=-18, elbR=92, elbL=96, ankR=20, ankL=20)
FLAT = dict(side=90, y=.30, cam=45, hipR=8, kneeR=26, hipL=44, kneeL=66, spreadR=0, spreadL=8, lean=4, head=-4, armR=150, armL=146, outR=6, outL=12, elbR=12, elbL=22, ankR=28, ankL=24, hside=-10)

def moves(keys):
    K = {}
    # ── Full stretch, both hands, top corner
    K['dive'] = keys(19, [
        (0, dict(SET)),
        (.11, dict(SET, side=13, y=.05, hipR=40, kneeR=62, spreadR=36, hipL=34, kneeL=52, spreadL=26, lean=22, armR=12, armL=34, elbR=54, elbL=60, bend=6, cam=4)),       # power step out to the ball
        (.23, dict(side=36, y=.14, hipR=24, kneeR=44, spreadR=10, hipL=46, kneeL=62, spreadL=36, lean=14, head=-10, armR=54, armL=66, outR=24, outL=10, elbR=78, elbL=84, bend=8, hside=-14, cam=14)),   # loaded on that leg, hands start up
        (.35, dict(side=56, y=.24, hipR=-6, kneeR=4, spreadR=2, hipL=26, kneeL=44, spreadL=52, lean=4, head=-12, armR=118, armL=118, outR=18, outL=12, elbR=42, elbL=46, bend=4, hside=-20, cam=28, air=.05, ankR=34)),    # leg snaps straight, top leg whips up
        (.50, dict(side=74, y=.28, hipR=-12, kneeR=6, spreadR=0, hipL=8, kneeL=16, spreadL=46, lean=-4, head=-14, armR=176, armL=182, outR=9, outL=12, elbR=4, elbL=6, bend=-4, hside=-18, cam=40, air=.74, ankR=36, ankL=30)),   # longest line, eyes through the hands
        (.64, dict(side=88, y=.28, hipR=-8, kneeR=30, spreadR=2, hipL=4, kneeL=14, spreadL=40, lean=-4, head=-14, armR=180, armL=186, outR=10, outL=13, elbR=0, elbL=2, bend=-2, hside=-12, cam=45, air=.70, ankR=34, ankL=30)),
        (.77, dict(side=101, y=.28, hipR=-4, kneeR=48, spreadR=6, hipL=2, kneeL=18, spreadL=42, lean=2, head=-12, armR=166, armL=176, outR=9, outL=13, elbR=14, elbL=10, bend=6, hside=-14, cam=45, air=.10, ankR=30, ankL=28)),   # hands and shoulder down first, legs still up
        (.88, dict(side=97, y=.30, hipR=2, kneeR=40, spreadR=4, hipL=20, kneeL=44, spreadL=34, lean=4, head=-8, armR=150, armL=152, outR=8, outL=12, elbR=18, elbL=20, hside=-12, cam=45, ankR=30, ankL=26)),
        (1, dict(FLAT))])
    # ── One strong hand: the TOP hand goes, it reaches further over him
    K['palm'] = keys(19, [
        (0, dict(SET)),
        (.11, dict(SET, side=13, y=.05, hipR=40, kneeR=62, spreadR=36, hipL=34, kneeL=52, spreadL=26, lean=22, armR=12, armL=34, elbR=54, elbL=60, bend=6, cam=4)),
        (.23, dict(side=36, y=.14, hipR=24, kneeR=44, spreadR=10, hipL=50, kneeL=70, spreadL=34, lean=12, head=-10, armR=30, armL=84, outR=30, outL=8, elbR=80, elbL=70, bend=6, hside=-16, cam=14)),
        (.35, dict(side=56, y=.24, hipR=-8, kneeR=4, spreadR=2, hipL=40, kneeL=74, spreadL=44, lean=2, head=-14, armR=36, armL=138, outR=34, outL=18, elbR=84, elbL=26, bend=-2, hside=-22, cam=28, air=.08, ankR=34)),
        (.50, dict(side=72, y=.30, hipR=-18, kneeR=10, spreadR=0, hipL=30, kneeL=74, spreadL=34, lean=-10, head=-18, armR=20, armL=178, outR=30, outL=22, elbR=66, elbL=0, bend=-12, twist=16, hside=-18, cam=40, air=.92, ankR=36, ankL=30)),   # arched back, one arm at full reach
        (.64, dict(side=86, y=.30, hipR=-22, kneeR=34, spreadR=2, hipL=16, kneeL=62, spreadL=34, lean=-10, head=-18, armR=6, armL=184, outR=30, outL=20, elbR=50, elbL=0, bend=-8, twist=18, hside=-14, cam=45, air=.82, ankR=34, ankL=30)),
        (.77, dict(side=102, y=.28, hipR=-10, kneeR=52, spreadR=6, hipL=6, kneeL=40, spreadL=42, lean=-2, head=-12, armR=96, armL=160, outR=14, outL=16, elbR=40, elbL=14, bend=6, twist=6, hside=-14, cam=45, air=.12, ankR=30, ankL=28)),
        (.88, dict(side=97, y=.30, hipR=2, kneeR=42, spreadR=4, hipL=22, kneeL=50, spreadL=34, lean=4, head=-8, armR=142, armL=150, outR=8, outL=12, elbR=22, elbL=22, hside=-12, cam=45, ankR=30, ankL=26)),
        (1, dict(FLAT))])
    # ── Low stop: he drops from the hips, hands travel just above the grass, slides on his side, top leg kicks up as he lands
    K['divelow'] = keys(17, [
        (0, dict(SET)),
        (.13, dict(SET, side=20, y=.10, hipR=66, kneeR=104, spreadR=34, hipL=40, kneeL=66, spreadL=30, lean=34, armR=14, armL=40, outR=46, outL=14, elbR=26, elbL=40, cam=8)),       # sinks on to the near leg
        (.28, dict(side=52, y=.22, hipR=44, kneeR=96, spreadR=10, hipL=14, kneeL=22, spreadL=34, lean=20, head=-14, armR=92, armL=86, outR=14, outL=4, elbR=14, elbL=22, bend=8, hside=-22, cam=26, ankL=30)),     # far leg pushes him along
        (.44, dict(side=80, y=.30, hipR=10, kneeR=40, spreadR=0, hipL=-2, kneeL=8, spreadL=26, lean=4, head=-14, armR=162, armL=164, outR=8, outL=12, elbR=2, elbL=6, bend=4, hside=-20, cam=42, air=.05, ankR=32, ankL=32)),
        (.60, dict(side=90, y=.32, hipR=0, kneeR=24, spreadR=0, hipL=6, kneeL=14, spreadL=44, lean=0, head=-14, armR=174, armL=178, outR=8, outL=12, elbR=0, elbL=2, hside=-20, cam=45, ankR=32, ankL=32)),        # stretched out along the turf
        (.78, dict(side=92, y=.32, hipR=6, kneeR=34, spreadR=0, hipL=16, kneeL=24, spreadL=54, lean=4, head=-10, armR=164, armL=166, outR=8, outL=12, elbR=10, elbL=14, hside=-16, cam=45, ankR=30, ankL=30)),
        (1, dict(FLAT))])
    # ── Lunge: too wide to stand, too close to dive. A long low step, both hands behind it, and straight back up
    K['lunge'] = keys(17, [
        (0, dict(SET)),
        (.14, dict(SET, side=8, y=.10, hipR=62, kneeR=58, spreadR=46, hipL=26, kneeL=44, spreadL=24, lean=26, armR=20, armL=46, outR=60, outL=8, elbR=40, elbL=46, cam=4)),
        (.32, dict(side=16, y=.42, hipR=78, kneeR=98, spreadR=40, hipL=2, kneeL=10, spreadL=46, lean=36, head=-20, armR=62, armL=74, outR=34, outL=-36, elbR=10, elbL=10, bend=18, twist=-14, hside=-6, cam=12, ankL=8)),
        (.50, dict(side=20, y=.52, hipR=84, kneeR=112, spreadR=40, hipL=0, kneeL=4, spreadL=50, lean=40, head=-22, armR=70, armL=80, outR=38, outL=-48, elbR=2, elbL=4, bend=24, twist=-20, hside=-6, cam=14, ankL=6)),     # deep on the bent knee, back leg a long straight line
        (.64, dict(side=18, y=.46, hipR=80, kneeR=106, spreadR=38, hipL=2, kneeL=10, spreadL=46, lean=36, head=-18, armR=54, armL=60, outR=10, outL=-28, elbR=44, elbL=46, bend=16, twist=-12, cam=12, ankL=8)),
        (.82, dict(SET, side=6, y=.16, hipR=56, kneeR=78, spreadR=28, hipL=30, kneeL=46, spreadL=24, lean=24, armR=46, armL=46, outR=-10, outL=-18, elbR=70, elbL=70, cam=4)),
        (1, dict(HOLD, hipR=22, hipL=16, kneeR=36, kneeL=36, spreadR=10, spreadL=10, lean=14))])
    # ── Gather: ball pulled off the grass into the chest, knees up round it
    K['gather'] = keys(9, [(0, dict(FLAT)), (.35, dict(FLAT, armR=116, armL=112, elbR=40, elbL=50, lean=14, head=2, hipL=56, kneeL=80, hipR=20, kneeR=46)), (.75, dict(HUG)), (1, dict(HUG, lean=33, head=17))])
    # ── Up again: rolls on to the elbow and knee, plants the top foot, drives up
    K['getup'] = keys(15, [
        (0, dict(HUG, armR=96, armL=84, elbR=60, elbL=60)),
        (.22, dict(side=66, y=.26, cam=38, hipR=56, kneeR=104, hipL=78, kneeL=98, spreadR=2, spreadL=16, lean=26, head=-6, armR=62, armL=50, outR=26, outL=18, elbR=54, elbL=30, hside=-20)),
        (.46, dict(side=30, y=.14, cam=20, hipR=34, kneeR=122, hipL=94, kneeL=98, spreadR=4, spreadL=18, lean=34, head=-18, armR=44, armL=36, outR=44, outL=22, elbR=8, elbL=44, hside=-10, ankR=34)),    # knee and hand down, top foot planted
        (.72, dict(side=6, y=.03, cam=6, hipR=30, kneeR=86, hipL=78, kneeL=90, spreadR=10, spreadL=14, lean=34, head=-20, armR=10, armL=44, outR=28, outL=26, elbR=48, elbL=50)),
        (1, dict(SET))])
    # the same with the ball hugged to his chest
    K['gkrise'] = keys(15, [(0, dict(HUG, lean=33, head=17))] + [(t, dict(q, armR=a, armL=a - 3, elbR=e, elbL=e + 2, outR=-13, outL=-17)) for t, q, a, e in (
        (.24, dict(side=60, y=.24, cam=36, hipR=60, kneeR=106, hipL=80, kneeL=98, spreadR=2, spreadL=16, lean=30, head=0, hside=-16), 62, 90),
        (.50, dict(side=20, y=.10, cam=16, hipR=30, kneeR=118, hipL=94, kneeL=96, spreadR=6, spreadL=12, lean=26, head=-10, hside=-8, ankR=34), 58, 86),
        (.76, dict(side=3, y=.02, cam=4, hipR=18, kneeR=62, hipL=62, kneeL=74, spreadR=6, spreadL=8, lean=20, head=-12), 52, 74))] + [(1, dict(HOLD))])
    # ── At an attacker's feet: slides in on his hip, chest and arms wrapped behind the ball
    K['smother'] = keys(15, [
        (0, dict(SET, hipR=58, kneeR=80, hipL=6, kneeL=46, lean=40, head=-26)),
        (.18, dict(side=26, y=.10, cam=14, hipR=66, kneeR=108, hipL=24, kneeL=40, spreadR=16, spreadL=28, lean=38, head=-24, armR=66, armL=70, outR=26, outL=10, elbR=16, elbL=20, hside=-12)),
        (.42, dict(side=68, y=.26, cam=38, hipR=44, kneeR=92, hipL=34, kneeL=58, spreadR=0, spreadL=32, lean=26, head=-14, armR=108, armL=104, outR=16, outL=6, elbR=10, elbL=14, hside=-16)),
        (.66, dict(HUG, side=84, lean=26, head=2, armR=88, armL=82, elbR=52, elbL=60, hipR=34, kneeR=72, hipL=58, kneeL=84, spreadL=18)),
        (1, dict(HUG))])
    # ── Overarm: ball hangs low behind him, front arm points at the man, arm comes right over the top, back leg flies up
    K['gkthrow'] = keys(22, [
        (0, dict(HOLD, face=0, grip=0)),
        (.13, dict(hipR=18, kneeR=20, hipL=2, kneeL=14, lean=2, face=-16, twist=-10, armR=20, elbR=34, outR=6, armL=52, elbL=36, outL=-10, head=0, grip=.7)),
        (.28, dict(hipR=-2, kneeR=38, hipL=44, kneeL=48, lean=-4, tilt=0, tip=-4, face=-40, twist=-24, armR=-34, elbR=6, outR=12, armL=84, elbL=8, outL=2, head=2, hturn=40, grip=1)),      # weight back, side on
        (.40, dict(hipR=-14, kneeR=44, hipL=56, kneeL=18, lean=-10, tip=-8, face=-46, twist=-30, armR=-86, elbR=4, outR=14, armL=98, elbL=2, outL=0, head=6, hturn=50, grip=1, ankL=-14)),    # long step, arm level behind
        (.50, dict(hipR=-24, kneeR=30, hipL=40, kneeL=22, lean=-10, face=-30, twist=-16, armR=-142, elbR=6, outR=8, armL=66, elbL=22, outL=14, head=2, hturn=28, grip=1)),
        (.58, dict(hipR=-28, kneeR=26, hipL=26, kneeL=24, lean=2, face=-14, twist=8, armR=-196, elbR=4, outR=4, armL=22, elbL=46, outL=22, head=-4, hturn=4, grip=1)),                      # over the top
        (.645, dict(hipR=-32, kneeR=34, hipL=22, kneeL=28, lean=18, face=-8, twist=24, armR=-234, elbR=2, outR=0, armL=-8, elbL=62, outL=26, head=-14, grip=1)),                             # lets go in front of his face
        (.78, dict(hipR=-52, kneeR=34, hipL=26, kneeL=34, lean=52, face=-8, twist=34, armR=-306, elbR=8, outR=-14, armL=-44, elbL=50, outL=30, head=-40, tip=4, grip=1)),                    # follows it, back leg up behind
        (.90, dict(hipR=-6, kneeR=66, hipL=12, kneeL=26, lean=30, face=-12, twist=16, armR=-338, elbR=22, outR=-4, armL=-14, elbL=48, outL=24, head=-22, grip=1)),
        (1, dict(hipR=22, kneeR=24, hipL=-6, kneeL=18, lean=10, face=0, twist=0, armR=-350, elbR=34, outR=10, armL=8, elbL=36, outL=14, head=-6, grip=1))])
    # ── Punt: ball held out in front, short step, long step, drop, laces right through it and up on his toes
    K['gkpunt'] = keys(24, [
        (0, dict(HOLD, grip=0)),
        (.12, dict(hipR=32, kneeR=30, hipL=-14, kneeL=22, lean=8, armR=58, armL=60, elbR=30, elbL=24, outR=-8, outL=-10, head=4, grip=0)),
        (.24, dict(hipR=14, kneeR=16, hipL=34, kneeL=58, lean=6, armR=40, armL=70, elbR=30, elbL=10, outR=14, outL=-12, twist=-8, face=-8, head=8, grip=-.8)),                               # ball moves to the far hand
        (.37, dict(hipR=-24, kneeR=48, hipL=48, kneeL=12, lean=2, armR=-14, armL=74, elbR=22, elbL=4, outR=40, outL=-8, twist=-20, face=-24, head=12, tip=-4, grip=-1, ankL=-12)),             # long step
        (.47, dict(hipR=-46, kneeR=96, hipL=26, kneeL=22, lean=0, armR=-34, armL=62, elbR=14, elbL=6, outR=62, outL=6, twist=-26, face=-30, tilt=-6, head=16, tip=-6, grip=-1, drop=.35)),     # lets it fall, leg cocked
        (.545, dict(hipR=-4, kneeR=84, hipL=12, kneeL=20, lean=-2, armR=-12, armL=50, elbR=16, elbL=8, outR=66, outL=34, twist=-8, face=-26, tilt=-8, head=16, tip=-8, grip=-1, drop=.85)),
        (.60, dict(hipR=46, kneeR=18, ankR=36, hipL=4, kneeL=14, lean=-6, armR=-4, armL=30, elbR=16, elbL=10, outR=66, outL=64, twist=8, face=-24, tilt=-8, head=12, tip=-10, grip=-1, drop=1)),   # laces
        (.70, dict(hipR=104, kneeR=4, ankR=34, hipL=-8, kneeL=4, ankL=30, lean=2, armR=-34, armL=70, elbR=10, elbL=10, outR=56, outL=48, twist=26, face=-22, tilt=-4, head=-4, tip=-12, air=.12)),   # right through, up off the standing foot
        (.80, dict(hipR=112, kneeR=16, ankR=30, hipL=-12, kneeL=8, ankL=28, lean=10, armR=-42, armL=80, elbR=14, elbL=12, outR=44, outL=36, twist=30, face=-22, head=-14, tip=-6, air=.10)),
        (.91, dict(hipR=52, kneeR=34, hipL=-16, kneeL=24, lean=10, armR=-14, armL=36, elbR=28, elbL=26, outR=30, outL=28, twist=12, face=-12, head=-10)),
        (1, dict(hipR=22, kneeR=20, hipL=-10, kneeL=18, lean=8, armR=4, armL=12, elbR=34, elbL=34, outR=16, outL=16, twist=0, face=0, head=-6))])
    for p in K['palm']: p['grip'] = -1
    # He goes for the ball diagonally forward, never flat along his line, with his chest opened a little to the sky.
    # That is how it is done, and on the pitch (goals left and right) it is what makes a dive look like a dive and not a man standing with his arms up.
    for name in SIDEWAYS:
        for p in K[name]:
            k = max(0, min(1, p.get('side', 0) / (18 if name == 'lunge' else 66))); p['face'] = (34 if name == 'lunge' else 40) * k; p['cam'] = (22 if name == 'lunge' else 30) * k
            if name == 'lunge': p['y'] = p.get('y', 0) * 2; p['twist'] = p.get('twist', 0) * 1.9      # a long step, shoulders turned to the ball
            else: p['y'] = p.get('y', 0) + .32 * k; p['twist'] = p.get('twist', 0) + (10 if name in ('smother', 'gkrise', 'gather') else 24) * k
    return K
SIDEWAYS = ('dive', 'palm', 'divelow', 'lunge', 'gather', 'getup', 'gkrise', 'smother')      # drawn going down the screen (front) and up it (back)
PUNT_HIT = 14                                             # the picture where boot meets ball
FEET = dict(front=44, back=56)                            # where the ground point sits in the picture of those moves, px from the top; pack_sprites.py uses it too
