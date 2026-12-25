"""Naija 5s footballer: one rig, every pose, rendered headless as raw ID + shade passes.

  blender -b --factory-startup -P art/blender/footballer.py -- --set small|hero|entry|kid|face|card|coach --hair 0-13 [--build 0-2] [--only run]
                                                                            [--style dart]   # one player's own way of running, see styles.py

Each surface is a "part" (skin, shirt, shorts...) with its own flat ID colour. pack_sprites.py turns
the two passes into an indexed atlas and the game paints team colours on at runtime.
The character faces +X. The camera sits on -Y, so the character's right side is nearest to it.

Proportions: a lean professional, about 6 heads tall in matches and 7 in cutscenes (real adults are about 7.5; the
match head stays a little large so faces survive at 12 pixels per unit). Hip joint at half height, narrow hips.
"""
import bpy, bmesh, sys, os, math
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import entrance, keeper, offball, styles, touches              # his dives, throw and punt; life without the ball; ways to run

argv = sys.argv[sys.argv.index('--') + 1:]
def arg(n, d=None): return argv[argv.index(n) + 1] if n in argv else d
SET, HAIR, BUILD, ONLY = arg('--set', 'small'), int(arg('--hair', '0')), int(arg('--build', '1')), arg('--only')
RAW, COACH, HEADS, STYLE = SET, -1, 14, arg('--style')
if STYLE: BUILD, RAW = styles.BUILD[STYLE], 'style-' + STYLE
if SET == 'coach': COACH = HAIR                                 # staff portraits: their own heads and clothes
OUT = os.path.join(os.environ.get('RAW_DIR') or os.path.join(HERE, 'raw'), RAW, str(HAIR if STYLE else BUILD * HEADS + HAIR))
os.makedirs(OUT, exist_ok=True)

SS = 4 if SET == 'small' else 3          # supersample per sprite pixel
BUST = dict(ppu=35, cell=(88, 88), foot=120)                    # portraits: head and shoulders only
CFG = {'small': dict(ppu=12, cell=(104, 88), foot=66), 'hero': dict(ppu=28, cell=(200, 176), foot=142), 'card': BUST, 'coach': BUST,
       'entry': dict(ppu=28, cell=(200, 176), foot=142), 'kid': dict(ppu=28, cell=(112, 112), foot=100), 'face': dict(ppu=250, cell=(288, 232), foot=806)}[SET]      # face fills the screen
PPU, (CW, CH), FOOT = CFG['ppu'], CFG['cell'], CFG['foot']
ELEV = math.radians(20 if SET != 'face' else -5)          # his face from just below: he looks down at us
WIDE, NARROW = ('dive', 'divelow', 'getup', 'gkrise', 'gather', 'lunge', 'gkthrow', 'gkpunt', 'slide', 'flip', 'knees', 'scissors', 'trip', 'rise', 'buckle', 'wrongfoot', 'palm', 'smother', 'hurdle', 'blast', 'blastL', 'curl', 'curlL', 'trivela', 'trivelaL', 'placed', 'placedL', 'poke', 'pokeL', 'knuckle', 'knuckleL', 'dip', 'dipL', 'skim', 'skimL', 'stride', 'strideL', 'skip', 'skipL', 'loop', 'loopL', 'snap', 'snapL', 'kick', 'kickL', 'chop', 'chopL', 'pluck', 'heelflick', 'takespin', 'takeout'), .6           # upright moves use a narrower cell; keep in step with pack_sprites.py
# Builds: compact (about 1.68 m), standard (1.81 m), tall (1.95 m)
LEG, TORSO, GIRTH = [(.88, .95, 1.07), (1, 1, 1), (1.12, 1.06, .98), (.60, .70, .80)][3 if SET == 'kid' else 1 if CFG is BUST or SET == 'face' else BUILD]
FINE = SET != 'small'
HEAD, LIMB = (.72, .84) if SET == 'kid' else (.75, 1.0) if FINE else (.84, 1.16)                # small sprites need limbs at least 2 px wide

PARTS = ['skin', 'hair', 'shirt', 'trim', 'shorts', 'sock', 'boot', 'hand', 'eye', 'number',
         'legskin', 'armskin', 'propdark', 'proplight', 'beard', 'band']
LEVELS = (40, 145, 250)
def id_rgb(i):                           # i is 1-based; keep in step with pack_sprites.py
    return tuple(LEVELS[(i // 3 ** k) % 3] for k in range(3))
def lin(c):
    c /= 255
    return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
MATS = {}
for n, p in enumerate(PARTS, 1):
    m = bpy.data.materials.new(p)
    m.diffuse_color = (*[lin(c) for c in id_rgb(n)], 1)
    MATS[p] = m

# ── mesh helpers ─────────────────────────────────────────────────────────────
objs = []                                # (object, joint, local matrix)
FIT = {'spine': (.76 * GIRTH, .80 * GIRTH, TORSO), 'pelvis': (.76 * GIRTH, .74 * GIRTH, 1), **dict.fromkeys(('head', 'hairA', 'hairB'), (HEAD,) * 3)}
def add(bm, part, joint, only=None):
    if joint in FIT: bmesh.ops.transform(bm, matrix=Matrix.Diagonal((*FIT[joint], 1)), verts=bm.verts)
    me = bpy.data.meshes.new(part); bm.to_mesh(me); bm.free()
    for poly in me.polygons: poly.use_smooth = True
    me.materials.append(MATS[part])
    o = bpy.data.objects.new(part, me); scene.collection.objects.link(o)
    objs.append((o, joint, only))
def ball(part, joint, at, r, only=None):
    r = r if isinstance(r, tuple) else (r,) * 3
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20 if SET != 'face' else 56, v_segments=12 if SET != 'face' else 36, radius=1)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(at) @ Matrix.Diagonal((*r, 1)), verts=bm.verts)
    add(bm, part, joint, only)
def limb(part, joint, z0, z1, r0, r1, at=(0, 0), only=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=r0, radius2=r1, depth=abs(z1 - z0))
    bmesh.ops.transform(bm, matrix=Matrix.Translation((*at, (z0 + z1) / 2)), verts=bm.verts)
    add(bm, part, joint, only)
def box(part, joint, at, size, only=None, bev=.05):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(at) @ Matrix.Diagonal((*size, 1)), verts=bm.verts)
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=2, affect='EDGES', profile=.6)
    add(bm, part, joint, only)

def loft(part, joint, rings, only=None, seg=24 if SET != 'face' else 56):
    """Smooth skin over ellipse rings (z, centre x, centre y, radius x, radius y), listed in either direction."""
    rings = sorted(rings); bm = bmesh.new(); loops = []
    for z, cx, cy, rx, ry in rings:
        loops.append([bm.verts.new((cx + rx * math.cos(a / seg * math.tau), cy + ry * math.sin(a / seg * math.tau), z)) for a in range(seg)])
    for a, b in zip(loops, loops[1:]):
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    bm.faces.new(loops[0][::-1]); bm.faces.new(loops[-1])
    add(bm, part, joint, only)

# -- body: no cubes, everything tapers. Spine, pelvis and head are modelled chunky, then slimmed by FIT --
THIGH, SHANK, UPARM, FORE = .73 * LEG, .70 * LEG, .50 * TORSO, .43 * TORSO
loft('shorts', 'pelvis', [(-.14, 0, 0, .15, .25), (-.06, 0, 0, .21, .31), (.06, 0, 0, .215, .30), (.17, 0, 0, .19, .265)])
loft('shirt', 'spine', [(-.02, 0, 0, .20, .28), (.06, 0, 0, .205, .275), (.20, .01, 0, .20, .27), (.36, .025, 0, .225, .315), (.50, .02, 0, .23, .345),
                        (.60, .005, 0, .205, .335), (.68, -.01, 0, .165, .26), (.735, -.01, 0, .12, .16)])
loft('trim', 'spine', [(.70, -.01, 0, .150, .185), (.755, 0, 0, .125, .14)])
for y in (-.085, .085): box('number', 'spine', (-.205, y, .40), (.05, .075, .26), bev=0)   # reads as an 11
def tube(part, joint, L, rings, k=1, only=None):
    """Limb section: rings are (share of length L down the limb, forward offset, radius x, radius y)."""
    loft(part, joint, [(-t * L, cx, 0, rx * k, ry * k) for t, cx, rx, ry in rings], only)
G = GIRTH * LIMB
for s in 'RL':
    tube('shorts', 'hip' + s, THIGH, [(-.12, -.01, .09, .085), (0, -.012, .152, .125), (.22, -.004, .158, .132), (.44, .006, .160, .138), (.56, .012, .166, .144), (.585, .012, .160, .138)], GIRTH)
    tube('legskin', 'hip' + s, THIGH, [(.40, .012, .122, .108), (.62, .022, .112, .098), (.82, .016, .090, .080), (1.0, .006, .078, .072)], G)      # quads sit forward
    ball('legskin', 'knee' + s, (.012, 0, 0), (.082 * G, .074 * G, .085 * G))
    tube('sock', 'knee' + s, SHANK, [(.10, -.004, .079, .072), (.20, -.022, .092, .082), (.34, -.030, .096, .086), (.55, -.018, .078, .070), (.78, -.004, .056, .053), (1.0, 0, .052, .050)], G)   # calf high and behind
    tube('trim', 'knee' + s, SHANK, [(.09, -.004, .083, .076), (.17, -.016, .092, .083)], G)
    if FINE:                                                  # close-up kit detail: side stripes, turned-over sock tops, boot flash
        side = -1 if s == 'R' else 1
        for k in range(6): box('trim', 'hip' + s, (.004 + k * .002, side * (.118 + k * .004) * GIRTH, -(.02 + k * .095) * THIGH), (.045, .035, .10 * THIGH), bev=0)
        for k in (0, 1): box('trim', 'ank' + s, (.055 + k * .05, side * .056, -.052 - k * .010), (.022, .020, .055), bev=0)
    ball('sock', 'ank' + s, (0, 0, 0), (.055 * G, .052 * G, .055 * G))
    ball('boot', 'ank' + s, (-.030, 0, -.060), (.075 * LIMB, .060 * LIMB, .062)); ball('boot', 'ank' + s, (.105, 0, -.082), (.150, .062 * LIMB, .042)); ball('boot', 'ank' + s, (.045, 0, -.055), (.085, .055 * LIMB, .058))
    ball('shirt', 'sho' + s, (0, 0, -.01), (.098 * G, .092 * G, .100 * G))
    if COACH < 0:
        tube('shirt', 'sho' + s, UPARM, [(-.04, 0, .088, .084), (.20, 0, .094, .088), (.50, 0, .100, .092)], G); tube('trim', 'sho' + s, UPARM, [(.47, 0, .101, .093), (.55, 0, .101, .093)], G)
    else: tube('shirt', 'sho' + s, UPARM, [(-.04, 0, .088, .084), (.4, 0, .092, .086), (1, 0, .074, .070)], G); tube('shirt', 'elb' + s, FORE, [(0, 0, .076, .072), (.9, 0, .058, .055)], G)   # long sleeves
    tube('armskin', 'sho' + s, UPARM, [(.42, .006, .070, .066), (.66, .010, .072, .064), (.88, .002, .058, .055), (1.0, 0, .055, .053)], G)
    ball('armskin', 'elb' + s, (0, 0, 0), .056 * G)
    tube('armskin', 'elb' + s, FORE, [(0, 0, .056, .053), (.24, .004, .064, .057), (.62, 0, .049, .045), (1.0, 0, .038, .036)], G)
    ball('hand', 'elb' + s, (.004, 0, -FORE - .075), (.050 * LIMB, .036 * LIMB, .092)); ball('hand', 'elb' + s, (.045, 0, -FORE - .045), (.026, .024, .050))
loft('skin', 'neck', [(-.14, -.012, 0, .100, .105), (-.04, -.008, 0, .076, .080), (.10, .002, 0, .074, .076)])
ball('skin', 'head', (0, 0, .40), (.285, .262, .30)); ball('skin', 'head', (.055, 0, .245), (.20, .185, .165))   # skull, jaw
ball('skin', 'head', (.285, 0, .33), (.055, .058, .05))
for y in (-.262, .262): ball('skin', 'head', (-.01, y, .345), (.055, .035, .075))
for y in () if SET == 'face' else (-.112, .112):     # eye whites use propdark: the hero set has no props and retro.js paints it white
    if FINE: ball('propdark', 'head', (.225, y, .405), (.052, .058, .055)); ball('hair', 'head', (.240, y, .495), (.035, .066, .018))
    ball('eye', 'head', (.258, y * .93, .405), (.034, .034, .046) if FINE else (.042, .04, .06))
if FINE and SET != 'face': ball('eye', 'head', (.250, 0, .205), (.022, .066, .016))
def egg(part, joint, at, r, turn=(0, 0, 0)):          # an ellipsoid at any angle
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=1)
    m = Matrix.Translation(at)
    for d, ax in zip(turn, 'XYZ'): m = m @ Matrix.Rotation(math.radians(d), 4, ax)
    bmesh.ops.transform(bm, matrix=m @ Matrix.Diagonal((*r, 1)), verts=bm.verts); add(bm, part, joint)
EYES = {'R': (.212, -.104, .400), 'L': (.212, .104, .400)}; EYE = .070
if SET == 'face':                        # a face that has to hold the whole screen. lips = hand, iris = proplight, creases = legskin, glint = number (faceLook in retro.js)
    for s, y in (('R', -1), ('L', 1)):
        at = EYES[s]
        ball('propdark', 'eye' + s, (0, 0, 0), EYE); egg('proplight', 'eye' + s, (EYE * .60, 0, 0), (EYE * .46, EYE * .50, EYE * .50)); egg('eye', 'eye' + s, (EYE * .84, 0, 0), (EYE * .26, EYE * .27, EYE * .27)); egg('number', 'eye' + s, (EYE * .97, -.018, .020), (.009, .010, .010))
        for part, joint, lo, k in (('skin', 'lid' + s, 0, 1.20), ('eye', 'lid' + s, -.10, 1.13), ('skin', 'low' + s, 0, 1.16)):         # lids are half shells that turn on the eye; a dark edge for the lashes
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=28, radius=EYE * k)
            bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < lo * EYE - 1e-5], context='VERTS')
            if joint[:3] == 'low': bmesh.ops.transform(bm, matrix=Matrix.Diagonal((1, 1, -1, 1)), verts=bm.verts); bmesh.ops.reverse_faces(bm, faces=bm.faces)
            bmesh.ops.transform(bm, matrix=Matrix.Diagonal((HEAD,) * 3 + (1,)), verts=bm.verts); add(bm, part, joint)
        egg('skin', 'head', (.205, y * .108, .505), (.058, .100, .030), (y * 9, 0, y * 14)); egg('hair', 'head', (.244, y * .112, .506), (.030, .086, .016), (y * 13, 0, y * 20))          # brow, lower towards the nose
        egg('skin', 'head', (.150, y * .150, .290), (.080, .076, .060), (0, 20, y * 24))                                      # cheekbone
        egg('skin', 'head', (.262, y * .040, .292), (.036, .027, .025)); egg('legskin', 'head', (.284, y * .030, .277), (.018, .013, .009))      # nostril
        egg('legskin', 'head', (-.008, y * .292, .352), (.026, .010, .044)); egg('skin', 'head', (-.034, y * .284, .350), (.022, .022, .082), (0, -10, 0))
        egg('skin', 'neck', (.040, y * .062, -.02), (.026, .026, .16), (y * 16, 16, 0))                                       # the cords of his neck
        egg('shirt', 'spine', (-.03, y * .17, .70), (.13, .17, .075), (-y * 24, 0, 0))
    egg('skin', 'head', (.262, 0, .375), (.036, .026, .090), (0, 14, 0)); egg('skin', 'head', (.298, 0, .306), (.036, .034, .032))      # bridge and tip
    egg('hand', 'head', (.252, 0, .222), (.034, .072, .017), (0, 10, 0)); egg('hand', 'head', (.248, 0, .194), (.036, .062, .021), (0, -14, 0)); egg('legskin', 'head', (.274, 0, .209), (.014, .060, .0045))
    egg('skin', 'head', (.215, 0, .120), (.060, .080, .050))                                                                  # chin
ROOT, HANG_A = (-.06, 0, .60), .55        # where hanging hair turns on the head, and how far down it bends again
JAW = lambda: ball('beard', 'head', (.062, 0, .185), (.205, .190, .125))     # painted as skin on clean-shaven players
def cap_hair(z=.475, r=(.285, .272, .255), x=-.035):
    if SET == 'face': x -= .032; z += .012             # a hairline, not a helmet
    ball('hair', 'head', (x, 0, z), r)
def band(z=.485): loft('band', 'head', [(z, -.015, 0, .298, .284), (z + .07, -.02, 0, .290, .276)])
def hang(x, y, r, top, length, tip=None):
    """One lock from the back of the head, in two pieces that swing (see swing). top and length in head units, down from ROOT."""
    cut = max(HANG_A - top, .02) if top < HANG_A else 0; low = top + length
    if cut: loft('hair', 'hairA', [(-min(low, HANG_A + .05), x - ROOT[0], y, r, r), (-(top + cut * .5), x - ROOT[0], y, r * 1.05, r * 1.05), (-top, x - ROOT[0], y, r * .9, r * .9)], seg=10); ball('hair', 'hairA', (x - ROOT[0], y, -top), r)
    if low > HANG_A:
        z = lambda d: -(d - HANG_A); start = max(top, HANG_A)
        loft('hair', 'hairB', [(z(low), x - ROOT[0], y, r * .6, r * .6), (z((start + low) / 2), x - ROOT[0], y, r, r), (z(start), x - ROOT[0], y, r, r)], seg=10); ball(tip or 'hair', 'hairB', (x - ROOT[0], y, z(low)), r * (1.15 if tip else .75))
def glasses():
    for y in (-.112, .112): loft('proplight', 'head', [(.345, .235, y, .035, .075), (.465, .225, y, .035, .075)])
    box('eye', 'head', (.262, 0, .41), (.03, .08, .025), bev=0)
def tie():                                # suit: white shirt in a V, tie, lapels and two buttons
    for k in range(6): box('number', 'spine', (.222, 0, .66 - k * .055), (.06, .25 - k * .042, .058), bev=0)
    box('band', 'spine', (.250, 0, .50), (.05, .065, .34), bev=0)
    for y in (-1, 1):
        for k in range(6): box('sock', 'spine', (.232, y * (.155 - k * .021), .66 - k * .055), (.06, .055, .06), bev=0)
    for z in (.27, .16): box('trim', 'spine', (.232, .03, z), (.04, .035, .035), bev=0)
def tracksuit():                          # zip-up top with shoulder stripes; the C badge is stamped on by career.js
    box('trim', 'spine', (.232, 0, .34), (.05, .034, .66), bev=0)
    for y in (-1, 1): box('trim', 'spine', (.02, y * .27, .665), (.30, .035, .035), bev=0)
def melt():
    """Everything skin on the head becomes one smooth surface; the jaw and upper lip are cut out of it to carry a beard."""
    bits = [q for q in objs if q[1] == 'head' and q[0].data.materials[0].name == 'skin']; bm = bmesh.new()
    for q in bits: bm.from_mesh(q[0].data); objs.remove(q); bpy.data.objects.remove(q[0])
    me = bpy.data.meshes.new('face'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('face', me); scene.collection.objects.link(o)
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .0075
    m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = 14
    src = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    def bearded(c):
        x, y, z = (v / HEAD for v in c); mouth = (y / .092) ** 2 + ((z - .207) / .036) ** 2 < 1
        return x > -.02 and not mouth and (z < .205 + max(0, .16 - x) * .85 or x > .2 and abs(y) < .105 and z < .262)
    for part in ('skin', 'beard'):
        bm = bmesh.new(); bm.from_mesh(src); bmesh.ops.delete(bm, geom=[f for f in bm.faces if bearded(f.calc_center_median()) != (part == 'beard')], context='FACES')
        me = bpy.data.meshes.new(part); bm.to_mesh(me); bm.free(); me.materials.clear(); me.materials.append(MATS[part])
        for f in me.polygons: f.use_smooth = True
        o = bpy.data.objects.new(part, me); scene.collection.objects.link(o); objs.append((o, 'head', None))
if SET == 'face': melt()
elif COACH < 0: JAW()
if COACH in (0, 3, 5, 6): tracksuit()
if COACH < 0 and HAIR == 0: cap_hair()                                         # low fade
elif HAIR == 1 and COACH < 0: ball('hair', 'head', (-.075, 0, .54), (.335, .365, .315))   # afro
elif HAIR == 2 and COACH < 0:                                                  # twists and a headband
    cap_hair(.485, (.280, .272, .245))
    for r, n, z in ((.21, 9, .655), (.10, 5, .735)):
        for a in range(n): ball('hair', 'head', (-.045 + r * math.cos(a / n * math.tau), r * math.sin(a / n * math.tau), z), (.072, .072, .085))
    for a in range(5): ball('hair', 'head', (-.265, -.18 + a * .09, .30), (.055, .05, .15))
    band()
elif HAIR == 3 and COACH < 0: pass                                             # shaved
elif HAIR == 4 and COACH < 0:                                                  # long locs
    cap_hair(.50, (.295, .285, .255)); band(.50)
    for a in range(11):
        t = math.pi * (.40 + 1.20 * a / 10); hang(.29 * math.cos(t) - .02, .30 * math.sin(t), .066, .30, .44)
elif HAIR == 5 and COACH < 0:                                                  # frohawk
    cap_hair(.455, (.272, .262, .235))
    for a in range(7): t = .72 + a * .30; ball('hair', 'head', (.24 * math.cos(t) - .03, 0, .47 + .27 * math.sin(t)), (.12, .105, .12))
elif HAIR == 6 and COACH < 0:                                                  # high top
    cap_hair(.465, (.280, .268, .240)); loft('hair', 'head', [(.60, -.03, 0, .245, .235), (.72, -.03, 0, .265, .255), (.86, -.03, 0, .270, .262), (.90, -.03, 0, .235, .225)])
elif HAIR == 7 and COACH < 0:                                                  # cornrows into a tail
    cap_hair(.455, (.275, .264, .240))
    for y in (-.20, -.10, 0, .10, .20):
        for a in range(8): t = .35 + a * .34; k = math.sqrt(1 - (y / .30) ** 2); ball('hair', 'head', (.275 * k * math.cos(t) - .035, y, .465 + .25 * k * math.sin(t)), (.045, .036, .045))
    hang(-.30, 0, .085, .10, .66); band(.49)
elif HAIR == 8 and COACH < 0:                                                  # box braids to the shoulder blades, beads at the ends
    cap_hair(.485, (.292, .280, .255))
    for a in range(9): t = math.pi * (.50 + 1.0 * a / 8); hang(.27 * math.cos(t) - .04, .285 * math.sin(t), .058, .24, .86, 'band')
elif HAIR == 9 and COACH < 0:                                                  # locs pulled up into a high tail that falls down his back
    cap_hair(.475, (.285, .274, .250)); ball('band', 'head', (-.22, 0, .70), (.09, .10, .09))
    for y in (-.075, 0, .075): hang(-.30, y, .080, -.16, 1.02 - abs(y) * 2)
elif HAIR == 10 and COACH < 0:                                                 # a big loose mane and a headband
    cap_hair(.50, (.310, .305, .262)); band(.50)
    for a in range(9): t = math.pi * (.38 + 1.24 * a / 8); hang(.28 * math.cos(t) - .03, .31 * math.sin(t), .112, .32, .42)
elif HAIR == 11 and COACH < 0:                                                 # skin fade, dyed curls on top
    ball('hair', 'head', (-.05, 0, .43), (.265, .270, .20))
    for r, n, z in ((.20, 9, .64), (.10, 5, .72), (0, 1, .74)):
        for a in range(n): ball('band', 'head', (-.01 + r * math.cos(a / n * math.tau), r * math.sin(a / n * math.tau), z), (.088, .088, .080))
elif HAIR == 12 and COACH < 0:                                                 # cropped, and a protective mask since that broken nose
    cap_hair(.485, (.278, .266, .235))
    MASK = 'boot' if SET == 'face' else 'propdark'
    if SET == 'face':                                                          # one clear piece: brow, cheeks and the bridge of the nose, open at the eyes
        loft(MASK, 'head', [(.468, .035, 0, .292, .262), (.545, .02, 0, .288, .262)]); egg(MASK, 'head', (.292, 0, .410), (.040, .036, .085))
        for y in (-1, 1): loft(MASK, 'head', [(.275, .130, y * .125, .150, .118), (.355, .140, y * .125, .172, .140)]); loft(MASK, 'head', [(.30, -.02, y * .20, .16, .066), (.50, -.02, y * .20, .16, .066)])
    else:
        for y in (-.13, .13): loft(MASK, 'head', [(.285, .150, y, .125, .095), (.36, .165, y, .135, .115)])
        loft(MASK, 'head', [(.455, .06, 0, .245, .235), (.53, .05, 0, .242, .232)])
elif HAIR == 13 and COACH < 0:                                                 # swept back, short at the sides
    cap_hair(.455, (.275, .266, .220))
    for a in range(6): ball('hair', 'head', (.17 - a * .085, .03, .655 + .035 * math.sin(a * .7)), (.125, .175, .085))
    ball('hair', 'head', (-.26, 0, .40), (.10, .20, .16))
elif COACH == 0:                                                               # flat cap, full beard
    JAW(); cap_hair(.44, (.275, .264, .22)); ball('band', 'head', (-.02, 0, .60), (.32, .30, .13)); ball('band', 'head', (.24, 0, .54), (.15, .20, .04))
elif COACH == 1: JAW(); glasses(); tie()                                       # shaved, glasses, suit
elif COACH == 2:                                                               # receding, glasses, suit
    ball('hair', 'head', (-.10, 0, .40), (.24, .278, .20)); glasses(); tie(); JAW()
elif COACH == 3:                                                               # braided bun, earrings
    cap_hair(.485, (.295, .280, .255)); ball('hair', 'head', (-.10, 0, .80), (.17, .17, .13)); band(.60)
    for y in (-.285, .285): ball('trim', 'head', (0, y, .25), (.035, .03, .05))
elif COACH == 4:                                                               # fila cap, moustache
    cap_hair(.43, (.275, .266, .21)); loft('band', 'head', [(.50, -.03, 0, .295, .282), (.66, -.04, 0, .285, .270), (.80, -.08, .05, .215, .205)]); box('hair', 'head', (.262, 0, .262), (.04, .17, .035), bev=.01); tie()
elif COACH == 5:                                                               # hijab
    ball('band', 'head', (-.045, 0, .42), (.325, .315, .335)); loft('band', 'head', [(-.02, -.02, 0, .27, .34), (.10, -.01, 0, .23, .27), (.22, 0, 0, .235, .245)])
else:                                                                          # grey afro, full beard
    JAW(); ball('hair', 'head', (-.07, 0, .51), (.315, .325, .285))
# props only shown by the poses that need them
box('propdark', 'elbR', (.12, .20, -.50), (.28, .34, .24), 'photo'); limb('proplight', 'elbR', -.6, -.72, .12, .12, (.12, .20), 'photo')
limb('proplight', 'spine', -.12, .30, .40, .40, (.62, 0), 'drum'); limb('propdark', 'spine', .28, .36, .43, .43, (.62, 0), 'drum')

# ── forward kinematics ────────────────────────────────────────────────────────
Rx = lambda d: Matrix.Rotation(math.radians(d), 4, 'X')
Ry = lambda d: Matrix.Rotation(math.radians(d), 4, 'Y')
Rz = lambda d: Matrix.Rotation(math.radians(d), 4, 'Z')
T = lambda x, y, z: Matrix.Translation((x, y, z))
clamp = lambda v, a, b: max(a, min(b, v))
TURN = -128                              # degrees of a full about-turn in the current view
def joints(p, yaw):
    g = lambda k, d=0: p.get(k, d)
    J = {}
    J['pelvis'] = Rz(yaw + g('turn') * TURN + g('face')) @ Rx(g('tilt')) @ Ry(g('tip')) @ T(g('x'), -g('y'), 1.5) @ Rx(g('side')) @ Ry(g('pitch')) @ Rx(g('roll')) @ Rz(g('sway'))
    J['spine'] = J['pelvis'] @ T(0, 0, .10) @ Rx(-g('roll') * .8 + g('bend')) @ Ry(g('lean')) @ Rz(g('twist') - g('sway'))
    J['neck'] = J['spine'] @ T(0, 0, .77 * TORSO)
    J['head'] = J['neck'] @ Rz(-g('twist') * .7 + g('hturn')) @ Rx(g('hside')) @ Ry(g('head')) @ T(.012, 0, .015)
    for s, y in (('R', -1), ('L', 1)):
        J['hip' + s] = J['pelvis'] @ T(0, .102 * GIRTH * y, -.04) @ Rx(y * g('spread' + s, g('spread', 3))) @ Ry(-g('hip' + s)) @ Rz(y * g('open' + s))      # open = toes turned out, for side-foot passes
        if SET == 'face':
            e = J['head'] @ T(*(v * HEAD for v in EYES[s])); J['eye' + s] = e @ Rz(-14) @ Ry(-g('head') * .5) @ Matrix.Scale(HEAD, 4); J['lid' + s] = e @ Rx(y * 7) @ Ry(-46 + 100 * g('lid')); J['low' + s] = e @ Ry(30 - 8 * g('lid'))
        J['knee' + s] = J['hip' + s] @ T(0, 0, -THIGH) @ Ry(g('knee' + s))
        # Ankle: flat to the turf when the leg allows it, toes hanging when the knee is folded.
        flat = clamp(-(g('pitch') - g('hip' + s) + g('knee' + s)), -18, 32); f = clamp((g('knee' + s) - 45) / 30, 0, 1)
        J['ank' + s] = J['knee' + s] @ T(0, 0, -SHANK) @ Ry(g('ank' + s, flat * (1 - f) + 28 * f))
        J['sho' + s] = J['spine'] @ T(0, .270 * GIRTH * y, .585 * TORSO) @ Rx(y * g('out' + s, 8)) @ Ry(-g('arm' + s))
        J['elb' + s] = J['sho' + s] @ T(0, 0, -UPARM) @ Rz(-y * g('in' + s)) @ Ry(-g('elb' + s, 15))
    return J
# How hard the air pushes hanging hair back in each gait, and how long a frame lasts. Everything else only gets thrown about by his head.
AIR = dict(walk=(1, .055), run=(9, .036), runcall=(9, .036), dribble=(8, .036), close=(6, .032), sprint=(20, .032), runpoint=(20, .032), drive=(17, .032), burst=(15, .030), gkrush=(14, .032), backpedal=(-3, .036), idle=(0, .09), stare=(0, .12), scan=(0, .05), hurdle=(12, .03), brake=(-6, .03))
LOOPS = 'walk run runcall dribble close sprint runpoint drive burst gkrush backpedal sidestep idle cheer sad ready clap jockey gkshuffle beckon scan spur'.split()
def swing(poses, yaw, name):
    """Hanging hair as two weights on a string: pulled down, blown back, dragged behind the head, kept off his neck and back."""
    air, dt = AIR.get(name, (0, .032)); fwd = Rz(yaw).to_3x3() @ Vector((1, 0, 0)); LA, LB, n = HANG_A * HEAD, .42 * HEAD, len(poses); root = Vector(ROOT) * HEAD; H = []
    for p in poses:
        J = joints(p, yaw); low = min((c @ np.array(J[j]).T)[:, 2].min() for c, _, _, _, j, o in SOLID if j in ('ankR', 'ankL', 'kneeR', 'kneeL', 'spine', 'elbR', 'elbL')); H.append((T(0, 0, p.get('air', 0) - low) @ J['head'], T(0, 0, p.get('air', 0) - low) @ J['spine']))
    a = H[0][0] @ (root - Vector((.04, 0, LA))); b = a - Vector((0, 0, LB)); va, vb = Vector(), Vector(); out = [None] * n; sub = 10; h = dt / sub
    if SET == 'face': out = [(h[0].inverted_safe() @ (q := h[0] @ root - Vector((.05, 0, LA))), h[0].inverted_safe() @ (q - Vector((.02, 0, LB)))) for h in H]          # held still: it just hangs
    loop = name in LOOPS and SET != 'face'; seq = [] if SET == 'face' else [0] * 12 + list(range(n)) * (4 if loop else 1); prev = 0
    for step, i in enumerate(seq):
        A, B = H[prev], H[i]
        for k in range(1, sub + 1):
            u = k / sub; head = A[0].lerp(B[0], u); back = A[1].lerp(B[1], u).inverted_safe(); frame = back.inverted_safe(); top = head @ root; nape = head.inverted_safe()
            for v in (va, vb): v += (Vector((0, 0, -17)) - fwd * air) * h; v *= 1 - 6.5 * h
            na, nb = a + va * h, b + vb * h
            for _ in range(3):
                na = top + (na - top).normalized() * LA; nb = na + (nb - na).normalized() * LB
                q = nape @ na; q.x = min(q.x, ROOT[0] * HEAD - .02); na = head @ q                          # behind his head
                q = nape @ nb; q.x = min(q.x, ROOT[0] * HEAD - .04); nb = head @ q
                for m in (0, 1):
                    q = back @ (nb if m else na)
                    if q.z < .80 * TORSO: q.x = min(q.x, -.17 * GIRTH - (.02 if m else 0)); q = frame @ q; na, nb = (na, q) if m else (q, nb)       # and behind his back
            va, vb = (na - a) / h, (nb - b) / h; a, b = na, nb
            for v in (va, vb):
                if v.length > 8: v *= 8 / v.length
        prev = i; out[i] = (H[i][0].inverted_safe() @ a, H[i][0].inverted_safe() @ b)
    res = []
    for a, b in out:
        def along(d):                                                       # a frame whose -z runs down the hair
            z = -d.normalized(); y = z.cross(Vector((1, 0, 0))).normalized(); return Matrix((y.cross(z), y, z)).transposed().to_4x4()
        res.append((T(*root) @ along(a - root), T(*a) @ along(b - a)))
    return res
BALL, PATCH = .24, [(1, 1, 1), (-1, 1, 1), (1, -1, 1), (1, 1, -1), (-1, -1, 1), (-1, 1, -1), (1, -1, -1), (-1, -1, -1)]      # radius in body units
def held(J, p, yaw=0):
    """Where the ball sits in a keeper's hands: between the palms, in one of them, or on its way down to the boot."""
    palm = {s: J['elb' + s] @ Vector((.10, 0, -FORE - .13)) for s in 'RL'}; g = p.get('grip', 0); one = palm['R' if g > 0 else 'L']
    lone = one + (J['elb' + ('R' if g > 0 else 'L')].to_3x3() @ Vector((.12, 0, -.06))); at = ((palm['R'] + palm['L']) / 2).lerp(lone, abs(g))
    if not p.get('drop'): return at
    K = joints(PUNTED, yaw); return at.lerp(K['ankR'] @ Vector((.13, 0, .10)) + K['ankR'].to_3x3() @ Vector((.10, 0, .16)), p['drop'])       # falls to where the boot will meet it
import numpy as np
SOLID = []                               # per part: homogeneous vertices, loop vertex indices, loop starts, material slot
for o, joint, only in objs:
    me = o.data; co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co)
    li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li); ls = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_start', ls)
    SOLID.append((np.c_[co.reshape(-1, 3), np.ones(len(co) // 3)], li, ls, PARTS.index(me.materials[0].name), joint, only))
strips = {}
HANGS = any(j == 'hairA' or j == 'hairB' for _, j, _ in objs)
def strip(poses, yaw, prop, step):
    """All frames side by side as one mesh, each with its lowest point on the turf. The topology is built once per frame count."""
    use = [q for q in SOLID if not q[5] or q[5] == prop]; verts = []
    locks = swing(poses, yaw, prop) if HANGS else None
    for i, p in enumerate(poses):
        J = joints(p, yaw)
        if locks: J['hairA'], J['hairB'] = J['head'] @ locks[i][0], J['head'] @ locks[i][1]
        body = np.concatenate([c @ np.array(J[j]).T for c, _, _, _, j, _ in use])
        feet = np.concatenate([np.full(len(c), j[:4] != 'hair') for c, _, _, _, j, _ in use]); body[:, 2] += p.get('air', 0) - body[feet, 2].min()
        verts.append(body @ np.array(T((i - (len(poses) - 1) / 2) * step, 0, 0) @ Rx(p.get('cam', 0) if SET == 'small' else 0)).T)       # cam > 0 = seen from higher up
    key = (len(poses), prop if len(use) > sum(not q[5] for q in SOLID) else None)
    if key not in strips:
        vi, st, mt, v, l = [], [], [], 0, 0
        for _ in poses:
            for c, li, ls, m, _, _ in use: vi.append(li + v); st.append(ls + l); mt.append(np.full(len(ls), m)); v += len(c); l += len(li)
        vi, st, mt = map(np.concatenate, (vi, st, mt)); me = bpy.data.meshes.new('strip')
        me.vertices.add(v); me.loops.add(l); me.polygons.add(len(st))
        me.loops.foreach_set('vertex_index', vi); me.polygons.foreach_set('loop_start', st); me.polygons.foreach_set('loop_total', np.diff(np.r_[st, l]))
        for p in PARTS: me.materials.append(MATS[p])
        me.polygons.foreach_set('material_index', mt); me.polygons.foreach_set('use_smooth', np.ones(len(st), bool)); me.update(calc_edges=True)
        strips[key] = bpy.data.objects.new('strip', me); scene.collection.objects.link(strips[key])
    for k, o in strips.items(): o.hide_render = k != key
    me = strips[key].data; me.vertices.foreach_set('co', np.concatenate(verts)[:, :3].ravel()); me.update()

# ── poses ─────────────────────────────────────────────────────────────────────
S, C = lambda t: math.sin(t * math.tau), lambda t: math.cos(t * math.tau)
def keys(n, ks, ease=False):
    """ks: list of (time 0..1, pose). A smooth curve through the keys that never stops at them or swings past them; n frames including both ends."""
    dflt = dict(spread=3, outR=8, outL=8, elbR=15, elbL=15); ts = [k[0] for k in ks]; out = [{} for _ in range(n)]
    for name in {q for k in ks for q in k[1]}:
        # one leg's own spread falls back to the shared one
        v = [k[1].get(name, k[1].get('spread', 3) if name.startswith('spread') else dflt.get(name, 0)) for k in ks]; m = len(v)
        d = [(v[i + 1] - v[i]) / (ts[i + 1] - ts[i]) for i in range(m - 1)]
        s = [d[0] * .5] + [0 if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) for i in range(1, m - 1)] + [d[-1] * .5]
        for f in range(n):
            t = f / max(1, n - 1); i = min(m - 2, max(k for k in range(m) if ts[k] <= t + 1e-6)); h = ts[i + 1] - ts[i]; u = min(1, max(0, (t - ts[i]) / h))
            out[f][name] = (2 * u ** 3 - 3 * u * u + 1) * v[i] + (u ** 3 - 2 * u * u + u) * h * s[i] + (3 * u * u - 2 * u ** 3) * v[i + 1] + (u ** 3 - u * u) * h * s[i + 1]
    return out
def cyc(n, ks, t0=0):
    """Smooth looping track through (time, value) keys."""
    ks = sorted(ks); m = len(ks); P = lambda i: (ks[i % m][0] + i // m, ks[i % m][1]); out = []
    for i in range(n):
        t = (i / n + t0) % 1; t += t < ks[0][0]; k = max(j for j in range(m) if ks[j][0] <= t); a, b, c, d = P(k - 1), P(k), P(k + 1), P(k + 2)
        h = c[0] - b[0]; u = (t - b[0]) / h; m1, m2 = (c[1] - a[1]) / (c[0] - a[0]) * h, (d[1] - b[1]) / (d[0] - b[0]) * h
        out.append((2 * u ** 3 - 3 * u * u + 1) * b[1] + (u ** 3 - 2 * u * u + u) * m1 + (3 * u * u - 2 * u ** 3) * c[1] + (u ** 3 - u * u) * m2)
    return out
# Nobody runs alike: each head and build combination has its own signature, so squads never move in step.
# arm swing, elbow bend, lean, shoulder twist, arms away from the body, knee lift, hip sway, bounce
STYLES = [(1, 0, 0, 1, 0, 1, 1, 1), (.84, 12, 4, .85, 2, .96, 1.3, .8), (1.12, -4, -2, 1.2, -2, 1.05, .85, 1.2), (.90, 6, -3, .9, 4, 1.03, 1.1, 1.2),
          (1.08, 8, 4, 1.1, 0, .98, .8, .85), (.88, -4, 1, 1.25, 5, 1, 1.25, 1), (1.04, 14, -2, .8, -3, 1.06, .9, 1.1), (.94, 4, 5, 1.15, 3, .95, 1.15, .85)]
STY = STYLES[(HAIR * 3 + BUILD * 5) % 8] if COACH < 0 else STYLES[0]
def gait(hip, knee, arm, elb, lean, air=0, n=12 if FINE else 16, sway=7, twist=9, roll=0, head=None, out=8, pump=16, nod=2):
    """Right leg follows the keys, left leg runs half a cycle later. Time 0 = right foot lands."""
    sa, se, sl, st, so, sk, ss, sb = STY; arm *= sa; elb += se; lean += sl; twist *= st; out = max(3, out + so); sway *= ss; air *= sb
    H, K = [cyc(n, [(t, v * sk if v > 30 else v) for t, v in hip], o) for o in (0, .5)], [cyc(n, knee, o) for o in (0, .5)]; f = []
    for i in range(n):
        t = i / n; c, a = C(t), C(t - .04); dip = C(2 * (t - .10))           # c: +1 right leg forward; arms trail the legs a touch; dip: +1 as weight lands
        swing = lambda s: -s * arm * a - arm * .15 + arm * .10 * C(2 * t)      # quick drive back, slower return
        f.append(dict(hipR=H[0][i], hipL=H[1][i], kneeR=K[0][i], kneeL=K[1][i], armR=swing(1), armL=swing(-1), elbR=elb - pump * a, elbL=elb + pump * a, outR=out + 3 * a, outL=out - 3 * a,
                      lean=lean + nod * dip, head=(-lean * .7 if head is None else head) - nod * 1.4 * dip, sway=-sway * c, twist=twist * a, roll=(roll or 2.5) * S(t), air=air * max(0, -C(2 * (t - .19))) ** .7 if air else 0))
    return f
JOG = ([(0, 30), (.14, 14), (.34, -22), (.46, -16), (.62, 24), (.78, 50), (.90, 43)], [(0, 22), (.13, 42), (.33, 14), (.47, 74), (.61, 104), (.78, 82), (.90, 40)])   # knee gives as he lands, heel folds up, knee drives through
CLOSE = ([(0, 44), (.16, 28), (.38, -6), (.50, 2), (.68, 40), (.84, 56)], [(0, 50), (.16, 62), (.38, 36), (.52, 74), (.68, 92), (.84, 70)])                                # closing a man down: hips low, quick short steps
SPRINT = ([(0, 30), (.12, 10), (.30, -34), (.42, -24), (.60, 44), (.78, 82), (.92, 50)], [(0, 24), (.10, 40), (.28, 8), (.44, 104), (.60, 132), (.78, 92), (.92, 24)])   # tall, floating, heel to backside
BURST = ([(0, 46), (.14, 26), (.42, -40), (.54, -28), (.70, 34), (.88, 84)], [(0, 70), (.14, 60), (.42, 10), (.54, 52), (.70, 92), (.88, 104)])                             # low drive: feet land under the hips and push
WALK = ([(0, 24), (.25, 6), (.50, -16), (.62, -8), (.80, 24)], [(0, 4), (.14, 16), (.38, 5), (.52, 26), (.68, 56), (.86, 14)])
def stroll(n):
    """An unhurried, upright walk: heel lands first, the foot rolls through, arms hang close and swing from the shoulder."""
    H, K, F = [[cyc(n, k, o) for o in (0, .5)] for k in (
        [(0, 23), (.12, 17), (.30, 3), (.48, -14), (.60, -9), (.76, 16), (.90, 25)], [(0, 3), (.12, 14), (.30, 5), (.48, 12), (.62, 44), (.74, 52), (.90, 12)],
        [(0, 4), (.10, 5), (.30, 0), (.46, -14), (.60, 20), (.76, 16), (.92, 4)])]
    sw = STY[0]; out = []
    for i in range(n):
        t = i / n; c, a = C(t), C(t - .05); arm = lambda s: 2 - s * 19 * sw * a
        out.append(dict(hipR=H[0][i], hipL=H[1][i], kneeR=K[0][i], kneeL=K[1][i], ankR=F[0][i], ankL=F[1][i], armR=arm(1), armL=arm(-1), elbR=20 - 9 * a, elbL=20 + 9 * a, outR=5 + STY[4] * .2, outL=5 + STY[4] * .2,
                        lean=1 + STY[2] * .25 + C(2 * (t - .1)), head=-1, sway=-4 * STY[6] * c, twist=5 * STY[3] * a, roll=1.6 * S(t), spread=2))
    return out
def far(poses):
    """The same move off the other foot."""
    swap = lambda k: k[:-1] + {'R': 'L', 'L': 'R'}[k[-1]] if k[-1] in 'RL' else k
    return [{swap(k): -v if k in ('twist', 'roll', 'sway') else v for k, v in p.items()} for p in poses]
READY = dict(hipR=38, kneeR=62, hipL=38, kneeL=62, lean=24, head=-16, armR=35, armL=35, outR=48, outL=48, elbR=35, elbL=35, spread=16)
HOLD = dict(armR=48, armL=48, elbR=62, elbL=62, outR=-14, outL=-14, hipR=6, hipL=-8, kneeR=8, kneeL=10, lean=5)
UP = dict(armR=172, armL=172, outR=-34, outL=-34, elbR=4, elbL=4)
STRETCH = dict(pitch=84, armR=172, armL=172, outR=6, outL=6, elbR=0, elbL=0, hipR=-14, kneeR=18, hipL=12, kneeL=50, head=-22)
A = {
 'idle': [dict(lean=3 + 1.2 * S(i / 8), roll=2.2 * S(i / 8), armR=5 + 2 * S(i / 8), armL=2 - 2 * S(i / 8), elbR=26, elbL=30, hipR=15, hipL=-9, kneeR=14 + 3 * S(i / 8), kneeL=7 - 2 * S(i / 8), outR=15, outL=15, head=-2, spread=7) for i in range(8)],
 'run': gait(*JOG, 40, 94, 13, .11, sway=9, twist=11, head=-7, pump=12),
 'close': gait(*CLOSE, 24, 74, 23, 0, sway=6, twist=7, head=-16, out=28, pump=10),
 'sprint': gait(*SPRINT, 66, 96, 15, .17, sway=12, twist=15, head=-6),
 'burst': gait(*BURST, 74, 92, 33, .02, sway=15, twist=20, head=-24, out=14, pump=26, nod=4),        # first steps of a sprint
 'drive': gait([(t, v * .92) for t, v in SPRINT[0]], SPRINT[1], 50, 70, 22, .08, sway=10, twist=12, head=5, out=24),   # sprint with the ball at the feet
 'brake': keys(8, [(0, dict(hipR=40, kneeR=30, hipL=-10, kneeL=60, lean=10, armR=-30, armL=40, outR=20, outL=20, elbR=70, elbL=70)),
                   (.4, dict(hipR=56, kneeR=14, hipL=20, kneeL=84, lean=-14, armR=8, armL=12, outR=52, outL=56, elbR=58, elbL=58, head=14, ankR=-16, spread=9)),
                   (1, dict(hipR=48, kneeR=46, hipL=34, kneeL=84, lean=2, armR=14, armL=16, outR=46, outL=50, elbR=62, elbL=62, head=4, spread=12))]),   # heel dug in, weight back
 'dribble': gait([(t, v * .86 + 4) for t, v in JOG[0]], JOG[1], 24, 58, 15, .04, head=6, out=26),      # head down, arms out for balance
 'walk': stroll(16 if FINE else 12),
 'jockey': [dict(hipR=34 + 10 * S(i / 6), kneeR=52 + 12 * S(i / 6), hipL=26 - 10 * S(i / 6), kneeL=54 - 12 * S(i / 6), lean=20, head=-14, armR=14, armL=14, outR=40, outL=40, elbR=48, elbL=48, spread=14) for i in range(6)],
 # Moves on the ball, read off the stick in index.html. The ball follows MOVES.path there; keep the feet in step with it.
 'stepover': keys(14, [(0, dict(hipR=22, kneeR=46, hipL=8, kneeL=34, lean=14, head=-2, armR=-10, armL=20, outR=32, outL=36, elbR=50, elbL=50, spreadR=4, spreadL=6)),
                       (.22, dict(hipR=64, kneeR=66, hipL=6, kneeL=36, lean=16, head=0, armR=-26, armL=30, outR=46, outL=54, elbR=44, elbL=44, spreadR=-16, spreadL=8, twist=10, roll=5)),
                       (.44, dict(hipR=70, kneeR=34, hipL=4, kneeL=38, lean=12, head=0, armR=-14, armL=16, outR=62, outL=60, elbR=36, elbL=36, spreadR=12, spreadL=10, twist=-6)),
                       (.62, dict(hipR=30, kneeR=44, hipL=-4, kneeL=26, lean=18, head=-4, armR=10, armL=-8, outR=58, outL=44, elbR=44, elbL=50, spreadR=36, spreadL=8, twist=-22, roll=-15)),
                       (.80, dict(hipR=8, kneeR=40, hipL=24, kneeL=62, lean=22, head=-6, armR=26, armL=-26, outR=40, outL=34, elbR=66, elbL=66, spreadR=26, spreadL=4, twist=-6, roll=2)),
                       (1, dict(hipR=-30, kneeR=16, hipL=62, kneeL=84, lean=32, head=-18, armR=52, armL=-54, outR=18, outL=18, elbR=80, elbL=80, spreadR=8, spreadL=3, twist=-14))], True),
 'feint': keys(13, [(0, dict(hipR=26, kneeR=40, hipL=2, kneeL=36, lean=14, armR=-14, armL=20, outR=28, outL=30, elbR=56, elbL=56, spreadR=4, spreadL=4)),
                   (.36, dict(hipR=40, kneeR=74, hipL=-6, kneeL=30, lean=24, head=-6, armR=18, armL=-10, outR=30, outL=70, elbR=60, elbL=36, spreadR=34, spreadL=4, twist=-26, roll=-19)),
                   (.64, dict(hipR=6, kneeR=34, hipL=34, kneeL=64, lean=24, head=-6, armR=-16, armL=22, outR=64, outL=32, elbR=40, elbL=60, spreadR=22, spreadL=22, twist=20, roll=13)),
                   (1, dict(hipR=-32, kneeR=14, hipL=66, kneeL=88, lean=34, head=-20, armR=56, armL=-56, outR=16, outL=16, elbR=82, elbL=82, spreadR=6, spreadL=6, twist=-14))], True),
 'roll': keys(11, [(0, dict(hipR=46, kneeR=58, ankR=6, hipL=2, kneeL=26, lean=8, head=6, armR=-14, armL=16, outR=46, outL=50, elbR=40, elbL=40, spreadR=24, spreadL=6, roll=-4)),
                  (.5, dict(hipR=54, kneeR=64, ankR=4, hipL=2, kneeL=32, lean=8, head=8, armR=-4, armL=8, outR=58, outL=60, elbR=34, elbL=34, spreadR=4, spreadL=10, twist=6)),
                  (.8, dict(hipR=46, kneeR=54, ankR=6, hipL=0, kneeL=26, lean=10, head=6, armR=6, armL=0, outR=54, outL=46, elbR=40, elbL=44, spreadR=-20, spreadL=14, twist=14, roll=6)),
                  (1, dict(hipR=22, kneeR=36, ankR=4, hipL=10, kneeL=42, lean=12, head=2, armR=10, armL=-8, outR=38, outL=34, elbR=52, elbL=52, spreadR=-14, spreadL=12, twist=8, roll=3))], True),
 'dragback': keys(15, [(0, dict(hipR=62, kneeR=40, ankR=-6, hipL=-4, kneeL=26, lean=-4, head=12, armR=-20, armL=26, outR=40, outL=44, elbR=44, elbL=44, spreadR=3, spreadL=5)),
                       (.26, dict(hipR=42, kneeR=66, ankR=10, hipL=0, kneeL=36, lean=10, head=10, armR=-4, armL=10, outR=54, outL=56, elbR=40, elbL=40, spreadR=3, spreadL=7)),
                       (.46, dict(hipR=6, kneeR=70, hipL=6, kneeL=44, lean=16, head=0, armR=16, armL=0, outR=54, outL=52, elbR=46, elbL=46, spreadR=6, spreadL=8, turn=.30, twist=10)),
                       (.68, dict(hipR=-4, kneeR=50, hipL=24, kneeL=58, lean=20, head=-6, armR=24, armL=-12, outR=40, outL=40, elbR=56, elbL=56, spreadR=12, spreadL=6, turn=.74, twist=8, roll=6)),
                       (1, dict(hipR=-28, kneeR=18, hipL=58, kneeL=84, lean=30, head=-18, armR=50, armL=-50, outR=18, outL=18, elbR=78, elbL=78, spreadR=5, spreadL=4, turn=1))], True),
 'kick': keys(10 if FINE else 18, [(0, dict(hipR=-10, kneeR=40, hipL=22, kneeL=20, lean=8, armL=20, armR=-15, outL=25, outR=20, twist=-6, sway=4)),
                   (.20, dict(hipR=-46, kneeR=106, hipL=20, kneeL=28, lean=2, armL=70, armR=-46, outL=68, outR=38, twist=-28, sway=14)),
                   (.32, dict(hipR=2, kneeR=92, hipL=6, kneeL=28, lean=4, armL=24, armR=-8, outL=76, outR=42, twist=-6, sway=0)),
                   (.42, dict(hipR=34, kneeR=16, hipL=-2, kneeL=22, lean=0, armL=-8, armR=22, outL=70, outR=46, twist=10, sway=-10, ankR=34)),
                   (.56, dict(hipR=98, kneeR=6, hipL=-12, kneeL=6, lean=-12, armL=-48, armR=66, outL=54, outR=36, twist=30, sway=-18, air=.09, ankR=26, ankL=28)),
                   (.72, dict(hipR=80, kneeR=26, hipL=-20, kneeL=16, lean=0, armL=-34, armR=46, outL=42, outR=30, twist=20, sway=-10, air=.06)),
                   (.88, dict(hipR=24, kneeR=30, hipL=-26, kneeL=44, lean=14, armL=-4, armR=8, outL=34, outR=28, elbR=44, elbL=44, twist=6)),
                   (1, dict(hipR=2, kneeR=26, hipL=26, kneeL=70, lean=15, armL=-22, armR=22, outL=20, outR=18, elbR=60, elbL=60))]),
 # Passes: the ball leaves on the frame half way through (ACTS in game.config.js holds the matching times).
 'pass': keys(12, [(0, dict(hipR=-14, kneeR=46, hipL=34, kneeL=18, lean=10, armL=-10, armR=20, outL=26, outR=22, elbR=40, elbL=40)),
                   (.24, dict(hipR=-36, kneeR=64, openR=22, hipL=12, kneeL=30, lean=9, armL=44, armR=-36, outL=50, outR=30, elbR=34, elbL=26, twist=-18, sway=8, head=10)),
                   (.52, dict(hipR=14, kneeR=24, openR=66, ankR=-6, hipL=2, kneeL=30, lean=13, armL=4, armR=4, outL=58, outR=38, elbR=30, elbL=26, twist=2, head=14)),
                   (.72, dict(hipR=46, kneeR=12, openR=58, ankR=-6, hipL=-8, kneeL=16, lean=5, armL=-26, armR=36, outL=44, outR=30, elbR=30, elbL=34, twist=16, sway=-8, head=2)),
                   (1, dict(hipR=18, kneeR=18, openR=10, hipL=-8, kneeL=16, lean=8, armL=-8, armR=14, elbR=34, elbL=34, outR=16, outL=18))], True),
 'longpass': keys(14, [(0, dict(hipR=-22, kneeR=50, hipL=44, kneeL=20, lean=8, armL=-20, armR=30, outL=30, outR=24, elbR=40, elbL=40)),
                       (.26, dict(hipR=-50, kneeR=100, openR=16, hipL=26, kneeL=24, lean=-4, armL=78, armR=-46, outL=66, outR=40, elbL=10, twist=-32, sway=16, roll=-8, head=8)),
                       (.42, dict(hipR=-4, kneeR=84, openR=26, hipL=10, kneeL=30, lean=-8, armL=44, armR=-20, outL=82, outR=46, elbL=8, twist=-10, roll=-12, head=14)),
                       (.52, dict(hipR=34, kneeR=20, openR=30, ankR=30, hipL=0, kneeL=24, lean=-14, armL=4, armR=14, outL=84, outR=48, elbL=10, twist=8, roll=-13, head=18)),
                       (.68, dict(hipR=98, kneeR=8, openR=14, ankR=30, hipL=-12, kneeL=6, lean=-18, armL=-34, armR=62, outL=66, outR=40, twist=30, sway=-18, roll=-8, air=.05, ankL=24, head=8)),
                       (.84, dict(hipR=74, kneeR=34, hipL=-12, kneeL=10, lean=-6, armL=-28, armR=44, outL=44, outR=28, twist=18, sway=-8)),
                       (1, dict(hipR=30, kneeR=24, hipL=-14, kneeL=18, lean=8, armL=-10, armR=18, outL=20, outR=16, twist=4))]),
 'bouncepass': keys(11, [(0, dict(hipR=-8, kneeR=50, hipL=30, kneeL=22, lean=12, armL=0, armR=10, outL=30, outR=26, elbR=44, elbL=44)),
                        (.28, dict(hipR=66, kneeR=104, hipL=8, kneeL=34, lean=4, armL=34, armR=-26, outL=62, outR=48, elbL=30, elbR=36, twist=-14, head=14)),
                        (.52, dict(hipR=34, kneeR=14, ankR=-22, hipL=0, kneeL=40, lean=26, armL=6, armR=6, outL=70, outR=58, elbL=24, elbR=24, twist=6, head=4)),
                        (.70, dict(hipR=22, kneeR=46, ankR=-14, hipL=-4, kneeL=34, lean=24, armL=-10, armR=18, outL=54, outR=46, twist=10)),
                        (1, dict(hipR=12, kneeR=20, hipL=-6, kneeL=18, lean=10, outL=20, outR=18, elbR=34, elbL=34))]),
 # Passes for tight spaces, headers and first-time finishes.
 # The feint chop, drawn from slow footage: standing foot down by the ball, the kicking leg swings wide round the outside of it as if to
 # shoot, a small hop, and that foot lands outside the ball and chops it across (.44, MOVES.chop.cut). His chest still faces the way he
 # was going as the ball leaves; then he leans after it, pushes off the chopping foot and turns.
 'chop': keys(22, [(0, dict(hipR=-20, kneeR=60, hipL=28, kneeL=22, lean=11, armL=-22, armR=18, outL=20, outR=18, elbR=80, elbL=70, head=2)),
                   (.13, dict(hipR=-6, kneeR=62, spreadR=16, openR=8, hipL=10, kneeL=28, spreadL=4, lean=6, armL=8, armR=-10, outL=44, outR=34, elbR=48, elbL=40, twist=-10, roll=-4, head=10)),
                   (.27, dict(hipR=54, kneeR=12, spreadR=32, openR=22, hipL=0, kneeL=24, spreadL=6, lean=0, armL=14, armR=-6, outL=74, outR=52, elbR=34, elbL=26, twist=-12, roll=-9, head=14)),
                   (.36, dict(hipR=52, kneeR=16, spreadR=25, openR=34, hipL=4, kneeL=46, spreadL=12, lean=4, armL=10, armR=2, outL=70, outR=58, elbR=34, elbL=28, twist=-6, roll=-6, head=14, air=.10)),
                   (.44, dict(hipR=37, kneeR=24, spreadR=10, openR=44, hipL=2, kneeL=48, spreadL=16, lean=10, armL=4, armR=6, outL=58, outR=58, elbR=40, elbL=36, twist=0, roll=-4, head=12)),
                   (.54, dict(hipR=20, kneeR=42, spreadR=2, openR=26, hipL=10, kneeL=46, spreadL=14, lean=17, armL=-4, armR=12, outL=42, outR=48, elbR=52, elbL=52, twist=8, roll=-10, head=4)),
                   (.68, dict(hipR=2, kneeR=36, spreadR=14, openR=8, hipL=30, kneeL=56, spreadL=12, lean=24, armL=-18, armR=26, outL=28, outR=30, elbR=72, elbL=72, twist=10, roll=-13, head=-8)),
                   (.84, dict(hipR=-26, kneeR=16, spreadR=8, hipL=46, kneeL=64, spreadL=5, lean=26, armL=-42, armR=38, outL=18, outR=18, elbR=92, elbL=84, twist=2, roll=-6, head=-14)),
                   (1, dict(hipR=-18, kneeR=62, hipL=38, kneeL=34, lean=20, armL=-32, armR=26, outL=14, outR=14, elbR=98, elbL=84, twist=-6, head=-11))]),
 # More ways to hit it. Every one meets the ball at .42.
 'curl': keys(18, [(0, dict(hipR=-18, kneeR=48, hipL=40, kneeL=16, lean=8, armL=-6, armR=16, outL=34, outR=26, elbR=36, elbL=36)),
                   (.20, dict(hipR=-46, kneeR=92, openR=30, spreadR=18, hipL=22, kneeL=24, lean=-2, armL=70, armR=-40, outL=88, outR=44, elbL=8, elbR=26, twist=-32, sway=14, roll=-8, head=8)),
                   (.42, dict(hipR=38, kneeR=4, openR=52, ankR=2, spreadR=2, hipL=4, kneeL=40, lean=-10, armL=14, armR=10, outL=94, outR=52, elbL=8, elbR=24, twist=6, roll=-17, head=16)),
                   (.58, dict(hipR=86, kneeR=10, openR=30, spreadR=-18, hipL=-10, kneeL=10, lean=-12, armL=-34, armR=58, outL=82, outR=46, elbL=14, elbR=22, twist=42, sway=-14, roll=-10, head=8, ankL=24, air=.05)),
                   (.74, dict(hipR=64, kneeR=34, spreadR=-26, hipL=-14, kneeL=16, lean=-2, armL=-32, armR=46, outL=58, outR=38, twist=36, roll=-2)),
                   (.88, dict(hipR=24, kneeR=30, hipL=-26, kneeL=44, lean=14, armL=-4, armR=8, outL=34, outR=28, elbR=44, elbL=44, twist=6)),
                   (1, dict(hipR=2, kneeR=26, hipL=26, kneeL=70, lean=15, armL=-22, armR=22, outL=20, outR=18, elbR=60, elbL=60))]),
 'blast': keys(20, [(0, dict(hipR=-20, kneeR=60, hipL=48, kneeL=18, lean=14, armL=-14, armR=26, outL=30, outR=24, elbR=44, elbL=44)),
                    (.20, dict(hipR=-60, kneeR=116, hipL=30, kneeL=22, lean=6, armL=98, armR=-56, outL=70, outR=40, elbL=6, elbR=30, twist=-38, sway=18, head=6)),
                    (.42, dict(hipR=26, kneeR=14, ankR=34, hipL=0, kneeL=24, lean=14, armL=4, armR=14, outL=80, outR=48, elbL=10, elbR=30, twist=10, sway=-6, head=14)),
                    (.58, dict(hipR=104, kneeR=4, ankR=30, hipL=-26, kneeL=26, lean=0, armL=-48, armR=70, outL=60, outR=40, twist=36, sway=-20, air=.24, ankL=28, head=4)),
                    (.74, dict(hipR=62, kneeR=24, hipL=-42, kneeL=74, lean=20, armL=-30, armR=44, outL=50, outR=40, twist=22, sway=-8, air=.16, head=-4)),
                    (.88, dict(hipR=22, kneeR=44, hipL=-10, kneeL=96, lean=30, armL=16, armR=-6, outL=36, outR=34, elbR=54, elbL=54, head=-10)),
                    (1, dict(hipR=-14, kneeR=20, hipL=46, kneeL=80, lean=20, armL=-24, armR=28, outL=20, outR=20, elbR=66, elbL=66, head=-8))]),
 'trivela': keys(18, [(0, dict(hipR=-14, kneeR=52, hipL=40, kneeL=20, lean=14, armL=-8, armR=16, outL=30, outR=26, elbR=44, elbL=44)),
                      (.20, dict(hipR=-42, kneeR=98, openR=-18, spreadR=-10, hipL=22, kneeL=28, lean=10, armL=58, armR=-40, outL=76, outR=44, elbL=12, elbR=28, twist=-20, sway=8, head=8)),
                      (.42, dict(hipR=30, kneeR=20, openR=-42, ankR=28, spreadR=-10, hipL=0, kneeL=30, lean=8, armL=24, armR=4, outL=90, outR=56, elbL=8, elbR=20, twist=0, roll=8, head=14)),
                      (.60, dict(hipR=66, kneeR=22, openR=-40, ankR=22, spreadR=38, hipL=-8, kneeL=18, lean=-2, armL=18, armR=20, outL=80, outR=74, elbL=14, elbR=16, twist=-20, roll=14, head=4, air=.03)),
                      (.75, dict(hipR=52, kneeR=44, spreadR=34, hipL=-12, kneeL=20, lean=4, armL=6, armR=20, outL=60, outR=60, twist=-16, roll=8)),
                      (.88, dict(hipR=24, kneeR=30, hipL=-26, kneeL=44, lean=14, armL=-4, armR=8, outL=34, outR=28, elbR=44, elbL=44, twist=6)),
                   (1, dict(hipR=2, kneeR=26, hipL=26, kneeL=70, lean=15, armL=-22, armR=22, outL=20, outR=18, elbR=60, elbL=60))]),
 'poke': keys(14, [(0, dict(hipR=-14, kneeR=44, hipL=34, kneeL=30, lean=20, armL=0, armR=10, outL=34, outR=30, elbR=50, elbL=50)),
                   (.20, dict(hipR=-16, kneeR=66, hipL=20, kneeL=36, lean=20, armL=26, armR=-18, outL=56, outR=40, elbR=40, elbL=36, twist=-12, head=4)),
                   (.42, dict(hipR=50, kneeR=12, ankR=-4, hipL=-6, kneeL=36, lean=20, armL=-6, armR=16, outL=66, outR=52, elbR=34, elbL=30, twist=10, head=0)),
                   (.60, dict(hipR=60, kneeR=12, ankR=0, hipL=-16, kneeL=32, lean=16, armL=-20, armR=26, outL=56, outR=46, twist=16)),
                   (1, dict(hipR=10, kneeR=24, hipL=10, kneeL=60, lean=20, armL=-14, armR=16, outR=22, outL=24, elbR=60, elbL=60))]),
 # No spin: a stiff punch through the middle of it. The leg stops dead and he hops back off it.
 'knuckle': keys(17, [(0, dict(hipR=-16, kneeR=46, hipL=34, kneeL=24, lean=14, armL=10, armR=6, outL=46, outR=36, elbR=30, elbL=30)),
                   (.20, dict(hipR=-42, kneeR=82, hipL=22, kneeL=26, lean=10, armL=58, armR=-36, outL=84, outR=52, elbL=12, elbR=24, twist=-22, sway=10, head=8)),
                   (.42, dict(hipR=28, kneeR=18, ankR=8, hipL=0, kneeL=32, lean=18, armL=14, armR=8, outL=90, outR=62, elbL=12, elbR=20, twist=4, head=16)),
                   (.52, dict(hipR=42, kneeR=20, ankR=6, hipL=-4, kneeL=30, lean=20, armL=4, armR=10, outL=88, outR=66, elbL=16, elbR=20, twist=8, head=10)),
                   (.68, dict(hipR=36, kneeR=40, hipL=2, kneeL=18, lean=8, armL=8, armR=6, outL=74, outR=62, elbL=24, elbR=28, air=.09, ankL=22, head=2)),
                   (.84, dict(hipR=10, kneeR=58, hipL=18, kneeL=46, lean=14, armL=6, armR=2, outL=48, outR=44, elbL=40, elbR=40, head=-4)),
                   (1, dict(hipR=-6, kneeR=34, hipL=22, kneeL=36, lean=12, armL=-10, armR=12, outL=26, outR=24, elbR=52, elbL=52, head=-6))]),
 # Topspin: the foot brushes up the back of the ball, the knee whips up to his chest and he comes off the floor
 'dip': keys(19, [(0, dict(hipR=-16, kneeR=52, hipL=40, kneeL=18, lean=8, armL=-4, armR=18, outL=34, outR=26, elbR=38, elbL=38)),
                   (.20, dict(hipR=-52, kneeR=112, hipL=24, kneeL=24, lean=0, armL=84, armR=-46, outL=78, outR=42, elbL=8, elbR=26, twist=-32, sway=14, head=8)),
                   (.42, dict(hipR=26, kneeR=16, ankR=32, hipL=2, kneeL=36, lean=2, armL=16, armR=10, outL=88, outR=50, elbL=10, elbR=26, twist=2, sway=-4, head=14)),
                   (.52, dict(hipR=80, kneeR=44, ankR=20, hipL=-8, kneeL=10, lean=-12, armL=-20, armR=46, outL=78, outR=46, elbL=18, elbR=30, twist=20, sway=-12, air=.06, ankL=26, head=8)),
                   (.64, dict(hipR=112, kneeR=92, hipL=-12, kneeL=8, lean=-10, armL=-40, armR=64, outL=62, outR=42, elbL=30, elbR=40, twist=30, sway=-14, air=.17, ankL=30, head=4)),
                   (.78, dict(hipR=78, kneeR=92, hipL=-18, kneeL=26, lean=4, armL=-26, armR=40, outL=46, outR=34, elbL=40, elbR=44, twist=18, air=.06)),
                   (.88, dict(hipR=24, kneeR=30, hipL=-26, kneeL=44, lean=14, armL=-4, armR=8, outL=34, outR=28, elbR=44, elbL=44, twist=6)),
                   (1, dict(hipR=2, kneeR=26, hipL=26, kneeL=70, lean=15, armL=-22, armR=22, outL=20, outR=18, elbR=60, elbL=60))]),
 # Into the turf: chest right over the ball, leg stays low and long, and he falls forward after it
 'skim': keys(18, [(0, dict(hipR=-18, kneeR=54, hipL=44, kneeL=26, lean=20, armL=-10, armR=20, outL=34, outR=28, elbR=42, elbL=42)),
                   (.20, dict(hipR=-44, kneeR=112, hipL=28, kneeL=38, lean=20, armL=78, armR=-44, outL=76, outR=46, elbL=10, elbR=28, twist=-28, sway=12, head=6)),
                   (.42, dict(hipR=26, kneeR=20, ankR=36, hipL=4, kneeL=46, lean=32, armL=6, armR=10, outL=88, outR=58, elbL=10, elbR=26, twist=6, head=2)),
                   (.58, dict(hipR=72, kneeR=4, ankR=30, hipL=-24, kneeL=36, lean=30, armL=-34, armR=54, outL=70, outR=50, twist=28, sway=-12, head=-8)),
                   (.74, dict(hipR=50, kneeR=26, hipL=-36, kneeL=58, lean=36, armL=-20, armR=34, outL=58, outR=48, elbL=30, elbR=30, twist=16, head=-14)),
                   (.88, dict(hipR=30, kneeR=52, hipL=-24, kneeL=84, lean=34, armL=14, armR=-8, outL=40, outR=38, elbR=50, elbL=50, head=-16)),
                   (1, dict(hipR=-4, kneeR=28, hipL=40, kneeL=78, lean=24, armL=-26, armR=26, outL=22, outR=22, elbR=62, elbL=62, head=-10))]),
 # Ways into a shot. Each ends with the kicking leg right back, where every strike picks it up (SHOTS in game.config.js).
 # stride: running on to it, the last step is long. skip: from a standstill, up on his toes and in. loop: round the side of it. snap: no backlift.
 'stride': keys(9, [(0, dict(hipR=40, kneeR=62, hipL=-22, kneeL=44, lean=16, armR=-26, armL=30, outR=18, outL=18, elbR=78, elbL=78)),
                    (.38, dict(hipR=-22, kneeR=20, hipL=66, kneeL=58, lean=10, armR=40, armL=-34, outR=32, outL=36, elbR=50, elbL=50, air=.10)),
                    (.72, dict(hipR=-52, kneeR=66, hipL=50, kneeL=8, lean=-4, armR=-14, armL=52, outR=42, outL=64, elbR=30, elbL=16, twist=-24, sway=14, air=.05)),
                    (1, dict(hipR=-54, kneeR=106, hipL=26, kneeL=26, lean=2, armR=-48, armL=82, outR=42, outL=76, elbR=28, elbL=8, twist=-32, sway=16, head=6))]),
 'skip': keys(10, [(0, dict(hipR=16, kneeR=36, hipL=8, kneeL=34, lean=14, armR=4, armL=4, outR=30, outL=30, elbR=44, elbL=44, spread=8, head=6)),
                   (.22, dict(hipR=26, kneeR=64, hipL=2, kneeL=22, lean=10, armR=-8, armL=14, outR=44, outL=46, elbR=40, elbL=40, spread=8, ankL=18, head=8)),
                   (.46, dict(hipR=-10, kneeR=24, hipL=40, kneeL=62, lean=8, armR=16, armL=0, outR=56, outL=62, elbR=30, elbL=30, spread=6, air=.08, head=8)),
                   (.72, dict(hipR=-36, kneeR=60, hipL=36, kneeL=14, lean=2, armR=-20, armL=46, outR=54, outL=80, elbR=24, elbL=16, twist=-18, sway=10, head=8)),
                   (1, dict(hipR=-48, kneeR=100, hipL=22, kneeL=26, lean=4, armR=-42, armL=74, outR=48, outL=84, elbR=26, elbL=10, twist=-28, sway=14, head=8))]),
 'loop': keys(9, [(0, dict(hipR=38, kneeR=58, hipL=-20, kneeL=46, lean=14, armR=-22, armL=26, outR=26, outL=24, elbR=66, elbL=66, roll=6)),
                  (.38, dict(hipR=-18, kneeR=26, spreadR=10, hipL=54, kneeL=54, spreadL=12, lean=8, armR=30, armL=-14, outR=44, outL=54, elbR=36, elbL=36, roll=-6, air=.05)),
                  (.72, dict(hipR=-42, kneeR=62, spreadR=20, openR=16, hipL=42, kneeL=10, spreadL=8, lean=-6, armR=-16, armL=44, outR=50, outL=84, elbR=26, elbL=12, twist=-24, sway=10, roll=-14)),
                  (1, dict(hipR=-48, kneeR=94, spreadR=22, openR=28, hipL=22, kneeL=24, lean=-4, armR=-42, armL=70, outR=46, outL=92, elbR=26, elbL=8, twist=-34, sway=14, roll=-13, head=8))]),
 'snap': keys(5, [(0, dict(hipR=12, kneeR=34, hipL=14, kneeL=40, lean=16, armR=4, armL=10, outR=34, outL=40, elbR=46, elbL=46, head=4)),
                  (.5, dict(hipR=-14, kneeR=64, hipL=16, kneeL=36, lean=15, armR=-14, armL=30, outR=42, outL=60, elbR=40, elbL=30, twist=-10, head=6)),
                  (1, dict(hipR=-18, kneeR=100, hipL=10, kneeL=32, lean=12, armR=-22, armL=38, outR=46, outL=72, elbR=34, elbL=22, twist=-16, head=8))]),
 # Riding a tackle, being caught by one, and being sent the wrong way
 'hurdle': keys(14, [(0, dict(hipR=12, kneeR=30, hipL=-18, kneeL=46, lean=16, armR=-20, armL=24, outR=26, outL=26, elbR=60, elbL=60)),
                     (.16, dict(hipR=34, kneeR=74, hipL=8, kneeL=52, lean=22, armR=-40, armL=-26, outR=34, outL=38, elbR=40, elbL=40, head=-4)),
                     (.40, dict(hipR=98, kneeR=70, hipL=-22, kneeL=70, lean=14, armR=30, armL=44, outR=76, outL=84, elbR=26, elbL=24, air=.72, head=6)),
                     (.60, dict(hipR=84, kneeR=24, hipL=30, kneeL=122, spreadL=16, lean=18, armR=10, armL=20, outR=92, outL=94, elbR=16, elbL=16, air=.80, head=8)),
                     (.80, dict(hipR=34, kneeR=22, hipL=74, kneeL=104, lean=24, armR=-10, armL=2, outR=66, outL=64, elbR=34, elbL=34, air=.22, head=0)),
                     (1, dict(hipR=-14, kneeR=34, hipL=52, kneeL=62, lean=26, armR=26, armL=-28, outR=26, outL=26, elbR=66, elbL=66, head=-10))]),
 'trip': keys(15, [(0, dict(hipR=-14, kneeR=46, hipL=32, kneeL=30, lean=16, armR=24, armL=-20, outR=22, outL=24, elbR=60, elbL=60)),
                   (.15, dict(pitch=10, hipR=-34, kneeR=104, hipL=12, kneeL=44, lean=30, armR=50, armL=46, outR=48, outL=54, elbR=40, elbL=36, head=-14)),
                   (.36, dict(pitch=40, hipR=-20, kneeR=80, hipL=34, kneeL=70, lean=26, armR=96, armL=112, outR=40, outL=44, elbR=24, elbL=20, air=.16, head=-26, roll=8)),
                   (.56, dict(pitch=74, hipR=-8, kneeR=54, hipL=6, kneeL=66, lean=12, armR=130, armL=146, outR=26, outL=30, elbR=36, elbL=26, air=.14, head=-24, roll=10)),
                   (.70, dict(pitch=88, hipR=-22, kneeR=62, hipL=-10, kneeL=40, lean=-4, armR=140, armL=156, outR=30, outL=34, elbR=60, elbL=40, head=-14)),
                   (.84, dict(pitch=86, hipR=-6, kneeR=30, hipL=0, kneeL=16, lean=2, armR=130, armL=146, outR=34, outL=36, elbR=76, elbL=60, air=.03, head=-4)),
                   (1, dict(pitch=88, hipR=4, kneeR=12, hipL=-2, kneeL=20, lean=2, armR=120, armL=130, outR=36, outL=38, elbR=90, elbL=80, head=4))]),
 'rise': keys(15, [(0, dict(pitch=88, hipR=4, kneeR=12, hipL=-2, kneeL=20, lean=2, armR=120, armL=130, outR=36, outL=38, elbR=90, elbL=80, head=4)),
                   (.24, dict(pitch=70, hipR=10, kneeR=30, hipL=34, kneeL=80, lean=-6, armR=84, armL=88, outR=22, outL=22, elbR=22, elbL=20, head=-22)),
                   (.48, dict(pitch=38, hipR=6, kneeR=74, hipL=92, kneeL=112, lean=20, armR=62, armL=54, outR=18, outL=22, elbR=8, elbL=30, head=-24)),
                   (.70, dict(pitch=6, hipR=-4, kneeR=58, hipL=78, kneeL=84, lean=40, armR=20, armL=44, outR=24, outL=26, elbR=40, elbL=60, head=-20)),
                   (1, dict(hipR=18, kneeR=20, hipL=-10, kneeL=16, lean=10, armR=6, armL=4, outR=18, outL=18, elbR=34, elbL=34, head=-4))]),
 'buckle': keys(14, [(0, dict(hipR=36, kneeR=56, hipL=24, kneeL=52, lean=20, head=-14, armR=14, armL=14, outR=40, outL=40, elbR=48, elbL=48, spread=14)),
                     (.22, dict(hipR=30, kneeR=64, spreadR=40, hipL=10, kneeL=60, spreadL=4, lean=24, roll=16, twist=22, armR=-10, armL=40, outR=70, outL=96, elbR=30, elbL=20, head=-6)),
                     (.44, dict(pitch=-10, hipR=58, kneeR=92, spreadR=26, hipL=44, kneeL=84, spreadL=16, lean=10, roll=8, twist=-14, armR=-30, armL=10, outR=74, outL=84, elbR=14, elbL=14, head=8)),
                     (.66, dict(pitch=-34, hipR=96, kneeR=60, hipL=84, kneeL=82, spread=14, lean=24, armR=-54, armL=-46, outR=34, outL=38, elbR=6, elbL=8, head=4, air=0)),
                     (.82, dict(pitch=-38, hipR=104, kneeR=66, hipL=92, kneeL=90, spread=14, lean=34, armR=-50, armL=-46, outR=30, outL=34, elbR=10, elbL=10, head=0, air=.04)),
                     (1, dict(pitch=-36, hipR=100, kneeR=74, hipL=88, kneeL=96, spread=14, lean=36, armR=-46, armL=20, outR=28, outL=24, elbR=10, elbL=60, head=12))]),
 'wrongfoot': keys(15, [(0, dict(hipR=36, kneeR=56, hipL=24, kneeL=52, lean=20, head=-14, armR=14, armL=14, outR=40, outL=40, elbR=48, elbL=48, spread=14)),
                        (.20, dict(hipR=34, kneeR=50, spreadR=40, hipL=6, kneeL=34, spreadL=22, lean=24, roll=18, twist=20, armR=10, armL=34, outR=56, outL=96, elbR=36, elbL=16, head=-8)),
                        (.42, dict(hipR=44, kneeR=86, spreadR=40, hipL=-10, kneeL=22, spreadL=40, lean=32, roll=22, twist=26, armR=44, armL=20, outR=30, outL=106, elbR=10, elbL=10, head=-10)),
                        (.60, dict(hipR=36, kneeR=88, spreadR=34, hipL=-4, kneeL=34, spreadL=30, lean=26, roll=2, twist=-26, armR=10, armL=-20, outR=70, outL=80, elbR=24, elbL=26, head=0)),
                        (.80, dict(hipR=-10, kneeR=62, spreadR=14, hipL=44, kneeL=66, spreadL=12, lean=30, roll=-10, twist=-18, armR=36, armL=-34, outR=48, outL=44, elbR=50, elbL=50, head=-12)),
                        (1, dict(hipR=-26, kneeR=40, hipL=50, kneeL=60, lean=28, armR=34, armL=-34, outR=26, outL=26, elbR=70, elbL=70, head=-14))]),
 'dragpass': keys(14, [(0, dict(hipR=60, kneeR=42, ankR=-6, hipL=-2, kneeL=24, lean=-2, head=12, armR=-16, armL=22, outR=40, outL=44, elbR=40, elbL=40)),
                       (.27, dict(hipR=32, kneeR=66, ankR=10, hipL=4, kneeL=38, lean=12, head=12, armR=4, armL=6, outR=54, outL=58, elbR=36, elbL=36)),
                       (.42, dict(hipR=-16, kneeR=62, openR=38, hipL=8, kneeL=36, lean=12, head=12, armR=-26, armL=36, outR=40, outL=60, elbR=34, elbL=26, twist=-16)),
                       (.56, dict(hipR=16, kneeR=22, openR=68, ankR=-6, hipL=2, kneeL=32, lean=14, head=14, armR=6, armL=2, outR=42, outL=62, elbR=30, elbL=26, twist=4)),
                       (.74, dict(hipR=46, kneeR=12, openR=58, ankR=-6, hipL=-8, kneeL=18, lean=6, armR=34, armL=-26, outR=30, outL=46, elbR=30, elbL=34, twist=16, sway=-8)),
                       (1, dict(hipR=16, kneeR=18, openR=8, hipL=-8, kneeL=16, lean=8, armR=12, armL=-6, outR=16, outL=18, elbR=34, elbL=34))], True),
 'outpass': keys(11, [(0, dict(hipR=-10, kneeR=48, hipL=30, kneeL=20, lean=12, armL=-6, armR=14, outL=28, outR=22, elbR=44, elbL=44)),
                     (.25, dict(hipR=-28, kneeR=80, openR=-16, spreadR=-12, hipL=14, kneeL=34, lean=12, armL=40, armR=-30, outL=54, outR=32, elbR=36, elbL=28, twist=-14, head=8)),
                     (.46, dict(hipR=24, kneeR=24, openR=-40, spreadR=-10, ankR=24, hipL=2, kneeL=34, lean=10, armL=16, armR=0, outL=66, outR=44, elbR=32, elbL=22, twist=2, roll=6, head=12)),
                     (.70, dict(hipR=46, kneeR=30, openR=-44, spreadR=30, ankR=20, hipL=-6, kneeL=26, lean=4, armL=-4, armR=22, outL=60, outR=48, elbR=36, elbL=30, twist=-12, roll=11, head=0)),
                     (1, dict(hipR=18, kneeR=22, hipL=-8, kneeL=18, lean=10, armL=-8, armR=14, outR=18, outL=20, elbR=40, elbL=40))], True),
 'backheel': keys(11, [(0, dict(hipR=20, kneeR=44, hipL=6, kneeL=24, lean=8, armR=-8, armL=14, outR=28, outL=30, elbR=44, elbL=44)),
                      (.24, dict(hipR=54, kneeR=34, hipL=-4, kneeL=30, lean=2, armR=-26, armL=34, outR=40, outL=48, elbR=36, elbL=36, head=8)),
                      (.48, dict(hipR=-14, kneeR=70, ankR=-18, hipL=8, kneeL=36, lean=20, armR=26, armL=-12, outR=52, outL=54, elbR=40, elbL=40, twist=10, head=4)),
                      (.70, dict(hipR=-34, kneeR=100, ankR=-18, hipL=14, kneeL=34, lean=26, armR=40, armL=-26, outR=48, outL=44, elbR=44, elbL=44, twist=16, head=-8)),
                      (1, dict(hipR=4, kneeR=34, hipL=6, kneeL=18, lean=10, armR=8, armL=0, outR=20, outL=20, elbR=40, elbL=40))], True),
 'dummy': keys(12, [(0, dict(hipR=24, kneeR=48, hipL=10, kneeL=42, lean=18, armR=14, armL=14, outR=36, outL=36, elbR=50, elbL=50, spread=8)),
                    (.26, dict(hipR=66, kneeR=70, hipL=-2, kneeL=38, spreadR=8, spreadL=10, lean=12, armR=-24, armL=34, outR=50, outL=56, elbR=36, elbL=30, twist=-12, head=8)),
                    (.52, dict(hipR=48, kneeR=14, hipL=-30, kneeL=18, spreadR=22, spreadL=16, lean=8, armR=-14, armL=18, outR=72, outL=74, elbR=22, elbL=22, twist=-4, air=.10, head=14)),
                    (.76, dict(hipR=30, kneeR=40, hipL=-18, kneeL=52, spreadR=20, spreadL=6, lean=20, armR=-6, armL=10, outR=52, outL=52, elbR=40, elbL=40, twist=14, roll=8, head=-4)),
                    (1, dict(hipR=-14, kneeR=26, hipL=36, kneeL=54, lean=18, armR=26, armL=-24, outR=22, outL=22, elbR=64, elbL=64, head=-8))], True),
 'header': keys(13, [(0, dict(hipR=40, kneeR=72, hipL=30, kneeL=66, lean=24, head=-24, armR=-34, armL=-34, outR=24, outL=24, elbR=40, elbL=40)),
                     (.24, dict(hipR=-10, kneeR=44, hipL=6, kneeL=30, lean=-16, head=-16, armR=48, armL=48, outR=48, outL=48, elbR=64, elbL=64, air=.42)),
                     (.42, dict(hipR=-18, kneeR=62, hipL=-8, kneeL=70, lean=20, head=10, armR=-8, armL=-8, outR=62, outL=62, elbR=64, elbL=64, air=.62)),
                     (.60, dict(hipR=12, kneeR=40, hipL=18, kneeL=34, lean=34, head=22, armR=-34, armL=-34, outR=46, outL=46, elbR=40, elbL=40, air=.36)),
                     (.80, dict(hipR=44, kneeR=74, hipL=30, kneeL=64, lean=26, head=-10, armR=10, armL=10, outR=40, outL=40, elbR=40, elbL=40)),
                     (1, dict(hipR=16, kneeR=26, hipL=2, kneeL=20, lean=12, armR=8, armL=4, outR=20, outL=20, elbR=36, elbL=36))]),
 'volley': keys(14, [(0, dict(hipR=-10, kneeR=50, hipL=24, kneeL=26, lean=6, armL=20, armR=-14, outL=40, outR=30, elbL=30, elbR=40)),
                     (.22, dict(hipR=-26, kneeR=98, spreadR=34, hipL=8, kneeL=26, lean=0, armL=66, armR=-40, outL=72, outR=52, elbL=12, elbR=30, twist=-30, roll=12, head=-4)),
                     (.42, dict(hipR=74, kneeR=10, spreadR=36, ankR=30, hipL=-4, kneeL=24, lean=-12, armL=20, armR=10, outL=84, outR=60, elbL=10, elbR=24, twist=4, roll=24, head=4)),
                     (.60, dict(hipR=100, kneeR=8, spreadR=6, ankR=30, hipL=-12, kneeL=12, lean=-14, armL=-28, armR=50, outL=66, outR=46, elbL=20, elbR=20, twist=34, roll=14, ankL=24, air=.05)),
                     (.80, dict(hipR=54, kneeR=48, spreadR=-10, hipL=-6, kneeL=24, lean=8, armL=-30, armR=36, outL=46, outR=36, twist=26, roll=4)),
                     (1, dict(hipR=20, kneeR=26, hipL=-10, kneeL=20, lean=12, armL=-8, armR=14, outL=20, outR=18, elbR=36, elbL=36))]),
 'scissors': keys(16, [(0, dict(hipR=20, kneeR=64, hipL=36, kneeL=62, lean=16, head=-24, armR=-30, armL=-30, outR=30, outL=30, elbR=30, elbL=30)),
                       (.20, dict(pitch=-30, hipR=-8, kneeR=56, hipL=84, kneeL=50, lean=-6, head=8, armR=30, armL=40, outR=60, outL=60, elbR=20, elbL=20, air=.45)),
                       (.40, dict(pitch=-80, hipR=98, kneeR=8, ankR=24, hipL=36, kneeL=84, lean=4, head=20, armR=-26, armL=-10, outR=74, outL=70, elbR=10, elbL=10, air=.92)),
                       (.56, dict(pitch=-94, hipR=122, kneeR=18, ankR=24, hipL=10, kneeL=60, lean=10, head=24, armR=-40, armL=-34, outR=60, outL=60, elbR=14, elbL=14, air=.55)),
                       (.72, dict(pitch=-84, hipR=78, kneeR=40, hipL=40, kneeL=72, lean=14, head=24, armR=-46, armL=-46, outR=50, outL=50, elbR=30, elbL=30)),
                       (.86, dict(pitch=-62, hipR=62, kneeR=74, hipL=44, kneeL=84, lean=22, head=10, armR=-50, armL=-44, outR=30, outL=36, elbR=20, elbL=20)),
                       (1, dict(pitch=-44, hipR=70, kneeR=104, hipL=48, kneeL=100, lean=30, head=-6, armR=-44, armL=-10, outR=26, outL=30, elbR=16, elbL=40))]),
 'dink': keys(13, [(0, dict(hipR=-10, kneeR=42, hipL=26, kneeL=20, lean=8, armL=14, armR=-10, outL=30, outR=24, elbR=40, elbL=40)),
                   (.22, dict(hipR=-24, kneeR=72, hipL=12, kneeL=30, lean=8, armL=40, armR=-26, outL=54, outR=36, elbR=34, elbL=24, twist=-12, head=8)),
                   (.42, dict(hipR=24, kneeR=30, ankR=-14, hipL=2, kneeL=36, lean=0, armL=20, armR=6, outL=70, outR=52, elbR=28, elbL=18, twist=2, head=12)),
                   (.58, dict(hipR=62, kneeR=56, ankR=-16, hipL=-4, kneeL=26, lean=-12, armL=6, armR=16, outL=76, outR=60, elbR=26, elbL=18, twist=6, head=-6)),
                   (.80, dict(hipR=52, kneeR=62, ankR=-10, hipL=-6, kneeL=16, lean=-8, armL=0, armR=14, outL=56, outR=46, elbR=30, elbL=26, head=-10)),
                   (1, dict(hipR=14, kneeR=22, hipL=-6, kneeL=14, lean=4, armL=2, armR=8, outL=22, outR=20, elbR=34, elbL=34, head=-6))], True),
 # Keeper: gather, throw, bowl, punt. The ball follows ACTS in game.config.js.
 'gkcatch': keys(9, [(0, dict(READY)), (.34, dict(hipR=24, kneeR=40, hipL=20, kneeL=40, lean=14, armR=84, armL=84, elbR=14, elbL=14, outR=-6, outL=-6, spread=10, head=-4)),
                     (.67, dict(hipR=30, kneeR=52, hipL=14, kneeL=44, lean=26, armR=44, armL=44, elbR=104, elbL=104, outR=-18, outL=-18, spread=8, head=10)), (1, dict(HOLD))], True),
 'gkscoop': keys(11, [(0, dict(READY)), (.30, dict(hipR=84, kneeR=104, hipL=16, kneeL=108, lean=50, armR=62, armL=62, elbR=4, elbL=4, outR=-8, outL=-8, spread=8, head=-20)),
                     (.60, dict(hipR=78, kneeR=96, hipL=14, kneeL=100, lean=40, armR=52, armL=52, elbR=98, elbL=98, outR=-18, outL=-18, spread=6, head=6)), (1, dict(HOLD))], True),
 'gkroll': keys(12, [(0, dict(HOLD)), (.30, dict(hipR=-18, kneeR=42, hipL=42, kneeL=36, lean=22, armR=-72, elbR=4, outR=12, armL=44, elbL=14, outL=30, twist=-24, head=-8)),
                    (.55, dict(hipR=-34, kneeR=78, hipL=84, kneeL=88, lean=48, armR=52, elbR=4, outR=4, armL=-10, elbL=30, outL=44, twist=14, head=-26)),
                    (.75, dict(hipR=-34, kneeR=72, hipL=78, kneeL=80, lean=38, armR=108, elbR=12, outR=2, armL=-34, elbL=40, outL=36, twist=26, head=-26)),
                    (1, dict(hipR=6, kneeR=16, hipL=10, kneeL=18, lean=8, armR=30, armL=10, elbR=40, elbL=40))], True),
 'gkshuffle': [dict(READY, spreadR=16 + 13 * C(i / 8), spreadL=16 + 13 * C(i / 8), kneeR=58 - 14 * S(i / 8), kneeL=58 + 14 * S(i / 8), air=.05 * max(0, S(2 * i / 8)), outR=44, outL=44) for i in range(8)],
 'slide': keys(6 if FINE else 14, [(0, dict(pitch=-14, hipR=44, kneeR=30, hipL=30, kneeL=76, lean=14, armR=-35, armL=50, outR=35, outL=50)),
                   (.16, dict(pitch=-60, hipR=28, kneeR=0, hipL=62, kneeL=112, lean=26, armR=-62, armL=50, outR=30, outL=65, head=22)),
                   (.60, dict(pitch=-58, hipR=34, kneeR=6, hipL=58, kneeL=108, lean=30, armR=-58, armL=70, outR=30, outL=60, head=20)),
                   (.80, dict(pitch=-26, hipR=72, kneeR=70, hipL=34, kneeL=116, lean=44, armR=-44, armL=40, outR=30, outL=40, head=-6)),
                   (1, dict(hipR=46, kneeR=70, hipL=-6, kneeL=54, lean=30, armR=-10, armL=26, outR=26, outL=30, elbR=50, elbL=50, head=-14))] if not FINE else
                  [(0, dict(pitch=-22, hipR=50, kneeR=22, hipL=38, kneeL=80, lean=14, armR=-35, armL=50, outR=35, outL=50)),
                   (.34, dict(pitch=-62, hipR=26, kneeR=0, hipL=62, kneeL=112, lean=26, armR=-62, armL=50, outR=30, outL=65, head=22)),
                   (1, dict(pitch=-58, hipR=32, kneeR=6, hipL=58, kneeL=108, lean=30, armR=-58, armL=70, outR=30, outL=60, head=20))]),
 'gkrush': gait(*SPRINT, 26, 46, 30, .06, sway=10, twist=8, head=-22, out=38, pump=10),
 'cheer': [dict(UP, outR=-34 - 12 * S(i / 8), outL=-34 + 12 * S(i / 8), air=.5 * max(0, S(i / 8)), hipR=10 + 26 * max(0, S(i / 8)), kneeR=20 + 55 * max(0, S(i / 8)),
                hipL=10 - 12 * max(0, S(i / 8)), kneeL=22 + 30 * max(0, S(i / 8)), head=-12, lean=-3) for i in range(8)],
 'knees': keys(6, [(0, dict(hipR=20, kneeR=95, hipL=20, kneeL=95, lean=10, armR=20, armL=20, outR=60, outL=60)),
                   (.4, dict(hipR=-6, kneeR=88, hipL=-6, kneeL=88, lean=-22, armR=25, armL=25, outR=108, outL=108, elbR=0, elbL=0, head=-18)),
                   (1, dict(hipR=-10, kneeR=84, hipL=-10, kneeL=84, lean=-28, armR=25, armL=25, outR=118, outL=118, elbR=0, elbL=0, head=-24))]),
 'flip': [dict(pitch=-360 * min(1, max(0, (i - 1) / 7.5)), air=1.15 * math.sin(math.pi * min(1, max(0, (i - 1) / 7.5))),
               **({**READY, 'armR': -40, 'armL': -40} if i in (0, 9) else dict(hipR=78, kneeR=95, hipL=78, kneeL=95, armR=80, armL=80, elbR=40, elbL=40, lean=22) if 2 < i < 8
                  else dict(UP, hipR=-5, hipL=5, kneeR=12, kneeL=12))) for i in range(10)],
 'sad': [dict(lean=16, head=24 + 3 * S(i / 4), armR=140, armL=140, outR=42, outL=42, elbR=118, elbL=118, hipR=4, hipL=-6, kneeR=8, kneeL=8) for i in range(4)],
 'ready': [dict(READY, lean=24 + 3 * S(i / 4), outR=48 + 7 * S(i / 4), outL=48 + 7 * S(i / 4), kneeR=62 + 6 * S(i / 4), kneeL=62 + 6 * S(i / 4)) for i in range(4)],
 'hold': [dict(armR=48, armL=48, elbR=62, elbL=62, outR=-14, outL=-14, hipR=6, hipL=-8, kneeR=8, kneeL=10, lean=4 + i * 3) for i in range(2)],
 'clap': [dict(armR=78, armL=78, elbR=42, elbL=42, outR=(-14, 16)[i], outL=(-14, 16)[i], kneeR=6, kneeL=6, hipR=4, hipL=4) for i in range(2)],
 'point': [dict(armR=88 + 5 * i, elbR=0, outR=6, armL=10, elbL=60, hipR=14, hipL=-10, kneeR=8, kneeL=6, lean=5) for i in range(2)],
 'photo': [dict(hipR=82, kneeR=92, hipL=2, kneeL=92, lean=10 + i * 2, armR=72, elbR=62, outR=-6, armL=72, elbL=62, outL=-6) for i in range(2)],
 'drum': [dict(armR=(20, 62, 20, 20)[i], armL=(20, 20, 20, 62)[i], elbR=78, elbL=78, outR=4, outL=4, hipR=8, hipL=-6, kneeR=8, kneeL=8, lean=(2, -4, 2, -4)[i]) for i in range(4)],
}
A |= keeper.moves(keys) if SET == 'small' else {'dive': keeper.mirror(keeper.moves(keys)['dive'])[::2]};
for i, p in enumerate(A['gkroll']): p['grip'] = min(1, i / 3)
PUNTED = keeper.moves(keys)['gkpunt'][keeper.PUNT_HIT]
# The shape of the whole body in each shot, over the standing foot: (time, way he faces, sideways tilt, forward tip) in degrees.
# Facing: 0 = straight at goal, minus = chest turned out to his kicking side (towards us off the right foot). Tilt: minus = away from the kicking leg.
BODY = {
 'stride':  [(0, -26, 0, 4), (.4, -34, -4, 2), (.75, -44, -14, -6), (1, -46, -18, -6)],
 'skip':    [(0, -26, 0, 0), (.45, -28, -3, 0), (1, -36, -11, -3)],
 'loop':    [(0, -20, 6, 3), (.4, -40, -4, 0), (.75, -58, -18, -6), (1, -64, -26, -7)],
 'snap':    [(0, -26, 0, 2), (1, -34, -10, 0)],
 'curl':    [(0, -34, -6, 0), (.2, -64, -26, -7), (.42, -56, -28, -9), (.58, -46, -20, -8), (.78, -36, -8, 0), (1, -26, 0, 3)],      # opened right up, falling away
 'placed':  [(0, -30, -2, 0), (.24, -58, -10, -2), (.52, -62, -12, -2), (.75, -50, -6, 0), (1, -26, 0, 2)],                          # hips open, but he stays tall
 'kick':    [(0, -28, -2, 0), (.2, -42, -10, -3), (.42, -30, -9, 2), (.58, -36, -6, -3), (.8, -32, -3, 0), (1, -26, 0, 3)],          # upright, laces, square to goal
 'blast':   [(0, -30, -4, 2), (.2, -50, -20, -5), (.42, -34, -22, 5), (.58, -36, -14, 3), (.76, -34, -4, 8), (1, -26, 0, 5)],         # tipped over the standing leg, chest over it
 'trivela': [(0, -26, 0, 0), (.2, -18, 4, 0), (.42, -10, 10, 4), (.6, -10, 12, 0), (.8, -20, 6, 0), (1, -26, 0, 3)],                      # closed: hips turned the other way
 'poke':    [(0, -26, 0, 0), (.42, -26, -2, 3), (1, -26, 0, 2)],
 'knuckle': [(0, -26, 0, 0), (.2, -30, -6, -2), (.42, -26, -6, 4), (.6, -26, -4, 0), (1, -26, 0, 2)],                                # straight up and down
 'dip':     [(0, -30, -4, 0), (.2, -48, -18, -9), (.42, -40, -20, -12), (.6, -36, -12, -12), (.8, -32, -4, -2), (1, -26, 0, 3)],      # leaning back to get under it
 'skim':    [(0, -28, -2, 3), (.2, -44, -14, 4), (.42, -34, -16, 10), (.6, -36, -10, 10), (.8, -32, -2, 6), (1, -26, 0, 4)],          # right over the top of it
}
# The kicking leg carries on across him and lands FIRST, out in front of and over the standing foot; that foot then peels off the turf and steps through.
LAND = dict(hipR=54, kneeR=26, hipL=-28, kneeL=40, lean=16, armR=-30, armL=34, outR=50, outL=46, elbR=24, elbL=30, head=-6, twist=0, spreadR=-17, spreadL=2)
SET_ = dict(hipR=4, kneeR=26, hipL=24, kneeL=66, lean=14, armR=16, armL=-12, outR=30, outL=30, elbR=48, elbL=48, head=-5, twist=0, spreadR=-7, spreadL=5)
def landed(poses, across, start=.64, down=.79, up=.88):
    n = len(poses); out = []; dflt = dict(outR=8, outL=8, elbR=15, elbL=15)
    ease = lambda u: u * u * (3 - 2 * u); mix = lambda p, q, u: {k: p.get(k, dflt.get(k, p.get('spread', 3) if k.startswith('spread') else 0)) * (1 - u) + q.get(k, dflt.get(k, 0)) * u for k in {*p, *q}}
    foot = lambda q, p: q | {'ank' + c: clamp(q['hip' + c] - q['knee' + c], -18, 32) for c in 'RL' if 'ank' + c in p}      # sole flat on the turf
    for i, p in enumerate(poses):
        u = i / (n - 1); L, E = foot(LAND, p), foot(SET_, p); c = across * ease(clamp((u - .46) / .16, 0, 1)); own = p.get('spreadR', p.get('spread', 3)); p = dict(p, spreadR=own + (min(own, -14) - own) * c)
        out.append(p if u <= start else mix(p, L, ease((u - start) / (down - start))) if u < down else mix(L, E, ease(clamp((u - up) / (1 - up), 0, 1))))
    return out
WINDS = ('stride', 'skip', 'loop', 'snap')
# Leg right back: a long reach on to the standing foot, the kicking leg trailing bent, the arm on the other side flung high and wide, its partner hanging in front.
REACH = dict(hipP=44, kneeP=12, hipK=-43, kneeK=76, outP=102, elbP=6, armK=26, outK=20, elbK=22, head=12, lean=0)
def reach(p, name, left, u):
    w = {'snap': .3, 'skip': .8}.get(name, 1) * clamp((u - .35) / .4, 0, 1) if name in WINDS else {'placed': .6, 'poke': .3, 'trivela': .8}.get(name, 1) * clamp((.40 - u) / .16, 0, 1) * (clamp(u / .16, 0, 1) if name in ('placed', 'poke', 'trivela') else 1)
    w = w * w * (3 - 2 * w); K, P = ('L', 'R') if left else ('R', 'L'); q = {k[:-1] + (K if k[-1] == 'K' else P) if k[-1] in 'KP' else k: v for k, v in REACH.items()} | ({'arm' + P: -98, 'out' + P: 44} if left else {'arm' + P: 38})
    dflt = dict(outR=8, outL=8, elbR=15, elbL=15)
    return p | {k: p.get(k, dflt.get(k, 0)) * (1 - w) + v * w for k, v in q.items()} if w else p
def shaped(name, left):
    """Off either foot his chest stays part turned to us, from the backswing until he is set again."""
    n = len(A[name]); base = A[name] if name in WINDS else landed(A[name], name not in ('trivela', 'poke', 'knuckle')); poses = far(base) if left else base
    b = keys(n, [(t, dict(face=f, tilt=r, tip=p)) for t, f, r, p in BODY[name]]); out = []
    for i, (p, q) in enumerate(zip(poses, b)):
        f, r, tip = q['face'], q['tilt'], q['tip']; u = i / (n - 1); p = reach(p, name, left, u); back = 0; ends = min(1, u / .25, 9 if name in WINDS else (1 - u) / .15)      # in and out of the way he runs
        if left: back = 1 if name in WINDS else clamp((.40 - u) / .14, 0, 1); f = -26 + (clamp(f, -48, -34) * (1 - back) + 4 * back + 26) * ends; f += (-36 - f) * clamp((u - .56) / .16, 0, 1) * clamp((1 - u) / .12, 0, 1) * (name not in WINDS); tip += r * .2; r *= -.35      # that leg is the far one, so he leans away from the ball along the shot, where we can see it
        thru = 0 if left or name in WINDS else clamp((u - .42) / .12, 0, 1) * clamp((1 - u) / .14, 0, 1)      # right foot, leg coming through: open to us, near arm flung back and the other across
        f += (-12 - f) * thru; L, R = p.get('armL', 0), p.get('armR', 0); swap = thru * clamp((.80 - u) / .08, 0, 1)
        if swap: p = dict(p, armL=L + (R - L) * swap, armR=R + (L - R) * swap, outR=p.get('outR', 8) + 22 * swap)
        chest = clamp(f + p.get('twist', 0), -72, -26 + (-16 + 60 * back if left else -10) * ends - 22 * thru)
        out.append(dict(p, roll=p.get('roll', 0) * (.4 if left else 1), twist=chest - f, face=f + 26, tilt=r, tip=tip))
    return out
A['placed'] = A['pass']
A |= offball.moves(keys, gait, JOG, SPRINT) | touches.moves(keys) | entrance.moves(keys, stroll)
A |= {k + 'L': shaped(k, True) for k in BODY} | {k: shaped(k, False) for k in BODY}
A |= {k + 'L': far(A[k]) for k in ('chop', 'stepover', 'feint', 'pass')}
VIEWS = {'side': -26, 'front': -78, 'back': 78, 'dfront': -54, 'dback': 34}      # d = diagonal
TURNS = {'side': -128, 'front': 156, 'back': -156, 'dfront': -160, 'dback': -160}
MOVES = 'hurdle run close sprint dribble walk burst drive brake stepover stepoverL feint feintL chop chopL roll dragback pass'
TOUCH = ' longpass bouncepass dragpass outpass backheel dummy header'
LYING = ' '.join(keeper.SIDEWAYS)
PLAN = {
 'small': {'dfront': MOVES + TOUCH, 'dback': MOVES + TOUCH, 'side': MOVES + TOUCH + ' placed placedL knuckle knuckleL dip dipL skim skimL stride strideL skip skipL loop loopL snap snapL kickL curl curlL blast blastL trivela trivelaL poke pokeL passL trip rise buckle wrongfoot gkrush volley scissors dink gkcatch gkscoop gkroll gkthrow gkpunt gkshuffle idle jockey kick slide cheer knees flip sad ready hold clap point photo drum ' + offball.SIDE_FRONT, 'front': MOVES + ' wrongfoot gkrush idle ' + LYING + ' cheer sad ready clap photo drum ' + offball.SIDE_FRONT, 'back': MOVES + ' wrongfoot gkrush idle ' + LYING + ' photo beckon scan'},
 'hero': {'side': 'idle walk run sprint burst kick slide dive cheer knees flip sad', 'front': 'idle walk cheer sad clap', 'back': 'idle walk'},
 'card': {'front': 'idle'}, 'coach': {'front': 'idle'}, 'entry': {'front': entrance.FRONT, 'side': entrance.SIDE, 'back': entrance.BACK},
 'kid': {'side': 'kidwalk', 'front': 'kidstand kidwalk', 'back': 'kidwalk'}, 'face': {'dfront': 'stare'},
}[SET]
if SET == 'small':
    for v in VIEWS: PLAN[v] += ' ' + offball.ALL_ROUND + ' ' + touches.ALL_ROUND + ('' if v in ('front', 'back') else ' ' + touches.THREE)
if STYLE:
    STY = STYLES[0]; A |= styles.moves(STYLE, gait, stroll); PLAN = {v: 'run sprint burst dribble drive' + (' walk idle' if v in ('side', 'front', 'back') else '') for v in VIEWS}

# ── camera and render settings ────────────────────────────────────────────────
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); scene.collection.objects.link(cam); scene.camera = cam
cam.data.type = 'ORTHO'
cam.rotation_euler = (math.pi / 2 - ELEV, 0, 0)
up = (FOOT - CH / 2) / PPU               # camera-plane distance from cell centre down to the feet
def aim(): cam.location = Vector((0, math.sin(ELEV), math.cos(ELEV))) * up + Vector((0, -math.cos(ELEV), math.sin(ELEV))) * 20
r = scene.render
r.engine = 'BLENDER_WORKBENCH'; r.resolution_y, r.resolution_percentage = CH * SS, 100
r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.compression = 60
scene.display.render_aa = 'OFF'; scene.view_settings.view_transform = 'Standard'; scene.render.dither_intensity = 0
sh = scene.display.shading
sh.show_specular_highlight = False; sh.show_cavity = False; sh.show_shadows = False; sh.show_object_outline = False
sh.single_color = (1, 1, 1)
if arg('--track'):                       # where a foot is on every frame of a move, in sprite pixels from the ground point (right, up), per view. --track chop,R
    import json
    name, side = arg('--track').split(','); out = {}
    for view, yaw in VIEWS.items():
        TURN = TURNS[view]; out[view] = []
        for p in A[name]:
            J = joints(p, yaw); low = min((c @ np.array(J[j]).T)[:, 2].min() for c, _, _, _, j, o in SOLID if not o and j[:4] != 'hair')
            q = J['ank' + side] @ Vector((.10, 0, -.06)); z = q.z - low + p.get('air', 0)
            out[view].append([round(q.x * PPU, 1), round((z * math.cos(ELEV) + q.y * math.sin(ELEV)) * PPU, 1)])
    print('TRACK', json.dumps(out)); sys.exit()
if arg('--hands'):                       # where the ball sits in a keeper's gloves on every frame: px in front, px down the screen, px up. Written for keeper-hands.js
    import json
    out = {}
    for name in 'dive palm divelow lunge gather gkrise smother gkthrow gkpunt gkroll gkcatch gkscoop hold'.split():
        for view in ('front', 'back') if name in keeper.SIDEWAYS else ('side',):
            yaw = VIEWS['side'] if view == 'side' else 0; TURN = TURNS['side']; out[name + '_' + view] = row = []
            for p in keeper.mirror(A[name]) if view == 'back' else A[name]:
                J = joints(p, yaw); low = min((c @ np.array(J[j]).T)[:, 2].min() for c, _, _, _, j, o in SOLID if not o and j[:4] != 'hair')
                q = held(J, p, yaw); q.z += p.get('air', 0) - low; z = max(BALL, q.z); s = Rx(p.get('cam', 0)) @ Vector((q.x, q.y, z)); on = (s.z * math.cos(ELEV) + s.y * math.sin(ELEV)) * PPU; h = (z - BALL) * PPU
                row.append([round(q.x * PPU), round(h - on), round(h)])
    open(arg('--hands'), 'w').write(json.dumps(out, separators=(',', ':'))); sys.exit()
for o, _, _ in objs: scene.collection.objects.unlink(o)
for view, names in PLAN.items():
    TURN = TURNS[view]
    for name in names.split():
        if ONLY and name not in ONLY.split(','): continue
        cw = CW if name in WIDE or SET in ('card', 'coach', 'kid', 'face') else int(CW * NARROW / 2) * 2
        poses = A[name][:1] if SET in ('card', 'coach') else A[name]; n = len(poses)
        lying = name in keeper.SIDEWAYS
        if lying and view == 'back': poses = keeper.mirror(poses)
        strip(poses, (0 if SET == 'small' else -90) if lying else VIEWS[view], name, cw / PPU)
        up = ((keeper.FEET[view] if lying and SET == 'small' else FOOT) - CH / 2) / PPU; aim()
        r.resolution_x = cw * SS * n; cam.data.ortho_scale = max(cw * n, CH) / PPU
        for tag, light, col in (('id', 'FLAT', 'MATERIAL'), ('sh', 'STUDIO', 'SINGLE')):
            sh.light, sh.color_type = light, col
            r.filepath = os.path.join(OUT, f'{name}_{view}_{tag}.png')
            bpy.ops.render.render(write_still=True)
