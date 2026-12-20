"""Pack rigid triangle charts using xatlas; keep an exact source vertex map."""
import sys, json, time, collections
from pathlib import Path
import numpy as np
import xatlas

def parts(data):
    groups = {}
    for m in data["meshes"]:
        matrix = np.array(m["motions"]).reshape(-1,4,4).transpose(0,2,1)
        if abs(np.linalg.det(matrix[0])) < 1e-10: continue
        motion = matrix @ np.linalg.inv(matrix[0])
        m['m'] = matrix[0]
        if (not any(m['visible']) or 'metal' not in m or m.get('deforms') or m['transparent'] or m['vertexColors']
            or m['name'] in ('A4_2', 'BathTray') or m.get('map') is not None
            or np.max(abs(motion[:,:3,:3].transpose(0,2,1) @ motion[:,:3,:3] - np.eye(3))) > 1e-4):
            continue
        # A part and its neighbours share a bake only if they stay rigidly
        # attached across travel, lift, rotation and every tool selection.
        key = tuple(np.round(motion,4).ravel()), tuple(m['visible'])
        m['group'] = groups.setdefault(key, len(groups))
        p = np.array(m['pos']).reshape(-1,3)
        n = np.array(m['normal']).reshape(-1,3)
        pos = p @ matrix[0,:3,:3].T + matrix[0,:3,3]
        normal = n @ np.linalg.inv(matrix[0,:3,:3])
        normal /= np.maximum(1e-9, np.linalg.norm(normal,axis=1)[:,None])
        ids = np.array(m['index'] or range(len(p)), np.uint32).reshape(-1,3)
        a,b,c = pos[ids].transpose(1,0,2)
        areas = np.linalg.norm(np.cross(b-a,c-a),axis=1)
        # Reject bevel tips that would collapse to the same vertex at
        # Cycles' weld precision before asking Blender for split normals.
        corners = pos.round(7)[ids]
        keep = (areas > 1e-13) & (corners != np.roll(corners, 1, axis=1)).any(axis=2).all(axis=1)
        if not keep.any(): continue
        m['faces'] = ids[keep]
        m['coords'], m['normals'] = pos, normal
        m['surface'] = areas.sum()/2
        yield m

def main(folder, machine):
    start = time.time()
    data = json.loads((folder/(machine+'.json')).read_text())
    meshes = list(parts(data))
    atlas = xatlas.Atlas()
    for m in meshes:
        # Give small controls, cutters and bearings more texels per unit than
        # flat sides or the underside of the enclosure.
        p = m['coords']
        scale = np.clip((0.6 / m['surface'])**.22, .58, 3.2)
        atlas.add_mesh(np.ascontiguousarray((p-p.mean(axis=0))*scale, np.float32),m['faces'],np.ascontiguousarray(m['normals'],np.float32))
    opt = xatlas.PackOptions()
    # xatlas's target excludes padding. The printer has many small charts
    # and needs a smaller target for the final texture to fit within 2K.
    opt.resolution = 1420 if machine == 'printer' else 1536
    opt.padding, opt.bilinear, opt.rotate_charts = 5, True, True
    opt.max_chart_size = 900
    opt.create_image = True
    chart = xatlas.ChartOptions()
    chart.fix_winding = True
    print('start',machine,len(meshes),'meshes',len(set(m['group'] for m in meshes)),'assemblies',flush=True)
    atlas.generate(chart,opt)
    print('packed',atlas.width,atlas.height,atlas.chart_count,atlas.atlas_count,atlas.utilization,time.time()-start,flush=True)
    assert atlas.atlas_count==1
    width,height=atlas.width,atlas.height
    if max(width, height) > 2048:
        raise ValueError(f'{machine} lightmap exceeds 2048 texels')
    arrays = {}
    for i,m in enumerate(meshes):
        remap,ids,uv=atlas[i]
        assert np.array_equal(remap[ids],m['faces'])
        # Use the same normalized uint16 UVs in Cycles, GLB and WebGL.
        uv=np.round(uv*65535).clip(0,65535).astype(np.uint16)
        arrays[m['key']+'-v']=remap
        arrays[m['key']+'-i']=ids
        arrays[m['key']+'-u']=uv
        arrays[m['key']+'-g']=m['group']
        arrays[m['key']+'-charts']=atlas.get_mesh_vertex_assignment(i)[1]
    np.savez(folder/(machine+'.npz'),size=[width,height],**arrays)
    print('done',machine,round(time.time()-start,2),flush=True)

if __name__ == '__main__':
    for model in sys.argv[2:]: main(Path(sys.argv[1]), model)
