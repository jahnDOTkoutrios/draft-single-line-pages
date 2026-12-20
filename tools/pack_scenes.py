"""Pack a six-machine Overprints export, excluding all temporary work and logs."""
import argparse
from archive_media import public_copy
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

MACHINES = ('01-Pen-Plotter', '02-CNC-Mill', '03-3D-Printer', '04-Embroidery',
            '05-Mirror-Loom', '06-Gel-Printer')


def pack(root, dest, machine):
    shots = root / 'Shot previews'
    mapping = json.loads((shots / f'{machine}.json').read_text())
    if set(mapping) != {str(i) for i in range(1, 17)}:
        raise ValueError(f'Expected 16 shots for {machine}')
    files = [root / f'{machine}.{ext}' for ext in ('blend', 'glb', 'json')]
    files += [root / 'draft_blender.py', root / 'Draft-sequence.json',
              root / 'Contact sheets' / f'{machine}.jpg', shots / f'{machine}.json']
    files += [shots / machine / f'{i:02}.png' for i in range(1, 17)]
    for file in files:
        if not file.is_file() or file.stat().st_size == 0 or file.resolve() != file:
            raise ValueError(f'Missing, empty or linked file: {file}')
    target = dest / f'{machine}.zip'
    if target.exists():
        raise FileExistsError(target)
    temp = target.with_suffix('.zip.part')
    with ZipFile(temp, 'w', ZIP_DEFLATED, compresslevel=2) as z:
        for file in files:
            z.writestr(file.relative_to(root).as_posix(), public_copy(file))
        z.writestr('README.txt', f"""Draft Single Line   /   Overprints   /   {machine}

Open {machine}.blend in Blender 5. The camera, lights and animation are set up.
Press F12 to render a frame. The animated GLB and matching import script
are included for rebuilding the scene. The .blend preserves the final setup.

Load {machine}.json in Animation Studio for this machine's edit.
Draft-sequence.json is the original desktop sequence.

The contact sheet reads left to right. Shot previews includes all 16 PNGs.
Each shot's JSON entry lists its first frame, last frame and preview frame.
""")
    with ZipFile(temp) as z:
        bad = z.testzip()
        if bad:
            raise ValueError(f'Corrupt member: {bad}')
    temp.rename(target)
    print(target.name, target.stat().st_size, flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    args.destination.mkdir(parents=True, exist_ok=True)
    for name in MACHINES:
        pack(args.source.resolve(), args.destination, name)
