"""Вещи на поддоне для плиток услуг. … --python tools/pallet.py -- <папка> <flat|office|packing> <-> <выборки> <масштаб>"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from toon import *  # noqa: F403

out, name, _, samples, scale = sys.argv[sys.argv.index("--") + 1:]
start(int(samples), 1200, 1000, float(scale))
scene.render.film_transparent = True
scene.render.image_settings.color_mode = "RGBA"
sky("cfe4f2", "e9f2e4", 0.75)
sun((48, 8, 28), 3.2, 14)
area((4, -5, 4), (0, 0, 0.8), 4, 160, (0.9, 0.95, 1))
TOP = 0.2


def pallet(p, w=2.1, d=1.35):
    m = mat("c99a5e", 0.8, 0.25, 14, 0.08)
    for i in range(7):
        box((w, d / 7 - 0.035, 0.035), (0, (i - 3) * d / 7, TOP - 0.0175), m, p, bevel=0.008)
    for x in (-1, 0, 1):
        box((0.12, d, 0.03), (x * (w / 2 - 0.06), 0, TOP - 0.05), m, p, bevel=0.006)
        for y in (-1, 0, 1):
            box((0.13, 0.14, 0.1), (x * (w / 2 - 0.065), y * (d / 2 - 0.08), 0.085), m, p, bevel=0.01)
        box((0.12, d, 0.03), (x * (w / 2 - 0.06), 0, 0.02), m, p, bevel=0.006)


def open_box(p, w=0.62, d=0.5, h=0.42):
    """Открытая коробка с посудой: створки в стороны, как на логотипе"""
    m, t = mat("cf9d62", 0.8, 0.15, 30, 0.06), 0.014
    box((w, d, t), (0, 0, t / 2), m, p, bevel=0)
    for s in (-1, 1):
        box((t, d, h), (s * w / 2, 0, h / 2), m, p, bevel=0.003)
        box((w, t, h), (0, s * d / 2, h / 2), m, p, bevel=0.003)
        a = 0.62
        box((d * 0.5, d, t), (s * (w / 2 + d * 0.25 * math.cos(a)), 0, h + d * 0.25 * math.sin(a)), m, p, (0, -s * a, 0), 0.003)
        box((w, d * 0.42, t), (0, s * (d / 2 + d * 0.21 * math.cos(1.0)), h + s * -0.0 + (d * 0.21 * math.sin(1.0) if s > 0 else -d * 0.21 * math.sin(1.0))), m, p, (1.0 if s > 0 else 1.0, 0, 0), 0.003)
    paper = mat("f6f2e6", 0.9, 0.3, 12)
    for _ in range(26):
        ball((rnd.uniform(-w / 2 + 0.09, w / 2 - 0.09), rnd.uniform(-d / 2 + 0.09, d / 2 - 0.09), h - 0.1 + rnd.uniform(-0.03, 0.03)), rnd.uniform(0.06, 0.085), paper, p, seg=10)
    # Чайник и чашка в бумаге
    c = mat("d8512f", 0.25, coat=0.6)
    ball((-0.1, 0, h + 0.05), (0.14, 0.14, 0.12), c, p)
    ball((-0.1, 0, h + 0.18), 0.026, c, p, seg=16)
    tube([(0.01, 0, h + 0.03), (0.09, 0, h + 0.06), (0.13, 0, h + 0.14)], 0.022, c, p)
    tube([(-0.21, 0, h + 0.1), (-0.3, 0, h + 0.09), (-0.29, 0, h - 0.0), (-0.21, 0, h)], 0.015, c, p)
    k = mat("3f7f96", 0.3, coat=0.5)
    rod((0.19, -0.1, h + 0.02), 0.055, 0.13, k, p, r2=0.07)
    return w, d, h


def wrap(p):
    """Рулон пузырчатой плёнки"""
    rod((0, 0, 0.36), 0.19, 0.72, mat("cfe6f0", 0.25, 0.9, 90, coat=0.4), p, bevel=0.02)
    rod((0, 0, 0.365), 0.06, 0.74, mat("b98a55", 0.8), p, bevel=0.004)
    return 0.38, 0.38, 0.73


def tape(p, color="e3b341"):
    for r, h, c, k in ((0.11, 0.07, color, 0.3), (0.07, 0.074, "b98a55", 0.8), (0.055, 0.078, "4a3524", 0.9)):
        rod((0, 0, h / 2), r, h, mat(c, k), p, bevel=0.004)
    return 0.22, 0.22, 0.072


pallet(group("pallet"))
s = Stack(None, TOP)
if name == "flat":
    s.put(wardrobe, -0.62, 0.36, 0.03, size=1.2)
    s.put(mid, -0.72, 0.36, 0.15)
    s.put(fridge, 0.3, 0.38, -0.03, TOP, size=1.2)
    s.put(lamp, 0.86, 0.42)
    s.put(sofa, -0.3, -0.24, 0.04, size=1.05)
    s.put(armchair, 0.66, -0.3, -0.3, TOP, size=1.05)
elif name == "office":
    s.put(shelf, -0.55, 0.45, 0.02, size=1.2)
    s.put(big, 0.2, 0.42, 0.04, size=1.1)
    s.put(printer, 0.2, 0.42, -0.05)
    s.put(bush, 0.78, 0.42, size=1.15)
    s.put(desk, -0.35, -0.25, 0.03, size=1.15)
    s.put(monitor, -0.52, -0.2, 0.1, size=1.1)
    s.put(small, -0.02, -0.25, -0.15)
    s.put(swivel, 0.62, -0.25, 0.45, size=1.1)
else:
    s.put(big, -0.62, 0.38, 0.03, size=1.15)
    s.put(big, -0.62, 0.38, -0.06, size=1.05)
    s.put(mid, -0.62, 0.38, 0.12)
    s.put(big, 0.02, 0.42, 0.04, size=1.1)
    s.put(mid, 0.02, 0.42, 0.1, size=1.1)
    s.put(wrap, 0.7, 0.36, size=1.15)
    s.put(open_box, -0.28, -0.3, 0.06, size=1.1)
    s.put(tape, 0.42, -0.42, 0.2, size=1.1)
    s.put(tape, 0.43, -0.42, 0.6, size=1.1)
    s.put(small, 0.8, -0.28, 0.35, size=1.15)

floor = bpy.data.meshes.new("f")
floor.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)])
f = add(floor, mat("ffffff"))
f.is_shadow_catcher = True
shoot(f"{out}/pallet-{name}.png", (4.6, -8.6, 3.6), (0.05, 0, 0.82), 100)
