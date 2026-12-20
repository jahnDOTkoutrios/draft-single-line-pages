"""Blender 5, --background --factory-startup --disable-autoexec -P bake.py -- folder samples machine ..."""
import bpy
import sys, time, math, json
from pathlib import Path
import numpy as np
from mathutils import Vector

def setup(samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.samples = samples
    s.cycles.use_denoising = False
    s.cycles.use_adaptive_sampling = False
    s.cycles.max_bounces = 3
    s.cycles.diffuse_bounces = 3
    s.cycles.sample_clamp_indirect = 3
    s.render.bake.margin = 0
    s.render.bake.use_clear = True
    s.world = bpy.data.worlds.new("Soft studio fill")
    s.world.use_nodes = True
    s.world.node_tree.nodes['Background'].inputs['Color'].default_value = (.31,.33,.36,1)
    return s

def bake(folder, name, samples):
    t = time.time()
    scene = setup(samples)
    data = json.loads((folder/(name+'.json')).read_text())
    atlas = np.load(folder/(name+'.npz'))
    width,height=map(int,atlas['size'])
    print('Baking',name,width,height,flush=True)
    # Large angular light sources give identical illumination across every
    # carriage position. Keep the studio's key and fill on the same sides.
    lights = [
        ('Window',(-7,12,6),2.16,40), ('Strip',(4.4,10,-8.2),1.26,36),
        ('Fill',(6.6,6.6,5.7),.54,60)]
    if name == 'gel':
        lights = [
            ('Window',(-8.58,10.61,-6.24),3.2,40), ('Strip',(6,3.8,-9),1.18,36),
            ('Fill',(-4,5,9),.41,60)]
    for title,direction,power,angle in lights:
        lamp = bpy.data.lights.new(title,'SUN')
        lamp.energy = power
        lamp.angle = math.radians(angle)
        src = bpy.data.objects.new(title,lamp)
        scene.collection.objects.link(src)
        src.rotation_euler = (-Vector(direction)).to_track_quat('-Z','Y').to_euler()
    # Bake the complete atlas in a single transaction. Lay rigid islands
    # far apart perpendicular to the key. No parked head is above a bed.
    verts,faces,uvs,normals,colors,orientation=[],[],[],[],[],[]
    offset=0
    for m in data['meshes']:
        k=m['key']
        if k+'-g' not in atlas: continue
        group=int(atlas[k+'-g'])
        mat=np.array(m['motions'][0]).reshape(4,4).T
        # A carriage that only translates retains the same studio lighting.
        # Mark hinges, reels and dials so no fixed light turns with them.
        linear=np.array(m['motions']).reshape(-1,4,4)[:,:3,:3]
        turns=not np.allclose(linear,linear[0],atol=1e-5)
        p=np.array(m['pos']).reshape(-1,3)
        n=np.array(m['normal']).reshape(-1,3)
        xyz=p@mat[:3,:3].T + mat[:3,3]
        normal=n@np.linalg.inv(mat[:3,:3])
        normal/=np.maximum(1e-10,np.linalg.norm(normal,axis=1)[:,None])
        ids=atlas[k+'-i']
        uv=atlas[k+'-u'][ids]/65535.
        # Weld positional splits on flat/cylinder caps for Cycles ray offsets,
        # retaining the source vertex normals and UV seams per corner.
        unique,inv=np.unique(xyz.round(7),axis=0,return_inverse=True)
        tri=atlas[k+'-v'][ids]
        ids=inv.reshape(-1)[tri]
        assert np.all(np.diff(np.sort(ids, axis=1),axis=1)>0), 'Collapsed face in '+k
        unique[:,0] += 18*(group%5-2)
        unique[:,2] += 18*(group//5-1)
        verts.append(unique)
        normals.append(normal[tri])
        faces.append(ids+offset)
        uvs.append(uv)
        offset+=len(unique)
        # Diffuse-only receivers. The real surface colour participates only
        # on secondary bounces and never replaces albedo in Three.
        col=.18 + .62*np.array(m['color'])
        colors.append(np.tile([*col,1.],(len(unique),1)))
        orientation.append(np.tile([1.,float(turns),0.,1.],(len(unique),1)))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(np.concatenate(verts).tolist(),[],np.concatenate(faces).tolist(),shade_flat=False)
    mesh.update()
    mesh.normals_split_custom_set(np.concatenate(normals).reshape(-1,3).tolist())
    tex=mesh.uv_layers.new(name='TEXCOORD_1')
    tex.data.foreach_set('uv',np.concatenate(uvs).astype('f').ravel())
    attr=mesh.color_attributes.new(name='bounce',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',np.concatenate(colors).astype('f').ravel())
    attr=mesh.color_attributes.new(name='orientation',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',np.concatenate(orientation).astype('f').ravel())
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    material=bpy.data.materials.new('Matte receiver')
    material.use_nodes=True
    mesh.materials.append(material)
    nodes=material.node_tree.nodes
    link=material.node_tree.links.new
    diffuse=nodes.new('ShaderNodeBsdfDiffuse')
    paint=nodes.new('ShaderNodeVertexColor')
    paint.layer_name='bounce'
    link(paint.outputs['Color'],diffuse.inputs['Color'])
    link(diffuse.outputs[0],nodes['Material Output'].inputs[0])
    target=nodes.new('ShaderNodeTexImage')
    out={}
    for layer in ['direct','indirect','ao','coverage']:
        image=bpy.data.images.new(layer,width,height,float_buffer=True,alpha=True)
        image.colorspace_settings.name='Non-Color'
        target.image=image
        nodes.active=target
        if layer=='ao':
            # Finite radius prevents one isolated assembly affecting another.
            ao=nodes.new('ShaderNodeAmbientOcclusion')
            ao.samples=2
            ao.inputs['Distance'].default_value=.36
            emission=nodes.new('ShaderNodeEmission')
            link(ao.outputs['AO'],emission.inputs[0])
            link(emission.outputs[0],nodes['Material Output'].inputs[0])
            bpy.ops.object.bake(type='EMIT')
        elif layer=='coverage':
            # Red distinguishes coverage from deep occlusion. Green flags
            # surfaces that change orientation during animation.
            scene.cycles.samples=1
            paint.layer_name='orientation'
            link(paint.outputs['Color'],emission.inputs[0])
            bpy.ops.object.bake(type='EMIT')
        else:
            bpy.ops.object.bake(type='DIFFUSE',pass_filter={layer.upper()})
        pixels=np.empty(width*height*4,dtype='f')
        image.pixels.foreach_get(pixels)
        pixels=pixels.reshape(height,width,4)
        if layer=='coverage':
            mask=pixels[:,:,0]>.5
            turning=pixels[:,:,1]>.5
            assert 0 < turning.sum() < mask.sum() and not (turning & ~mask).any()
            assert .08 < mask.mean() < .95, 'Missing or invalid bake coverage'
            for key,values in out.items():
                print(name,key,mask.sum(),np.percentile(values[mask],[0,10,50,90,100]),flush=True)
        else:
            out[layer]=pixels[:,:,:3].mean(2).astype('f2')
        target.image=None
        bpy.data.images.remove(image)
    np.savez(folder/(name+'-rays.npz'),mask=mask,turning=turning,**out)
    print('Baked',name,round(time.time()-t,1),flush=True)

if __name__=='__main__':
    folder,samples,*machines=sys.argv[sys.argv.index('--')+1:]
    for machine in machines: bake(Path(folder),machine,int(samples))
