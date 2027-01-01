import { CanvasTexture } from './vendor.js?v=6'
import { kit } from './machine-kit.js'
import { knobs } from './machine-knobs.js?v=2'
import { printerUnit } from './printer-unit.js'
import { mirrorProfile } from './mirror-profile.js'
import { gelSpan } from './gel-span.js?v=2'

// These chassis are matched to the fixed A4 bed of the interactive plotter.
// The XY-008 and Studio's resizable rigs keep their native meshes and lightmaps.
export const plotterModels = {
  printer: chassis('unit', printerUnit),
  mirror: chassis('profile', mirrorProfile),
  gel: { ...chassis('span', gelSpan), compactPanel: true },
}

function chassis(name, build) {
  return {
    shadow: supportShadow,
    mount(built) {
      const stock = kit(name)
      const motion = build(built, stock)
      const refresh = knobs(built, stock)
      const { rig } = built
      const move = rig.update
      rig.update = (shot, point, quick) => {
        move(shot, point, quick)
        motion?.(shot, point)
        refresh?.()
      }
    },
  }
}

function supportShadow(machine) {
  const canvas = document.createElement('canvas')
  canvas.width = 480
  canvas.height = 380
  const ctx = canvas.getContext('2d')
  // Broad occlusion below the decks, tight contact only below support points.
  function foot(x, z, w, d, r, lift = false) {
    const layers = lift
      ? [
          [14, 0.26, 0.04],
          [6, 0.22, 0.009],
        ]
      : [
          [13, 0.32, 0.054],
          [5, 0.38, 0],
          [2, 0.52, -0.024],
        ]
    for (const [blur, weight, grow] of layers) {
      ctx.save()
      ctx.shadowColor = 'rgba(0,0,0,' + weight + ')'
      ctx.shadowBlur = blur * 2
      ctx.shadowOffsetX = 600 + blur * 0.38
      ctx.shadowOffsetY = -blur * 0.27
      ctx.beginPath()
      const W = w + grow * 2,
        D = d + grow * 2
      ctx.roundRect(-360 + (x - W / 2) * 80, 190 + (z - D / 2) * 80, W * 80, D * 80, Math.max(0.01, r + grow) * 80)
      ctx.fill()
      ctx.restore()
    }
  }

  if (machine === 'printer') {
    for (const x of [-1.91, 1.91]) for (const z of [-1.3, 1.3]) foot(x, z, 0.28, 0.22, 0.035)
    foot(0, 0, 3.16, 2.26, 0.021, true)
  } else if (machine === 'mirror') {
    foot(0, -0.32, 3.59, 3.05, 0.025)
  } else {
    foot(0, 0, 3.36, 2.57, 0.02)
  }
  return new CanvasTexture(canvas)
}
