# Draft Single Line

[Plotter](https://jahndotkoutrios.github.io/draft-single-line-pages/) · [Animation Studio](https://jahndotkoutrios.github.io/draft-single-line-pages/animation/) · **[Browse the export archive](https://jahndotkoutrios.github.io/draft-single-line-pages/archive/)**

## Font licences

**[Draft Regular](Draft-Regular-LICENSE.txt)** (`Draft-Regular.otf`) is the proprietary interface typeface. You need a separate licence to use it in your own work, including personal projects.

**[Jahn Single Line Fonts](https://github.com/jahnDOTkoutrios/jahn-single-line-fonts)** contains eight SVG fonts for plotting. The [Draft Single Line Noncommercial Font Licence 2.0](assets/fonts/LICENSE) covers those fonts, their glyph paths and accompanying specimens.

The licence permits noncommercial projects and NGO public-benefit work. Commercial use requires prior written permission. Military use and use for right-wing politics are prohibited.

For **Draft Mono** and **Draft Text**, choose **Original** to use the collection’s Mono and Proportional Original drawings. The licence does not list the **Geometric** or **Modular** styles.

## Using the plotter

Press **Space** to start, pause or resume a print. When the machine has focus, **Enter** cycles the camera. In the text field, **Space** inserts a space and **Enter** starts a new print.

When you switch machines, the current one comes apart and the next one assembles in 3D. Returning from the homepage terminal reassembles the selected machine with your drawing and camera intact. You can edit text, choose tools and change machines during assembly. Printing begins once the tool is in place. Reduced motion skips the transition. Browsers without WebGL use a short fade.

On the Pen Plotter, switching pens during a print takes effect immediately at the current point. When the plotter is idle, the old pen lifts out and the new one settles into place. You can change pens and inks while placing text without leaving placement.

On the Pen Plotter, the variable **Offgrid** styles mount a single rotating head with two interchangeable tips. In the pen menu, choose **Pen 1** or **Pen 2** and pick a tool for each. Use the matching colour buttons to set their inks independently. At rest, only the tip you change retracts. During a pass, changes take effect immediately. The tips move apart or together through curves and the second lifts for single strokes. **Offgrid Single** keeps the ordinary pen controls. The other machines trace each path separately.

The **Broad nib** holds its flat edge at 45° to the paper, even as the Offgrid head turns. Strokes vary in width with the direction of travel and finish with a straight cut.

**Clear** releases the paper stops, feeds out the marked sheet and seats a fresh one. The CNC mill exchanges the stock, the 3D printer snaps the plate back and the filament springs free, the embroidery machine pulls the stitches back through the cloth, the Mirror Loom resets its tiles in a wave and the Gel Printer flushes the bath. Each machine has its own Clear sound, timed to the movement. Starting the next pass interrupts both the animation and its sound. Reduced motion skips both.

Choose the three-dot button to export the current frame. It sits at the bottom right on desktop and top left on mobile. **E** opens the current camera and **S** opens **Surface**. Switch between all five views using the selector, the preview or the arrow keys. On desktop, the top-left button in the export panel opens Animation Studio.

Drag the slider below the preview to scrub through the last drawing. **0%** shows only earlier passes. **100%** returns to the moment you opened the panel. With the slider focused, use the arrow keys for fine adjustments, then choose **Render PNG**. Closing the panel returns you to the original drawing.

Scroll or pinch over the still preview to zoom. Drag to rotate **3D**, **Follow** or **Mounted**, or hold **Shift** and drag to pan. In **Flat** and **Surface**, drag to pan directly. Zoom in first to crop **Surface**. Each view keeps its framing while you scrub. Click the selected view again to reset it. With the preview focused, **+** and **−** zoom and **0** resets the view.

Choose **GLB** beside **Render PNG** to download an editable 3D still at the selected instant. **Surface** exports the workpiece and marks alone. The other views include the machine and tool. To catch a pen mid-stroke, choose **Mounted** and scrub back until the nib touches the paper.

In Blender, use **File → Import → glTF 2.0** to bring the GLB into your own lighting setup. For a ready-to-render scene with the preview's aspect ratio, camera and studio lights, run [draft_blender.py](animation/draft_blender.py) in Blender 5's Scripting workspace, select the GLB and press **F12**.

Choose **Aa** or press **Alt + ↓** in the text field. The first dropdown selects a typeface. The second selects a style or width preset. Each menu stays open while you compare options. Click outside or press **Escape** to close the open menu. You can change ink colour while keeping the text selected.

- **Draft Mono** and **Draft Text** offer **Original**, **Geometric** and **Modular** with fixed and proportional spacing respectively.
- **Chesa** offers **Regular** and **Serif**.
- **Offgrid** includes **Single**, the original single-line drawing. Choose **Regular** (0), **Mid** (100) or **Wide** (200) for the variable drawing. Drag **Width** to choose any value in between. The preset reads **Custom** between steps.

Choose **Play Specimen** in the typeface menu to loop the selected [Jahn Single Line Fonts](https://github.com/jahnDOTkoutrios/jahn-single-line-fonts) specimen. Swipe left for the next board or right for the previous one. Tap to reveal the controls, then tap the video to pause or resume. On a keyboard, use **←** and **→** to change boards, **Space** to pause or resume, and **Escape** to return to the placement bar.

Each of the eight six-second loops has a portrait (1080 × 1920) and a landscape (1920 × 1080) composition. Only the active board loads, in the layout that fits the viewer. Playback starts two frames before the first tile moves, then repeats the full loop. Rotating the screen keeps your place, even while paused.

To use your own SVG font, drop the file onto the plotter or choose **Open SVG font…** in the menu. The browser reads the font locally for this session. Use an SVG font with Unicode glyphs or a Draft SVG with named glyph groups, up to 8 MB and 4,096 glyphs. If the font lacks any of the current letters, the plotter shows a sample it can draw.

For a variable SVG exported by Centreline, open **Aa**, choose an axis and drag the slider. Double-click the slider or press **0** while it has focus to reset that axis. Each pass keeps its own drawing, so you can print another variation on top. For Segmentor 01, choose **Drawing A** through **J** or mix the nine axes. Values that add up to more than 1000 can push strokes beyond the preset drawings. The extra axis data is experimental and specific to Centreline. Other SVG fonts open as static drawings.

Choose **+** beside the six colour swatches to mix a colour or enter a three- or six-digit hex code. Press **✓** or **Enter** to apply it, or **Escape** to cancel. Each machine remembers its last custom colour until you reload. With the **Double fineliner**, choose **Left** or **Right** to set each nib separately.

The plotter starts with blue in the classic palette. Try the [Display P3 palette](https://jahndotkoutrios.github.io/draft-single-line-pages/?palette=vivid) for one session. Set `defaultPalette` in `assets/inks.js` to `'vivid'` to make it the default. The hex field shows clipped sRGB values. Confirming without editing keeps the original P3 ink.

Try “Minimum WiFi 11” to compare the spacing in Draft Mono and Draft Text. Text uses round capitals in all three styles. Each drawing keeps the selected spacing. Drag a corner to resize the lettering proportionally, or drag inside the box to move it. Hold **Shift** while dragging to lock movement to the first horizontal or vertical direction on the paper. Release **Shift** to move freely again. Use **−** and **+** above the machine to change the number of lines. Drag the vertical-arrow slider to adjust line spacing and the **AV** slider to tighten or loosen letter spacing. Double-click either slider or focus it and press **0** to restore its default. While **Aa** is open, you can clear and replace the text without losing the layout. The preview updates as you type. Clear the text with **Aa** closed to reset wrapping and spacing. Double-tap inside the box to fit and centre it again. Tap outside or choose **Aa** again to finish. With a keyboard, use the arrows to move, **+** and **−** to resize, **Home** to centre, **0** to fit and **Enter** to finish. Opening placement pauses a running print. If you change the layout, the next print uses the new placement and keeps the strokes already on the surface.

In Animation Studio, open **Export**, choose **Video** or **Frame** and set **Render quality** to **Studio (Ray tracing)**. For a still, pause on the desired frame first. The PNG uses the current camera and project aspect ratio. **Ultra** is the highest quality without ray tracing.

**Export → Video → Include machine sound** adds the machine's motor, tool and contact sounds to MP4 (AAC) or WebM (Opus). The track follows the selected shot or full sequence, including print speed, pauses and machine changes. Sound is on by default where supported. Uncheck it for a silent video or to use real-time recording in older browsers.

Ray-traced PNGs use the [WebGPU demo](https://gkjohnson.github.io/three-gpu-pathtracer/index.html) renderer on compatible devices. It loads on demand with OIDN colour and normal guides, ACES tone mapping and FSR sharpening at 1. The modules, BVH workers and denoiser weights in `animation/gpu/` belong to the same pinned build. Keep their filenames and update the imports in `animation/webgpu-still.js` together when upgrading. See [third-party notices](animation/gpu/LICENSES.txt).

If WebGPU is unavailable or the render fails, the same still is traced with tiled WebGL. Display P3 exports stay on WebGL to preserve their colour space. Cancelling stops the export. Ray-traced videos use the same 16-sample WebGPU setup as stills and reuse the denoiser across frames. If WebGPU is unavailable, videos use 8-sample WebGL. A WebGPU frame failure restarts the entire video in WebGL to keep the look consistent.

Every **Gel Printer** shape uses polished silicone in your chosen colour. For the same finish on the **3D Printer**, choose the **0.8 mm** or **1.2 mm** nozzle. The smaller nozzles and Ribbon use standard filament.

On the **Mirror Loom**, expose the same area again to weave up to six recent colours across neighbouring tiles. Repeating a colour adds a silver shimmer. **Reverse** flips the mirrors without adding a colour.

[![One shot across the Pen Plotter, CNC Mill, 3D Printer, Embroidery, Mirror Loom and Gel Printer](archive/previews/overview.jpg)](https://jahndotkoutrios.github.io/draft-single-line-pages/archive/)

## Overprints · Edition 01

Explore the same [16-shot sequence](archive/Draft-sequence.json) on six machines. Use the [gallery](https://jahndotkoutrios.github.io/draft-single-line-pages/archive/) to compare a shot across machines, or open a contact sheet below to see a single machine’s entire sequence.

Each ZIP includes the editable Blender 5 scene, animated GLB, importer, Studio sequence, contact sheet, shot timings and 16 PNG previews. Open the numbered `.blend` in Blender and press **F12** to render a frame. Load the numbered JSON in Animation Studio to edit that machine’s sequence.

| Machine | Preview | Blender & sources |
| --- | --- | ---: |
| Pen Plotter | [16 shots](archive/previews/01-Pen-Plotter.jpg) | [ZIP · 18 MB](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/overprints-pen-strokes-v2/01-Pen-Plotter.zip) |
| CNC Mill | [16 shots](archive/previews/02-CNC-Mill.jpg) | [ZIP · 132 MB](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/overprints-scenes-v1/02-CNC-Mill.zip) |
| 3D Printer | [16 shots](archive/previews/03-3D-Printer.jpg) | [ZIP · 46 MB](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/overprints-scenes-v1/03-3D-Printer.zip) |
| Embroidery | [16 shots](archive/previews/04-Embroidery.jpg) | [ZIP · 23 MB](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/overprints-scenes-v1/04-Embroidery.zip) |
| Mirror Loom | [16 shots](archive/previews/05-Mirror-Loom.jpg) | [ZIP · 228 MB](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/overprints-scenes-v1/05-Mirror-Loom.zip) |
| Gel Printer | [16 shots](archive/previews/06-Gel-Printer.jpg) | [ZIP · 165 MB](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/overprints-scenes-v1/06-Gel-Printer.zip) |

[**4K stills and completed machine films**](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/tag/overprints-renders-v1) · Finished frames appear by machine and shot number. The gallery links each available 3840 × 2160 PNG. Each Full HD MP4 appears after its frame count has been verified.

### Pen Plotter · revised strokes

The Pen Plotter ZIP above includes the corrected Blender scene and all 16 updated previews. [Compare the corners](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/overprints-pen-strokes-v2/Comparison.png) or [download the revised Shot 13 in 4K](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/overprints-pen-strokes-v2/01-Pen-Plotter-Shot-13.png). The [original ZIP](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/overprints-scenes-v1/01-Pen-Plotter.zip) and original stills remain available.

### Gel Printer · translucent silicone

[Watch the first nine shots](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/overprints-gel-materials-v3/06-Gel-Printer-Shots-01-09.mp4) of the 16-shot Gel Printer sequence. The Full HD cut runs for 24.63 seconds at 24 fps and ends at frame 591.

[Download the Blender film scene](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/overprints-gel-materials-v3/06-Gel-Printer.blend) or [inspect the final frame in Full HD](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/overprints-gel-materials-v3/06-Gel-Printer-Frame-0982.png). The film uses a clear bath without bubbles. Polished silicone lets more light through than matte silicone. The [earlier colour blend study](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/tag/overprints-gel-blend-v2) and Edition 01 remain available.

In Animation Studio, change colour within a Gel Printer shot and export to Blender. The new pigment blends over about 2½ strand widths of fresh gel. Travel moves pause the blend. Round strokes also soften where they meet their own letter. Each shot starts with its selected colour.

Open the prepared `.blend` or run the matching setup script beside the `.glb` in Blender 5. The GLB stores the colour gradient. The script also blends roughness, metallic response and clear coat when the finish changes. Studio playback and video exports retain the original colour cuts.

## Earlier films and studies

[Original Blender set](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/studio-studies-v1/Draft-Blender.zip) · [Both Cycles model packs and original artwork](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/tag/studio-studies-v1)

| Film | Frame size | Duration |
| --- | ---: | ---: |
| [Overprints · Landscape tracking](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/studio-studies-v1/Overprints-Landscape-tracking.mp4) | 1920 × 1080 | 40.70 s |
| [Overprints · Reel](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/studio-studies-v1/Overprints-Reel.mp4) | 1080 × 1920 | 28.83 s |
| [Overprints · Reel tracking](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/studio-studies-v1/Overprints-Reel-tracking.mp4) | 1080 × 1920 | 28.83 s |
| [Moving contact sheet](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/studio-studies-v1/Overprints-Contact-Sheet-4K.mp4) | 2160 × 3840 | 28.83 s |
| [Blender import test](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/studio-studies-v1/Draft-Single-Line.mp4) | 1920 × 1080 | 4.00 s |
| [Gel · ABC](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/studio-studies-v1/ABC-print.mp4) | 1280 × 960 | 10.60 s |
| [Gel · Flow](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/studio-studies-v1/Gel-flow.mp4) | 1280 × 960 | 10.20 s |
| [Embroidery · Shot 01 only](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/studio-studies-v1/Embroidery-Shot-01.mp4) | 1920 × 1080 | 5.04 s |
| [Mobile keyboard study](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/studio-studies-v1/Mobile-keyboard-preview.mp4) | 390 × 844 | 5.44 s |

The Embroidery checkpoint includes the [next eight saved frames](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases/download/studio-studies-v1/Embroidery-Frames-0122-0129.zip). The original Blender set contains the first landscape and Reel scenes plus the short import test.

[Catalog and SHA-256 checksums](archive/catalog.json) · [Archive workflow](archive/README.md) · [All releases](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases)
