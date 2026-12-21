import { defaultGelForm } from './gel-profiles.js?v=3'

// The same five positions in each tool rack have analogous weights. A round
// trip through all machines therefore preserves even mid-shot tool changes.
export const doublePen = 'Double fineliner'
// Positive z points down the sheet, so the right nib sits above the left.
const nibAngle = -Math.PI / 6
export const nibOffset = { x: 0.036 * Math.cos(nibAngle), z: 0.036 * Math.sin(nibAngle) }
export const gelParkHeight = 1.09
export const secondInk = '#f93732'
export const machines = {
  plotter: {
    label: 'Pen plotter',
    model: 'XY-008',
    action: 'Draw',
    noun: 'Pen',
    color: 'Ink',
    surface: 'paper',
    tools: ['Fineliner', 'Pencil', 'Broad nib', 'Marker', 'Jumbo', doublePen],
    description: 'Ink on paper',
  },
  drill: {
    label: 'CNC mill',
    model: 'XY-009',
    action: 'Mill',
    noun: 'Cutter',
    color: 'Metal',
    surface: 'plate',
    tools: ['End mill', 'Fine mill', 'V-bit', 'Ball nose', 'Face mill'],
    description: 'Milled aluminium',
  },
  printer: {
    label: '3D printer',
    model: 'XY-010',
    action: 'Print',
    noun: 'Nozzle',
    color: 'Filament',
    surface: 'build plate',
    tools: ['0.4 mm', '0.2 mm', 'Ribbon', '0.8 mm', '1.2 mm'],
    description: 'Layered filament',
  },
  sewing: {
    label: 'Embroidery',
    model: 'XY-011',
    action: 'Stitch',
    noun: 'Stitch',
    color: 'Thread',
    surface: 'fabric',
    tools: ['Running', 'Fine', 'Zigzag', 'Chain', 'Satin'],
    description: 'Thread on linen',
    pitch: 3.2,
  },
  mirror: {
    label: 'Mirror loom',
    model: 'XY-012',
    action: 'Expose',
    noun: 'Optic',
    color: 'Light',
    surface: 'array',
    tools: ['Ray', 'Fork', 'Comb', 'Fan', 'Reverse'],
    description: 'Tilting optical tiles',
  },
  gel: {
    label: 'Gel printer',
    model: 'XY-013',
    action: 'Inject',
    noun: 'Finish',
    color: 'Silicone',
    surface: 'bath',
    // Legacy rack positions preserve nozzle choices through machine changes.
    // All five positions now print the same polished silicone.
    tools: ['Satin silicone', 'Matte silicone', 'Polished silicone', 'Soft rubber', 'Pearl silicone'],
    description: 'Sculpted silicone suspended in gel',
  },
}
export const machineOf = (shot) => shot.machine || 'plotter'
export const toolsFor = (shot) => machines[machineOf(shot)].tools
export function convert(shot, target) {
  const before = toolsFor(shot),
    after = machines[target].tools
  for (const entry of [shot, ...shot.changes]) {
    entry.tool = after[Math.max(0, before.indexOf(entry.tool))] ?? after[0]
  }
  if (target === 'gel') shot.gelForm ??= defaultGelForm
  shot.machine = target
}
export function cameraName(view, model) {
  if (model === 'plotter') return view
  return view === 'Follow pen' ? 'Follow tool' : view === 'Pen mount' ? 'Tool mount' : view
}

// Existing drill projects use the same positions in the tool rack.
const oldBits = ['Twist bit', 'Micro bit', 'Countersink', 'Brad point', 'Forstner']
export function readTool(name, id) {
  const i = id === 'drill' ? oldBits.indexOf(name) : -1
  return i < 0 ? name : machines.drill.tools[i]
}
export const millDepth = (shot) => Math.min(2.5, Math.max(0.3, shot.cutDepth ?? 1.6)) / 100
