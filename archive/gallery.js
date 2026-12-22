const repo = 'jahnDOTkoutrios/draft-single-line-pages'
const renders = 'overprints-renders-v1'
const sceneGrid = document.querySelector('#scenes')
const slider = document.querySelector('#shot')
const number = n => String(n).padStart(2, '0')
const mb = bytes => Math.max(1, Math.round(bytes / 1e6))
const downloads = new Map()
const finished = new Map()

function compare() {
  const shot = slider.valueAsNumber
  document.querySelector('output').value = `Shot ${number(shot)} / 16`
  // Each contact sheet has four rows of 480 × 270 crops with a 2 px inset.
  const i = shot - 1
  sceneGrid.style.setProperty('--x', `-${(484 * (i % 4) + 2) / 1936 * 100}%`)
  sceneGrid.style.setProperty('--y', `-${(274 * Math.floor(i / 4) + 2) / 1096 * 100}%`)
  for (const [name, link] of downloads) {
    const file = `${name}-Shot-${number(shot)}.png`
    link.hidden = !finished.has(file)
    link.setAttribute('aria-label', `Download ${name.slice(3).replaceAll('-', ' ')} shot ${shot} in 4K`)
    if (!link.hidden) link.href = finished.get(file)
  }
}

function addRow(section, item, first = false) {
  const row = document.createElement('a')
  row.href = item.url
  const label = document.createElement('span')
  label.textContent = item.size ? `${item.size} · ${item.seconds} s` : ''
  const format = document.createElement('b')
  format.textContent = `${item.file.split('.').pop().toUpperCase()} ${mb(item.bytes)} MB ↓`
  row.append(item.name, label, format)
  document.getElementById(section)[first ? 'prepend' : 'append'](row)
}

async function init() {
  const catalog = await (await fetch('catalog.json?v=4')).json()
  for (const still of catalog.stills ?? []) finished.set(still.file, still.url)
  for (const scene of catalog.scenes) {
    const base = scene.file.slice(0, -4)
    const card = document.createElement('article')
    card.innerHTML = `<a class="frame" href="previews/${base}.jpg?v=${scene.sha256.slice(0, 8)}"><img src="previews/${base}.jpg?v=${scene.sha256.slice(0, 8)}" alt="${scene.name} · Open all 16 shots"></a>
      <div class="meta">${scene.name}
        <div class="downloads"><a hidden>4K ↓</a><a aria-label="Download ${scene.name} scene package" href="${scene.url}">ZIP ${mb(scene.bytes)} MB ↓</a></div>
      </div>`
    downloads.set(base, card.querySelector('.downloads a'))
    sceneGrid.append(card)
  }
  for (const section of ['films', 'studies']) {
    for (const item of catalog[section]) addRow(section, item)
  }
  slider.oninput = compare
  for (const [id, delta] of [['prev', -1], ['next', 1]]) {
    document.getElementById(id).onclick = () => {
      slider.value = 1 + (slider.valueAsNumber - 1 + delta + 16) % 16
      compare()
    }
  }
  compare()

  // The permanent release link stays available if GitHub limits public API calls.
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/tags/${renders}`)
    if (!res.ok) return
    const release = await res.json()
    // Six films plus 96 stills can exceed the first page of assets.
    const assets = []
    for (let page = 1; ; page++) {
      const response = await fetch(`https://api.github.com/repos/${repo}/releases/${release.id}/assets?per_page=100&page=${page}`)
      if (!response.ok) break
      const batch = await response.json()
      assets.push(...batch)
      if (batch.length < 100) break
    }
    for (const asset of assets.length ? assets : release.assets) {
      if (asset.state !== 'uploaded') continue
      if (!finished.has(asset.name)) finished.set(asset.name, asset.browser_download_url)
      const scene = catalog.scenes.find(item => item.file.replace('.zip', '.mp4') === asset.name)
      if (scene) {
        const frames = {'04-Embroidery.mp4': 978, '06-Gel-Printer.mp4': 982}[asset.name] ?? 977
        addRow('films', {name:scene.name + ' · Full Cycles film', file:asset.name,
          size:'1920 × 1080', seconds:(frames / 24).toFixed(2), bytes:asset.size,
          url:`https://github.com/${repo}/releases/download/${renders}/${asset.name}`}, true)
      }
    }
    compare()
  } catch {
    // All bundled scenes and earlier films are available without the API.
  }
}
init().catch(() => { sceneGrid.textContent = 'Open Releases above for all available downloads.' })
