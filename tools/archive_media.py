"""Remove local paths from Blender's saved file dialog and PNG metadata."""
import re
import subprocess
from pathlib import Path


def checked(data):
    for marker in (b'/Users/', b'/home/', b'/private/tmp/', b'/.codex/', b'\\Users\\'):
        if marker in data:
            raise ValueError(f'Local path detected ({marker!r}). Review before publishing.')
    return data


def clean_png(data):
    # Keep the original compressed pixels and colour profile byte for byte.
    if not data.startswith(b'\x89PNG\r\n\x1a\n'):
        raise ValueError('Invalid PNG')
    out = bytearray(data[:8])
    pos = 8
    while pos + 12 <= len(data):
        end = pos + 12 + int.from_bytes(data[pos:pos+4], 'big')
        kind = data[pos+4:pos+8]
        if kind not in (b'tEXt', b'iTXt', b'zTXt', b'eXIf'):
            out.extend(data[pos:end])
        pos = end
        if kind == b'IEND' and pos == len(data):
            return checked(bytes(out))
    raise ValueError('Incomplete PNG')


def clean_scene(path: Path):
    # Work on an in-memory copy. Never remap linked assets or change block sizes.
    with path.open('rb') as f:
        compressed = f.read(4) == bytes.fromhex('28b52ffd')
    data = subprocess.check_output(['zstd', '-dc', str(path)]) if compressed else path.read_bytes()
    if not data.startswith(b'BLENDER'):
        raise ValueError(f'Unexpected scene format in {path.name}')
    for match in re.finditer(rb'/(?:Users|home)/[^/\0]+\0', data):
        if b'Save As Blender File' not in data[max(0, match.start()-128):match.start()]:
            raise ValueError('Unexpected home directory reference in scene')
        data = data[:match.start()] + b'//'.ljust(len(match[0]), b'\0') + data[match.end():]
    return subprocess.check_output(['zstd', '-q', '-3', '-c'], input=checked(data))


def public_copy(path):
    if path.suffix == '.blend':
        return clean_scene(path)
    if path.suffix == '.png':
        return clean_png(path.read_bytes())
    return checked(path.read_bytes())
