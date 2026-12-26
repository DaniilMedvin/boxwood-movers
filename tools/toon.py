"""Герои и вещи Boxwood: черепаха-перевозчик, заяц-клиент, мебель. Единицы — метры."""
import math
import random

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

rnd = random.Random(7)
scene = bpy.context.scene
V = Vector


def lin(h):
    return tuple(((c / 12.92) if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))) + (1,)


def start(samples, width, height, scale):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    r, c = scene.render, scene.cycles
    r.engine = "CYCLES"
    c.samples, c.use_denoising, c.use_adaptive_sampling, c.adaptive_threshold = samples, True, True, 0.03
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces = 5, 3, 2
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 5
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    r.resolution_x, r.resolution_y, r.resolution_percentage = width, height, int(scale * 100)
    r.image_settings.file_format = "PNG"


MATS = {}


def mat(color, rough=0.6, grain=0.0, scale=30, vary=0.0, coat=0.0, soft=0.0, glow=0.0, metal=0.0):
    key = (color, rough, grain, scale, vary, coat, soft, glow, metal)
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new(color)
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Metallic"].default_value = metal
    b.inputs["Subsurface Weight"].default_value = soft
    b.inputs["Subsurface Scale"].default_value = 0.05
    if glow:
        b.inputs["Emission Color"].default_value = lin(color)
        b.inputs["Emission Strength"].default_value = glow
    if grain or vary:
        co = t.nodes.new("ShaderNodeTexCoord")
        n = t.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = 4
        t.links.new(co.outputs["Object"], n.inputs["Vector"])
        if grain:
            bump = t.nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = grain
            bump.inputs["Distance"].default_value = 0.02
            t.links.new(n.outputs[0], bump.inputs["Height"])
            t.links.new(bump.outputs[0], b.inputs["Normal"])
        if vary:
            n2 = t.nodes.new("ShaderNodeTexNoise")
            n2.inputs["Scale"].default_value = scale / 8
            hsv = t.nodes.new("ShaderNodeHueSaturation")
            hsv.inputs["Color"].default_value = lin(color)
            mp = t.nodes.new("ShaderNodeMapRange")
            mp.inputs["From Min"].default_value, mp.inputs["From Max"].default_value = 0.3, 0.7
            mp.inputs["To Min"].default_value, mp.inputs["To Max"].default_value = 1 - vary, 1 + vary
            t.links.new(co.outputs["Object"], n2.inputs["Vector"])
            t.links.new(n2.outputs[0], mp.inputs["Value"])
            t.links.new(mp.outputs[0], hsv.inputs["Value"])
            t.links.new(hsv.outputs[0], b.inputs["Base Color"])
    MATS[key] = m
    return m


def group(name="group", at=(0, 0, 0), turn=0.0, size=1.0, tilt=0.0):
    e = bpy.data.objects.new(name, None)
    scene.collection.objects.link(e)
    e.location, e.rotation_euler, e.scale = at, (0, tilt, turn), (size,) * 3
    return e


def add(bm_or_mesh, material, at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), parent=None, smooth=True):
    if isinstance(bm_or_mesh, bmesh.types.BMesh):
        me = bpy.data.meshes.new("m")
        bm_or_mesh.to_mesh(me)
        bm_or_mesh.free()
    else:
        me = bm_or_mesh
    if material:
        me.materials.clear()
        me.materials.append(material)
    if smooth:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    o = bpy.data.objects.new("o", me)
    scene.collection.objects.link(o)
    o.location, o.rotation_euler, o.scale = at, rot, scale
    o.parent = parent
    return o


def ball(at, r, material, parent=None, rot=(0, 0, 0), seg=40):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1)
    return add(bm, material, at, rot, r if hasattr(r, "__len__") else (r,) * 3, parent)


def box(size, at, material, parent=None, rot=(0, 0, 0), bevel=0.02, seg=3):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * 0.49), segments=seg, affect="EDGES", profile=0.5)
    o = add(bm, material, at, rot, parent=parent)
    o.modifiers.new("n", "WEIGHTED_NORMAL")
    return o


def rod(at, r, h, material, parent=None, rot=(0, 0, 0), r2=None, seg=32, bevel=0.01):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if bevel:
        rims = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-5]
        bmesh.ops.bevel(bm, geom=rims, offset=bevel, segments=2, affect="EDGES")
    o = add(bm, material, at, rot, parent=parent)
    o.modifiers.new("n", "WEIGHTED_NORMAL")
    return o


def tube(points, r, material, parent=None, closed=False):
    """Плавная трубка по точкам; r — число или радиус в каждой точке"""
    c = bpy.data.curves.new("t", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps, c.resolution_u = "3D", 1, 6, True, 10
    s = c.splines.new("NURBS")
    s.points.add(len(points) - 1)
    for i, p in enumerate(points):
        s.points[i].co = (*p, 1)
        s.points[i].radius = r[i] if hasattr(r, "__len__") else r
    s.use_endpoint_u, s.order_u, s.use_cyclic_u = not closed, min(4, len(points)), closed
    c.materials.append(material)
    o = bpy.data.objects.new("t", c)
    scene.collection.objects.link(o)
    o.parent = parent
    return o


def fuse(parts, material, voxel=0.02, smooth=12, parent=None):
    """Слить части в одно мягкое тело"""
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    for o in parts:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(deps), depsgraph=deps)
        me.transform(o.matrix_world)
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    for o in parts:
        bpy.data.objects.remove(o)
    o = add(bm, material, parent=parent)
    k = o.modifiers.new("r", "REMESH")
    k.mode, k.voxel_size, k.use_smooth_shade = "VOXEL", voxel, True
    k = o.modifiers.new("s", "SMOOTH")
    k.factor, k.iterations = 0.5, smooth
    return o


def half_ball(at, r, material, parent, rot):
    """Веко: половина сферы, срез по z=0"""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=r)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_inner=True)
    o = add(bm, material, at, rot, parent=parent)
    k = o.modifiers.new("t", "SOLIDIFY")
    k.thickness = r * 0.12
    return o


def eye(at, r, look, parent, lid=None, open_=0.35, pupil=0.45, iris="2b2118", roll=0.0):
    """Глаз смотрит вдоль look; open_ — наклон века: −0.5 широко, 0.5 сонно"""
    ball(at, r, mat("fbfaf5", 0.12, coat=0.6), parent)
    d = V(look).normalized()
    q = d.to_track_quat("Z", "Y").to_euler()
    ball(V(at) + d * r * 0.7, (r * pupil, r * pupil, r * 0.36), mat(iris, 0.08, coat=1), parent, q)
    ball(V(at) + d * r * 1.0 + V((0.02 * r, -0.1 * r, r * 0.2)), r * 0.09, mat("ffffff", 0.2, glow=1), parent, seg=12)
    if lid:
        yaw = math.atan2(d.y, d.x)
        half_ball(at, r * 1.1, lid, parent, Euler((roll, open_, yaw)))


# ---------- Черепаха, смотрит вдоль +x ----------
SKIN = "8fb04a"
LEAF = "1f7a43"


def shell(parent, at, size, base="7c4a22", groove="3d2412"):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
    out = bmesh.new()
    for v in bm.verts:
        if v.co.z < -0.12:
            continue
        ring = [f.calc_center_median().normalized() for f in v.link_faces]
        n = v.co.normalized()
        a = n.orthogonal().normalized()
        b = n.cross(a)
        ring.sort(key=lambda p: math.atan2(p.dot(b), p.dot(a)))
        out.faces.new([out.verts.new(p) for p in ring])
    bm.free()
    for f in out.faces[:]:
        c = f.calc_center_median()
        for v in f.verts:
            v.co = c + (v.co - c) * 0.95
    r = bmesh.ops.extrude_discrete_faces(out, faces=out.faces[:])
    for f in r["faces"]:
        c = f.calc_center_median()
        n = c.normalized()
        for v in f.verts:
            v.co = c + (v.co - c) * 0.8 + n * 0.07
    r = bmesh.ops.inset_individual(out, faces=r["faces"], thickness=0.09, depth=0.015)
    o = add(out, mat(base, 0.42, 0.25, 16, 0.22, coat=0.35), at, scale=size, parent=parent)
    k = o.modifiers.new("s", "SUBSURF")
    k.levels = k.render_levels = 2
    ball(V(at) + V((0, 0, 0.06)), (size[0] * 0.985, size[1] * 0.985, size[2] * 0.93), mat(groove, 0.7), parent)


def turtle(parent, look=(1, -0.6, 0.05), step=0.16, calm=-0.68, cap=True):
    skin = mat(SKIN, 0.5, 0.18, 26, 0.12, soft=0.12)
    dark = mat("6f8f36", 0.55, 0.2, 30, 0.1)
    shell(parent, (0, 0, 0.82), (1.0, 0.8, 0.66))
    rim = [(1.06 * math.cos(a), 0.86 * math.sin(a), 0.75 + 0.03 * math.cos(2 * a)) for a in (i * math.tau / 24 for i in range(24))]
    tube(rim, 0.085, mat("a8692f", 0.4, 0.2, 20, 0.15, coat=0.3), parent, closed=True)
    ball((0, 0, 0.62), (0.99, 0.79, 0.5), mat("e2c983", 0.6, 0.1, 20), parent)
    parts = []
    for x, y, s in ((0.6, -0.5, step), (0.6, 0.5, -step), (-0.6, -0.5, -step), (-0.6, 0.5, step)):
        lift = 0.07 if s > 0 else 0
        parts.append(tube([(x, y * 0.7, 0.72), (x + s * 0.3, y, 0.5), (x + s, y * 1.08, 0.24 + lift), (x + s * 1.2, y * 1.1, 0.1 + lift)], [0.2, 0.2, 0.17, 0.19], skin))
        parts.append(ball((x + s * 1.2 + 0.05, y * 1.1, 0.09 + lift), (0.24, 0.2, 0.09), skin))
        for k in (-1, 0, 1):
            ball((x + s * 1.2 + 0.25 - abs(k) * 0.03, y * 1.1 + k * 0.1, 0.07 + lift), (0.055, 0.045, 0.045), mat("f0e2b8", 0.4), parent, seg=16)
    parts.append(tube([(0.7, 0, 0.72), (1.0, 0, 0.76), (1.22, 0, 0.98), (1.32, 0, 1.24)], [0.24, 0.2, 0.17, 0.18], skin))
    parts.append(ball((1.4, 0, 1.38), (0.3, 0.27, 0.25), skin))
    parts.append(ball((1.62, 0, 1.29), (0.22, 0.225, 0.165), skin))
    parts.append(tube([(-0.9, 0, 0.7), (-1.15, 0, 0.62), (-1.3, 0.04, 0.5)], [0.11, 0.07, 0.02], skin))
    fuse(parts, skin, 0.022, 10, parent)
    # Улыбка по морде и ноздри
    arc = []
    for i in range(15):
        a = math.radians(-105 + 15 * i)
        arc.append((1.62 + 0.222 * math.cos(a), 0.226 * math.sin(a), 1.225 + 0.1 * abs(math.sin(a)) ** 3))
    tube(arc, 0.011, mat("3c4a1c", 0.7), parent)
    for y in (-1, 1):
        ball((1.815, y * 0.06, 1.345), (0.014, 0.018, 0.012), mat("3c4a1c", 0.8), parent, seg=12)
        eye((1.5, y * 0.155, 1.53), 0.135, look, parent, dark, calm, 0.42)
    if cap:
        c = group("cap", (1.29, 0, 1.6), tilt=-0.12)
        c.parent = parent
        half_ball((0, 0, -0.02), 0.255, mat(LEAF, 0.75, 0.3, 90), c, (0, 0, 0))
        tube([(0.25 * math.cos(a), 0.25 * math.sin(a), 0) for a in (i * math.tau / 20 for i in range(20))], 0.018, mat("176035", 0.75), c, closed=True)
        ball((0.27, 0, 0.0), (0.2, 0.2, 0.022), mat("176035", 0.7), c)
        ball((0, 0, 0.24), 0.026, mat("176035", 0.7), c, seg=12)
        box((0.012, 0.13, 0.09), (0.236, 0, 0.09), mat("f5f3ea", 0.8), c, (0, -0.42, 0), 0.004)
    # Поднос под вещи и ремни
    box((1.62, 1.24, 0.06), (-0.03, 0, 1.47), mat("b98a52", 0.6, 0.3, 12, 0.12), parent, bevel=0.02)
    for x in (-0.42, 0.42):
        tube([(x, -0.64, 1.45), (x * 1.15, -0.85, 1.05), (x * 1.2, -0.92, 0.72)], 0.028, mat("d8512f", 0.7), parent)
        tube([(x, 0.64, 1.45), (x * 1.15, 0.85, 1.05), (x * 1.2, 0.92, 0.72)], 0.028, mat("d8512f", 0.7), parent)


# ---------- Заяц, смотрит вдоль +x ----------
def hare(parent, look=(1, -0.4, 0.3), paper=True, arms="hold", lean=0.0):
    fur = mat("c98f5a", 0.8, 0.45, 60, 0.1, soft=0.1)
    pale = mat("f3dfc2", 0.85, 0.4, 60, soft=0.1)
    parts = [ball((0, 0, 0.52), (0.21, 0.22, 0.3), fur), ball((-0.02, 0, 0.36), (0.25, 0.27, 0.22), fur),
             tube([(0, 0, 0.72), (0.02 + lean, 0, 0.9)], [0.11, 0.1], fur),
             ball((0.05 + lean, 0, 1.08), (0.23, 0.22, 0.22), fur)]
    for y in (-1, 1):
        parts.append(tube([(0, y * 0.13, 0.3), (0.04, y * 0.16, 0.16), (0.0, y * 0.16, 0.06)], [0.12, 0.08, 0.07], fur))
        parts.append(ball((0.13, y * 0.17, 0.05), (0.23, 0.09, 0.055), fur))
        parts.append(tube([(0.02 + lean, y * 0.09, 1.2), (-0.03 + lean, y * 0.13, 1.42), (-0.06 + lean, y * 0.17, 1.62), (-0.02 + lean + (0.16 if y > 0 else 0), y * 0.2, 1.8 - (0.1 if y > 0 else 0))], [0.05, 0.085, 0.08, 0.02], fur))
    body = fuse(parts, fur, 0.018, 8, parent)
    for y in (-1, 1):
        tube([(0.065 + lean, y * 0.1, 1.27), (0.045 + lean, y * 0.135, 1.42), (0.015 + lean, y * 0.172, 1.6)], [0.012, 0.04, 0.012], mat("e89a86", 0.7), parent)
        hand = (0.36, y * 0.13, 0.62) if arms == "hold" else (0.2, y * 0.34, 1.0)
        elbow = (0.14, y * 0.32, 0.5) if arms == "hold" else (0.08, y * 0.4, 0.68)
        fuse([tube([(0, y * 0.17, 0.7), elbow, hand], [0.06, 0.05, 0.05], fur), ball(hand, 0.066, fur)], fur, 0.014, 6, parent)
        eye((0.2 + lean, y * 0.1, 1.17), 0.115, look, parent, pupil=0.24)
        tube([(0.23 + lean, y * 0.05, 1.36), (0.2 + lean, y * 0.12, 1.325), (0.15 + lean, y * 0.19, 1.26)], 0.013, mat("6b4322", 0.8), parent)
        ball((0.23 + lean, y * 0.05, 0.99), (0.07, 0.07, 0.055), pale, parent)
        box((0.02, 0.036, 0.07), (0.285 + lean, y * 0.02, 0.925), mat("fffdf5", 0.3), parent, bevel=0.008)
    ball((0.3 + lean, 0, 1.035), (0.032, 0.042, 0.028), mat("d9705c", 0.3, coat=0.5), parent)
    ball((0.1, 0, 0.48), (0.145, 0.16, 0.24), pale, parent)
    ball((-0.26, 0, 0.32), 0.085, pale, parent)
    if paper:
        # Смета, за которую он держится двумя лапами
        bm = bmesh.new()
        rows = [(0.36, 0.86), (0.37, 0.7), (0.385, 0.55), (0.39, 0.38), (0.42, 0.24), (0.5, 0.16), (0.58, 0.17)]
        vs = [[bm.verts.new((x, y, z)) for y in (-0.14, 0.14)] for x, z in rows]
        for a, b in zip(vs, vs[1:]):
            bm.faces.new((a[0], a[1], b[1], b[0]))
        o = add(bm, mat("fbfaf4", 0.8), parent=parent)
        k = o.modifiers.new("s", "SUBSURF")
        k.levels = k.render_levels = 3
        for i in range(5):
            box((0.004, 0.18 if i % 2 else 0.12, 0.012), (0.372 + i * 0.004, 0, 0.8 - i * 0.05), mat("8a918c", 0.8), parent, bevel=0)


# ---------- Вещи: начало координат внизу по центру, возвращают размер ----------
CARD = ("c89a62", "bd8d55", "d2a670")


def carton(p, w=0.5, d=0.4, h=0.36, mark=True):
    box((w, d, h), (0, 0, h / 2), mat(rnd.choice(CARD), 0.8, 0.15, 30, 0.06), p, bevel=0.012)
    box((w + 0.004, 0.06, 0.004), (0, 0, h), mat("e9d3a4", 0.3), p, bevel=0)
    for s in (-1, 1):
        box((0.004, 0.06, h * 0.3), (s * w / 2, 0, h * 0.85), mat("e9d3a4", 0.3), p, bevel=0)
    if mark:
        # Знак компании: квадрат с крышками
        g = mat(LEAF, 0.8)
        s = h * 0.3
        for x0, z0, x1, z1 in ((-s, 0, s, 0), (-s, -s * 1.4, s, -s * 1.4), (-s, 0, -s, -s * 1.4), (s, 0, s, -s * 1.4), (-s * 1.5, s * 0.5, 0, -s * 0.9), (s * 1.5, s * 0.5, 0, -s * 0.9)):
            l = math.hypot(x1 - x0, z1 - z0)
            for y in (-1, 1):
                box((l / 2 + 0.008, 0.004, 0.016), ((x0 + x1) / 4 + 0, y * (d / 2 + 0.001), h * 0.55 + (z0 + z1) / 4), g, p, (0, -math.atan2(z1 - z0, x1 - x0), 0), 0)
    return w, d, h


def big(p): return carton(p)
def mid(p): return carton(p, 0.38, 0.32, 0.28)
def small(p): return carton(p, 0.27, 0.24, 0.2, False)


def legs(p, w, d, h, m, r=0.02):
    for x in (-1, 1):
        for y in (-1, 1):
            rod((x * (w / 2 - 0.04), y * (d / 2 - 0.04), h / 2), r * 0.7, h, m, p, r2=r, seg=16, bevel=0)


def sofa(p, w=1.1, color="d8512f"):
    m = mat(color, 0.85, 0.35, 120, 0.05)
    legs(p, w, 0.5, 0.08, mat("5a3a20", 0.5))
    box((w, 0.5, 0.16), (0, 0, 0.16), m, p, bevel=0.05)
    n = 2 if w > 0.8 else 1
    for i in range(n):
        cw = (w - 0.22) / n
        box((cw - 0.01, 0.4, 0.12), (-w / 2 + 0.11 + cw * (i + 0.5), -0.05, 0.28), m, p, bevel=0.045)
        box((cw - 0.01, 0.13, 0.32), (-w / 2 + 0.11 + cw * (i + 0.5), 0.16, 0.42), m, p, (0.12, 0, 0), 0.05)
    box((w, 0.12, 0.42), (0, 0.22, 0.32), m, p, bevel=0.05)
    for s in (-1, 1):
        box((0.12, 0.5, 0.3), (s * (w / 2 - 0.06), 0, 0.28), m, p, bevel=0.055)
    return w, 0.5, 0.54


def armchair(p):
    sofa(p, 0.6, "3f7f96")
    return 0.6, 0.5, 0.54


def lamp(p):
    brass = mat("c99a3a", 0.25, metal=1.0)
    rod((0, 0, 0.015), 0.12, 0.03, brass, p)
    rod((0, 0, 0.55), 0.011, 1.05, brass, p, bevel=0)
    rod((0, 0, 1.14), 0.17, 0.22, mat("f6e6b8", 0.8, glow=0.35), p, r2=0.1)
    return 0.24, 0.24, 1.25


def bush(p, r=0.24):
    """Самшит в горшке: он и дал имя компании"""
    rod((0, 0, 0.11), 0.1, 0.22, mat("f1efe6", 0.4), p, r2=0.14)
    rod((0, 0, 0.32), 0.018, 0.25, mat("6b4a2c", 0.8), p, bevel=0)
    green(p, (0, 0, 0.4 + r * 0.8), r)
    return 0.28, 0.28, 0.4 + r * 1.8


def flower(p):
    """Цветок в горшке"""
    rod((0, 0, 0.1), 0.1, 0.2, mat("d8512f", 0.5), p, r2=0.14)
    rod((0, 0, 0.42), 0.014, 0.5, mat("4b8a3a", 0.7), p, bevel=0)
    for side in (-1, 1):
        ball((side * 0.1, -0.02, 0.36 + side * 0.04), (0.11, 0.045, 0.02), mat("4b9440", 0.6), p, (0, -side * 0.6, 0), seg=16)
    for i in range(9):
        a = i * math.tau / 9
        ball((0.13 * math.cos(a), -0.02, 0.72 + 0.13 * math.sin(a)), (0.085, 0.022, 0.045), mat("f6c22d", 0.6), p, (0, -a, 0), seg=16)
    ball((0, -0.03, 0.72), (0.085, 0.045, 0.085), mat("7a4a2a", 0.8), p, seg=20)
    return 0.28, 0.28, 0.94


def drawers(p):
    w = mat("3f7f96", 0.5, 0.15, 10, 0.05)
    box((0.86, 0.36, 0.44), (0, 0, 0.22), w, p, bevel=0.015)
    for x in (-0.21, 0.21):
        for z in (0.12, 0.32):
            box((0.38, 0.02, 0.17), (x, -0.18, z), mat("f4f3ee", 0.45), p, bevel=0.008)
            box((0.12, 0.02, 0.015), (x, -0.2, z), mat("888f8b", 0.3), p, bevel=0.004)
    return 0.86, 0.36, 0.44


def green(p, at, r, color="3f8f3a", sub=5):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts:
        v.co *= 1 + rnd.uniform(-0.05, 0.05)
    return add(bm, mat(color, 0.7, 0.6, 40, 0.25), at, scale=(r,) * 3, parent=p, smooth=False)


def fridge(p):
    m = mat("9fd6cf", 0.25, coat=0.6)
    box((0.46, 0.46, 1.0), (0, 0, 0.52), m, p, bevel=0.06, seg=5)
    box((0.42, 0.02, 0.3), (0, -0.235, 0.82), m, p, bevel=0.01)
    box((0.42, 0.02, 0.58), (0, -0.235, 0.35), m, p, bevel=0.01)
    for z, h in ((0.8, 0.14), (0.5, 0.2)):
        rod((-0.16, -0.265, z), 0.012, h, mat("e8ecea", 0.15, metal=1.0), p, seg=16)
    return 0.46, 0.5, 1.02


def wardrobe(p):
    wood = mat("a8703c", 0.5, 0.25, 10, 0.12)
    legs(p, 0.72, 0.4, 0.08, mat("5a3a20", 0.5))
    box((0.72, 0.4, 0.95), (0, 0, 0.55), wood, p, bevel=0.015)
    for s in (-1, 1):
        box((0.33, 0.02, 0.86), (s * 0.172, -0.205, 0.55), mat("bd8349", 0.5, 0.25, 10, 0.1), p, bevel=0.008)
        ball((s * 0.03, -0.225, 0.55), 0.016, mat("e4c15a", 0.2, metal=1.0), p, seg=12)
    return 0.72, 0.44, 1.03


def rug(p):
    rod((0, 0, 0.1), 0.1, 1.35, mat("b8433a", 0.9, 0.5, 60), p, (0, math.pi / 2, 0))
    for x in (-0.45, 0.45):
        rod((x, 0, 0.1), 0.104, 0.05, mat("f0dfb0", 0.8), p, (0, math.pi / 2, 0), bevel=0)
    for s in (-1, 1):
        rod((s * 0.676, 0, 0.1), 0.07, 0.004, mat("f0dfb0", 0.9), p, (0, math.pi / 2, 0), bevel=0)
    return 1.35, 0.2, 0.2


def chair(p, color="e3b341"):
    m = mat(color, 0.45, coat=0.2)
    legs(p, 0.36, 0.36, 0.4, m, 0.022)
    box((0.38, 0.38, 0.04), (0, 0, 0.42), m, p)
    for x in (-0.15, 0, 0.15):
        rod((x, 0.17, 0.62), 0.014, 0.4, m, p, seg=12, bevel=0)
    box((0.38, 0.04, 0.09), (0, 0.17, 0.83), m, p)
    return 0.38, 0.38, 0.44


def tv(p):
    box((0.46, 0.34, 0.36), (0, 0, 0.2), mat("d98b3a", 0.4, 0.2, 14, 0.1), p, bevel=0.05)
    box((0.32, 0.02, 0.26), (-0.04, -0.17, 0.21), mat("20302c", 0.1, coat=1), p, bevel=0.01)
    for z in (0.28, 0.2):
        rod((0.175, -0.175, z), 0.02, 0.02, mat("f3ead2", 0.4), p, (math.pi / 2, 0, 0), seg=16, bevel=0)
    for s in (-1, 1):
        rod((s * 0.08, 0, 0.5), 0.006, 0.32, mat("dddddd", 0.2, metal=1.0), p, (0, s * 0.5, 0), seg=8, bevel=0)
    return 0.46, 0.34, 0.38


def piano(p):
    m = mat("26231f", 0.12, coat=1)
    box((0.95, 0.3, 0.8), (0, 0.08, 0.42), m, p, bevel=0.015)
    box((0.95, 0.26, 0.09), (0, -0.16, 0.46), m, p, bevel=0.012)
    box((0.85, 0.15, 0.02), (0, -0.2, 0.508), mat("fbf8ee", 0.3), p, bevel=0.003)
    for i in range(14):
        if i % 7 not in (2, 6):
            box((0.026, 0.09, 0.025), (-0.39 + i * 0.06, -0.17, 0.525), mat("111111", 0.3), p, bevel=0.003)
    return 0.95, 0.5, 0.82


def desk(p):
    top = mat("e6cfa2", 0.5, 0.15, 10, 0.08)
    box((0.95, 0.5, 0.04), (0, 0, 0.5), top, p, bevel=0.01)
    legs(p, 0.92, 0.48, 0.48, mat("f4f3ee", 0.4))
    box((0.28, 0.44, 0.36), (0.3, 0, 0.3), mat("f4f3ee", 0.45), p, bevel=0.01)
    for z in (0.4, 0.27):
        box((0.12, 0.015, 0.015), (0.3, -0.225, z), mat("888f8b", 0.3), p, bevel=0.004)
    return 0.95, 0.5, 0.52


def monitor(p):
    d = mat("2a2f2d", 0.35)
    rod((0, 0, 0.01), 0.1, 0.02, d, p)
    rod((0, 0.02, 0.1), 0.018, 0.18, d, p, bevel=0)
    box((0.48, 0.035, 0.3), (0, 0, 0.3), d, p, bevel=0.012)
    box((0.45, 0.004, 0.27), (0, -0.0185, 0.3), mat("8fd0b0", 0.15, glow=0.25), p, bevel=0)
    return 0.3, 0.2, 0.46


def swivel(p, color="3f7f96"):
    d, m = mat("2a2f2d", 0.4), mat(color, 0.85, 0.3, 120)
    for i in range(5):
        a = i * math.tau / 5
        rod((0.1 * math.cos(a), 0.1 * math.sin(a), 0.06), 0.013, 0.2, d, p, (0, math.pi / 2, a), seg=10, bevel=0)
        ball((0.19 * math.cos(a), 0.19 * math.sin(a), 0.03), 0.03, d, p, seg=12)
    rod((0, 0, 0.2), 0.02, 0.28, d, p, bevel=0)
    box((0.4, 0.38, 0.08), (0, 0, 0.37), m, p, bevel=0.035)
    box((0.36, 0.06, 0.4), (0, 0.19, 0.66), m, p, (-0.1, 0, 0), 0.028)
    return 0.4, 0.4, 0.42


def shelf(p):
    w = mat("f4f3ee", 0.45)
    for x in (-0.36, 0.36):
        box((0.03, 0.3, 1.1), (x, 0, 0.55), w, p, bevel=0.005)
    box((0.72, 0.015, 1.1), (0, 0.14, 0.55), w, p, bevel=0)
    colors = ("d8512f", "1f7a43", "e3b341", "3f7f96", "f1e3c0")
    for i in range(4):
        z = 0.02 + i * 0.355
        box((0.72, 0.3, 0.025), (0, 0, z), w, p, bevel=0.004)
        if i < 3:
            for k in range(8):
                box((0.066, 0.22, 0.27), (-0.29 + k * 0.083, -0.01, z + 0.15), mat(colors[(k * 3 + i) % 5], 0.6), p, bevel=0.006)
    return 0.75, 0.3, 1.1


def printer(p):
    box((0.46, 0.4, 0.26), (0, 0, 0.13), mat("e9eae5", 0.4), p, bevel=0.03)
    box((0.36, 0.2, 0.02), (0, -0.2, 0.1), mat("2a2f2d", 0.4), p, bevel=0.005)
    box((0.28, 0.2, 0.008), (0, -0.23, 0.118), mat("ffffff", 0.8), p, bevel=0)
    box((0.3, 0.2, 0.05), (0, 0.05, 0.28), mat("2a2f2d", 0.4), p, bevel=0.01)
    return 0.46, 0.42, 0.3


class Stack:
    """Ставит вещи друг на друга: каждая опускается на то, что под ней"""

    def __init__(self, parent, base=1.5):
        self.parent, self.base, self.tops = parent, base, []

    def put(self, item, x, y, turn=0.0, z=None, tilt=0.0, size=1.0):
        g = group("item", turn=turn, size=size)
        g.parent = self.parent
        w, d, h = (v * size for v in item(g))
        c, s = abs(math.cos(turn)), abs(math.sin(turn))
        hx, hy = (w * c + d * s) / 2 - 0.03, (w * s + d * c) / 2 - 0.03
        low = max([t for a, b, p, q, t in self.tops if abs(a - x) < p + hx and abs(b - y) < q + hy] or [self.base]) if z is None else z
        g.location, g.rotation_euler = (x, y, low), (0, tilt, turn)
        self.tops.append((x, y, hx, hy, low + h))
        return g


# Каждый уровень добавляется к предыдущим: 1–5 комнат или кабинетов
FLAT = [
    [(big, -0.52, -0.32), (big, -0.52, 0.32, 0.05), (armchair, 0.02, -0.3, 0.08), (small, -0.5, -0.3, 0.2), (lamp, 0.66, 0.3), (mid, -0.52, 0.3, -0.1)],
    [(tv, 0.08, 0.32, 0.1), (bush, 0.6, -0.3), (small, 0.08, 0.34, 0.3)],
    [(sofa, -0.14, -0.28, -0.03), (rug, -0.14, 0.34, 0.02), (mid, -0.4, 0.33, 0.15)],
    [(fridge, -0.46, -0.12, 0.08), (wardrobe, 0.18, -0.1, -0.05)],
    [(piano, -0.12, -0.08, 0.04), (mid, -0.36, -0.02, 0.2), (tv, 0.2, 0.0, 0.1), (small, 0.6, 0.34, 0.3, 1.5)],
]
OFFICE = [
    [(desk, -0.22, -0.32, 0.02), (big, -0.5, 0.34), (monitor, -0.42, -0.26, 0.1), (swivel, 0.54, -0.2, 0.5)],
    [(shelf, 0.12, 0.42), (printer, -0.5, 0.34, 0.05), (bush, 0.0, -0.3)],
    [(drawers, 0.08, 0.42, 0.02), (big, -0.08, 0.42, 0.05), (monitor, 0.36, 0.4, -0.2)],
    [(mid, -0.08, 0.42, -0.1, None, 0, 1.12), (swivel, -0.08, 0.42, 0.4)],
    [(flower, -0.08, 0.38), (big, -0.62, 0.34, -0.03), (small, -0.62, 0.34, 0.2)],
]


def load(parent, kind, n):
    global rnd
    rnd = random.Random(7)
    s = Stack(parent)
    for level in (FLAT if kind == "flat" else OFFICE)[:n]:
        for item in level:
            s.put(*item)
    return max(t[4] for t in s.tops)


def sun(rot, power, angle=6, color=(1, 0.93, 0.82)):
    l = bpy.data.lights.new("sun", "SUN")
    l.energy, l.angle, l.color = power, math.radians(angle), color
    o = bpy.data.objects.new("sun", l)
    o.rotation_euler = [math.radians(a) for a in rot]
    scene.collection.objects.link(o)


def area(at, to, size, power, color=(1, 1, 1)):
    l = bpy.data.lights.new("area", "AREA")
    l.energy, l.size, l.color = power, size, color
    o = bpy.data.objects.new("area", l)
    o.location = at
    o.rotation_euler = (V(to) - V(at)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


def sky(top, low, strength=1.0):
    w = bpy.data.worlds.new("w")
    scene.world = w
    w.use_nodes = True
    t = w.node_tree
    g = t.nodes.new("ShaderNodeTexCoord")
    s = t.nodes.new("ShaderNodeSeparateXYZ")
    r = t.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = lin(low), lin(top)
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.0, 0.26
    t.links.new(g.outputs["Generated"], s.inputs[0])
    t.links.new(s.outputs["Z"], r.inputs[0])
    t.links.new(r.outputs[0], t.nodes["Background"].inputs[0])
    t.nodes["Background"].inputs[1].default_value = strength


def shoot(path, at, to, lens):
    c = bpy.data.cameras.new("c")
    c.lens = lens
    o = bpy.data.objects.new("c", c)
    o.location = at
    o.rotation_euler = (V(to) - V(at)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)
    scene.camera = o
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
