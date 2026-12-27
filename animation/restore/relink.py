"""Transfer Studio camera edits onto copies of the original In Motion 4K V2 rigs.

blender -b --factory-startup --python-exit-code 1 -P relink.py -- Studio.glb "/path/to/Draft - In Motion - 4K V2" NewFolder [01]

Use the optional shot ID to convert just that shot, including any repeats.
NewFolder must be new or empty and outside the original project. No rendering.
The .blend files keep the original source clocks. To reproduce the Studio edit,
sample the source frames in Camera map.json in order at the indicated edit fps.
For fractional frames use scene.frame_set(floor(t), subframe=t-floor(t)).
"""
import json
import math
import os
from pathlib import Path
import struct
import sys

import bpy
from mathutils import Matrix


IDS = {"01b", *(f"{n:02}" for n in range(1, 30))}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def number(v):
    return type(v) in (int, float) and math.isfinite(v)


def metadata(path):
    require(path.suffix.lower() == ".glb" and path.is_file(), "Supply a Studio .glb file.")
    with path.open("rb") as stream:
        magic, version, length, size, kind = struct.unpack("<4sIII4s", stream.read(20))
        require((magic, version, kind) == (b"glTF", 2, b"JSON") and
                length == path.stat().st_size and size % 4 == 0 and 0 < size <= length - 20,
                "Invalid GLB header or JSON chunk.")
        # The native scenes supply the geometry. Never import the GLB proxies.
        draft = json.loads(stream.read(size))["asset"]["extras"]["draft"]
    require(isinstance(draft.get("rigs"), list) and draft["rigs"],
            "No V2 rigs in this GLB. Export the V2 camera edit from Animation Studio.")
    require(all(type(draft[k]) is int and 4 <= draft[k] <= 65536 for k in ("width", "height"))
            and number(draft["fps"]) and draft["fps"] > 0, "Invalid Studio dimensions or fps.")
    return draft


def originals(folder):
    # Never form file paths from values supplied by the GLB.
    edit = folder / "Edit" / "Camera map.json"
    scenes = folder / "Scenes"
    require(edit.is_file() and scenes.is_dir() and not scenes.is_symlink()
            and folder in edit.resolve().parents, "Select the original V2 project folder.")
    takes = {}
    for take in json.loads(edit.read_text(encoding="utf-8-sig")):
        name = take["name"]
        tag, sep, label = name.partition(" - ")
        require(tag in IDS and tag not in takes and sep and label and
                all(c.isalnum() or c in " -_" for c in label), "Unexpected V2 take name.")
        frames = take["frames"]
        require(frames and all(number(v) for v in frames), f"Invalid camera map for {tag}.")
        takes[tag] = (name, scenes / (name + ".blend"), math.floor(min(frames)), math.ceil(max(frames)))
    return takes


def plan(draft, takes, only, out):
    require(only is None or only in takes, f"Unknown V2 shot ID: {only}")
    jobs = []
    for i, rig in enumerate(draft["rigs"], 1):
        tag = rig["id"]
        require(tag in takes, f"Unrecognized V2 rig: {tag}")
        if only and tag != only:
            continue
        name, path, lo, hi = takes[tag]
        require(path.is_file() and not path.is_symlink(), f"Missing or unsafe scene: {path}")
        samples, first = rig["samples"], rig["first"]
        require(type(first) is int and first >= 0 and isinstance(samples, list) and samples,
                f"Invalid timeline for {name}.")
        if "frames" in draft:
            require(first + len(samples) <= draft["frames"], f"{name} exceeds Studio timeline.")
        unique = {}
        for sample in samples:
            t, m = sample["source"], sample["matrix"]
            require(number(t) and lo - 1e-5 <= t <= hi + 1e-5, f"{name}: source {t} outside {lo}–{hi}.")
            require(len(m) == 16 and all(number(v) for v in m) and
                    all(abs(m[k]) < 1e-5 for k in (3, 7, 11)) and abs(m[15] - 1) < 1e-5,
                    f"{name}: invalid world matrix at {t}.")
            fov = sample["fov"]
            require(number(fov) and 0 <= fov < math.pi and
                    (fov or (number(sample["height"]) and sample["height"] > 0)) and
                    all(number(sample[k]) for k in ("shiftX", "shiftY")), f"{name}: invalid lens at {t}.")
            # Multiple identical holds use one key. Conflicting poses on the
            # same source frame require separate shots on the Studio timeline.
            require(t not in unique or unique[t] == sample,
                    f"{name}: different camera poses at the same source time {t}. Split the hold.")
            unique[t] = sample
        dest = out / f"{i:03} - {name}.blend"
        jobs.append((rig, path, dest, sorted(unique.items())))
    require(jobs, "No matching V2 rig samples in this export.")
    return jobs


def seek(scene, t):
    whole = math.floor(t)
    scene.frame_set(whole, subframe=t - whole)


def key(owner, prop, frame):
    require(owner.keyframe_insert(data_path=prop, frame=frame), f"Cannot key {prop} at {frame}.")


def interpolation(owner, sources):
    # Blender 5 uses slotted actions. Touch only the new camera's own keys.
    action = owner.animation_data.action
    for layer in action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for curve in bag.fcurves:
                    require(len(curve.keyframe_points) == len(sources),
                            f"Blender merged keys on {curve.data_path}. Increase source time spacing.")
                    for i, point in enumerate(curve.keyframe_points):
                        cut = i + 1 < len(sources) and sources[i] != sources[i+1]
                        point.interpolation = "CONSTANT" if cut or curve.data_path == "type" else "LINEAR"
                    curve.update()


def transfer(draft, rig, path, dest, samples):
    result = bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    require("FINISHED" in result, f"Cannot open {path}.")
    scene = bpy.context.scene
    render = scene.render
    render.resolution_x, render.resolution_y = draft["width"], draft["height"]
    render.resolution_percentage = 100
    render.pixel_aspect_x = render.pixel_aspect_y = 1
    aspect = draft["width"] / draft["height"]
    render.filepath = f"//Renders/{dest.stem}/"
    seek(scene, samples[0][0])
    require(scene.camera is not None, f"Missing source camera in {path.name}.")
    lens = scene.camera.data.copy()
    lens.animation_data_clear()
    lens.name = "Studio lens " + rig["id"]
    lens.sensor_fit = "HORIZONTAL"
    camera = bpy.data.objects.new("Studio camera " + rig["id"], lens)
    scene.collection.objects.link(camera)
    camera.rotation_mode = "QUATERNION"
    previous = None
    sources = []
    mixed = len({bool(s["fov"]) for _, s in samples}) > 1
    for frame, sample in samples:
        # Sample before unbinding markers. Shot 01 switches cameras midway.
        seek(scene, frame)
        original = scene.camera
        old = original.data
        sources.append((original.name, bool(sample["fov"])))
        # Studio exported a column-major Blender-world matrix in native Z-up
        # coordinates. The rig's glTF unit conversion has already been undone.
        m = sample["matrix"]
        world = Matrix([m[i::4] for i in range(4)])
        require(world.to_3x3().determinant() > 0, f"Degenerate camera pose at {frame}.")
        p, q, scale = world.decompose()
        if previous is not None and previous.dot(q) < 0:
            q.negate()
        previous = q
        camera.location, camera.rotation_quaternion, camera.scale = p, q, scale
        for prop in ("location", "rotation_quaternion", "scale"):
            key(camera, prop, frame)

        # HORIZONTAL fit keeps both shifts in image-width fractions. Preserve
        # the animated sensor and DOF even across the winding-to-wide cut.
        lens.sensor_width = old.sensor_width
        lens.clip_start, lens.clip_end = old.clip_start, old.clip_end
        lens.dof.focus_distance = old.dof.focus_distance
        lens.dof.aperture_fstop = old.dof.aperture_fstop
        lens.shift_x, lens.shift_y = sample["shiftX"], sample["shiftY"]
        fov = sample["fov"]
        lens.type = "PERSP" if fov else "ORTHO"
        if fov:
            lens.lens = lens.sensor_width / (2 * aspect * math.tan(fov / 2))
            actual = 2 * math.atan(lens.sensor_width / (2 * aspect * lens.lens))
            require(math.isclose(actual, fov, rel_tol=1e-5), f"Lens out of Blender range at {frame}.")
        else:
            lens.ortho_scale = sample["height"] * aspect
        for prop in ("lens", "ortho_scale", "shift_x", "shift_y", "sensor_width",
                     "clip_start", "clip_end", "dof.focus_distance", "dof.aperture_fstop"):
            key(lens, prop, frame)
        if mixed:
            key(lens, "type", frame)
    interpolation(camera, sources)
    interpolation(lens, sources)
    markers = []
    for marker in scene.timeline_markers:
        if marker.camera:
            markers.append({"frame": marker.frame, "marker": marker.name, "camera": marker.camera.name})
            marker.camera = None
    scene.camera = camera
    frames = [s["source"] for s in rig["samples"]]
    seek(scene, frames[0])
    require(scene.camera == camera, "Could not activate Studio camera.")
    for obj in bpy.context.selected_objects:
        obj.select_set(False)
    camera.select_set(True)
    bpy.context.view_layer.objects.active = camera
    take = {
        "id": rig["id"], "name": path.stem, "blend": dest.name, "camera": camera.name,
        "start": rig["first"] + 1, "end": rig["first"] + len(frames), "frames": frames,
        "sourceFps": render.fps / render.fps_base, "originalBindings": markers,
    }
    require(not os.path.lexists(dest), f"Refusing to overwrite {dest}.")
    result = bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True, relative_remap=True)
    require("FINISHED" in result and dest.is_file(), f"Could not save {dest}.")
    print(f"{dest.name} · {len(samples)} camera keys · {len(frames)} edit frames", flush=True)
    return take


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    require(len(args) in (3, 4), "Expected Studio.glb, original V2 folder, new output folder and optional shot ID.")
    source, original, target = (Path(a).expanduser() for a in args[:3])
    source, original = source.resolve(strict=True), original.resolve(strict=True)
    out = target.resolve()
    require(not target.is_symlink() and out.parent.is_dir() and original != out and
            original not in out.parents and out not in original.parents,
            "Choose a separate output folder outside the V2 project in an existing directory.")
    require(not os.path.lexists(out) or (out.is_dir() and not any(out.iterdir())),
            "The output folder must be empty or new.")
    draft = metadata(source)
    jobs = plan(draft, originals(original), args[3] if len(args) == 4 else None, out)
    out.mkdir(exist_ok=True)
    manifest = {k: draft[k] for k in ("width", "height", "fps")}
    manifest["takes"] = [transfer(draft, *job) for job in jobs]
    with (out / "Camera map.json").open("x", encoding="utf-8") as stream:
        json.dump(manifest, stream, ensure_ascii=False, indent=2)
        stream.write("\n")
    print(f"Saved {len(jobs)} V2 scene copies and Camera map.json in {out}")


if __name__ == "__main__":
    main()
