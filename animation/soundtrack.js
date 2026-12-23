import { machineVoices } from '../assets/sound.js?v=6'
import { position } from './sequence.js?v=20'

export const sampleRate = 48000

// Sample the same path as the carriage, independently of frame rate and
// render speed. A shot's lead-in, hold and any gap have no motor movement.
export function scheduleMotion(voices, clips, start, end) {
  const step = 1 / 120
  for (const clip of clips) {
    if (clip.write >= end) break
    const from = Math.max(start, clip.write)
    const to = Math.min(end, clip.finish)
    if (to <= from) continue
    voices.motion(clip.machine, position(clip, from), 0, from - start)
    for (let i = 0; from + i * step < to; i++) {
      const at = from + i * step
      const next = Math.min(at + step, to)
      voices.motion(clip.machine, position(clip, next), next - at, at - start)
    }
    voices.silence(to - start)
  }
}

// Eight seconds holds whole AAC and Opus packets. Crossfade adjacent blocks
// so long takes don't need one large AudioBuffer or click at a phase reset.
export async function* soundtrack({ clips, offset }, duration, signal) {
  const total = Math.round(duration * sampleRate)
  const block = sampleRate * 8
  const overlap = sampleRate / 50
  let tail
  let seed = 17
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let cursor = 0; cursor < total; cursor += block) {
    signal?.throwIfAborted()
    const count = Math.min(block, total - cursor)
    const length = Math.min(count + overlap, total - cursor)
    const ctx = new OfflineAudioContext(1, length, sampleRate)
    const start = offset + cursor / sampleRate
    scheduleMotion(machineVoices(ctx, random), clips, start, start + length / sampleRate)
    const samples = (await ctx.startRendering()).getChannelData(0)
    signal?.throwIfAborted()
    if (tail) {
      for (let i = 0; i < tail.length; i++) {
        const mix = i / tail.length
        samples[i] = tail[i] * (1 - mix) + samples[i] * mix
      }
    }
    tail = samples.slice(count)
    // Leave headroom for needle strikes and fade out at a trimmed out point.
    for (let i = 0; i < count; i++)
      samples[i] *= 2.5 * Math.min(1, (total - cursor - i) / (0.008 * sampleRate))
    yield samples.subarray(0, count)
  }
}
