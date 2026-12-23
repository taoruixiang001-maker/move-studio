// Anatomical sides, in the original image. Mirroring belongs to the preview.
const pairs = {Ear:7, Shoulder:11, Elbow:13, Wrist:15, Hip:23, Knee:25, Ankle:27, Heel:29, Toe:31}
const landmarks = Object.entries(pairs).flatMap(([part, i]) => [
  ['left' + part, i], ['right' + part, i + 1]
])

export function fromMediaPipe(poses, width, height, timeMs) {
  const people = Array.from(poses ?? [], pose => {
    const joints = {}
    for (const [name, i] of landmarks) {
      const point = pose?.[i]
      if (!Number.isFinite(point?.x) || !Number.isFinite(point.y) || !Number.isFinite(point.visibility)) continue
      joints[name] = {x:point.x * width, y:point.y * height, confidence:point.visibility}
    }
    return {joints}
  })
  return {source:'mediapipe', orientation:'upright', mirrored:false, timeMs, width, height, people}
}
