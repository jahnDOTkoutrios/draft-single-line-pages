"""Draft Animation Studio → Blender 5

Open this file in Blender's Scripting workspace and press Run Script.
Keep the matching GLB beside it, or select the GLB when prompted.
The new scene is ready for Render Image (F12) or Render Animation.

Command line:
  blender -b --factory-startup -P draft_blender.py -- movie.glb [movie.blend]
"""
import json
import math
import struct
import sys
from pathlib import Path

import bpy
from bpy_extras.io_utils import ImportHelper
from mathutils import Vector


def read_settings(path):
    # Read only the JSON chunk. Blender loads the binary geometry and images.
    with path.open("rb") as file:
        magic, version, _, size, kind = struct.unpack("<4sIII4s", file.read(20))
        if (magic, version, kind) != (b"glTF", 2, b"JSON"):
            raise ValueError("Select an Animation Studio GLB.")
        data = json.loads(file.read(size))
    settings = data["asset"].get("extras", {}).get("draft")
    if not settings or not settings.get("cameras"):
        raise ValueError("No Draft camera timeline found. Export a Blender scene from Animation Studio.")
    return settings


def align_animation(actions):
    # glTF time zero imports at frame 0, even when the render starts at 1.
    # Round off tiny float errors so stepped visibility lands on the right frame.
    for action in actions:
        for layer in action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for curve in bag.fcurves:
                        for point in curve.keyframe_points:
                            point.co.x = round(point.co.x) + 1
                        curve.update()


def camera_cuts(scene, shots):
    cameras = {obj.get("draftCamera", obj.name): obj for obj in scene.objects if obj.type == "CAMERA"}
    for shot in shots:
        obj = cameras[shot["name"]]
        start = shot["first"] + 1
        scene.timeline_markers.new(shot["name"], frame=start).camera = obj
        camera = obj.data
        # A vertical fit keeps both landscape and portrait shots on the
        # exact vertical span or field of view used by the Studio camera.
        camera.sensor_fit = "VERTICAL"
        ortho = shot["projection"] == "orthographic"
        key = "ortho_scale" if ortho else "lens"
        values = shot["values"]
        animate = min(values) != max(values)
        for i, value in enumerate(values):
            if ortho:
                camera.ortho_scale = value
            else:
                camera.lens = camera.sensor_height / (2 * math.tan(value / 2))
            if not animate:
                break
            camera.keyframe_insert(data_path=key, frame=start + i)
    scene.camera = cameras[shots[0]["name"]]


def visible_frames(scene):
    # The GLB uses stepped scale keys. Keep inactive geometry out of
    # Cycles' acceleration structure as well, especially on long prints.
    for obj in scene.objects:
        if obj.type == "EMPTY":
            # The plotter is only 42 cm wide. Keep its pivot markers small.
            obj.empty_display_size = .002
        # Cycles blocks direct lighting through refractive volumes when
        # caustics are disabled. Let softbox light reach the print and tray.
        if (obj.type == "MESH" and obj.active_material
                and obj.active_material.name.split(".")[0] in {"gel", "acrylic"}):
            obj.visible_shadow = False
        if "draftVisible" not in obj:
            continue
        first, last = obj["draftVisible"]
        if first:
            obj.hide_render = True
            obj.keyframe_insert(data_path="hide_render", frame=1)
        obj.hide_render = False
        obj.keyframe_insert(data_path="hide_render", frame=first + 1)
        if last + 1 < scene.frame_end:
            obj.hide_render = True
            obj.keyframe_insert(data_path="hide_render", frame=last + 2)


def overprint(material):
    # Each ribbon multiplies the paper or previous ink by its vertex colour.
    # Let the light reach the paper unfiltered to avoid applying the tint twice.
    tree = material.node_tree
    tree.nodes.clear()
    colors = tree.nodes.new("ShaderNodeVertexColor")
    colors.location = (-620, -170)
    rays = tree.nodes.new("ShaderNodeLightPath")
    rays.location = (-620, 160)
    tint = tree.nodes.new("ShaderNodeMixRGB")
    tint.location = (-380, 0)
    tint.inputs[2].default_value = (1, 1, 1, 1)
    tree.links.new(rays.outputs["Is Shadow Ray"], tint.inputs[0])
    tree.links.new(colors.outputs["Color"], tint.inputs[1])
    ink = tree.nodes.new("ShaderNodeBsdfTransparent")
    ink.location = (-140, 0)
    tree.links.new(tint.outputs[0], ink.inputs["Color"])
    output = tree.nodes.new("ShaderNodeOutputMaterial")
    output.location = (90, 0)
    tree.links.new(ink.outputs[0], output.inputs["Surface"])


def mixed_silicone(material):
    # glTF carries the pigment in COLOR_0. Blend the physical finish too,
    # otherwise a simultaneous tool change cuts a line through the highlight.
    tree = material.node_tree
    surface = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
    values = tree.nodes.new("ShaderNodeAttribute")
    values.attribute_name = "_DRAFT_FINISH"
    values.location = surface.location + Vector((-680, -380))
    separate = tree.nodes.new("ShaderNodeSeparateXYZ")
    separate.location = surface.location + Vector((-440, -380))
    tree.links.new(values.outputs["Vector"], separate.inputs[0])
    for channel, socket in zip(separate.outputs, ("Roughness", "Metallic", "Coat Weight")):
        tree.links.new(channel, surface.inputs[socket])
    coat = tree.nodes.new("ShaderNodeMath")
    coat.operation = "MULTIPLY"
    coat.location = surface.location + Vector((-210, -570))
    coat.inputs[1].default_value = .36
    tree.links.new(separate.outputs[0], coat.inputs[0])
    tree.links.new(coat.outputs[0], surface.inputs["Coat Roughness"])
    color = surface.inputs["Base Color"]
    if color.is_linked:
        tree.links.new(color.links[0].from_socket, surface.inputs["Emission Color"])
        surface.inputs["Emission Strength"].default_value = .065


def gel_materials(scene):
    # Older GLBs include a mesh and an animated pivot for each trapped
    # bubble. Remove only those objects, never the acrylic diffuser panels.
    prints = set()
    panels = set()
    bubbles = []
    for obj in scene.objects:
        if obj.name.split(".")[0] == "Gel bubble":
            bubbles.append(obj)
        if obj.type != "MESH" or not obj.active_material:
            continue
        mat = obj.active_material
        if obj.name.split(".")[0] == "GelPrint" or mat.name.split(".")[0] == "Polished silicone":
            prints.add(mat)
        elif mat.name.split(".")[0] in {"gel", "acrylic"}:
            panels.add(mat)
    if bubbles:
        bpy.data.batch_remove(ids=bubbles)

    for mat in panels:
        liquid = mat.name.split(".")[0] == "gel"
        surface = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        surface.inputs["Base Color"].default_value = (.90, .965, 1, 1) if liquid else (.985, .996, 1, 1)
        surface.inputs["Roughness"].default_value = .014 if liquid else .035
        surface.inputs["IOR"].default_value = 1.345 if liquid else 1.49
        surface.inputs["Transmission Weight"].default_value = 1

    # Animated rings are open meshes. Use surface transmission, avoiding
    # volume boundaries at each new ring. Keep the existing pigment, coat
    # and finish attributes so a nozzle change also blends the highlights.
    for mat in prints:
        tree = mat.node_tree
        surface = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
        surface.inputs["IOR"].default_value = 1.37
        rough = surface.inputs["Roughness"]
        response = (("Roughness", .38, .065), ("Transmission Weight", -.79, .83))
        if not rough.is_linked:
            squared = rough.default_value ** 2
            for name, scale, offset in response:
                surface.inputs[name].default_value = scale * squared + offset
            continue
        finish = rough.links[0].from_socket
        square = tree.nodes.new("ShaderNodeMath")
        square.operation = "MULTIPLY"
        square.location = surface.location + Vector((-440, 290))
        for socket in square.inputs[:2]:
            tree.links.new(finish, socket)
        for i, (name, scale, offset) in enumerate(response):
            curve = tree.nodes.new("ShaderNodeMath")
            curve.operation = "MULTIPLY_ADD"
            curve.label = name
            curve.location = surface.location + Vector((-210, 360 - i * 220))
            tree.links.new(square.outputs[0], curve.inputs[0])
            curve.inputs[1].default_value = scale
            curve.inputs[2].default_value = offset
            tree.links.new(curve.outputs[0], surface.inputs[name])


def studio(scene):
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 96
    scene.cycles.use_denoising = True
    scene.cycles.adaptive_threshold = .012
    scene.cycles.sample_clamp_indirect = 4
    scene.cycles.transparent_max_bounces = 48
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.filepath = "//renders/Draft-"
    scene.world = bpy.data.worlds.new("Studio fill")
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (.86, .91, 1, 1)
    background.inputs["Strength"].default_value = .235

    lights = bpy.data.collections.new("Studio")
    scene.collection.children.link(lights)
    # A distant broad key illuminates the whole bed. Rectangular softboxes
    # give long, clean reflections on curved metal and polished surfaces.
    for name, pos, size, power, color in [
        ("Key", (-.4, -.2, .7), None, 2.12, (1, .985, .965)),
        ("Window", (-.32, -.48, .42), (.2, .5), 1.37, (1, .98, .955)),
        ("Rim", (.1, .45, .46), (.5, .135), 1.9, (.9, .95, 1)),
        ("Strip", (.5, .01, .24), (.06, .4), .5, (.92, .96, 1)),
    ]:
        light = bpy.data.lights.new(name, "AREA" if size else "SUN")
        light.energy = power
        light.color = color
        if size:
            light.shape = "RECTANGLE"
            light.size, light.size_y = size
        else:
            light.angle = .64
        source = bpy.data.objects.new(name, light)
        lights.objects.link(source)
        source.location = pos
        source.rotation_euler = (Vector((0, 0, .04)) - source.location).to_track_quat("-Z", "Y").to_euler()

    ground = bpy.data.meshes.new("Ground")
    ground.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)])
    floor = bpy.data.objects.new("Ground", ground)
    floor.location.z = -.0001
    lights.objects.link(floor)
    matte = bpy.data.materials.new("Studio grey")
    surface = matte.node_tree.nodes.get("Principled BSDF")
    surface.inputs["Base Color"].default_value = (.7, .69, .68, 1)
    surface.inputs["Roughness"].default_value = 1
    surface.inputs["Specular IOR Level"].default_value = .05
    ground.materials.append(matte)


def import_draft(path):
    settings = read_settings(path)
    scene = bpy.data.scenes.new(path.stem)
    bpy.context.window.scene = scene
    scene.frame_start, scene.frame_end = 1, settings["frames"]
    scene.render.fps = settings["fps"]
    scene.render.fps_base = 1
    scene.render.resolution_x = settings["width"]
    scene.render.resolution_y = settings["height"]
    scene.render.resolution_percentage = 100
    prior = set(bpy.data.actions)
    materials = set(bpy.data.materials)
    result = bpy.ops.import_scene.gltf(filepath=str(path))
    if "FINISHED" not in result:
        raise RuntimeError("Blender could not import the GLB.")
    align_animation(set(bpy.data.actions) - prior)
    for material in set(bpy.data.materials) - materials:
        if material.name.split(".")[0] == "Draft ink":
            overprint(material)
        elif material.name.split(".")[0] == "Mixed silicone":
            mixed_silicone(material)
    gel_materials(scene)
    visible_frames(scene)
    camera_cuts(scene, settings["cameras"])
    # With vertical sensor fit Blender measures shifts in frame heights.
    # The .rig source cameras use horizontal fit and measure in widths.
    for take in settings.get("rigs", []):
        for offset, pose in enumerate(take["samples"]):
            frame = take["first"] + offset + 1
            if offset == 0 or frame in {m.frame for m in scene.timeline_markers}:
                cut = max((m for m in scene.timeline_markers if m.camera and m.frame <= frame),key=lambda m:m.frame)
                cam = cut.camera.data
            for field, prop in (("shiftX","shift_x"),("shiftY","shift_y")):
                setattr(cam, prop, pose[field]*settings["width"]/settings["height"])
                cam.keyframe_insert(data_path=prop,frame=frame)
    if settings.get("rigs"):
        scene.frame_set(1)
    studio(scene)
    scene.frame_set(1)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = scene.camera
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            view = area.spaces.active
            view.region_3d.view_perspective = "CAMERA"
            if bpy.app.background:
                view.overlay.show_overlays = False
                view.shading.color_type = "MATERIAL"
    return scene


class ImportDraft(bpy.types.Operator, ImportHelper):
    bl_idname = "import_scene.draft_animation"
    bl_label = "Open Draft animation"
    filename_ext = ".glb"
    filter_glob: bpy.props.StringProperty(default="*.glb", options={"HIDDEN"})

    def execute(self, context):
        try:
            import_draft(Path(self.filepath))
        except Exception as error:
            self.report({"ERROR"}, str(error))
            return {"CANCELLED"}
        return {"FINISHED"}


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if bpy.app.background and "--" in sys.argv else []
    text = getattr(bpy.context.space_data, "text", None)
    script = Path(bpy.path.abspath(text.filepath)) if text and text.filepath else Path(__file__)
    path = Path(args[0]).resolve() if args else script.with_suffix(".glb")
    if path.is_file() or bpy.app.background:
        import_draft(path)
        if len(args) > 1:
            bpy.ops.wm.save_as_mainfile(filepath=str(Path(args[1]).resolve()))
    else:
        bpy.utils.register_class(ImportDraft)
        bpy.ops.import_scene.draft_animation("INVOKE_DEFAULT", filepath=str(path))
