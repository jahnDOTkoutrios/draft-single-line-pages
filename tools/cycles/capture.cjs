// Export the exact live WebGL geometry and local axes, before lightmaps.
// node capture.cjs <project URL> <working directory> [machine ...]
const { chromium } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const [url, folder, ...machines] = process.argv.slice(2)

async function capture(machine) {
  const [{makeRig}, {work, bed}, {machines}, {gelProfiles}, {paperRenderer}] = await Promise.all([
    import('./animation/rig.js'), import('./assets/work.js'), import('./animation/machines.js'),
    import('./animation/gel-profiles.js'), import('./animation/sequence.js'),
  ])
  await document.fonts.ready
  const canvas = document.createElement('canvas'), paper = canvas.cloneNode()
  const rig = await makeRig(canvas, paper)
  const model = rig.setBed(bed, 'high', machine)
  const job = work(machine, machine === 'gel' ? '#009ccc' : '#005fff')
  // Exercise the feed, since a parked printer spool otherwise looks rigid
  // relative to the portal and would leave an imprint when it spins.
  if (machine === 'printer') job.start({paths: () => [[{x:0,z:0},{x:1,z:1}]], scale:1})
  const paint = paperRenderer(paper, 512)
  rig.resize(256, 200)
  const tools = machine === 'gel' ? Object.keys(gelProfiles) : machines[machine].tools
  const meshes = [], images = [], maps = new Map()
  function collect(node, key) {
    // The mirror's unlit exposure rays are transient effects, not hardware.
    if (node.isMesh && !(machine === 'mirror' && node.material.isMeshBasicMaterial)
        && !['MachinedPlate','Filament','GelPrint','PaperDetail'].includes(node.name))
      meshes.push({ node, key, motions: [], visible: [] })
    node.children.forEach((child, i) => collect(child, key ? key+'.'+i : String(i)))
  }
  collect(model, '')
  function array(attr) {
    if (!attr) return
    const values = new Float32Array(attr.count * attr.itemSize)
    for (let i=0;i<attr.count;i++) {
      values[attr.itemSize*i] = attr.getX(i)
      values[attr.itemSize*i+1] = attr.getY(i)
      if(attr.itemSize>2) values[attr.itemSize*i+2] = attr.getZ(i)
    }
    return Array.from(values)
  }
  function mapImage(texture, limit=Infinity) {
    if (!texture?.image) return
    if (!maps.has(texture)) {
      const c = document.createElement('canvas')
      const ratio = Math.min(1, limit / Math.max(texture.image.width,texture.image.height))
      c.width = Math.round(texture.image.width * ratio)
      c.height = Math.round(texture.image.height * ratio)
      const ctx = c.getContext('2d')
      if (texture.flipY) { ctx.translate(0,c.height);ctx.scale(1,-1) }
      ctx.drawImage(texture.image,0,0,c.width,c.height)
      maps.set(texture,images.length)
      images.push(c.toDataURL('image/png').split(',')[1])
    }
    return maps.get(texture)
  }
  for (let j=0;j<=tools.length;j++) {
    const n = Math.max(0,j-1)
    const point = { ...job.advance(0), x: j ? .46 : -.12, z: j ? -.27 : .08,
      h: machine==='gel' ? (j ? .65 : .26) : j ? .085 : .003,
      time: j ? .517 : 0, ink:!j, roll: j ? .4 : 0 }
    if (machine === 'printer') point.index = j ? job.timeline.clips[0].points.length - 1 : 0
    const shot = { machine, tool: machine==='gel'?job.tool:tools[n], color:job.color, color2:job.color2,
      gelForm: machine==='gel'?tools[n]:'extrude', drained:!!j, gelLevel: j ? .54 : 1, gelDepth:j?140:100, cutDepth: j ? .5 : 1.6,
      speed:j?1.5:1, timeline:job.timeline,index:0,layerStart:0,seconds:point.time,
      yaw:15, tilt:50, zoom:100 }
    rig.render(shot,point,point,paint(job.timeline,0,point))
    model.updateMatrixWorld(true)
    for (const m of meshes) {
      const {node:o} = m
      let visible = true
      for (let a=o;a;a=a.parent) visible &&= a.visible
      m.visible.push(visible)
      if (!o.matrixWorld.elements.every(Number.isFinite)) throw Error('Invalid pose of '+m.key)
      m.motions.push(o.matrixWorld.toArray())
      const g = o.geometry, attrs = g.attributes, mat = o.material
      if (j===0) Object.assign(m,{
        name:o.name, type:g.type, color:mat.color.toArray(),metal:mat.metalness,rough:mat.roughness,
        transparent:mat.transparent, opacity:mat.opacity, vertexColors:mat.vertexColors, mat:mat.name,
        side:mat.side,alphaTest:mat.alphaTest,emissive:mat.emissive?.toArray(),emissiveIntensity:mat.emissiveIntensity,
        transmission:mat.transmission,ior:mat.ior,thickness:mat.thickness,
        attenuationColor:mat.attenuationColor?.toArray(),attenuationDistance:mat.attenuationDistance,
        colors:array(attrs.color), map:mapImage(mat.map), pos:array(attrs.position), normal:array(attrs.normal), uv:array(attrs.uv),
        index:g.index && Array.from(g.index.array), version:attrs.position.version,
      })
      else if (attrs.position.version !== m.version) m.deforms = true
      // The second fineliner is tinted on selection, not at construction.
      if (visible && m.visible.indexOf(true) === j) m.color = mat.color.toArray()
    }
  }
  for (const m of meshes) delete m.node
  const stock = machine === 'drill' ? mapImage(model.getObjectByName('MachinedPlate').material.map, 1024) : undefined
  return {machine, tools, meshes, images, stock}
}

;(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME, args:['--enable-unsafe-swiftshader']})
  try {
    fs.mkdirSync(folder,{recursive:true})
    for (const machine of machines.length?machines:['plotter','drill','printer','sewing','mirror','gel']) {
      const p=await browser.newPage({reducedMotion:'reduce'})
      p.on('pageerror',e=>console.warn(e.message))
      await p.goto(new URL('?lighting=original',url).href)
      await p.locator('body.ready').waitFor()
      const data=await p.evaluate(capture,machine)
      fs.writeFileSync(path.join(folder,machine+'.json'),JSON.stringify(data))
      console.log(machine,data.meshes.length,data.meshes.reduce((sum,m)=>sum+(m.index?.length??m.pos.length/3)/3,0))
      await p.close()
    }
  } finally { await browser.close() }
})().catch(err=>{console.error(err);process.exitCode=1})
