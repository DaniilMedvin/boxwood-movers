"""Черепаха с грузом для калькулятора, прозрачный фон. … --python tools/load.py -- <папка> <flat|office|none|hare> <1–5> <выборки> <масштаб>"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from toon import *  # noqa: F403

out, kind, n, samples, scale = sys.argv[sys.argv.index("--") + 1:]
start(int(samples), 1000, 1400, float(scale))
scene.render.film_transparent = True
scene.render.image_settings.color_mode = "RGBA"
sky("cfe4f2", "e9f2e4", 0.75)
sun((48, 8, 28), 3.2, 14)
area((4, -5, 4), (0, 0, 1.4), 4, 160, (0.9, 0.95, 1))
t = group("turtle")
if kind == "hare":
    hare(t, look=(1, 0.5, 0.25))
    t.rotation_euler, t.scale = (0, 0, -0.75), (1.9,) * 3
else:
    turtle(t)
if kind in ("flat", "office"):
    load(t, kind, int(n))
floor = bpy.data.meshes.new("f")
floor.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)])
f = add(floor, mat("ffffff"))
f.is_shadow_catcher = True
shoot(f"{out}/{kind}-{n}.png", (6.4, -9.6, 3.4), (0.2, 0, 2.5), 75)
