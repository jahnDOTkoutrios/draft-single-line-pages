"""Soft travelling shadows on the live paper, stock, tray, tiles and cloth."""
from pathlib import Path
import sys
import json
import numpy as np
import bpy
import math
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).parent))
from bake import setup


def contact(folder, name, samples):
    scene = setup(samples)
    data = json.loads((folder/(name+'.json')).read_text())
    atlas = dict(np.load(folder/(name+'.npz')))
    # Keep a generous penumbra even when the head is raised above the bed.
    for direction, energy, angle in [((-3.3, 10, 2.6), 2.6, 55), ((4, 8, -6), 1.25, 50)]:
        lamp = bpy.data.lights.new('Softbox','SUN')
        lamp.energy, lamp.angle = energy, math.radians(angle)
        src = bpy.data.objects.new('Window',lamp)
        scene.collection.objects.link(src)
        src.rotation_euler = (-Vector(direction)).to_track_quat('-Z','Y').to_euler()
    # Three isolated receivers for the tool, gantry and floor. Only the
    # stationary housing and feet can occlude the floor permanently.
    positions, indices = [], []
    for m in data['meshes']:
        k = m['key']
        if not m['visible'][0] or k+'-g' not in atlas or 'metal' not in m:
            continue
        poses = np.array(m['motions']).reshape(-1,4,4).transpose(0,2,1)
        first, second = poses[:2]
        delta = second @ np.linalg.inv(first)
        if not np.allclose(delta[:3,:3],np.eye(3),atol=1e-5):
            continue
        dx, dz = delta[[0,2],3]
        fixed = all(m['visible']) and np.allclose(poses,first,atol=1e-5)
        if fixed:
            shift = [24,0,0]
        elif np.allclose([dx,dz],[.58,-.35],atol=1e-5):
            shift = [.12,0,-.08]
        elif np.allclose([dx,dz],[0,-.35],atol=1e-5):
            shift = [12,0,-.08]
        elif name == 'gel' and np.allclose([dx,dz],[.58,0],atol=1e-5):
            shift = [12.12,0,0]
        else:
            continue
        points = np.array(m['pos']).reshape(-1,3) @ first[:3,:3].T + first[:3,3] + shift
        ids = atlas[k+'-v'][atlas[k+'-i']]
        # Very near the surface the live tip shadow is more accurate.
        if not fixed:
            ids = ids[points[ids,1].mean(axis=1) > .39]
        indices.extend(ids + len(positions))
        positions.extend(points)
    assert len(indices) > 0
    shape = bpy.data.meshes.new('Moving hardware')
    shape.from_pydata(positions,[],indices)
    scene.collection.objects.link(bpy.data.objects.new('Occluders',shape))
    shape = bpy.data.meshes.new('Receiver')
    points, uv = [], []
    for x, y, width, depth, row, height in [
        (0,.326,3.8,1.9,0,.25), (12,.326,6.8,3.4,.25,.25),
        (24,-.002,6.3,5.6,.5,.5)]:
        for u,v in [(0,0),(0,1),(1,1),(1,0)]:
            points.append((x+(u-.5)*width, y, (v-.5)*depth))
            uv.extend((u,row+v*height))
    shape.from_pydata(points,[],[(0,1,2,3),(4,5,6,7),(8,9,10,11)])
    shape.uv_layers.new(name='Projection').data.foreach_set('uv',np.array(uv,'f'))
    obj = bpy.data.objects.new('Work surface',shape)
    scene.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    mat = bpy.data.materials.new('Matte')
    mat.use_nodes = True
    shape.materials.append(mat)
    nodes = mat.node_tree.nodes
    surface = nodes.new('ShaderNodeBsdfDiffuse')
    mat.node_tree.links.new(surface.outputs[0],nodes['Material Output'].inputs[0])
    image = bpy.data.images.new('Contact',512,1024,float_buffer=True)
    image.colorspace_settings.name = 'Non-Color'
    target = nodes.new('ShaderNodeTexImage')
    target.image = image
    nodes.active = target
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT'})
    def read():
        pixels = np.empty(512*1024*4,dtype='f')
        image.pixels.foreach_get(pixels)
        return pixels.reshape(1024,512,4)[:,:,:3].mean(2)
    direct = read()
    # Add short-range contact around the actual rubber feet and side rails.
    ao = nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 2
    ao.inputs['Distance'].default_value = .52
    emission = nodes.new('ShaderNodeEmission')
    mat.node_tree.links.new(ao.outputs['AO'],emission.inputs[0])
    mat.node_tree.links.new(emission.outputs[0],nodes['Material Output'].inputs[0])
    nodes.active = target
    bpy.ops.object.bake(type='EMIT')
    ambient = read()
    print(name,'contact',np.percentile(direct,[0,20,50,80,100]),flush=True)
    np.savez(folder/(name+'-contact.npz'),direct=direct,ambient=ambient)


if __name__ == '__main__':
    folder,samples,*machines=sys.argv[sys.argv.index('--')+1:]
    for machine in machines: contact(Path(folder),machine,int(samples))
