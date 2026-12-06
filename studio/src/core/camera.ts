// Continuous cinematic camera engine: smootherstep glides, pushK holds, 7-frame oscillating impact kicks.
import { CameraKey, ShotSpec } from "../types/episode";

export type CamState = {
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  roll: number;
};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const glide = (u: number) => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

const pushK = (f: number, f0: number, rate = 0.0022, punch = 0, n = 30) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) {
    for (let i = 0; i < Math.min(x, n); i++) {
      s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
    }
  }
  return Math.exp(-s);
};

const evalKey = (k: CameraKey, f: number): CamState => {
  const factor = pushK(f, k.frame, k.pushRate ?? 0.0022, k.punchRate ?? 0);
  const pos: [number, number, number] = [
    k.look[0] + (k.pos[0] - k.look[0]) * factor,
    k.look[1] + (k.pos[1] - k.look[1]) * factor,
    k.look[2] + (k.pos[2] - k.look[2]) * factor,
  ];
  return {
    pos,
    look: [...k.look],
    fov: k.fov ?? 40,
    roll: k.roll ?? 0,
  };
};

const lerpCam = (a: CamState, b: CamState, t: number): CamState => ({
  pos: [a.pos[0] + (b.pos[0] - a.pos[0]) * t, a.pos[1] + (b.pos[1] - a.pos[1]) * t, a.pos[2] + (b.pos[2] - a.pos[2]) * t],
  look: [a.look[0] + (b.look[0] - a.look[0]) * t, a.look[1] + (b.look[1] - a.look[1]) * t, a.look[2] + (b.look[2] - a.look[2]) * t],
  fov: a.fov + (b.fov - a.fov) * t,
  roll: a.roll + (b.roll - a.roll) * t,
});

export const camAtShotFrame = (shot: ShotSpec, f: number): CamState => {
  const keys = shot.camKeys;
  if (!keys || keys.length === 0) {
    return { pos: [0, 2, 7], look: [0, 1.4, 0], fov: 40, roll: 0 };
  }
  let cur = evalKey(keys[0], f);
  let kickOffsetY = 0;
  let kickOffsetX = 0;
  let kickRoll = 0;

  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.frame) break;
    const next = evalKey(k, f);
    if (k.cut) {
      cur = next;
    } else {
      const u = glide((f - k.frame) / (k.dur ?? 24));
      cur = lerpCam(cur, next, u);
    }
    // 7-frame oscillating impact kick (15 Hz alternating sign, exponential decay)
    if (k.kickStrength && f >= k.frame && f < k.frame + 7) {
      const kf = f - k.frame;
      const sign = kf % 2 === 0 ? 1 : -1;
      const env = Math.exp(-kf * 0.45) * k.kickStrength;
      kickOffsetY += sign * env * 0.08;
      kickOffsetX += sign * env * 0.04;
      kickRoll += sign * env * 0.018;
    }
  }

  // First key kick (if shot starts on a slam)
  const k0 = keys[0];
  if (k0.kickStrength && f >= k0.frame && f < k0.frame + 7) {
    const kf = f - k0.frame;
    const sign = kf % 2 === 0 ? 1 : -1;
    const env = Math.exp(-kf * 0.45) * k0.kickStrength;
    kickOffsetY += sign * env * 0.08;
    kickRoll += sign * env * 0.018;
  }

  return {
    pos: [cur.pos[0] + kickOffsetX, cur.pos[1] + kickOffsetY, cur.pos[2]],
    look: cur.look,
    fov: cur.fov,
    roll: cur.roll + kickRoll,
  };
};
