"""Bake the pen plotter's steel reflections. Run from Blender like bake-plotter.py."""
import re
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(ROOT / "plotter.glb"))
offset = scene.objects["Steel nib"].location.y
# Capture the room from above the sheet. No ink, tools or moving carriage
# in the reflection, so we can reuse the probe throughout the stroke.
for part in scene.objects:
    if re.match(r"^(Slider|Carriage|Bracket|Pen yoke|Collet|Clamp|Finger|(Bolt|Hex)\.00[89]|Steel nib|Barrel|Ferrule|Pen band|Finial|Insert)", part.name):
        part.hide_render = True
    if re.match(r"^(Linear bearing|Gantry|End cap|Belt cover|Crossbar|T slot|X |(Bolt|Hex)\.00[4-7])", part.name):
        part.location.y -= offset
for slot in scene.objects["A4"].material_slots:
    slot.material = bpy.data.materials["Paper"]

scene.render.engine = "CYCLES"
scene.cycles.samples = 32
scene.cycles.adaptive_threshold = .02
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.cycles.sample_clamp_indirect = 4
scene.world = bpy.data.worlds.new("Studio")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.026, .03, .04, 1)
centre = Vector((0, 0, .66))
bpy.ops.mesh.primitive_plane_add(size=32)
for xyz, width, height, power, colour in [
    ((-3.8, -3, 5), 3.2, 4.5, 5, (1, .973, .94, 1)),
    ((1, 3.5, 4.6), 6, 1.1, 8, (.83, .91, 1, 1)),
    ((5, -1.2, 2), .75, 4, 8, (.83, .92, 1, 1)),
    ((-4.8, .35, 1.7), .68, 3.6, 6, (1, .965, .93, 1)),
    ((.3, -4.5, 1.3), 5, .47, 3, (1, 1, 1, 1)),
]:
    bpy.ops.mesh.primitive_plane_add(size=1, location=xyz)
    panel = bpy.context.object
    panel.rotation_euler = (centre - panel.location).to_track_quat("Z", "Y").to_euler()
    panel.scale = (width, height, 1)
    mat = bpy.data.materials.new("Softbox")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    emit = nodes.new("ShaderNodeEmission")
    emit.inputs["Color"].default_value = colour
    emit.inputs["Strength"].default_value = power
    mat.node_tree.links.new(emit.outputs[0], nodes["Material Output"].inputs["Surface"])
    panel.data.materials.append(mat)

camera = bpy.data.cameras.new("Reflections")
camera.type = "PANO"
camera.panorama_type = "EQUIRECTANGULAR"
camera.clip_start = .005
scene.camera = bpy.data.objects.new("Camera", camera)
scene.collection.objects.link(scene.camera)
scene.camera.location = centre
scene.camera.rotation_euler = Vector((1, 0, 0)).to_track_quat("-Z", "Y").to_euler()
scene.render.resolution_x = 512
scene.render.resolution_y = 256
scene.render.resolution_percentage = 100
scene.render.dither_intensity = 0
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
# Encode scene-linear 0–8 in an sRGB texture. Restore energy at the material.
scene.view_settings.view_transform = "Standard"
scene.view_settings.exposure = -3
scene.render.filepath = str(ROOT / "assets" / "plotter-room.png")
bpy.ops.render.render(write_still=True)
