# Machine lighting

The six files in `assets/cycles/*.glb` are self-contained reference models. Their scenes expose the tool variants (nozzle shapes for the gel printer). Static finishes keep their original UVs. Rigid hardware uses a linear, grayscale occlusion texture on `TEXCOORD_1`. Its values combine Cycles diffuse direct light from broad sources, diffuse indirect light and finite-distance ambient occlusion. Dials, spindles and other rotating parts keep only direction-independent occlusion so their light stays fixed in the room. The individual passes stay in the build directory.

The live site uses the existing editable rigs. Each machine downloads only its own matching `.bin`, containing the same lightmap, the vertex splits and second UVs, and a 512 × 1024 contact texture. The top two quarters follow the head and gantry independently across the work surface. The mirror arm uses live shadows instead of a gantry projection. The lower half holds the stationary base and foot shadows, mapped onto a resizable floor. Controls, tiles, ink, milled stock, gel, thread, changing tools and reflections stay live. The original source `plotter.glb` is still needed for the pen rig and shared bed.

The GLBs retain full-precision positions and use `KHR_mesh_quantization` for signed 16-bit normals. Both formats store the secondary UVs as normalized 16-bit values. The hardware lightmaps fit within 2048 × 2048. The live renderer samples a single channel and uses the same contact texture for the work surface and the floor. The two images use lossless scanline prediction before gzip compression.

Use `?lighting=cycles` on the main page for a comparison switch at the current pose. Use `?lighting=original` to skip loading the bakes. The software renderer also skips them. If a level of detail or a resized assembly has different topology, its unmatched meshes retain live shading. The dedicated Studio export renderer and the path tracer have their own lighting.

## Rebuilding

Run from the repository root with Blender 5, Python 3.11 with NumPy, SciPy, Pillow and xatlas 0.0.11, and Node with Playwright and WebGL 2 Chromium. Start a local HTTP server on port 8873. Set `CHROME` to the browser executable if needed. The working directory should be outside the website.

```sh
work=$(mktemp -d)
models="plotter drill printer sewing mirror gel"
node tools/cycles/capture.cjs http://127.0.0.1:8873/ "$work" $models
python3 tools/cycles/unwrap.py "$work" $models
python3 tools/cycles/validate.py "$work" $models
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -t 8 -P tools/cycles/bake.py -- "$work" 64 $models
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -t 8 -P tools/cycles/contacts.py -- "$work" 96 $models
python3 -B tools/cycles/pack.py "$work" assets/cycles $models
node --test tests/*.mjs
```

These commands use POSIX shell word splitting. In zsh use a shell script with `sh`. To regenerate one machine, set `models` to its ID. Rebuild whenever the construction order, geometry, material assignments or motion of the affected rig change. Bump asset and module query versions together when publishing.

## Checks

Capture samples travel, lift, feed, control and tool changes before grouping by relative transform and visibility. The unwrap step removes zero-area faces and collapsed welds. Validation uses integer separating-axis tests after UV quantization, repacks ambiguous corners into free areas and confirms source vertex order. The per-chart gutter is five texels. The live shader limits the sampled mip level to protect this border.

Check both browser engines with the same pose, machine settings and print time. Include the full orbit, macro views of lettering and moving hardware, and an out-and-back motion test. Confirm the paper and its detail patch agree. Use the glTF validator on the GLBs and run the Node tests to check the packaged UVs, index data and every lightmap pixel against the live lighting files.
