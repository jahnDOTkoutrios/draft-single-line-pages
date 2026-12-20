"""Write GLBs and losslessly compressed lighting for the existing live rigs."""
from pathlib import Path
import gzip
import io
import json
import struct
import sys
import numpy as np
from PIL import Image
from scipy import ndimage


def lightmap(rays):
    # Filter inside coverage only. The kernel stops before the next chart
    # (five texels of gutter), even on the bevels and the thinnest slivers.
    mask = rays['mask']
    def blur(values):
        return ndimage.gaussian_filter(values.astype('f'), 1.15, radius=3)
    weight = np.maximum(blur(mask), 1e-6)
    def denoise(layer):
        return blur(rays[layer] * mask) / weight

    # Store a bounded, linear diffuse visibility term. A soft directional
    # component and bounced fill modulate local AO. Keep colour, direct
    # shading, metallic reflections and all highlights in the renderer.
    ao = denoise('ao').clip(0, 1)
    window = denoise('direct').clip(0, 1)
    bounce = denoise('indirect').clip(0, .35)
    light = (.27 + .57 * ao + .16 * np.sqrt(window) + .6 * bounce).clip(0, 1)
    # Copy edge values out into the gutter. Blender's image order already
    # matches glTF and the unflipped WebGL texture (row zero has v=0).
    distance, ij = ndimage.distance_transform_edt(~mask, return_indices=True)
    pixels = light[tuple(ij)]
    pixels[distance > 6] = 1
    # 64 levels in the useful range, before bilinear interpolation.
    return (np.rint(pixels * 63) * 4 + 3).astype('u1')


def delta(array):
    # Split the two byte planes of a delta stream so gzip can exploit long
    # runs in the upper byte of nearby UVs and repeating index patterns.
    values = np.diff(array.ravel().astype('<u2'), prepend=np.uint16(0))
    assert values.dtype.itemsize == 2
    return values.view('u1').reshape(-1, 2).T.tobytes()


def contacts(values):
    # Denoise each projection in isolation, then taper to neutral so the
    # borders remain invisible during travel, even on oversized surfaces.
    h, w = values.shape[1:]
    y,x = np.ogrid[:h,:w]
    border = np.minimum(np.minimum(x,w-x-1),np.minimum(y,h-y-1))
    fade = (border/22).clip(0,1)
    shadow = (1-ndimage.gaussian_filter(values, (0,3,3)) / 1.383).clip(0,1)
    return np.rint(127 * shadow * fade**2 * (3-2*fade)).astype('u1') * 2


def packet(data, atlas, pixels, contact):
    chunks = []
    items = []
    for m in data['meshes']:
        k = m['key']
        if k+'-g' not in atlas:
            continue
        uv, source, faces = (atlas[k+t] for t in ('-u', '-v', '-i'))
        count = len(m['pos'])//3
        assert max(count, len(source)) < 65536
        # The web renderer retains the original geometry and materials. Send
        # only the seam splits and new UVs, never a second set of XYZ data.
        items.append([k, m['name'], count, len(m['index'] or []), len(source), faces.size])
        chunks.extend([delta(source), delta(faces), delta(uv[:,0]), delta(uv[:,1])])
    height, width = pixels.shape
    header = json.dumps(dict(width=width, height=height, parts=items), separators=(',', ':')).encode()
    return gzip.compress(struct.pack('<I', len(header)) + header + b''.join(chunks) + pixels.tobytes() + contact.tobytes(),
                         compresslevel=8, mtime=0)


def pack(src, dest, name):
    atlas = dict(np.load(src/(name+'.npz')))
    data = json.loads((src/(name+'.json')).read_text())
    pixels = lightmap(np.load(src/(name+'-rays.npz')))
    assert tuple(atlas['size']) == pixels.shape[::-1]
    contact = contacts(np.load(src/(name+'-contact.npy')))
    packet_bytes = packet(data, atlas, pixels, contact)
    (dest/(name+'.bin')).write_bytes(packet_bytes)
    print(name, pixels.shape[::-1], len(packet_bytes), 'web bytes', flush=True)
    png = io.BytesIO()
    Image.fromarray(pixels).save(png, format='PNG', optimize=True)
    from glb import write_glb
    write_glb(data, atlas, png.getvalue(), dest/(name+'.glb'))


if __name__ == '__main__':
    source, output, *models = sys.argv[1:]
    Path(output).mkdir(parents=True, exist_ok=True)
    for model in models:
        pack(Path(source), Path(output), model)
