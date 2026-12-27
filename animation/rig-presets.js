// In Motion. A preset owns the rig's performance, never the edited camera.
// The same sample function drives the WebGL canvas and the GLB exporter.
import * as T from './vendor.js?v=6'
import { catalogue } from './rig-list.js'
const cached = new Map(), pending = new Map()
const turn = new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0), -Math.PI / 2)
const axisX = new T.Vector3(1,0,0), axisY = new T.Vector3(0,1,0)
const degrees = Math.PI/180
const neutral = {camera:'Studio',yaw:0,tilt:45,zoom:100}
export { catalogue, neutral }
export function presetShot(id) {
  const item=catalogue.find(r=>r.id===id)
  if(!item) throw Error('Unknown In Motion rig')
  const {machine,tool,color,name}=item
  return {rig:id,machine,tool,color,text:name,...neutral,delay:0,hold:0,size:80,x:50,y:50,
    speed:1,park:false,paper:false,fresh:true,changes:[],alternate:'',keys:[]}
}
export function presetMotion(shot) {
  const item=catalogue.find(r=>r.id===shot.rig)
  const base=item.count/24
  const point={x:0,z:0,h:0,layer:0,ink:false}
  return {machine:item.machine,base,points:[{...point,time:0},{...point,time:base}],
    missing:[],rows:[],bodies:[],swap:false,scale:1,bathFull:false}
}
function unpack(bytes,id) {
  const n=new DataView(bytes).getUint32(0,true)
  const info=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,n)))
  if(info.id!==id||info.cameras.length!==info.frames.length) throw Error('Mismatched rig '+id)
  const read=([o,c],Type=Float32Array)=>new Type(bytes,4+n+o,c)
  const model=new T.Group(), axis=new T.Group()
  axis.name=info.name
  axis.quaternion.copy(turn)
  axis.scale.setScalar(info.unit)
  model.add(axis)
  const geometries=info.geometries.map(g=>{
    const mesh=new T.BufferGeometry()
    mesh.setAttribute('position',new T.Float32BufferAttribute(read(g.position),3))
    if(g.normal)mesh.setAttribute('normal',new T.Float32BufferAttribute(read(g.normal),3))
    mesh.setIndex(Array.from(read(g.index,Uint32Array)))
    if(!g.normal)mesh.computeVertexNormals()
    return mesh
  })
  const materials=new Map()
  for(const o of info.objects) {
    const code=JSON.stringify([o.color,o.rough,o.metal,o.emit,o.alpha])
    if(!materials.has(code)){
      const opts={color:new T.Color().fromArray(o.color),metalness:o.metal,roughness:Math.max(.1,o.rough),side:T.DoubleSide}
      if(o.alpha<1)Object.assign(opts,{transparent:true,opacity:o.alpha,depthWrite:false})
      if(o.emit)opts.emissive=new T.Color().fromArray(o.emit)
      materials.set(code,new T.MeshStandardMaterial(opts))
    }
    const mesh=new T.Mesh(geometries[o.geo],materials.get(code))
    mesh.name='V2 · '+o.name
    mesh.matrixAutoUpdate=false
    o.mesh=mesh
    axis.add(mesh)
  }
  return {info,model}
}
export function preload(id) {
  if(cached.has(id))return Promise.resolve()
  if(pending.has(id))return pending.get(id)
  if(!catalogue.some(r=>r.id===id))return Promise.reject(Error('Unavailable rig'))
  const work=fetch(new URL('./rigs/'+id+'.rig',import.meta.url)).then(async r=>{
    if(!r.ok)throw Error('Missing In Motion rig '+id)
    let bytes=await r.arrayBuffer()
    // Static file hosts can serve the packed bytes or expand them in transit.
    if(new DataView(bytes).getUint16(0)===0x1f8b){
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      bytes=await new Response(stream).arrayBuffer()
    }
    cached.set(id,unpack(bytes,id))
  }).finally(()=>pending.delete(id))
  pending.set(id,work)
  return work
}
export async function warm(shots,signal) {
  const ids=[...new Set(shots.map(s=>s.rig).filter(Boolean))]
  async function load(){
    while(ids.length){
      signal?.throwIfAborted()
      await preload(ids.shift())
    }
  }
  await Promise.all(Array.from({length:Math.min(3,ids.length)},load))
}
export function ready(id) { return cached.has(id) }
function sample(shot, point, aspect) {
  const {info,model}=cached.get(shot.rig)
  const i=Math.min(info.frames.length-1,Math.max(0,Math.floor(point.time*24+1e-6)))
  for(const o of info.objects){
    const v=o.matrices.length===1?o.matrices[0]:o.matrices[i]
    o.mesh.visible=!!v
    if(v){o.mesh.matrix.fromArray(v); o.mesh.matrixWorldNeedsUpdate=true}
  }
  const src=info.cameras[i]
  const pos=new T.Vector3(),rot=new T.Quaternion(),scale=new T.Vector3()
  new T.Matrix4().fromArray(src.matrix).decompose(pos,rot,scale)
  rot.normalize()
  const focus=Math.max(1e-6,src.focus||0.085)
  const pivot=pos.clone().add(new T.Vector3(0,0,-focus).applyQuaternion(rot))
  rot.multiply(new T.Quaternion().setFromAxisAngle(axisY,shot.yaw*degrees))
  rot.multiply(new T.Quaternion().setFromAxisAngle(axisX,(45-shot.tilt)*degrees))
  pos.copy(pivot).add(new T.Vector3(0,0,focus).applyQuaternion(rot))
  const zoom=shot.zoom/100
  const fov=2*Math.atan(Math.tan(src.fov/2)/zoom)
  const height=src.height/zoom
  const shiftX=src.shiftX*zoom*(16/9)/aspect,shiftY=src.shiftY*zoom*(16/9)/aspect
  const native={source:info.frames[i],matrix:new T.Matrix4().compose(pos,rot,new T.Vector3(1,1,1)).toArray(),fov,height,shiftX,shiftY}
  const u=info.unit
  const near=Math.max(1e-6,src.near*u,focus*u*.05),far=src.far*u
  const h=height*u*.5
  const camera=fov?new T.PerspectiveCamera(fov/degrees,aspect,near,far):new T.OrthographicCamera(-h*aspect,h*aspect,h,-h,near,far)
  camera.position.copy(pos).multiplyScalar(u).applyQuaternion(turn)
  camera.quaternion.copy(turn).multiply(rot)
  camera.updateProjectionMatrix()
  const p=camera.projectionMatrix.elements
  if(fov){p[8]+=2*shiftX;p[9]+=2*aspect*shiftY}
  else {p[12]-=2*shiftX;p[13]-=2*aspect*shiftY}
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  return {model,camera,rigSample:{id:info.id,name:info.name,unit:u,native}}
}
export function rigPlayer(renderer,environment) {
  const scene=new T.Scene()
  const key=new T.DirectionalLight(0xfffaf4,1.8)
  key.position.set(-3,6,4)
  const edge=new T.DirectionalLight(0xe3efff,.8)
  edge.position.set(4,3,-3)
  scene.add(new T.HemisphereLight(0xfafcff,0xc2cad6,1.25),key,edge)
  const light=new T.Color(0xe2e2e0),dark=new T.Color(0x0c0f17)
  let active
  return {sample, render(shot,point,aspect) {
    const {model,camera}=sample(shot,point,aspect)
    if(active!==model){if(active)scene.remove(active);scene.add(model);active=model}
    scene.background=shot.machine==='mirror'?dark:light
    scene.environment=environment()
    scene.environmentIntensity=.67
    renderer.render(scene,camera)
    return camera
  }}
}
