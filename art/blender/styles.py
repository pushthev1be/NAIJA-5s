"""Ten ways to run, for players good enough to be known by theirs. signatures.js says who gets which.
Each is one build and a set of gaits: run, sprint, burst (the first steps), dribble, drive (sprint on the ball), walk and idle.
A gait is a hip track, a knee track (time in the stride, degrees; time 0 = right foot lands), then arm swing, elbow, lean and bounce."""
import math
S = lambda t: math.sin(t * math.tau)
BUILD = dict(dart=0, power=2, spring=2, bull=1, waltz=0, maestro=0, stroller=2, colossus=2, beast=1, raider=1)

def moves(style, gait, stroll):
    g = lambda hip, knee, arm, elb, lean, air=0, **k: gait(hip, knee, arm, elb, lean, air, **k)
    def edit(f, fn): return [p | fn(p, i / len(f)) for i, p in enumerate(f)]
    def still(**k): return [dict(dict(hipR=12, hipL=-8, kneeR=12, kneeL=8, lean=3, head=-3, armR=5, armL=2, elbR=26, elbL=28, outR=13, outL=13, spread=7), **k) | dict(roll=2.2 * S(i / 8), kneeR=k.get('kneeR', 12) + 3 * S(i / 8)) for i in range(8)]
    if style == 'dart':          # the winger: right down over quick little steps, arms out like a tightrope walker, then gone
        quick = ([(0, 40), (.16, 22), (.36, -10), (.48, -2), (.66, 44), (.84, 58)], [(0, 46), (.16, 58), (.36, 34), (.50, 78), (.66, 98), (.84, 72)])
        whip = ([(0, 38), (.12, 18), (.30, -30), (.42, -18), (.60, 50), (.78, 78), (.92, 54)], [(0, 36), (.10, 48), (.28, 14), (.44, 104), (.60, 126), (.78, 86), (.92, 34)])
        return dict(run=g(*quick, 30, 66, 32, .02, sway=14, twist=16, head=-24, out=50, pump=14), sprint=g(*whip, 58, 74, 42, .04, sway=16, twist=20, head=-32, out=44, pump=18, nod=1),
                    burst=g([(0, 58), (.14, 34), (.40, -40), (.52, -24), (.70, 48), (.88, 92)], [(0, 84), (.14, 70), (.40, 10), (.54, 58), (.70, 100), (.88, 110)], 78, 88, 47, 0, sway=18, twist=26, head=-36, out=24, pump=28, nod=3),
                    dribble=g(*quick, 14, 48, 26, 0, sway=14, twist=10, head=-2, out=52, pump=6, roll=5), drive=g(*whip, 34, 56, 32, .03, sway=13, twist=14, head=-12, out=44, pump=10),
                    walk=stroll(12), idle=still(lean=12, hipR=26, hipL=10, kneeR=36, kneeL=34, head=-12, outR=26, outL=26, elbR=46, elbL=46, spread=12))
    if style == 'power':         # the big number nine: huge strides, chest up, straight fingers chopping the air
        big = ([(0, 40), (.12, 12), (.32, -48), (.44, -34), (.60, 44), (.78, 92), (.92, 66)], [(0, 14), (.10, 32), (.30, 4), (.46, 92), (.60, 122), (.78, 84), (.92, 14)])
        lope = ([(0, 34), (.14, 14), (.36, -28), (.48, -18), (.64, 34), (.80, 60), (.92, 48)], [(0, 14), (.13, 34), (.34, 8), (.48, 72), (.62, 100), (.80, 76), (.92, 22)])
        return dict(run=g(*lope, 58, 78, 1, .17, sway=7, twist=15, head=-2, out=12, pump=6), sprint=g(*big, 100, 66, 3, .28, sway=12, twist=24, head=-3, out=16, pump=8, nod=1),
                    burst=g([(0, 50), (.14, 26), (.42, -48), (.54, -34), (.70, 36), (.88, 94)], [(0, 66), (.14, 54), (.42, 4), (.54, 52), (.70, 92), (.88, 104)], 96, 84, 30, .06, sway=16, twist=26, head=-22, out=18, pump=20, nod=5),
                    dribble=g(*lope, 36, 64, 9, .08, sway=8, twist=10, head=6, out=26, pump=6), drive=g(*big, 72, 70, 14, .18, sway=10, twist=16, head=2, out=24, pump=6),
                    walk=edit(stroll(12), lambda p, t: dict(outR=16, outL=16, lean=-3, elbR=26, elbL=26)), idle=still(lean=-2, outR=22, outL=22, armR=-2, armL=-2, spread=11, elbR=30, elbL=30))
    if style == 'spring':        # all knees and elbows: bounds more than he runs, chin up, looking for the ball over the top
        bound = ([(0, 38), (.12, 16), (.30, -30), (.42, -16), (.60, 72), (.76, 114), (.92, 68)], [(0, 20), (.10, 40), (.28, 6), (.44, 96), (.60, 128), (.76, 104), (.92, 30)])
        skip = ([(0, 34), (.14, 16), (.34, -22), (.46, -10), (.62, 44), (.78, 76), (.90, 54)], [(0, 20), (.13, 42), (.33, 12), (.47, 78), (.61, 108), (.78, 92), (.90, 40)])
        return dict(run=g(*skip, 46, 106, 12, .26, sway=10, twist=15, head=-18, out=40, pump=16, nod=3), sprint=g(*bound, 74, 112, 20, .36, sway=15, twist=22, head=-24, out=46, pump=20, nod=3),
                    burst=g([(0, 54), (.14, 30), (.42, -42), (.54, -26), (.70, 52), (.88, 108)], [(0, 76), (.14, 62), (.42, 8), (.54, 56), (.70, 104), (.88, 118)], 90, 104, 36, .10, sway=17, twist=27, head=-30, out=26, pump=26, nod=5),
                    dribble=g(*skip, 34, 80, 14, .13, sway=11, twist=12, head=2, out=38, pump=10), drive=g(*bound, 58, 88, 22, .22, sway=13, twist=17, head=-4, out=38, pump=12),
                    walk=edit(stroll(12), lambda p, t: dict(outR=14, outL=14, head=-8)), idle=still(kneeR=22, kneeL=20, hipR=20, lean=7, head=-12, outR=22, outL=22, elbR=54, elbL=54))
    if style == 'bull':          # the street fighter: head down between his shoulders, elbows out so nobody gets near, feet kicking out sideways
        stomp = ([(0, 32), (.16, 18), (.38, -18), (.50, -10), (.66, 28), (.82, 46), (.92, 40)], [(0, 36), (.14, 54), (.36, 30), (.50, 82), (.64, 102), (.82, 74), (.92, 46)])
        charge = ([(0, 36), (.14, 18), (.34, -30), (.46, -20), (.62, 34), (.80, 66), (.92, 48)], [(0, 34), (.12, 50), (.32, 18), (.46, 102), (.60, 124), (.80, 84), (.92, 36)])
        duck = lambda f: edit(f, lambda p, t: dict(openR=20, openL=20, spread=8))
        return dict(run=duck(g(*stomp, 30, 104, 35, .04, sway=18, twist=20, head=-16, out=48, pump=10, roll=9, nod=3)), sprint=duck(g(*charge, 54, 108, 45, .07, sway=20, twist=26, head=-26, out=46, pump=14, roll=9, nod=4)),
                    burst=duck(g([(0, 52), (.14, 32), (.42, -38), (.54, -26), (.70, 34), (.88, 84)], [(0, 80), (.14, 68), (.42, 14), (.54, 56), (.70, 96), (.88, 106)], 70, 104, 50, .02, sway=20, twist=30, head=-32, out=34, pump=22, roll=7, nod=5)),
                    dribble=duck(g(*stomp, 18, 84, 30, .02, sway=16, twist=16, head=0, out=52, pump=6, roll=8)), drive=duck(g(*charge, 38, 88, 34, .05, sway=17, twist=20, head=-4, out=50, pump=8, roll=7)),
                    walk=edit(stroll(12), lambda p, t: dict(lean=11, head=4, outR=20, outL=20, openR=16, openL=16, elbR=44, elbL=44)), idle=still(lean=14, head=-4, outR=26, outL=26, elbR=52, elbL=52, spread=13))
    if style == 'waltz':         # the little midfielder: bolt upright, soft low steps, hands floating at his hips, never in a hurry
        soft = ([(0, 24), (.16, 10), (.38, -18), (.50, -12), (.66, 18), (.82, 36), (.92, 32)], [(0, 14), (.14, 30), (.36, 12), (.50, 54), (.64, 76), (.82, 58), (.92, 24)])
        flow = ([(0, 28), (.14, 10), (.34, -28), (.46, -20), (.62, 30), (.80, 58), (.92, 40)], [(0, 18), (.12, 34), (.32, 8), (.46, 80), (.60, 104), (.80, 70), (.92, 20)])
        hands = lambda f: edit(f, lambda p, t: dict(elbR=p['elbR'] * .55, elbL=p['elbL'] * .55))
        return dict(run=hands(g(*soft, 20, 52, -3, .04, sway=10, twist=8, head=2, out=32, pump=6, nod=.6)), sprint=g(*flow, 34, 56, -1, .10, sway=11, twist=11, head=1, out=32, pump=8, nod=.8),
                    burst=g([(0, 40), (.14, 22), (.42, -34), (.54, -24), (.70, 28), (.88, 68)], [(0, 56), (.14, 50), (.42, 8), (.54, 48), (.70, 82), (.88, 88)], 50, 76, 20, .02, sway=13, twist=16, head=-14, out=24, pump=14, nod=2),
                    dribble=hands(g(*soft, 12, 50, 5, .02, sway=12, twist=10, head=10, out=44, pump=4, nod=.6, roll=4)), drive=hands(g(*flow, 24, 60, 9, .06, sway=11, twist=10, head=6, out=42, pump=6, nod=.8)),
                    walk=edit(stroll(12), lambda p, t: dict(lean=-1, outR=12, outL=12)), idle=still(lean=0, outR=18, outL=18, elbR=18, elbL=18, armR=-4, armL=-4, spread=5))
    if style == 'maestro':       # low, tiny touches, chin on his chest, one arm out as a feeler, always about to go the other way
        shuffle = ([(0, 30), (.16, 18), (.38, -8), (.50, -2), (.66, 26), (.84, 40)], [(0, 34), (.16, 46), (.38, 26), (.50, 58), (.66, 78), (.84, 58)])
        scoot = ([(0, 34), (.14, 18), (.34, -24), (.46, -14), (.62, 34), (.80, 62), (.92, 46)], [(0, 34), (.12, 46), (.32, 16), (.46, 88), (.60, 110), (.80, 78), (.92, 34)])
        feel = lambda f, o: edit(f, lambda p, t: dict(outL=o, elbL=22, armL=p['armL'] * .4 + 8))
        return dict(run=g(*shuffle, 16, 90, 22, .01, sway=10, twist=9, head=2, out=8, pump=8, roll=5, nod=.8), sprint=g(*scoot, 38, 100, 30, .02, sway=13, twist=13, head=-10, out=8, pump=12, roll=5, nod=1),
                    burst=g([(0, 50), (.14, 30), (.40, -34), (.52, -20), (.70, 38), (.88, 76)], [(0, 74), (.14, 64), (.40, 14), (.54, 52), (.70, 88), (.88, 96)], 60, 92, 40, 0, sway=16, twist=20, head=-22, out=18, pump=20, roll=5),
                    dribble=feel(g(*shuffle, 14, 64, 20, 0, sway=13, twist=9, head=16, out=24, pump=6, roll=7, nod=.8), 64), drive=feel(g(*scoot, 28, 72, 25, .02, sway=13, twist=12, head=8, out=24, pump=8, roll=6), 56),
                    walk=edit(stroll(12), lambda p, t: dict(lean=4, head=16, armR=p['armR'] * .5, armL=p['armL'] * .5)), idle=still(lean=7, head=12, outR=9, outL=9, elbR=34, elbL=34, spread=6))
    if style == 'stroller':      # the lamp post: long straight legs, arms dangling, head up and always looking round
        long = ([(0, 30), (.14, 14), (.36, -26), (.50, -22), (.66, 12), (.82, 42), (.92, 40)], [(0, 6), (.14, 18), (.36, 4), (.50, 40), (.64, 66), (.82, 46), (.92, 14)])
        reach = ([(0, 34), (.14, 12), (.34, -34), (.46, -28), (.62, 26), (.80, 62), (.92, 50)], [(0, 8), (.12, 24), (.32, 4), (.46, 70), (.60, 96), (.80, 62), (.92, 12)])
        look = lambda f: edit(f, lambda p, t: dict(hturn=26 * S(t), elbR=p['elbR'] * .6, elbL=p['elbL'] * .6))
        return dict(run=look(g(*long, 20, 32, -3, .05, sway=8, twist=6, head=-6, out=12, pump=6, nod=1)), sprint=look(g(*reach, 36, 50, -1, .12, sway=9, twist=10, head=-6, out=14, pump=8, nod=1.5)),
                    burst=g([(0, 42), (.14, 22), (.42, -38), (.54, -30), (.70, 24), (.88, 68)], [(0, 48), (.14, 42), (.42, 6), (.54, 44), (.70, 76), (.88, 80)], 52, 70, 18, .03, sway=12, twist=14, head=-14, out=16, pump=12, nod=3),
                    dribble=look(g(*long, 14, 40, 3, .02, sway=8, twist=6, head=0, out=26, pump=4, nod=1)), drive=look(g(*reach, 30, 56, 7, .08, sway=9, twist=9, head=0, out=26, pump=6)),
                    walk=edit(stroll(12), lambda p, t: dict(lean=-2, head=-6, hturn=34 * S(t), elbR=12, elbL=12)), idle=still(lean=-1, head=-6, elbR=12, elbL=12, outR=9, outL=9))
    if style == 'colossus':      # the centre half: chest out, shoulders back, runs as if he already knows where it is going
        stride = ([(0, 32), (.14, 12), (.34, -28), (.46, -20), (.62, 26), (.80, 54), (.92, 46)], [(0, 12), (.13, 30), (.33, 8), (.47, 68), (.61, 94), (.80, 70), (.92, 20)])
        full = ([(0, 34), (.12, 12), (.32, -36), (.44, -26), (.60, 40), (.78, 78), (.92, 54)], [(0, 14), (.10, 32), (.30, 6), (.45, 92), (.60, 118), (.78, 80), (.92, 18)])
        return dict(run=g(*stride, 34, 92, -9, .09, sway=6, twist=12, head=7, out=40, pump=6, nod=.8), sprint=g(*full, 58, 98, -6, .15, sway=9, twist=17, head=6, out=40, pump=8, nod=1),
                    burst=g([(0, 46), (.14, 26), (.42, -42), (.54, -30), (.70, 32), (.88, 82)], [(0, 60), (.14, 52), (.42, 6), (.54, 50), (.70, 88), (.88, 98)], 74, 82, 23, .04, sway=13, twist=20, head=-16, out=22, pump=16, nod=4),
                    dribble=g(*stride, 24, 54, -1, .06, sway=7, twist=8, head=6, out=32, pump=4), drive=g(*full, 48, 64, 6, .13, sway=9, twist=12, head=4, out=32, pump=6),
                    walk=edit(stroll(12), lambda p, t: dict(lean=-6, head=2, outR=20, outL=20)), idle=still(lean=-6, head=2, outR=26, outL=26, armR=-6, armL=-6, elbR=34, elbL=34, spread=12))
    if style == 'beast':         # the madman: leaning back, knees up by his chest, fists pumping, nobody enjoys seeing him arrive
        pump = ([(0, 34), (.12, 18), (.30, -22), (.42, -6), (.58, 78), (.74, 116), (.90, 66)], [(0, 14), (.10, 30), (.28, 8), (.42, 90), (.58, 126), (.74, 112), (.90, 34)])
        trot = ([(0, 32), (.14, 16), (.34, -16), (.46, -4), (.62, 54), (.78, 84), (.90, 54)], [(0, 14), (.13, 34), (.33, 12), (.47, 76), (.61, 110), (.78, 100), (.90, 38)])
        return dict(run=g(*trot, 44, 108, -9, .14, sway=8, twist=12, head=4, out=14, pump=18, nod=3), sprint=g(*pump, 88, 112, -14, .24, sway=11, twist=18, head=8, out=14, pump=24, nod=3),
                    burst=g([(0, 52), (.14, 32), (.42, -38), (.54, -20), (.70, 66), (.88, 112)], [(0, 70), (.14, 60), (.42, 10), (.54, 62), (.70, 114), (.88, 122)], 92, 106, 22, .06, sway=15, twist=22, head=-14, out=16, pump=28, nod=5),
                    dribble=g(*trot, 30, 84, 2, .08, sway=9, twist=10, head=8, out=32, pump=10), drive=g(*pump, 62, 90, 0, .16, sway=11, twist=15, head=8, out=30, pump=14),
                    walk=edit(stroll(12), lambda p, t: dict(lean=-4, outR=24, outL=24, elbR=48, elbL=48)), idle=still(lean=2, outR=30, outL=30, elbR=62, elbL=62, spread=14, head=-4))
    # raider: the full back who never stops: a sprinter's line, elbows tight, straight up and down the wing
    track = ([(0, 32), (.12, 10), (.31, -38), (.43, -28), (.60, 42), (.78, 80), (.92, 52)], [(0, 26), (.10, 40), (.29, 6), (.44, 112), (.60, 134), (.78, 86), (.92, 24)])
    canter = ([(0, 32), (.14, 14), (.34, -26), (.46, -18), (.62, 30), (.78, 58), (.90, 46)], [(0, 24), (.13, 42), (.33, 12), (.47, 84), (.61, 110), (.78, 80), (.90, 38)])
    return dict(run=g(*canter, 48, 100, 18, .09, sway=7, twist=11, head=-14, out=5, pump=16, nod=1), sprint=g(*track, 80, 100, 25, .13, sway=9, twist=15, head=-22, out=4, pump=22, nod=1),
                burst=g([(0, 52), (.14, 30), (.42, -46), (.54, -32), (.70, 38), (.88, 92)], [(0, 76), (.14, 64), (.42, 6), (.54, 56), (.70, 98), (.88, 108)], 90, 98, 44, .02, sway=13, twist=20, head=-34, out=6, pump=30, nod=3),
                dribble=g(*canter, 32, 80, 18, .06, sway=8, twist=10, head=-2, out=22, pump=10), drive=g(*track, 60, 84, 27, .09, sway=9, twist=13, head=-10, out=18, pump=14),
                walk=stroll(12), idle=still(lean=8, elbR=60, elbL=60, outR=12, outL=12, head=-8, kneeR=20, kneeL=16))
