"""Rebuild the optional pen-plotter shadow atlas with Blender 5.

blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/bake-plotter.py

The plates contain linear irradiance, without ink or albedo. Independent
receivers let the rail and carriage move without leaving a frozen shadow.
"""
import math
import re
import tempfile
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(ROOT / "plotter.glb"))
parts = list(scene.objects)
tip = scene.objects["Steel nib"].location.copy()


def group(part):
    name = part.name
    if re.match(r"^(Slider|Carriage|Bracket|Pen yoke|Collet|Clamp|Finger|(Bolt|Hex)\.00[89])", name):
        return "head"
    if re.match(r"^(Linear bearing|Gantry|End cap|Belt cover|Crossbar|T slot|X |(Bolt|Hex)\.00[4-7])", name):
        return "bridge"
    if re.match(r"^(Barrel|Ferrule|Pen band|Finial|Insert)", name):
        return "pen"
    if re.match(r"^(Rubber foot|Undertray|Folded aluminium|Louvre)", name):
        return "plinth"
    if re.match(r"^(Track|Y |Bearing seat|Paper stop|Pin|Dial base|Feed dial|Button well|Key|Indicator|Bolt|Hex)", name):
        return "fixed"
    # The nib has its own live contact shadow. The ruler, console and
    # writing surface are decals on the receiver, not objects above it.
    return "omit"


for part in parts:
    part.visible_camera = False
    part["assembly"] = group(part)
    if part["assembly"] in ("head", "pen", "bridge"):
        part.location.y -= tip.y
    if part["assembly"] in ("head", "pen"):
        part.location.x -= tip.x

scene.render.engine = "CYCLES"
scene.cycles.samples = 64
scene.cycles.use_denoising = True
scene.cycles.adaptive_threshold = 0.015
scene.cycles.max_bounces = 3
scene.cycles.sample_clamp_indirect = 2
scene.cycles.caustics_reflective = False
scene.cycles.caustics_refractive = False
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "OPEN_EXR"
scene.render.image_settings.color_depth = "16"
scene.render.image_settings.color_mode = "RGB"
scene.world = bpy.data.worlds.new("Ambient")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.20, .20, .20, 1)

# Wide sources at infinity keep the light consistent over the full travel.
for name, direction, power, angle in [
    ("Window", (-4, -2, 7), 2.45, 37),
    ("Rim", (1, 4.5, 4.6), .70, 32),
    ("Fill", (5, -2, 3), .40, 55),
]:
    light = bpy.data.lights.new(name, "SUN")
    light.energy = power
    light.angle = math.radians(angle)
    source = bpy.data.objects.new(name, light)
    scene.collection.objects.link(source)
    source.rotation_euler = (-Vector(direction)).to_track_quat("-Z", "Y").to_euler()

# The window falls off across the whole bed. Include it once on the fixed
# receiver, not in every travelling plate, or the highlight would follow the pen.
window = bpy.data.lights.new("Softbox", "AREA")
window.shape = "RECTANGLE"
window.size, window.size_y, window.energy = 3.2, 4.5, 65
panel = bpy.data.objects.new("Softbox", window)
scene.collection.objects.link(panel)
panel.location = (-1.9, -1.65, 3.65)
panel.rotation_euler = (Vector((0, 0, .326)) - panel.location).to_track_quat("-Z", "Y").to_euler()

camera = bpy.data.cameras.new("Overhead")
camera.type = "ORTHO"
scene.camera = bpy.data.objects.new("Camera", camera)
scene.collection.objects.link(scene.camera)
bpy.ops.mesh.primitive_plane_add(size=24)
receiver = bpy.context.object
white = bpy.data.materials.new("Diffuse receiver")
white.use_nodes = True
nodes = white.node_tree.nodes
diffuse = nodes.new("ShaderNodeBsdfDiffuse")
diffuse.inputs["Color"].default_value = (1, 1, 1, 1)
white.node_tree.links.new(diffuse.outputs[0], nodes["Material Output"].inputs["Surface"])
receiver.data.materials.append(white)


def render(path, width, height, span, z, y, groups):
    for part in parts:
        part.hide_render = part["assembly"] not in groups
    receiver.location.z = y
    scene.camera.location = (0, -z, 6)
    camera.ortho_scale = span
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    result = bpy.data.images.load(str(path), check_existing=False)
    pixels = np.empty(width * height * 4, dtype=np.float32)
    result.pixels.foreach_get(pixels)
    bpy.data.images.remove(result)
    return pixels.reshape(height, width, 4)[:, :, :3].mean(axis=2)


# Bottom-left pixel, size, physical width, Z centre, receiver Y, casters.
# Keep in sync with the projections in animation/plotter-light.js.
plates = [
    ("bed", 0, 0, 1280, 928, 4.4, 0, .324, ("fixed",)),
    ("rail", 0, 928, 1280, 608, 5.4, -.28, .326, ("bridge",)),
    ("head", 1280, 0, 768, 768, 2.4, 0, .326, ("head", "pen")),
    ("ground", 1280, 768, 768, 576, 6.4, 0, -.002, ("plinth", "fixed")),
    ("slider", 1280, 1344, 768, 192, 1.32, -.28, .68, ("head", "pen")),
]
atlas = np.ones((1536, 2048, 4), dtype=np.float32)
with tempfile.TemporaryDirectory() as tmp:
    path = Path(tmp) / "plate.exr"
    peak = render(path, 128, 96, 4.4, 0, .324, ()).max()
    panel.hide_render = True
    reference = render(path, 96, 96, 1, 0, .326, ()).mean()
    for name, x, y, w, h, span, centre, level, groups in plates:
        panel.hide_render = name != "bed"
        irradiance = render(path, w, h, span, centre, level, groups)
        ratio = np.clip(irradiance / (peak if name == "bed" else reference), 0, 1)
        # Remove residual sample noise in unshadowed areas.
        atlas[y:y+h, x:x+w, :3] = np.minimum(1, ratio[:, :, None] * 1.009)
        print("Plate", name, "min/mean/max", ratio.min(), ratio.mean(), ratio.max(), flush=True)

result = bpy.data.images.new("Cycles plotter", 2048, 1536, float_buffer=True, alpha=False)
result.colorspace_settings.name = "Non-Color"
result.pixels.foreach_set(atlas.ravel())
scene.view_settings.view_transform = "Raw"
scene.render.dither_intensity = 0
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_depth = "8"
scene.render.image_settings.color_mode = "BW"
scene.render.image_settings.compression = 100
result.save_render(str(ROOT / "assets" / "plotter-cycles.png"), scene=scene)
