"""First touches: how a player takes a ball that is played to him and goes on running with it.
Every one meets the ball at HIT (share of its length) and ends in a running stride. index.html (planTake, runTake) moves him and the ball;
TAKES in game.config.js holds the matching times. Angles as in offball.py; open = toes turned out, right foot does the work."""
HIT = .40
def moves(keys):
    A = {}
    IN = dict(hipR=-8, kneeR=48, hipL=30, kneeL=24, lean=11, armR=18, armL=-14, outR=26, outL=30, elbR=48, elbL=48, head=4)
    GO = dict(hipR=-30, kneeR=16, hipL=62, kneeL=84, lean=29, head=-15, armR=52, armL=-52, outR=18, outL=18, elbR=80, elbL=80, spreadR=5, spreadL=3, twist=-14)
    seq = lambda *ks: keys(15, [(0, IN), *ks, (1, GO)], True)
    # Inside of the foot: reaches out to it, the foot gives as it lands, then nudges it on in the same step.
    A['take'] = seq((.20, dict(hipR=46, kneeR=16, openR=58, ankR=-8, hipL=2, kneeL=32, lean=5, head=16, armR=-20, armL=30, outR=44, outL=58, elbR=34, elbL=28, twist=-8)),
                    (HIT, dict(hipR=16, kneeR=30, openR=68, ankR=-6, hipL=8, kneeL=42, lean=16, head=20, armR=4, armL=8, outR=50, outL=64, elbR=32, elbL=26, twist=4, roll=4)),
                    (.62, dict(hipR=44, kneeR=22, openR=44, ankR=-4, hipL=-14, kneeL=22, lean=17, head=10, armR=-18, armL=26, outR=36, outL=44, elbR=46, elbL=44, twist=8)),
                    (.82, dict(hipR=12, kneeR=18, openR=8, hipL=18, kneeL=84, lean=24, head=-4, armR=14, armL=-14, outR=24, outL=26, elbR=66, elbL=66)))
    # Outside of the foot: shoulder drops one way, the boot takes it the other.
    A['takeout'] = seq((.20, dict(hipR=26, kneeR=50, openR=-22, spreadR=-10, hipL=6, kneeL=36, lean=14, head=14, armR=-14, armL=30, outR=36, outL=64, elbR=40, elbL=26, twist=-16, roll=-10)),
                       (HIT, dict(hipR=30, kneeR=28, openR=-44, spreadR=12, ankR=18, hipL=0, kneeL=46, lean=17, head=16, armR=6, armL=10, outR=56, outL=78, elbR=30, elbL=20, twist=-8, roll=-14)),
                       (.62, dict(hipR=40, kneeR=30, openR=-30, spreadR=36, ankR=12, hipL=-14, kneeL=28, lean=20, head=2, armR=22, armL=-10, outR=50, outL=58, elbR=42, elbL=36, twist=-18, roll=10)),
                       (.82, dict(hipR=8, kneeR=24, spreadR=16, hipL=26, kneeL=80, lean=25, head=-6, armR=22, armL=-22, outR=30, outL=30, elbR=66, elbL=66, roll=6)))
    # Sole on top of it: kills it dead, then rolls it out of his feet.
    A['takesole'] = seq((.20, dict(hipR=62, kneeR=44, ankR=-10, hipL=-2, kneeL=26, lean=-3, head=18, armR=-22, armL=28, outR=48, outL=54, elbR=34, elbL=32)),
                        (HIT, dict(hipR=54, kneeR=62, ankR=6, hipL=0, kneeL=34, lean=7, head=20, armR=-8, armL=12, outR=62, outL=66, elbR=28, elbL=28, twist=4)),
                        (.62, dict(hipR=30, kneeR=66, ankR=10, spreadR=-14, hipL=8, kneeL=42, lean=14, head=14, armR=10, armL=4, outR=60, outL=54, elbR=36, elbL=36, twist=12, roll=5)),
                        (.82, dict(hipR=2, kneeR=40, hipL=36, kneeL=72, lean=22, head=-4, armR=28, armL=-22, outR=34, outL=32, elbR=62, elbL=62, twist=4)))
    # Drags it round behind the standing leg and spins out with it: low, arms wide. The game turns him through the drawn angles.
    A['takespin'] = seq((.20, dict(hipR=58, kneeR=36, ankR=-8, hipL=-4, kneeL=34, lean=2, head=16, armR=-26, armL=34, outR=54, outL=66, elbR=30, elbL=24, twist=-14)),
                        (HIT, dict(hipR=24, kneeR=66, ankR=14, spreadR=-12, hipL=8, kneeL=52, lean=20, head=16, armR=18, armL=6, outR=78, outL=82, elbR=18, elbL=18, twist=18, roll=8)),
                        (.60, dict(hipR=-16, kneeR=74, spreadR=-16, hipL=14, kneeL=56, lean=24, head=4, armR=30, armL=-20, outR=80, outL=76, elbR=20, elbL=24, twist=30, roll=12)),
                        (.82, dict(hipR=-6, kneeR=52, hipL=38, kneeL=70, lean=26, head=-8, armR=30, armL=-28, outR=44, outL=42, elbR=52, elbL=52, twist=6)))
    # Heel flick: steps past it, whips the heel up behind him, and looks up for it dropping over the defender.
    A['heelflick'] = seq((.20, dict(hipR=26, kneeR=40, hipL=12, kneeL=32, lean=16, head=14, armR=-10, armL=20, outR=46, outL=54, elbR=36, elbL=32)),
                         (HIT, dict(hipR=-22, kneeR=74, ankR=-22, openR=10, hipL=10, kneeL=36, lean=26, head=2, armR=34, armL=-10, outR=70, outL=76, elbR=22, elbL=20, twist=20)),
                         (.56, dict(hipR=-38, kneeR=122, ankR=-22, openR=12, hipL=4, kneeL=20, lean=22, head=-26, armR=50, armL=-30, outR=80, outL=72, elbR=18, elbL=22, twist=24, air=.10)),
                         (.78, dict(hipR=30, kneeR=88, hipL=-20, kneeL=26, lean=22, head=-34, armR=-20, armL=30, outR=44, outL=44, elbR=54, elbL=54)))
    # Chest: arms out and back, leans under it, caves in as it lands, and has a foot ready when it drops.
    A['chest'] = seq((.20, dict(hipR=16, kneeR=42, hipL=10, kneeL=44, lean=-8, head=-18, armR=-14, armL=-14, outR=62, outL=62, elbR=50, elbL=50, spread=10)),
                     (HIT, dict(hipR=6, kneeR=38, hipL=-6, kneeL=44, lean=-27, head=20, armR=-40, armL=-40, outR=80, outL=80, elbR=44, elbL=44, spread=10, air=.10)),
                     (.56, dict(hipR=20, kneeR=48, hipL=8, kneeL=46, lean=12, head=26, armR=6, armL=6, outR=70, outL=70, elbR=40, elbL=40, spread=8)),
                     (.76, dict(hipR=46, kneeR=30, openR=30, hipL=-8, kneeL=30, lean=16, head=16, armR=-16, armL=24, outR=44, outL=46, elbR=44, elbL=44, twist=6)),
                     (.88, dict(hipR=12, kneeR=20, hipL=22, kneeL=84, lean=24, head=-4, armR=14, armL=-14, outR=26, outL=28, elbR=66, elbL=66)))
    # Thigh: knee up, drops away under the ball.
    A['thigh'] = seq((.20, dict(hipR=48, kneeR=84, hipL=0, kneeL=28, lean=2, head=6, armR=-24, armL=30, outR=54, outL=60, elbR=34, elbL=30)),
                     (HIT, dict(hipR=86, kneeR=92, ankR=20, hipL=-4, kneeL=16, lean=-7, head=24, armR=-18, armL=26, outR=74, outL=80, elbR=24, elbL=22)),
                     (.58, dict(hipR=54, kneeR=70, hipL=-2, kneeL=28, lean=8, head=24, armR=-8, armL=14, outR=62, outL=62, elbR=32, elbL=32)),
                     (.76, dict(hipR=42, kneeR=24, openR=30, hipL=-10, kneeL=26, lean=15, head=14, armR=-14, armL=22, outR=42, outL=44, elbR=46, elbL=46)),
                     (.88, dict(hipR=10, kneeR=20, hipL=24, kneeL=84, lean=24, head=-4, armR=16, armL=-16, outR=26, outL=28, elbR=66, elbL=66)))
    # Plucks it out of the sky: leg right up, instep under it, brings it down with him.
    A['pluck'] = seq((.20, dict(hipR=50, kneeR=60, ankR=6, hipL=-2, kneeL=30, lean=0, head=-12, armR=-20, armL=40, outR=62, outL=76, elbR=26, elbL=20)),
                     (HIT, dict(hipR=100, kneeR=16, ankR=14, hipL=-10, kneeL=8, ankL=24, lean=-14, head=10, armR=-12, armL=44, outR=88, outL=96, elbR=14, elbL=12, air=.12)),
                     (.58, dict(hipR=58, kneeR=34, ankR=10, hipL=-2, kneeL=30, lean=4, head=22, armR=-12, armL=24, outR=76, outL=78, elbR=22, elbL=22)),
                     (.76, dict(hipR=28, kneeR=34, openR=20, hipL=-2, kneeL=40, lean=16, head=18, armR=-6, armL=14, outR=52, outL=54, elbR=40, elbL=40)),
                     (.88, dict(hipR=6, kneeR=20, hipL=28, kneeL=84, lean=24, head=-4, armR=18, armL=-18, outR=28, outL=30, elbR=66, elbL=66)))
    return A
ALL_ROUND = 'take takeout takesole takespin'
THREE = 'heelflick chest thigh pluck'
