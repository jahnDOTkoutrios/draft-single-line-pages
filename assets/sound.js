// The live viewer and offline movie export use the same machine voices.
// Offline callers schedule motion on the project clock, without playing it.
export function machineVoices(ctx, random = Math.random) {
  let motor, body, friction, click, previous, t, tileTravel = 0
  function voice(source, frequency) {
    const gain = ctx.createGain()
    gain.gain.value = 0
    source.connect(gain).connect(ctx.destination)
    return (hz, volume, decay = 0.1) => {
      frequency.setTargetAtTime(hz, t, 0.018)
      gain.gain.cancelScheduledValues(t)
      gain.gain.setTargetAtTime(volume, t, 0.009)
      // Also fade out if the browser throttles the frame loop.
      gain.gain.setTargetAtTime(0, t + 0.042, decay)
    }
  }
  function oscillator(type) {
    const osc = ctx.createOscillator()
    osc.type = type
    osc.start()
    return voice(osc, osc.frequency)
  }
  function init() {
    motor = oscillator('triangle')
    body = oscillator('sine')
    click = oscillator('triangle')
    const noise = ctx.createBufferSource()
    noise.buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const samples = noise.buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = random() * 2 - 1
    noise.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 1.3
    noise.connect(filter)
    noise.start()
    friction = voice(filter, filter.frequency)
  }
  init()
  function silence(at = ctx.currentTime) {
    t = at
    previous = null
    for (const voice of [motor, body, friction, click]) voice(120, 0)
  }
  function motion(machine, point, dt, at = ctx.currentTime) {
    t = at
    const last = previous
    previous = { ...point, machine }
    if (!last || last.machine !== machine || !dt) {
      tileTravel = 0
      return
    }
    const speed = Math.min(5, Math.hypot(point.x - last.x, point.z - last.z) / dt)
    const down = point.ink
    const contact = down && !last.ink
    switch (machine) {
      case 'plotter':
        motor(93 + speed * 72, 0.016 * speed)
        body(66 + speed * 32, 0.022)
        friction(2100, down ? 0.09 : 0)
        if (contact) click(510, 0.068, 0.009)
        break
      case 'mirror': {
        const travel = Math.hypot(point.x - last.x, point.z - last.z)
        motor(165 + speed * 64, Math.min(0.042, speed * 0.024))
        body(330 + speed * 30, down ? 0.014 : 0)
        tileTravel = down ? tileTravel + travel : 0
        if (contact || tileTravel >= 0.065) {
          click(1480, 0.037, 0.012)
          friction(2900, 0.043, 0.008)
          tileTravel %= 0.065
        }
        break
      }
      case 'gel':
        motor(79 + speed * 47, 0.016)
        body(down ? 83 : 54, down ? 0.035 : 0.014)
        friction(390 + speed * 90, 0.025)
        break
      case 'printer':
        motor(148 + speed * 92, 0.02 + speed * 0.009)
        body(91 + speed * 39, 0.034)
        friction(710, 0.078)
        break
      case 'drill':
        motor(down ? 373 : 414, 0.048)
        body(down ? 124 : 138, 0.044)
        friction(down ? 1300 : 650, down ? 0.17 : 0.044)
        break
      case 'sewing':
        motor(90 + speed * 28, 0.024)
        body(58 + speed * 16, 0.032)
        // Needle strikes are shorter than a frame on slower devices.
        if (contact || Math.floor(point.index / 4) !== Math.floor(last.index / 4)) {
          click(181, 0.105, 0.009)
          friction(1650, 0.13, 0.008)
        }
        break
    }
  }
  return { motion, silence }
}

// Each 3.4 s slot holds a staggered entrance at 0 s and a release at 2 s.
// Seek into the clip if audio unlocks after the animation has started.
const assemblyOrder = ['plotter', 'drill', 'printer', 'sewing', 'mirror', 'gel']
export function assemblyVoice(ctx, buffer) {
  const cue = timedVoice(ctx, buffer)
  return function sync(machine, motion) {
    const slot = assemblyOrder.indexOf(machine)
    const time = slot < 0 ? null : motion?.audioTime()
    const leaving = time?.leaving
    cue(motion, time, slot * 3.4 + (leaving ? 2 : 0), leaving ? 1.345 : 1.869, .32)
  }
}

// Clear uses the same machine order, with each take padded to 1.5 s.
// The sixth take contains the valve only. The bath has its own clock.
export function clearVoice(ctx, buffer) {
  const cue = timedVoice(ctx, buffer)
  return (machine, motion) => {
    const slot = assemblyOrder.indexOf(machine)
    const time = slot < 0 ? null : motion?.audioTime()
    // The gel valve recording follows the longer suction and refill cycle.
    cue(motion, time, slot * 1.5, machine === 'gel' ? 1.46 : time?.seconds, .22)
  }
}

// Filling and draining are separate one-second recordings. The assembly
// clock also handles a reversal partway through the terminal transition.
export function tankVoice(ctx, buffer) {
  const cue = timedVoice(ctx, buffer)
  return (level, drained, motion) => {
    let time = null
    if (level > 0 && level < 1) {
      time = motion ? motion.gelTime() : {
        leaving: !!drained, progress: drained ? 1 - level : level, seconds: .8,
      }
    }
    cue(motion, time, time?.leaving ? 1 : 0, 1, .16)
  }
}

function timedVoice(ctx, buffer) {
  let current
  return (motion, time, start, length, volume) => {
    const play = time && time.progress < 1 && ctx.state === 'running'
    const now = ctx.currentTime
    if (current) {
      // The live view caps its time step after a long frame. Seek back to
      // the visible material if audio ran ahead during the stall.
      if (play && current.motion === motion && current.leaving === time.leaving &&
          now - current.origin < time.progress * time.seconds + .08) return
      current.gain.setTargetAtTime(0, now, .002)
      current.source.stop(now + .012)
      current = null
    }
    if (!play) return
    const { leaving, progress, seconds } = time
    const offset = start + progress * length
    const source = ctx.createBufferSource()
    const level = ctx.createGain()
    level.gain.setValueAtTime(0, now)
    level.gain.linearRampToValueAtTime(volume, now + .005)
    source.buffer = buffer
    source.playbackRate.value = length / seconds
    source.connect(level).connect(ctx.destination)
    source.start(now, offset, length * (1 - progress))
    current = { source, gain: level.gain, motion, leaving, origin: now - progress * seconds }
  }
}

// Some browsers only unlock the document that received the terminal click.
// Relay the first machine to the opt-in host until this frame can play it.
export function firstMachineAudio(ctx, host) {
  let released = false, sending = null
  function send(command, fields) {
    if (!released) host.postMessage({ type: 'plotter-audio', command, ...fields }, '*')
  }
  function handoff() {
    if (ctx.state !== 'running') return
    send('release')
    released = true
    ctx.removeEventListener('statechange', handoff)
  }
  ctx.addEventListener('statechange', handoff)
  handoff()
  return {
    clip(buffer) {
      // Structured clone leaves the frame's original available for decoding.
      send('clip', { buffer })
    },
    stop() {
      if (sending) send('stop')
      sending = null
    },
    assembly(machine, motion) {
      if (released) return
      if (ctx.state === 'running') return handoff()
      const time = motion?.audioTime()
      if (!time) return this.stop()
      sending = 'assembly'
      send('assembly', { machine, time })
    },
    motion(machine, point, playing, dt) {
      if (released) return
      if (!playing) {
        if (sending === 'motion') this.stop()
        return
      }
      const { x, z, ink, index } = point
      sending = 'motion'
      send('motion', { machine, point: { x, z, ink: !!ink, index }, dt })
    },
  }
}

export function machineSound() {
  const Audio = window.AudioContext || window.webkitAudioContext
  const silent = { motion() {}, detents() {}, assembly() {}, tank() {}, clear() {} }
  if (!Audio) return silent
  let ctx, synth, visible = true, active = false
  // Start immediately where autoplay is allowed. A sandboxed mobile frame
  // may need its own user gesture before the context can run.
  try {
    ctx = new Audio()
    synth = machineVoices(ctx)
  } catch {
    return silent
  }
  const host = window.parent !== window && document.querySelector('meta[name="plotter-audio"]')
    ? firstMachineAudio(ctx, window.parent) : null
  let sync
  fetch(new URL('./assembly.mp3?v=2', import.meta.url))
    .then(response => response.arrayBuffer())
    .then(data => {
      host?.clip(data)
      return ctx.decodeAudioData(data)
    })
    .then(buffer => { sync = assemblyVoice(ctx, buffer) })
    .catch(() => {}) // The motors and controls also work without the clip.
  function assembly(machine, motion) {
    const current = visible && !document.hidden ? motion : null
    host?.assembly(machine, current)
    sync?.(machine, current)
  }
  // Load liquid foley only on the first visit to the gel machine.
  let liquid, loadingTank = false
  function tank(level, drained, motion) {
    if (!loadingTank && level != null) {
      loadingTank = true
      fetch(new URL('./gel-tank.mp3?v=1', import.meta.url))
        .then(response => response.arrayBuffer())
        .then(data => ctx.decodeAudioData(data))
        .then(buffer => { liquid = tankVoice(ctx, buffer) })
        .catch(() => {}) // Manual and automatic fill still work without sound.
    }
    liquid?.(visible && !document.hidden ? level : null, drained, motion)
  }
  // Warm the sprite on first use of the drawing tools. A failed prefetch
  // can retry once per new Clear, never once per frame.
  let clearing, clearCue, loadingClear = false, prefetched = false
  function loadClear() {
    if (loadingClear || clearCue) return
    loadingClear = true
    fetch(new URL('./clear.mp3?v=1', import.meta.url))
      .then(response => response.arrayBuffer())
      .then(data => ctx.decodeAudioData(data))
      .then(buffer => { clearCue = clearVoice(ctx, buffer) })
      .catch(() => { loadingClear = false })
  }
  function clear(machine, motion) {
    if (motion && motion !== clearing) loadClear()
    clearing = motion
    clearCue?.(machine, visible && !document.hidden ? motion : null)
  }
  function silence() {
    liquid?.()
    clearCue?.()
    host?.stop()
    synth.silence()
    sync?.()
  }
  function resume() {
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
  }
  for (const event of ['pointerdown', 'pointerup', 'touchend', 'keydown'])
    document.addEventListener(event, resume, { capture: true, passive: true })
  document.addEventListener('visibilitychange', silence)
  window.addEventListener('pagehide', silence)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (!visible) silence()
  }).observe(document.querySelector('#stage'))

  let nextTick = 0
  function detents(count) {
    if (!count || !visible || document.hidden) return
    resume()
    for (let i = 0; i < count; i++) {
      const t = Math.max(ctx.currentTime, nextTick)
      const strike = ctx.createOscillator()
      const envelope = ctx.createGain()
      strike.type = 'triangle'
      strike.frequency.setValueAtTime(1150, t)
      strike.frequency.exponentialRampToValueAtTime(410, t + 0.012)
      envelope.gain.setValueAtTime(0, t)
      envelope.gain.linearRampToValueAtTime(0.038, t + 0.001)
      envelope.gain.exponentialRampToValueAtTime(0.0001, t + 0.018)
      strike.connect(envelope).connect(ctx.destination)
      strike.start(t)
      strike.stop(t + 0.019)
      nextTick = t + 0.025
    }
  }
  function motion(machine, point, playing, dt) {
    if (!visible || document.hidden) return
    if (playing && !prefetched) {
      prefetched = true
      loadClear()
    }
    if (ctx.state !== 'running') {
      host?.motion(machine, point, playing, dt)
      return
    }
    if (playing) synth.motion(machine, point, dt)
    else if (active) synth.silence()
    active = playing
  }
  return { motion, detents, assembly, tank, clear }
}
