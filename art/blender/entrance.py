"""The walk out: what each man does while he waits in the tunnel, crosses the line and stands for the anthem. Drawn at cutscene size.
Studied from real tunnel and anthem footage. footballer.py turns these into the 'entry', 'kid' and 'face' sets; walkIn() in retro.js decides who does what.
Angles as in offball.py; in = forearm turned across the body; lid = how far the eyelids are down (0 wide open, 1 shut)."""
import math
S = lambda t: math.sin(t * math.tau)
C = lambda t: math.cos(t * math.tau)
STAND = dict(hipR=7, hipL=-5, kneeR=8, kneeL=5, lean=0, head=-3, armR=3, armL=1, elbR=18, elbL=20, outR=11, outL=11, spread=6)

def moves(keys, stroll):
    A, w = {}, stroll(16)
    st = lambda **k: STAND | k
    # ── waiting in the tunnel ──
    # Hands on his hips, weight going from one leg to the other, chin up at the light.
    A['hips'] = [st(armR=-34, armL=-34, outR=34, outL=34, elbR=92, elbL=92, inR=34, inL=34, side=2.5 * S(i / 12), roll=3.5 * S(i / 12), spread=9, head=-9 - 4 * S(i / 12 + .2), lean=-3, kneeR=8 + 6 * S(i / 12), kneeL=8 - 6 * S(i / 12)) for i in range(12)]
    # Head down, a long breath out, shoulders drop; then it comes up slowly.
    A['breathe'] = keys(16, [(0, st(head=26, lean=7)), (.25, st(head=34, lean=10, armR=8, armL=6, elbR=24, elbL=26)), (.55, st(head=8, lean=-2, outR=17, outL=17)), (.75, st(head=-15, lean=-6, outR=20, outL=20)), (1, st(head=26, lean=7))], True)
    # Neck one way, then the other, arms shaken loose at his sides.
    A['loosen'] = [st(hside=24 * S(i / 16), head=2, outR=20 + 5 * S(i / 4), outL=20 - 5 * S(i / 4), armR=6 + 8 * S(i / 4 + .2), armL=6 - 8 * S(i / 4 + .2), elbR=24, elbL=24, roll=-3 * S(i / 16), spread=8) for i in range(16)]
    # Up and down on his toes, fists loose in front of him.
    A['bounce'] = [st(hipR=16 + 7 * u, kneeR=26 + 14 * u, hipL=10 + 7 * u, kneeL=26 + 14 * u, ankR=24 * (1 - u), ankL=24 * (1 - u), air=.10 * (1 - u), lean=6, head=-8, armR=24 + 14 * u, armL=24 + 14 * u, outR=22, outL=22, elbR=74, elbL=74, inR=16, inL=16, spread=8) for u in [(1 + C(i / 8)) / 2 for i in range(8)]]
    # Forehead, chest, one shoulder, the other, a kiss on the fingers, and a finger to the sky.
    a = lambda arm, out, elb, turn, **k: st(armR=arm, outR=out, elbR=elb, inR=turn, **k)
    A['cross'] = keys(24, [(0, a(14, 12, 60, 20, head=4)), (.12, a(86, 18, 128, 42, head=14)), (.22, a(86, 18, 128, 42, head=14)), (.34, a(34, 16, 104, 50, head=14)), (.44, a(48, 4, 122, 84, head=10)), (.55, a(52, 30, 138, 34, head=10)),
                           (.66, a(80, 20, 138, 50, head=4)), (.76, a(120, 6, 60, 10, head=-16, lean=-4)), (.90, a(172, -8, 6, 0, head=-30, lean=-7)), (1, a(172, -8, 6, 0, head=-30, lean=-7))], True)
    # Tugs the captain's band up his arm, chin still up.
    A['armband'] = [st(armL=22, outL=16, elbL=34, armR=44 + 4 * S(i / 6), outR=8, elbR=96 - 7 * S(i / 6), inR=74, head=8, hturn=16, twist=5) for i in range(12)]
    # ── the anthem ──
    A['linked'] = [st(armR=10, armL=10, outR=76, outL=76, elbR=34, elbL=34, roll=2.6 * S(i / 12), head=-9 - 3 * max(0, S(i / 6)), spread=7, lean=-2) for i in range(12)]
    A['heart'] = [st(armR=38, outR=16, elbR=112, inR=66, head=-12 - 2 * S(i / 12), lean=-2 - S(i / 12), roll=1.4 * S(i / 12)) for i in range(12)]
    A['behind'] = [st(armR=-28, armL=-28, outR=20, outL=20, elbR=46, elbL=46, inR=70, inL=70, head=-4 - 2 * S(i / 12), lean=-4 - S(i / 12), roll=1.2 * S(i / 12), spread=9) for i in range(12)]
    # ── walking out ──
    e = lambda f: [p | f(p, i / 16) for i, p in enumerate(w)]
    # Owns the place: chest out, chin up, shoulders rolling, arms wide and slow.
    A['swagger'] = e(lambda p, t: dict(lean=-7, head=-10, twist=p['twist'] * 2.6, roll=6 * S(t), armR=p['armR'] * 1.25 - 6, armL=p['armL'] * 1.25 - 6, outR=26, outL=26, elbR=34, elbL=34, sway=p['sway'] * 1.7))
    # Shut away from everybody: head down, fists clenched, hard steps.
    A['focused'] = e(lambda p, t: dict(lean=11, head=24 - 5 * C(2 * t), armR=p['armR'] * .8 + 8, armL=p['armL'] * .8 + 8, elbR=52, elbL=52, outR=15, outL=15, twist=p['twist'] * 1.5))
    # Claps above his head for the people who came.
    A['applaud'] = e(lambda p, t: (lambda k: dict(armR=142, armL=142, outR=10 - 40 * k, outL=10 - 40 * k, elbR=30, elbL=30, head=-16, hturn=34, twist=p['twist'] * .4 + 8, lean=-1))(max(0, S(4 * t))))
    # Both index fingers and both eyes to the sky.
    A['skyward'] = e(lambda p, t: dict(armR=160 + 4 * S(t), armL=160 - 4 * S(t), outR=16, outL=16, elbR=12, elbL=12, head=-34, lean=-9, twist=p['twist'] * .4))
    # One arm up to the far stand.
    A['salute'] = e(lambda p, t: dict(armL=154, outL=16 + 16 * S(2 * t), elbL=22, head=-12, hturn=44, twist=p['twist'] * .5 + 10, lean=-2))
    # Hops over the line and lands on his right foot, knees up, arms loose: once, then he walks on.
    def step(i): return w[i % 16]
    A['overline'] = keys(16, [(0, step(0)), (.16, dict(hipR=18, kneeR=52, hipL=26, kneeL=56, lean=16, head=-6, armR=-34, armL=-34, outR=16, outL=16, elbR=30, elbL=30)),
                              (.34, dict(hipR=78, kneeR=96, hipL=10, kneeL=26, lean=0, head=-16, armR=70, armL=70, outR=34, outL=34, elbR=76, elbL=76, air=.34)), (.52, dict(hipR=54, kneeR=60, hipL=20, kneeL=70, lean=-2, head=-14, armR=54, armL=54, outR=40, outL=40, elbR=60, elbL=60, air=.36)),
                              (.68, dict(hipR=30, kneeR=20, hipL=-10, kneeL=52, lean=4, head=-6, armR=16, armL=16, outR=30, outL=30, elbR=40, elbL=40, air=.05)), (.80, dict(hipR=30, kneeR=52, hipL=-8, kneeL=60, lean=14, head=-4, armR=4, armL=8, outR=22, outL=22, elbR=40, elbL=40)), (1, step(15))])
    # Goes down for the grass, lifts it to his lips, and up.
    A['turf'] = keys(24, [(0, step(0)), (.16, dict(hipR=44, kneeR=60, hipL=-6, kneeL=62, lean=34, head=8, armR=40, armL=-10, outR=12, outL=26, elbR=14, elbL=44)),
                          (.32, dict(hipR=82, kneeR=100, hipL=8, kneeL=104, lean=56, head=6, armR=74, armL=-6, outR=6, outL=34, elbR=2, elbL=60)), (.44, dict(hipR=82, kneeR=100, hipL=8, kneeL=104, lean=56, head=10, armR=64, armL=-6, outR=6, outL=34, elbR=4, elbL=60)),
                          (.62, dict(hipR=40, kneeR=54, hipL=-4, kneeL=50, lean=14, head=16, armR=70, armL=4, outR=14, outL=16, elbR=134, elbL=40, inR=40)), (.74, dict(hipR=22, kneeR=20, hipL=-8, kneeL=24, lean=0, head=-4, armR=86, armL=2, outR=14, outL=12, elbR=136, elbL=30, inR=40)),
                          (.88, dict(hipR=12, kneeR=10, hipL=4, kneeL=30, lean=-6, head=-28, armR=164, armL=2, outR=0, outL=12, elbR=10, elbL=24)), (1, dict(step(0), armR=150, elbR=16, head=-18, lean=-4))])
    # ── the children ──
    A['kidwalk'] = [p | dict(armL=26, outL=52, elbL=20, head=-6 - 5 * S(i / 8), hturn=18 * S(i / 16)) for i, p in enumerate(stroll(16))]
    A['kidstand'] = [st(armR=20, armL=20, outR=4, outL=4, elbR=62, elbL=62, inR=46, inL=46, hturn=20 * S(i / 16), head=-4 + 5 * S(i / 8), roll=2 * S(i / 16)) for i in range(16)]
    # ── his eyes: chin on his chest, up it comes, they open, they settle on you ──
    A['stare'] = keys(16, [(0, dict(head=30, lean=6, lid=1)), (.25, dict(head=27, lean=6, lid=1)), (.55, dict(head=6, lean=1, lid=.95)), (.70, dict(head=-1, lean=-1, lid=.02)), (.82, dict(head=1, lean=0, lid=.10)), (1, dict(head=4, lean=1, lid=.26))])
    return A
FRONT = 'hips breathe loosen bounce cross armband linked heart behind'
SIDE = 'swagger focused applaud skyward salute overline turf cross'
BACK = 'hips loosen bounce swagger applaud'
