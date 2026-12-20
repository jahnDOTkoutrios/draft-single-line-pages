// These are shot settings. The finish and colour can still change while
// printing without changing the route of the nozzle.
export const defaultGelForm = 'extrude'

function control(key, name, label, min, max, value, unit) {
  return { key, name, label, min, max, value, unit, step: 5 }
}

export const gelProfiles = {
  extrude: {
    name: 'Extrude',
    label: 'Straight nozzle · filled Draft with rounded faces',
    setting: control('gelDepth', 'Depth', 'Depth of the straight extrusion', 30, 180, 100, '%'),
  },
  twist: {
    name: 'Twist',
    label: 'Rotary nozzle · twist each letter around its own centre',
    setting: control('gelTwist', 'Angle', 'Rotation from the base to the face', -75, 75, 35, '°'),
  },
  revolve: {
    name: 'Revolve',
    label: 'Pivoting nozzle · sweep Draft around a horizontal axis',
    setting: control('gelArc', 'Arc', 'Sweep angle around the horizontal axis', -150, 150, 100, '°'),
  },
  solid: {
    name: 'Solid Draft',
    label: 'Soft, inflated Draft with no straight walls',
    setting: null,
  },
  round: {
    name: 'Round',
    label: 'Round nozzle · a level single-line bead',
    setting: control(
      'gelThickness',
      'Width',
      'Round bead width relative to the type size',
      60,
      140,
      100,
      '%',
    ),
  },
  strand: {
    name: 'Sculpted strand',
    label: 'Elliptical nozzle · a rolling single-line strand',
    setting: null,
  },
  twistAll: {
    name: 'Twist all',
    label: 'Twist all lines together around the centre of the text',
    setting: control('gelTwistAll', 'Angle', 'Rotation of the entire text from base to face', -75, 75, 35, '°'),
  },
  revolveAll: {
    name: 'Revolve all',
    label: 'Revolve the entire text around the left or right edge',
    setting: control('gelArcAll', 'Arc', 'Sweep around the left (−) or right (+) edge', -150, 150, 75, '°'),
  },
}

export const wholeText = mode => mode === 'twistAll' || mode === 'revolveAll'

export function gelValue(shot) {
  const setting = gelProfiles[shot.gelForm ?? defaultGelForm].setting
  return setting ? (shot[setting.key] ?? setting.value) : 0
}
