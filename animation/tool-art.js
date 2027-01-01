import { penIcons } from './pens.js?v=2'

// Carbide cutters use the same 24 × 32 frame as the pens. The two
// longitudinal highlights and black collet stay fixed for bare metal.
const shank =
  '<rect x="8" y="1" width="8" height="13" rx="1" fill="#969ba3"/><path d="M10 2v12" stroke="#edf0f3" stroke-width="2"/><path d="M15 2v12" stroke="#5d6167" stroke-width="1.5"/>' +
  '<path d="M7 5h10v4H7z" fill="#282b31"/><path d="M8.5 6V8" stroke="#6b7177" stroke-width="1.5"/>'

function nozzle(tip, diameter, ribbon = false) {
  const aperture = ribbon
    ? '<path fill="var(--paint)" stroke="#a8acb0" d="M7 24h10v6H7z"/><path stroke="#fff" opacity=".55" d="M9 24v6m2-6v6m2-6v6m2-6v6"/>'
    : stitch('M12 24v4.5', diameter, true)
  return (
    '<path d="M12 1v6" stroke="#a8acb0" stroke-width="5"/><path d="M12 1v6" stroke="var(--paint)" stroke-width="4"/>' +
    '<rect x="7" y="5" width="10" height="10" rx="1" fill="#acb4bb"/><path d="M7 7h10M7 10h10" stroke="#687178" stroke-width="1.6"/>' +
    aperture +
    '<path d="M5 18h14L' +
    (12 + tip) +
    ' 25h-' +
    2 * tip +
    'z" fill="#808991"/>' +
    '<path d="M7 18h4v6z" fill="#dce3e8"/><rect x="4" y="13" width="16" height="6" rx="1" fill="#bdc6ce"/>' +
    '<path d="M5 13h4v6H5z" fill="#edf2f6"/><path d="M15 13h4v6h-4z" fill="#737e87"/>' +
    '<path d="M' +
    (12 - tip) +
    ' 25h' +
    2 * tip +
    '" stroke="#414a52" stroke-width="1.5"/>'
  )
}

function stitch(path, weight, outlined = false) {
  const edge = outlined ? `<path d="${path}" stroke="#bec1c6" stroke-width="${weight + 1.4}"/>` : ''
  return (
    '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    edge +
    `<path d="${path}" stroke="var(--paint)" stroke-width="${weight}"/>` +
    '</g>'
  )
}

export const toolArt = {
  ...penIcons,
  ...Object.fromEntries(['Satin silicone','Matte silicone','Polished silicone','Soft rubber','Pearl silicone']
    .map((finish,i) => [finish, '<path d="M9 2h6v12l-2 4v7h-2v-7l-2-4z" fill="#9ea8a7"/><path d="M7 3h10v5H7z" fill="#77968e"/>' + stitch('M5 28q7-4 14 0', 2 + i * 0.5, true)])),
  'End mill':
    shank +
    '<path d="M8 13h8v17H8z" fill="#bdc3ca"/><path d="M8 12q7 2 8 7-7-2-8-7m0 6q7 2 8 7-7-2-8-7m0 6q6 2 8 6h-6z" fill="#41464d"/><path d="M8 30h8" stroke="#21252b" stroke-width="1.5"/>',
  'Fine mill':
    shank +
    '<path d="M8 13h8v3l-2 4v10h-4V20l-2-4z" fill="#a5aab3"/><path d="M10 13v3l1.5 3" fill="none" stroke="#f1f3f5" stroke-width="1.5"/><path d="M10 19l4 4m-4 0 4 4m-4 0 3 3m-3 0h4" stroke="#373d47" stroke-width="1.8"/>',
  'V-bit':
    shank +
    '<path d="M8 13h8v4l3 2v5l-7 7-7-7v-5l3-2z" fill="#aeb4bd"/><path d="M10 13v4l-3 3v4l5 7" fill="none" stroke="#e9ebed" stroke-width="1.6"/><path d="M5 19l6 1 1 11-7-7zM16 20l3-1v5l-7 7z" fill="#3c4148"/>',
  'Ball nose':
    shank +
    '<path d="M8 12h8l2 3v10a6 6 0 0 1-12 0V15z" fill="#bac1c9"/><path d="M6 15q10 2 12 9-10-2-12-9m0 8q7 1 10 6a6 6 0 0 1-10-4z" fill="#3a414a"/><path d="M7 16q2 5 10 7m-9 4q2 3 5 2" fill="none" stroke="#71777d" stroke-width="1.4"/>',
  'Face mill':
    shank +
    '<path d="M8 13h8v4l4 2v4H4v-4l4-2z" fill="#838891"/><path d="M10 13v4l-4 3" stroke="#edeff3" stroke-width="2" fill="none"/><rect x="2" y="21" width="20" height="9" rx="1" fill="#353a41"/><path d="M2 23h4l3 7H5zm7 0h4l3 7h-4zm7 0h4l2 5v2h-3z" fill="#c1c6cb"/><path d="M2 30h20" stroke="#25282e"/>',
  '0.4 mm': nozzle(2, 2.5),
  '0.2 mm': nozzle(1, 1.25),
  Ribbon: nozzle(6, 10, true),
  '0.8 mm': nozzle(3.5, 5),
  '1.2 mm': nozzle(5, 6.8),
  Running: stitch('M12 3v5m0 5v6m0 5v5', 3.2),
  Fine: stitch('M12 2v3m0 3v3m0 3v3m0 3v3m0 3v3', 1.5),
  Zigzag: stitch('M6 3l12 5-12 5 12 5-12 5 12 5', 2.5),
  Chain: stitch('M12 12C-3 0 27 0 12 12Zm0 9C-3 7 27 7 12 21Zm0 9C-3 16 27 16 12 30Z', 2.2),
  Satin: stitch('M6 6l12-3M6 10l12-3M6 14l12-3M6 18l12-3M6 22l12-3M6 26l12-3M6 30l12-3', 2.6),
  Ray: stitch('M12 6v20', 2.4),
  Fork: stitch('M12 3v8L6 19v10m6-18 6 8v10', 2.2),
  Comb: stitch('M12 3v8M4 28V11h16v17m-11-17v17m6-17v17', 1.8),
  Fan: stitch('M12 3v6L3 27m9-18 9 18M12 9v20', 2.3),
  Reverse: stitch('M4 11h16l-6-6m6 16H4l6 6', 2.4),
}

// The toolbar shows the shape printed by each nozzle. Double contours
// distinguish the two modes that transform the entire text together.
export const nozzleArt = {
  extrude: '<path d="m3 7 9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10"/>',
  twist: '<path d="M4 3h16c0 8-16 10-16 18h16C20 13 4 11 4 3Z"/>',
  revolve: '<path d="M2 12h20M16 6a5 9 0 1 0 1 10M16 2v5h-4"/>',
  solid: '<rect x="3" y="4" width="18" height="16" rx="6" fill="currentColor" fill-opacity=".26"/><path d="M7 10q0-2 2-2h3"/>',
  round: '<circle cx="12" cy="12" r="7.5"/>',
  strand: '<path d="M3 16C6 16 6 8 9 8s3 8 6 8 3-8 6-8"/>',
  twistAll: '<path d="M3 3h18c0 8-18 10-18 18h18C21 13 3 11 3 3ZM9 3c0 8 6 10 6 18M15 3c0 8-6 10-6 18"/>',
  revolveAll: '<path d="M12 2v20M3 9c5-7 18-4 18 1s-13 8-18 2M3 5v4h4M3 14c0 7 18 7 18 0"/>',
}

// One silhouette per machine, legible even when a timeline clip has no room for a label.
export const machineArt = {
  gel:
    '<path d="M3 12v12h26V12"/><path d="M3 16c9-5 17 5 26 0"/><g><path d="M12 3h8v4l-4 4-4-4z"/></g>',
  plotter:
    '<rect x="2" y="4" width="28" height="20" rx="2"/><path d="M2 11h15"/><path d="M24 11h6"/><g><path d="M17 8h7v6h-7z"/><path d="M20.5 14v4.5H9"/></g>',
  drill: '<path d="M10 2h12v8l-3 4h-6l-3-4zM10 9h12m-6 5v5"/>' + '<path d="M4 19h7v3h10v-3h7v7H4z"/>',
  printer:
    '<path d="M4 25V6a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v19"/><path d="M2 25h28"/><g><path d="M12 3v6l4 4 4-4V3"/></g><path d="M10 25v-8h12v8"/><path d="M10 21h12"/>',
  sewing:
    '<path d="M3 25v-4h16v-7a3 3 0 0 0-3-3h-5v3H4V9a4 4 0 0 1 4-4h16a5 5 0 0 1 5 5v15z"/>' +
    '<path d="M7.5 14v4M21 5V2"/><circle cx="24" cy="11" r="1.5" fill="currentColor" stroke="none"/>',
  mirror:
    '<path d="M2 25h28"/><path d="M4 25v-4h10v4"/><circle cx="7" cy="18" r="3"/><g><path d="M7 16 13 6"/><circle cx="15.5" cy="5" r="3"/><path d="M18 6l7 6"/><circle cx="26" cy="14" r="2.5"/><path d="M26 16v3m-2 0h4"/></g>',
}
