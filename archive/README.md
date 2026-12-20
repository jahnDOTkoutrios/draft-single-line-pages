# Keeping the archive

[Compare the shots](https://jahndotkoutrios.github.io/draft-single-line-pages/archive/) · [All releases](https://github.com/jahnDOTkoutrios/draft-single-line-pages/releases)

Git stores the gallery, sequences, previews and catalog. GitHub Releases stores the original media and scene packages, so cloning the site stays lightweight. The catalog lists current scene packages, earlier versions under studies and revised 4K stills. Revised stills take precedence over the original render queue. The gallery also reads the current render release on load. If GitHub limits public requests, use the direct release link.

## Publish another edition

Use Python 3.11, the signed-in GitHub CLI and `zstd`. Install Pillow and imageio-ffmpeg for queued renders and film verification. Run the commands from the repository root. Review the selected files for public sharing. The helper strips Blender PNG metadata and clears the saved home folder from compatible Blender 5 scenes on temporary copies. It stops on unrecognized local paths.

Create a new release for each revision. For example, to publish a new Studio export, replace the example filenames with your own.

```sh
gh release create studio-studies-v2 --latest=false --title "Studio studies 02" --notes "New Blender scenes and films"
python3 -B tools/archive_exports.py studio-studies-v2 Scene.blend Scene.glb Scene.json Film.mp4
```

The helper checks the uploaded size and SHA-256. Repeating the command skips matching files. A changed file with the same name needs a new release tag. Only explicitly named exports are selected. Add the release link to the project README for a new edition.

## Six-machine batches

To package the same six-machine layout as Edition 01, choose a fresh destination. The source folder should contain the six numbered Blender, GLB and JSON files, the importer, original sequence, contact sheets, shot maps and 96 previews. Review the ZIPs in Blender before publishing.

```sh
python3 -B tools/pack_scenes.py Overprints-All-Machines packages-v2
gh release create overprints-scenes-v2 packages-v2/*.zip --latest=false --title "Overprints 02" --notes "Six animated scenes"
```

## Resume Edition 01

On the render Mac, **Resume.command** restarts the renderer and archive watcher. The watcher can also run independently, with the path to the export folder supplied as shown below.

```sh
python3 -B tools/archive_exports.py overprints-renders-v1 --queue Overprints-All-Machines --watch
```

It reads only the 96 named 4K PNGs and the finished Pen Plotter film. The renderer moves outputs into place only after completing them. The watcher checks the PNG dimensions, verifies the film length, checks GitHub’s copies and exits after 97 verified assets. The other five films remain paused. Omit `--watch` to sync just the completed files once.
