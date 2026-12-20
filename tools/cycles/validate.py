"""Repair UVs after quantization. python3 validate.py <folder> [machine ...]"""
from pathlib import Path
from tempfile import NamedTemporaryFile
import sys
import numpy as np


def cross(a, b):
    return a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]


def overlaps(tri, signed):
    # Broad phase in UV bins. Visit a pair only in the first bin shared
    # by its two bounding boxes, even when a triangle spans many bins.
    lo, hi = tri.min(axis=1), tri.max(axis=1)
    bins = {}
    step = 640
    for i, ((x, y), (right, top)) in enumerate(zip((lo // step).tolist(), ((hi - 1) // step).tolist())):
        if signed[i] == 0:
            continue
        for row in range(y, top + 1):
            for col in range(x, right + 1):
                bins.setdefault((row, col), []).append(i)
    hits = []
    for (row, col), ids in bins.items():
        if len(ids) < 2:
            continue
        ids = np.asarray(ids)
        i, j = np.triu_indices(len(ids), 1)
        a, b = ids[i], ids[j]
        left = np.maximum(lo[a], lo[b])
        use = (left < np.minimum(hi[a], hi[b])).all(axis=1) & ((left // step) == [col, row]).all(axis=1)
        if use.any():
            hits.append(np.stack((a[use], b[use]), axis=1))
    if not hits:
        return np.empty((0, 2), dtype=int)

    # Exact separating-axis test with int64 edge products. Shared edges,
    # UV seams and vertices touching only at a point have no intersection area.
    pairs = np.concatenate(hits)
    sign = np.sign(signed)
    for i, j in ((0, 1), (1, 0)):
        for edge in range(3):
            a, b = pairs[:, i], pairs[:, j]
            origin = tri[a, edge]
            axis = tri[a, (edge + 1) % 3] - origin
            area = cross(axis[:, None], tri[b] - origin[:, None]) * sign[a, None]
            pairs = pairs[(area > 0).any(axis=1)]
    return pairs


def defects(tri, charts):
    signed = cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    invalid = (signed == 0) | (charts == 0xffffffff).any(axis=1)
    if np.any(charts != charts[:, :1]):
        raise ValueError('A source triangle crosses multiple charts')
    hits = overlaps(tri, signed)
    # Detach the smaller side of each self-intersection. UVs of larger
    # faces and all unrelated charts are untouched.
    for a, b in hits:
        if not (invalid[a] or invalid[b]):
            invalid[a if abs(signed[a]) <= abs(signed[b]) else b] = True
    return invalid, len(hits), int(np.count_nonzero(signed == 0))


def spare_charts(tri, size, count):
    # Use empty squares outside every triangle bounding box. Keep at least
    # five whole texels on each side for the bake dilation and texture filter.
    pixels = tri * (size / 65535.)
    lo, hi = np.floor(pixels.min(axis=1)).astype(int), np.ceil(pixels.max(axis=1)).astype(int)
    for side in (18, 16, 14, 13):
        w, h = size // side
        coverage = np.zeros((w + 2, h + 2), dtype=np.int32)
        a, b = lo.T // side
        c, d = hi.T // side + 1
        for x, y, weight in ((a, b, 1), (a, d, -1), (c, b, -1), (c, d, 1)):
            np.add.at(coverage, (x, y), weight)
        free = np.argwhere(coverage.cumsum(0).cumsum(1)[:w, :h] == 0)
        if len(free) >= count:
            # Even a subtexel lathe tip or a bevel sliver gets a real,
            # separately padded sample rather than reading the atlas corner.
            span = side - 11
            corners = free[:count, None] * side + 5.5 + [[0, 0], [span, 0], [0, span]]
            return np.rint(corners * (65535. / size)).astype(np.uint16)
    raise RuntimeError('No padded space for UV repairs. Increase atlas resolution.')


def repair(path):
    with np.load(path) as raw:
        atlas = dict(raw)
    keys = [k[:-2] for k in atlas if k.endswith('-g')]

    def collect(suffix):
        return np.concatenate([atlas[k + suffix][atlas[k + '-i']] for k in keys])

    tri = collect('-u').astype(np.int64)
    charts = collect('-charts')
    bad, hits, flat = defects(tri, charts)
    count = int(bad.sum())
    print(path.stem, len(tri), 'faces,', hits, 'overlaps,', flat, 'flat UVs,', count, 'repairs', flush=True)
    if not count:
        return
    original = collect('-v')
    patches = spare_charts(tri[~bad], atlas['size'], count)
    first = int(charts[charts != 0xffffffff].max(initial=0)) + 1
    start, offset = 0, 0
    for key in keys:
        indices = atlas[key + '-i']
        split = bad[start:start + len(indices)]
        start += len(indices)
        n = int(split.sum())
        if not n:
            continue
        remap = atlas[key + '-v']
        source = remap[indices[split]].ravel()
        ids = np.arange(first + offset, first + offset + n, dtype=np.uint32)
        indices[split] = np.arange(len(remap), len(remap) + 3*n).reshape(-1, 3)
        atlas[key + '-v'] = np.concatenate((remap, source))
        atlas[key + '-charts'] = np.concatenate((atlas[key + '-charts'], ids.repeat(3)))
        uv = patches[offset:offset+n].reshape(-1, 2)
        atlas[key + '-u'] = np.concatenate((atlas[key + '-u'], uv))
        offset += n
        # Drop orphaned corners, including xatlas's unassigned sentinels.
        used, order = np.unique(indices.ravel(), return_inverse=True)
        for suffix in ('-u', '-v', '-charts'):
            atlas[key + suffix] = atlas[key + suffix][used]
        atlas[key + '-i'] = order.reshape(indices.shape).astype(indices.dtype)
    if not np.array_equal(collect('-v'), original):
        raise ValueError('Source vertex order changed')
    if defects(collect('-u').astype(np.int64), collect('-charts'))[0].any():
        raise ValueError('Repaired atlas failed UV validation')
    with NamedTemporaryFile(dir=path.parent, suffix='.npz', delete=False) as tmp:
        np.savez(tmp, **atlas)
    Path(tmp.name).replace(path)
    print(path.stem, 'verified, no UV overlaps or collapsed faces', flush=True)


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    for machine in sys.argv[2:] or ['plotter', 'drill', 'printer', 'sewing', 'mirror', 'gel']:
        repair(folder / (machine + '.npz'))
