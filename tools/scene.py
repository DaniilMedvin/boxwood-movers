"""Сцены для первого экрана. … --python tools/scene.py -- <папка> <road|stairs|office> <-> <выборки> <масштаб>"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from toon import *  # noqa: F403

out, name, _, samples, scale = sys.argv[sys.argv.index("--") + 1:]
start(int(samples), 1800, 1020, float(scale))


def puff(at, size):
    """Облако из слитых шаров"""
    parts = [ball((at[0] + rnd.uniform(-1.6, 1.6) * size, at[1] + rnd.uniform(-0.4, 0.4) * size, at[2] + rnd.uniform(-0.1, 0.45) * size), size * rnd.uniform(0.45, 0.8), mat("ffffff"), seg=20) for _ in range(9)]
    fuse(parts, mat("ffffff", 1, glow=0.35), 0.12 * size, 6).visible_shadow = False


def tree(at, r, h, color):
    rod((at[0], at[1], at[2] + h / 2), r * 0.12, h, mat("7a5230", 0.8, 0.4, 20), r2=r * 0.09, bevel=0)
    green(None, (at[0], at[1], at[2] + h + r * 0.75), r, color, 6)


def house(at, turn, wall, roof, size=1.0):
    g = group("house", at, turn, size)
    box((2.2, 1.8, 1.7), (0, 0, 0.85), mat(wall, 0.8), g, bevel=0.05)
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in ((-1.3, -1.1, 0), (1.3, -1.1, 0), (1.3, 1.1, 0), (-1.3, 1.1, 0), (-1.3, 0, 1.2), (1.3, 0, 1.2))]
    for f in ((0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)):
        bm.faces.new([vs[i] for i in f])
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.05, segments=2, affect="EDGES")
    add(bm, mat(roof, 0.7, 0.3, 14), (0, 0, 1.68), parent=g)
    box((0.3, 0.3, 0.9), (0.6, 0.35, 2.6), mat("e9e2d2", 0.8), g)
    box((0.45, 0.06, 0.95), (0.5, -0.9, 0.5), mat("d8512f", 0.5), g)
    for x in (-0.55,):
        box((0.7, 0.06, 0.6), (x, -0.9, 0.95), mat("ffffff", 0.5), g)
        box((0.6, 0.07, 0.5), (x, -0.9, 0.95), mat("5d8ea3", 0.1, coat=1), g, bevel=0.005)
        for d in ((0.03, 0.08, 0.5), (0.6, 0.08, 0.03)):
            box(d, (x, -0.9, 0.95), mat("ffffff", 0.5), g, bevel=0)


def hill(x, y):
    k = max(0.0, min(1.0, (abs(y - 0.4) - 2.3) / 5))
    k = k * k * (3 - 2 * k)
    return k * (0.55 * math.sin(x * 0.28 + 1.4) * math.cos(y * 0.22) + 0.35 * math.sin(x * 0.11 + y * 0.3) + 0.03 * max(0, y - 3) ** 1.25)


def road():
    sky("2f9be0", "bfe6f5", 1.0)
    sun((50, 10, 38), 4.4, 4, (1, 0.9, 0.74))
    bm = bmesh.new()
    n = 150
    grid = [[bm.verts.new((x, y, hill(x, y))) for x in (-32 + 64 * i / n for i in range(n + 1))] for y in (-7 + 55 * j / n for j in range(n + 1))]
    for a, b in zip(grid, grid[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    add(bm, mat("93b548", 0.95, 0.5, 6, 0.14))
    box((64, 3.1, 0.06), (0, 0.4, 0.0), mat("e3cfa0", 0.95, 0.5, 5, 0.08), bevel=0.02)
    # Пучки травы и камни вдоль дороги
    blades = bmesh.new()
    for _ in range(11):
        a, l = rnd.uniform(0, math.tau), rnd.uniform(0.14, 0.32)
        c, d = V((math.cos(a), math.sin(a), 0)), V((-math.sin(a), math.cos(a), 0)) * 0.014
        o = c * 0.03
        blades.faces.new([blades.verts.new(p) for p in (o - d, o + d, o + c * l * 0.25 + d * 0.6 + V((0, 0, l * 0.7)), o + c * l * 0.55 + V((0, 0, l)))])
    first = add(blades, mat("7da23a", 0.8, vary=0.2, scale=8))
    for _ in range(2600):
        x, y = rnd.uniform(-11, 12), rnd.choice((rnd.uniform(-3.4, -1.2), rnd.uniform(2.0, 9), rnd.uniform(2.0, 3.2)))
        o = bpy.data.objects.new("g", first.data)
        o.location, o.rotation_euler, o.scale = (x, y, hill(x, y)), (0, 0, rnd.uniform(0, 6)), (rnd.uniform(0.6, 1.5),) * 3
        scene.collection.objects.link(o)
    for _ in range(26):
        x, y = rnd.uniform(-9, 9), rnd.choice((rnd.uniform(-1.6, -1.1), rnd.uniform(1.9, 2.4)))
        ball((x, y, 0.03), (rnd.uniform(0.06, 0.16), rnd.uniform(0.06, 0.12), rnd.uniform(0.04, 0.09)), mat("d8d2c0", 0.9, 0.3), seg=12)
    for x, y, r, h, c in ((-6.6, 5.6, 1.0, 1.4, "4b9440"), (-8.6, 8, 1.5, 1.8, "3f8a3c"), (5.9, 6.2, 0.8, 1.2, "5aa048"), (8.8, 9.5, 1.5, 1.9, "478f3e"), (1.0, 15, 1.3, 1.6, "5fa24c"), (-3, 19, 1.6, 1.8, "549a46"), (12, 17, 1.8, 2, "4b9440"), (-13, 17, 2, 2, "57a049")):
        tree((x, y, hill(x, y) - 0.05), r, h, c)
    house((4.4, 12.5, hill(4.4, 12.5) - 0.1), 0.35, "f7efdd", "c9553a", 1.25)
    house((-7.5, 21, hill(-7.5, 21) - 0.1), -0.3, "dfeaf0", "7a4a35", 1.3)
    for at, size in (((-5, 40, 8.6), 1.7), ((6.5, 44, 10.6), 2.0), ((15, 42, 8.2), 1.5), ((-15, 44, 11.5), 2.0)):
        puff(at, size)
    t = group("turtle", (-1.0, 0.35, 0.03), -0.22, 1.15)
    turtle(t, look=(1, -0.12, -0.32))
    load(t, "flat", 3)
    hare(group("hare", (2.0, 0.1, 0.03), math.pi + 0.62, 1.12), look=(1, 0.45, 0.6))
    shoot(f"{out}/road.png", (1.7, -11.6, 1.75), (0.5, 0.4, 1.78), 60)


def stairs():
    sky("f4ead8", "f4ead8", 0.55)
    area((-1.5, -5, 6.5), (0.5, 0.5, 1.5), 3, 620, (1, 0.93, 0.82))
    area((6, -3, 3), (0, 0, 1.5), 3, 170, (0.8, 0.9, 1))
    wall = mat("cfe3d2", 0.95, 0.15, 8)
    box((16, 0.2, 9), (0, 1.75, 2.5), wall, bevel=0)
    box((16, 0.24, 1.0), (0, 1.74, -0.4), mat("7fae8a", 0.6), bevel=0)
    step, rise, m = 0.62, 0.3, mat("e8dcc4", 0.7, 0.25, 14, 0.05)
    for i in range(-9, 11):
        box((step + 0.02, 3.2, rise * 0.96), (i * step, 0.2, i * rise - rise / 2), m, bevel=0.03)
        box((step + 0.02, 3.2, 4), (i * step, 0.24, i * rise - 2.3), mat("d3c3a4", 0.8), bevel=0)
    slope = math.atan2(rise, step)
    # Плинтус-панель и перила у стены
    box((16, 0.1, 0.09), (0, 1.55, 1.45), mat("b06a35", 0.35, 0.2, 10, coat=0.4), rot=(0, -slope, 0), bevel=0.04)
    for i in range(-8, 10, 2):
        rod((i * step, 1.55, i * rise + 0.72), 0.022, 1.4, mat("3b4a42", 0.4), bevel=0)
    # Окно и номер этажа
    box((1.5, 0.12, 1.9), (-3.3, 1.62, 2.35), mat("ffffff", 0.5), bevel=0.02)
    box((1.3, 0.14, 1.7), (-3.3, 1.62, 2.35), mat("8fd0ea", 0.2, glow=0.7), bevel=0)
    for d, at in (((0.07, 0.18, 1.7), (-3.3, 1.6, 2.35)), ((1.3, 0.18, 0.07), (-3.3, 1.6, 2.6)), ((1.7, 0.4, 0.07), (-3.3, 1.55, 1.38))):
        box(d, at, mat("ffffff", 0.5), bevel=0.01)
    g = group("pot", (-3.65, 1.5, 1.41), size=0.75)
    bush(g, 0.22)
    c = bpy.data.curves.new("5", "FONT")
    c.body, c.size, c.extrude, c.bevel_depth, c.align_x = "5", 1.15, 0.03, 0.008, "CENTER"
    c.materials.append(mat("1f7a43", 0.6))
    o = bpy.data.objects.new("5", c)
    o.location, o.rotation_euler = (1.55, 1.6, 2.72), (math.pi / 2, 0, 0)
    scene.collection.objects.link(o)
    t = group("turtle", (-0.15, 0.15, 0.14), size=0.98)
    t.rotation_euler = (0, -slope, 0)
    turtle(t, look=(1, -0.35, 0.05), step=0.1)
    s = Stack(t)
    s.put(fridge, 0.05, -0.05, 0.1, size=1.25)
    s.put(big, -0.5, -0.3, 0.1)
    s.put(mid, -0.5, 0.25, 0.1)
    s.put(small, -0.5, -0.3, 0.4)
    s.put(bush, 0.05, -0.05, size=0.85)
    h = group("hare", (2.45, -0.35, 4 * rise), math.pi + 0.6, 0.98)
    hare(h, look=(1, 0.5, 0.15))
    shoot(f"{out}/stairs.png", (0.9, -10.5, 2.3), (0.35, 0.3, 1.72), 62)


def office():
    sky("fdf6e6", "fdf6e6", 0.6)
    area((-4, -5, 5.5), (0, 0, 1), 3, 520, (1, 0.94, 0.85))
    area((5, -4, 3), (0, 0, 1.4), 3, 150, (0.8, 0.9, 1))
    box((18, 12, 0.1), (0, 0, -0.05), mat("d9b27c", 0.45, 0.15, 6, 0.08, coat=0.2), bevel=0)
    for i in range(-14, 15):
        box((0.012, 12, 0.004), (i * 0.6, 0, 0.001), mat("b98f5b", 0.7), bevel=0)
    box((18, 0.2, 7), (0, 3.2, 3.4), mat("f3ead6", 0.95), bevel=0)
    box((18, 0.26, 0.2), (0, 3.18, 0.1), mat("ffffff", 0.6), bevel=0.01)
    for x in (-4.1, 0.2, 4.5):
        box((3.2, 0.12, 2.9), (x, 3.08, 2.75), mat("ffffff", 0.5), bevel=0.02)
        box((3.0, 0.14, 2.7), (x, 3.08, 2.75), mat("8ccbe8", 0.3, glow=0.75), bevel=0)
        for k in range(5):
            w = rnd.uniform(0.35, 0.65)
            h = rnd.uniform(0.6, 1.7)
            box((w, 0.02, h), (x - 1.2 + k * 0.6, 3.0, 1.42 + h / 2), mat(("5b9db8", "6fb0c6", "4b8ca8")[k % 3], 0.8, glow=0.35), bevel=0)
        for d, at in (((0.06, 0.16, 2.7), (x, 2.98, 2.75)), ((3.4, 0.35, 0.07), (x, 3.0, 1.27))):
            box(d, at, mat("ffffff", 0.5), bevel=0.01)
    s = group("shelf", (-4.6, 2.5, 0), 0.15, 1.7)
    shelf(s)
    bush(group("b1", (3.95, 2.3, 0), size=1.9), 0.26)
    for x, y, a, item in ((4.4, 0.4, 0.3, big), (4.9, 0.9, -0.2, big), (4.55, 0.5, 0.5, mid)):
        g = group("c", (x, y, 0.42 if item is mid else 0), a, 1.2)
        item(g)
    t = group("turtle", (-0.9, 0.3, 0), -0.2, 1.08)
    turtle(t, look=(1, -0.1, -0.25))
    load(t, "office", 3)
    g = group("swivel", (2.15, -0.1, 0), math.pi * 1.5 + 0.6, 1.35)
    swivel(g, "e3b341")
    h = group("hare", (2.17, -0.12, 0.33), math.pi + 0.6, 1.0)
    hare(h, look=(1, 0.45, 0.5))
    shoot(f"{out}/office.png", (1.5, -11, 1.9), (0.45, 0.4, 1.85), 58)


{"road": road, "stairs": stairs, "office": office}[name]()
