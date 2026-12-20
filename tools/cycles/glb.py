"""Write self-contained glTF 2.0 models from the captured Three.js rig and Cycles bake."""
import base64
import json
import struct

import numpy as np

IDENTITY = np.eye(4).ravel().tolist()


class Model:
    def __init__(self):
        self.binary = bytearray()
        self.accessors = {}
        self.extensions = set()
        self.doc = {
            'asset': {'version': '2.0', 'generator': 'Draft Single Line / Blender Cycles'},
            'scene': 0, 'scenes': [], 'nodes': [], 'meshes': [], 'materials': [],
            'images': [], 'textures': [], 'samplers': [{'wrapS': 33071, 'wrapT': 33071}],
            'accessors': [], 'bufferViews': [],
        }

    def add(self, field, entry):
        entries = self.doc[field]
        entries.append(entry)
        return len(entries) - 1

    def append(self, raw, **options):
        view = self.add('bufferViews', dict(buffer=0, byteOffset=len(self.binary),
                                            byteLength=len(raw), **options))
        self.binary.extend(raw)
        self.binary.extend(bytes(-len(raw) % 4))
        return view

    def texture(self, name, png):
        image = self.add('images', dict(name=name, mimeType='image/png', bufferView=self.append(png)))
        return self.add('textures', dict(source=image, sampler=0))

    def accessor(self, values, bounds=False):
        count, size = values.shape
        if not np.isfinite(values).all():
            raise ValueError('Non-finite mesh attribute')
        # 16-bit VEC3 attributes require a four-byte-aligned vertex stride.
        padded = size == 3 and values.itemsize == 2
        raw = (np.pad(values, ((0, 0), (0, 1))) if padded else values).tobytes()
        key = (values.dtype, size, bounds, raw)
        if key in self.accessors:
            return self.accessors[key]
        kind = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}[size]
        component = {'<i2': 5122, '<u2': 5123, '<u4': 5125, '<f4': 5126}[values.dtype.str]
        view = self.append(raw, target=34963 if size == 1 else 34962)
        if padded:
            self.doc['bufferViews'][view]['byteStride'] = 8
        entry = dict(bufferView=view,
                     componentType=component, type=kind, count=count)
        if size > 1 and component in (5122, 5123):
            entry['normalized'] = True
        if bounds:
            entry.update(min=values.min(axis=0).tolist(), max=values.max(axis=0).tolist())
        index = self.add('accessors', entry)
        self.accessors[key] = index
        return index

    def finish(self, path):
        if self.extensions:
            self.doc['extensionsUsed'] = sorted(self.extensions)
        self.doc['buffers'] = [{'byteLength': len(self.binary)}]
        raw = json.dumps(self.doc, separators=(',', ':'), allow_nan=False).encode()
        raw += b' ' * (-len(raw) % 4)
        with path.open('wb') as f:
            f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(raw) + len(self.binary)))
            f.write(struct.pack('<I4s', len(raw), b'JSON'))
            f.write(raw)
            f.write(struct.pack('<I4s', len(self.binary), b'BIN\0'))
            f.write(self.binary)


def material(m, texture, ao):
    alpha = m['opacity'] if m['transparent'] else 1
    pbr = dict(baseColorFactor=[*m['color'], alpha], metallicFactor=m.get('metal', 0),
               roughnessFactor=m.get('rough', 1))
    result = dict(name=m['mat'] or 'Finish', pbrMetallicRoughness=pbr)
    if texture is not None:
        pbr['baseColorTexture'] = dict(index=texture)
    if ao is not None:
        result['occlusionTexture'] = dict(index=ao, texCoord=1)
    if m.get('side') == 2:
        result['doubleSided'] = True
    if m['transparent']:
        result['alphaMode'] = 'BLEND'
    elif m.get('alphaTest'):
        result.update(alphaMode='MASK', alphaCutoff=m['alphaTest'])
    if any(m.get('emissive', [])):
        result['emissiveFactor'] = [v * m['emissiveIntensity'] for v in m['emissive']]
    if 'metal' not in m:
        result['extensions'] = {'KHR_materials_unlit': {}}
    if m.get('transmission'):
        result['extensions'] = {
            'KHR_materials_transmission': dict(transmissionFactor=m['transmission']),
            'KHR_materials_ior': dict(ior=m['ior']),
            'KHR_materials_volume': dict(thicknessFactor=m['thickness'],
                                         attenuationColor=m['attenuationColor'],
                                         attenuationDistance=m['attenuationDistance']),
        }
    return result


def primitive(model, m, atlas, material_id):
    """Split only at chart boundaries, retaining local coordinates, normals and print UVs."""
    k = m['key']
    attr = {}
    if k + '-u' in atlas:
        remap, faces = atlas[k + '-v'], atlas[k + '-i']
        # The PNG's first row corresponds to v=0, as in glTF.
        attr['TEXCOORD_1'] = model.accessor(atlas[k + '-u'].astype('<u2'))
    else:
        remap = slice(None)
        faces = m.get('index')
    pos = np.asarray(m['pos'], '<f4').reshape(-1, 3)[remap]
    attr['POSITION'] = model.accessor(pos, bounds=True)
    normal = np.asarray(m['normal'], '<f4').reshape(-1, 3)[remap]
    lengths = np.linalg.norm(normal, axis=1, keepdims=True)
    if not lengths.all():
        raise ValueError(f'Zero-length normal on {k}')
    normal /= lengths
    # Keep every position exact. A signed 16-bit normal is accurate enough
    # for the polished tool tips, while saving a third of the normal buffer.
    model.extensions.add('KHR_mesh_quantization')
    model.doc['extensionsRequired'] = ['KHR_mesh_quantization']
    attr['NORMAL'] = model.accessor(np.rint(normal * 32767).astype('<i2'))
    if m.get('uv'):
        uv = np.asarray(m['uv'], '<f4').reshape(-1, 2)[remap]
        if uv.min() >= -1e-7 and uv.max() <= 1 + 1e-7:
            uv = np.rint(uv.clip(0, 1) * 65535).astype('<u2')
        attr['TEXCOORD_0'] = model.accessor(uv)
    elif 'TEXCOORD_1' in attr:
        # glTF requires contiguous UV sets even for untextured solid finishes.
        attr['TEXCOORD_0'] = attr['TEXCOORD_1']
    if m.get('vertexColors') and m.get('colors'):
        # The frosted tray stores RGBA and the mirror facets store RGB.
        # Both surfaces are opaque and share their alpha across vertices.
        colors = np.asarray(m['colors'], '<f4').reshape(len(m['pos']) // 3, -1)[remap, :3]
        if colors.min() >= 0 and colors.max() <= 1:
            colors = np.rint(colors * 65535).astype('<u2')
        attr['COLOR_0'] = model.accessor(colors)
    prim = dict(attributes=attr, material=material_id)
    if faces is not None:
        ids = np.asarray(faces).reshape(-1, 1)
        if ids.min() < 0 or ids.max() >= len(pos) or len(ids) % 3:
            raise ValueError(f'Bad triangle index on {k}')
        prim['indices'] = model.accessor(ids.astype('<u2' if ids.max() < 65535 else '<u4'))
    return prim


def stock(data):
    # The mill creates stock tiles lazily as it cuts. A blank plate has just
    # one plane, using the exact position, UV orientation and grain of mill.js.
    sheet = next(m for m in data['meshes'] if m['name'] == 'A4_2')
    x, _, z = np.ptp(np.array(sheet['pos']).reshape(-1, 3), axis=0) / 2
    return dict(name='MachinedPlate', key='stock', mat='Rolled aluminium', metal=.58, rough=.355,
                color=[1, 1, 1], map=data['stock'], transparent=False,
                pos=[-x, .326, -z, x, .326, -z, x, .326, z, -x, .326, z],
                uv=[0, 0, 1, 0, 1, 1, 0, 1], normal=[0, 1, 0] * 4, index=[0, 2, 1, 0, 3, 2],
                motions=[IDENTITY], visible=[True] * (1 + len(data['tools'])))


def write_glb(data, atlas, png, path):
    model = Model()
    ao = model.texture('Cycles studio occlusion', png)
    textures, materials = {}, {}
    objects = list(data['meshes'])
    if data['machine'] == 'drill':
        objects.append(stock(data))
    for tool in data['tools']:
        model.add('scenes', dict(name=tool, nodes=[]))
    for m in objects:
        if not any(m['visible']):
            continue
        name = m['name'] or m['type'] + ' ' + m['key']
        source = m.get('map')
        if source is not None and source not in textures:
            textures[source] = model.texture(name, base64.b64decode(data['images'][source]))
        key = m['key']
        baked = key + '-g' in atlas
        mat = material(m, textures.get(source), ao if baked else None)
        signature = json.dumps(mat)
        if signature not in materials:
            model.extensions.update(mat.get('extensions', {}))
            materials[signature] = model.add('materials', mat)
        part = primitive(model, m, atlas, materials[signature])
        mesh = model.add('meshes', dict(name=name, primitives=[part]))
        extras = {'source': key}
        if baked:
            extras['assembly'] = int(atlas[key + '-g'])
        # All variants use the original pose. Share meshes and textures, but
        # give each scene its own nodes so a Three.js loader can parent them.
        for i, scene in enumerate(model.doc['scenes']):
            if m['visible'][i + 1 if i else 0]:
                node = dict(mesh=mesh, name=name, extras=extras)
                if m['motions'][0] != IDENTITY:
                    node['matrix'] = m['motions'][0]
                scene['nodes'].append(model.add('nodes', node))
    model.finish(path)
