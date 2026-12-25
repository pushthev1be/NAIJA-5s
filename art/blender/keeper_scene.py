"""Opens the keeper moves in Blender (made for 5.3) as a normal animated armature: one Action per move, a marker per move, ball and goal included.
In Blender: Scripting tab > open this file > Run Script. Or:  blender -P art/blender/keeper_scene.py
Poses live in keeper.py; run this again after editing them. Saves nothing by itself.
"""
import bpy, sys, os, math, types
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(globals().get('__file__') or r'C:\Users\PUSH.DESKTOP-3JDAULT\NAIJA-5s\art\blender\keeper_scene.py'))
sys.path.insert(0, HERE); sys.modules.pop('keeper', None)
NAME = 'Naija keeper'
old = bpy.data.scenes.get(NAME)
if old:                                                  # rebuild only our own scene
    if len(bpy.data.scenes) == 1: bpy.data.scenes.new('Scene')
    for o in list(old.collection.all_objects): bpy.data.objects.remove(o)
    bpy.data.scenes.remove(old)
    for a in [a for a in bpy.data.actions if a.name.startswith('GK ')]: bpy.data.actions.remove(a)
for m in [m for m in bpy.data.materials if m.name.split('.')[0] in ('skin', 'hair', 'shirt', 'trim', 'shorts', 'sock', 'boot', 'hand', 'eye', 'number', 'legskin', 'armskin', 'propdark', 'proplight', 'beard', 'band')]: bpy.data.materials.remove(m)      # left by an earlier run
scene = bpy.data.scenes.new(NAME); bpy.context.window.scene = scene

# The rig and its shapes come straight from the game's own sprite script
src = open(os.path.join(HERE, 'footballer.py'), encoding='utf8').read().split('# ── camera and render settings')[0]
src = src.replace('bpy.ops.wm.read_factory_settings(use_empty=True)', '').replace('os.makedirs(OUT, exist_ok=True)', '')
argv0, sys.argv = sys.argv, ['x', '--', '--set', 'hero', '--hair', '0', '--build', '2']
F = types.ModuleType('F'); F.__file__ = os.path.join(HERE, 'footballer.py')
try: exec(compile(src, 'footballer.py', 'exec'), F.__dict__)
finally: sys.argv = argv0
import keeper, numpy as np
from keeper import mirror
A = keeper.moves(F.keys)

COL = dict(skin='6b3f22', armskin='6b3f22', legskin='6b3f22', beard='1a100a', hair='120b07', shirt='f5b81c', trim='14171f', shorts='14171f', sock='f5b81c', boot='f4f4f0', hand='f4f4f0', eye='0a0a0a', number='14171f', propdark='ffffff', proplight='cccccc', band='14171f')
def mat(name, hexa, rough=.7):
    m = bpy.data.materials.get('NK ' + name) or bpy.data.materials.new('NK ' + name)
    if not m.node_tree: m.use_nodes = True
    c = (*[F.lin(int(hexa[i:i + 2], 16)) for i in (0, 2, 4)], 1); n = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    n.inputs['Base Color'].default_value = c; n.inputs['Roughness'].default_value = rough; m.diffuse_color = c; return m
def link(o): scene.collection.objects.link(o); return o

# ── armature: bones sit at the joints, the body is one skinned mesh
PARENT = {'spine': 'pelvis', 'neck': 'spine', 'head': 'neck'} | {k + s: v + (s if v in ('hip', 'knee', 'sho') else '') for s in 'RL' for k, v in (('hip', 'pelvis'), ('knee', 'hip'), ('ank', 'knee'), ('sho', 'spine'), ('elb', 'sho'))}
ORDER = ['pelvis', 'spine', 'neck', 'head'] + [k + s for s in 'RL' for k in ('hip', 'knee', 'ank', 'sho', 'elb')]
LEN = dict(pelvis=.1, spine=.7, neck=.1, head=.6, hip=-F.THIGH, knee=-F.SHANK, ank=-.1, sho=-F.UPARM, elb=-F.FORE - .1)
J0 = F.joints(dict(outR=8, outL=8), 0)
arm = link(bpy.data.objects.new('Keeper rig', bpy.data.armatures.new('Keeper rig'))); arm.show_in_front = False; arm.data.display_type = 'STICK'
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for b in ORDER:
    e = arm.data.edit_bones.new(b); M = J0[b]; e.head = M.to_translation(); e.tail = M @ Vector((0, 0, LEN[b.rstrip('RL')] if b[:-1] in LEN else LEN[b]))
    if b in PARENT: e.parent = arm.data.edit_bones[PARENT[b]]
bpy.ops.object.mode_set(mode='OBJECT')
REST = {b: arm.data.bones[b].matrix_local.copy() for b in ORDER}
verts, faces, mats, groups, slots = [], [], [], {b: [] for b in ORDER}, list(COL)
for o, joint, only in F.objs:
    if not only:
        n = len(verts); part = o.data.materials[0].name.split('.')[0]; verts += [J0[joint] @ v.co for v in o.data.vertices]
        groups[joint] += range(n, len(verts))
        for p in o.data.polygons: faces.append([n + i for i in p.vertices]); mats.append(slots.index(part))
for o, _, _ in F.objs: d = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(d)
for m in F.MATS.values(): bpy.data.materials.remove(m)
me = bpy.data.meshes.new('Keeper'); me.from_pydata(verts, [], faces); me.update()
for p in slots: me.materials.append(mat(p, COL[p]))
me.polygons.foreach_set('material_index', mats); me.polygons.foreach_set('use_smooth', [True] * len(faces))
body = link(bpy.data.objects.new('Keeper', me)); body.parent = arm
for b, ix in groups.items(): body.vertex_groups.new(name=b).add(ix, 1, 'REPLACE')
body.modifiers.new('Rig', 'ARMATURE').object = arm
co = np.c_[np.array(verts), np.ones(len(verts))]; IX = {b: np.array(ix) for b, ix in groups.items() if ix}; INV0 = {b: np.array(J0[b].inverted()) for b in ORDER}

ball = link(bpy.data.objects.new('Ball', bpy.data.meshes.new('Ball')))
import bmesh
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=F.BALL); 
for f in bm.faces: f.smooth = True
bm.to_mesh(ball.data); bm.free(); ball.data.materials.append(mat('ball', 'ffffff', .4)); ball.data.materials.append(mat('ball2', '14171f', .4))
for p in ball.data.polygons: p.material_index = int(max(p.normal.normalized().dot(Vector(d).normalized()) for d in F.PATCH) > .93)

# ── the pitch and goal
def slab(name, size, at, m):
    q = bmesh.new(); bmesh.ops.create_cube(q, size=1); bmesh.ops.transform(q, matrix=Matrix.Translation(at) @ Matrix.Diagonal((*size, 1)), verts=q.verts)
    d = bpy.data.meshes.new(name); q.to_mesh(d); q.free(); d.materials.append(m); return link(bpy.data.objects.new(name, d))
G1, G2, W = mat('grass', '3f8f3a'), mat('grass2', '4a9c42'), mat('white', 'f4f4f0', .4)
for i in range(-6, 14): slab('Grass', (2, 40, .1), (i * 2, 0, -.05), G1 if i % 2 else G2)
slab('Line', (.12, 40, .012), (-1.0, 0, 0), W)
for y in (-6, 6): slab('Post', (.2, .2, 4), (-1.0, y, 2), W)
slab('Bar', (.2, 12.2, .2), (-1.0, 0, 4), W)
net = bmesh.new(); bmesh.ops.create_grid(net, x_segments=48, y_segments=16, size=.5)
bmesh.ops.transform(net, matrix=Matrix.Translation((-3.2, 0, 1.95)) @ Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Diagonal((12, 3.9, 1, 1)), verts=net.verts)
d = bpy.data.meshes.new('Net'); net.to_mesh(d); net.free(); d.materials.append(W); link(bpy.data.objects.new('Net', d)).modifiers.new('Strings', 'WIREFRAME').thickness = .018
slab('Hoarding', (.3, 60, 1.7), (-9, 0, .85), mat('board', '14532d')); slab('Stand', (4, 60, 7), (-13, 0, 3.5), mat('stand', '2b3040'))
def lamp(kind, e, rot, **k):
    l = bpy.data.lights.new(kind, kind); l.energy = e
    for a, v in k.items(): setattr(l, a, v)
    o = link(bpy.data.objects.new(kind, l)); o.rotation_euler = rot; return o
lamp('SUN', 3.6, (math.radians(38), math.radians(28), 0), angle=.05)
w = bpy.data.worlds.get('NK sky') or bpy.data.worlds.new('NK sky'); scene.world = w
if not w.node_tree: w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.45, .62, .85, 1); bg.inputs[1].default_value = .55

# ── bake each move
def pose_at(p):
    J = F.joints(p, 0); low = min((co[ix] @ INV0[b].T @ np.array(J[b]).T)[:, 2].min() for b, ix in IX.items())
    lift = Matrix.Translation((0, 0, p.get('air', 0) - low)); return {b: lift @ J[b] for b in ORDER}
def key(J, f):
    P = {b: J[b] @ J0[b].inverted() @ REST[b] for b in ORDER}
    for b in ORDER:
        local = REST[PARENT[b]].inverted() @ REST[b] if b in PARENT else REST[b]
        m = local.inverted() @ (P[PARENT[b]].inverted() if b in PARENT else Matrix()) @ P[b]; pb = arm.pose.bones[b]; q = m.to_quaternion()
        if b in LAST and q.dot(LAST[b]) < 0: q.negate()
        LAST[b] = q.copy(); pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f)
        if b == 'pelvis': pb.location = m.to_translation(); pb.keyframe_insert('location', frame=f)
# name, poses, how he gets the ball: frame it reaches his hands and where it came from / frame it leaves and how fast
join = lambda a, *b: sum([x[1:] for x in b], list(a))
g, m_ = A, mirror
CLIPS = [('Diving save', join(g['dive'], g['gather'], g['gkrise']), 10, None), ('One hand', join(m_(g['palm']), [m_(g['palm'])[-1]] * 6, m_(g['getup'])), 10, 'palm'),
         ('Low stop', join(m_(g['divelow']), m_(g['gather']), m_(g['gkrise'])), 9, None), ('Lunge', g['lunge'], 7, None),
         ('Smother', join(g['smother'], [g['smother'][-1]] * 5, g['gkrise']), 6, None), ('Overarm throw', g['gkthrow'], None, (14, (.62, 0, .16))), ('Punt', g['gkpunt'], None, (14, (.75, 0, .52)))]
LAST, start = {}, 1; scene.render.fps = 30; TRACKS = {}
arm.animation_data_create(); ball.animation_data_create()
for title, poses, caught, away in CLIPS:
    act = bpy.data.actions.new('GK ' + title); act.use_fake_user = True; arm.animation_data.action = act
    bact = bpy.data.actions.new('GK ball ' + title); bact.use_fake_user = True; ball.animation_data.action = bact; at = []
    full = [poses[0]] * 8 + poses + [poses[-1]] * 8; hands = []
    for i, p in enumerate(full):
        J = pose_at(p); key(J, i + 1); hands.append(F.held(J, p))
    for i in range(len(full)):
        k = i - 8
        if caught is not None:
            if k < caught: u = caught - k; h = hands[caught + 8]; pos = h + Vector((u * .95, u * .05, 0)); pos.z = max(F.BALL, h.z - u * .02 - (.0 if h.z > 1 else 0))
            elif away == 'palm': u = k - caught; h = hands[caught + 8]; pos = h + Vector((u * .10, u * .42, 0)); pos.z = max(F.BALL, h.z + u * .14 - u * u * .016)
            else: pos = hands[i]
        else:
            hit, v = away; u = k - hit
            pos = hands[i] if u <= 0 else hands[hit + 8] + Vector((v[0] * u, v[1] * u, v[2] * u - .011 * u * u))
        pos = pos.copy(); pos.z = max(F.BALL, pos.z); ball.location = pos; ball.keyframe_insert('location', frame=i + 1)
        ball.rotation_euler = (0, i * .35 if (caught is not None and k < caught) or (caught is None and k > away[0]) else 0, 0); ball.keyframe_insert('rotation_euler', frame=i + 1)
    TRACKS[title] = (act, bact, len(full), start); scene.timeline_markers.new(title, frame=start); start += len(full) + 4
for ob, n in ((arm, 0), (ball, 1)):                     # all moves one after another on the timeline
    ob.animation_data.action = None; tr = ob.animation_data.nla_tracks.new(); tr.name = 'Moves'
    for title, t in TRACKS.items(): s = tr.strips.new(title, t[3], t[n]); s.extrapolation = 'HOLD'
scene.frame_start, scene.frame_end = 1, start - 5
def camera(name, at, look, lens):
    c = link(bpy.data.objects.new(name, bpy.data.cameras.new(name))); c.data.lens = lens; c.location = at
    c.rotation_euler = (Vector(look) - c.location).to_track_quat('-Z', 'Y').to_euler(); return c
FRONT, SIDE = camera('Camera front', (12.5, -3.2, 2.3), (0, 0, 1.45), 62), camera('Camera side', (3.6, -12.5, 2.6), (1.3, 0, 1.75), 58)
scene.camera = FRONT
for m in scene.timeline_markers: m.camera = SIDE if m.name in ('Overarm throw', 'Punt') else FRONT      # the view changes by itself
scene.render.resolution_x, scene.render.resolution_y = 1280, 720
scene.render.engine = 'BLENDER_EEVEE'
scene.view_settings.view_transform = 'Standard'
print({k: (t[3], t[2]) for k, t in TRACKS.items()})
