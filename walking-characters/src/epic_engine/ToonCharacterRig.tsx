import React, { useEffect, useRef } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';

// ============================================================================
// TOON INK CONSTANTS & MATH (from claude-animated-shorts / toon.ts)
// ============================================================================
export const INK = "#241726"; // Dark plum ink (STYLE_BIBLE.md 1.2: never pure harsh black)
export const WHITE = "#ffffff";
export const MOUTH = "#5a1e28";
export const TONGUE = "#e86e78";

type P2 = [number, number];
type C3 = [number, number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};

export const shade = (c: string, k: number) => mul(c, [k, k, k]);

export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};

/** Quadratic Bézier interpolation curve for organic limbs */
export const curve = (a: P2, k: P2, b: P2, n = 12): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 8;
  rot: number[] | null = null;

  constructor(g: CanvasRenderingContext2D) {
    this.g = g;
  }

  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2];
    const dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0;
    const c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }

  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => {
      const [x, y] = this.P(p[0], p[1]);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    if (close) g.closePath();
  }

  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }

  /** Ink-outlined rounded limb stroke (from toon.ts line()) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round";
    g.lineJoin = "round";
    if (ink) {
      this.path(pts, false);
      g.strokeStyle = INK;
      g.lineWidth = w + this.ol * 1.6;
      g.stroke();
    }
    this.path(pts, false);
    g.strokeStyle = fill;
    g.lineWidth = w;
    g.stroke();
  }

  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round";
    g.lineJoin = "round";
    this.path(pts, false);
    g.strokeStyle = fill;
    g.lineWidth = w;
    g.stroke();
  }

  dot(cx: number, cy: number, r: number, fill = INK, inkOutline = true) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath();
    this.g.arc(x, y, r, 0, Math.PI * 2);
    this.g.fillStyle = fill;
    this.g.fill();
    if (inkOutline && fill !== INK) {
      this.g.lineWidth = 3;
      this.g.strokeStyle = INK;
      this.g.stroke();
    }
  }

  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, 1.25 * R);
    gr.addColorStop(0, base);
    gr.addColorStop(0.75, base);
    gr.addColorStop(1, shadow);
    this.path(pts, true);
    g.fillStyle = gr;
    g.fill();
  }

  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) {
      cx += x / n; cy += y / n;
      const d = x * dx + y * dy;
      lo = Math.min(lo, d); hi = Math.max(hi, d);
    }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc));
    const [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base);
    gr.addColorStop(flat, base);
    gr.addColorStop(1, shadow);
    this.path(pts, true);
    g.fillStyle = gr;
    g.fill();
  }

  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0];
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]);
      inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    g.beginPath();
    out.forEach(([x0, y0], i) => {
      const [x, y] = this.P(x0, y0);
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    });
    inn.reverse().forEach(([x0, y0]) => {
      const [x, y] = this.P(x0, y0);
      g.lineTo(x, y);
    });
    g.closePath();
    g.fillStyle = col;
    g.fill("evenodd");
  }
}

// ---------------- Superellipse Bean Contours ----------------
export type Blob = {
  a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number;
};

export const blobPts = (cx: number, cy: number, B: Blob, n = 64): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    const e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const x = B.a * X, y = B.b * Y;
    pts.push([
      cx + x * Math.cos(B.rot) - y * Math.sin(B.rot),
      cy + x * Math.sin(B.rot) + y * Math.cos(B.rot),
    ]);
  }
  return pts;
};

export const headBlob = (seed: number, a = 110, facing = 0): Blob => ({
  a,
  b: a * 0.94, // H/W 0.94: slightly wider than tall (characters.md 1.1)
  nTop: 1.75,  // slightly pointed crown
  nBot: 2.26,  // fuller jaw
  egg: -0.125, // chin taper
  asym: 0.08 * (facing || 1), // facing side cheek bulge
  rot: 0,
  noise: 0,
  seed,
});

export const torsoBlob = (seed: number, a = 120, b = 150): Blob => ({
  a,
  b,
  nTop: 2.1,
  nBot: 2.5,
  egg: 0.12,
  asym: 0.04,
  rot: 0,
  noise: 0,
  seed,
});

// ============================================================================
// CHARACTER PRESET SPECIFICATIONS
// ============================================================================
export type ToonPreset =
  | 'hanuman'
  | 'lakshman'
  | 'ram'
  | 'indrajit'
  | 'ravana'
  | 'jambavan';

export type ToonPose =
  | 'standing'
  | 'flying'
  | 'fallen_on_ground'
  | 'drawing_bow'
  | 'ten_headed';

export interface ToonCharacterProps {
  preset: ToonPreset;
  pose?: ToonPose;
  action?: string;
  scale?: number;
  flipX?: boolean;
  style?: React.CSSProperties;
}

export const ToonCharacterRig: React.FC<ToonCharacterProps> = ({
  preset,
  pose = 'standing',
  action = 'idle',
  scale = 1.0,
  flipX = false,
  style,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const g = cv.getContext('2d');
    if (!g) return;

    g.clearRect(0, 0, cv.width, cv.height);
    const p = new Pen(g);

    // Subtle 3% breathing bob
    const bob = Math.sin((frame / fps) * Math.PI * 1.8) * 8;

    // Palette Definition
    const pal = getPalette(preset);

    if (pose === 'flying') {
      drawFlying(p, pal, frame);
    } else if (pose === 'fallen_on_ground') {
      drawFallenOnGround(p, pal, frame);
    } else if (pose === 'drawing_bow') {
      drawDrawingBow(p, pal, frame, bob);
    } else if (pose === 'ten_headed') {
      drawTenHeaded(p, pal, frame, bob);
    } else {
      drawStanding(p, pal, frame, bob, action);
    }
  }, [frame, fps, preset, pose, action]);

  return (
    <div
      style={{
        display: 'inline-block',
        position: 'relative',
        width: 600 * scale,
        height: 1000 * scale,
        transform: flipX ? 'scaleX(-1)' : undefined,
        transformOrigin: '50% 97.5%',
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        width={600}
        height={1000}
        style={{
          width: '100%',
          height: '100%',
        }}
      />
    </div>
  );
};

// ============================================================================
// COLOR PALETTES
// ============================================================================
interface Palette {
  skin: string;
  skinShadow: string;
  dhoti: string;
  dhotiShadow: string;
  gold: string;
  hasTilak: boolean;
  hasMoustache?: boolean;
  eyeColor?: string;
  isVanara?: boolean;
}

function getPalette(preset: ToonPreset): Palette {
  switch (preset) {
    case 'hanuman':
      return {
        skin: '#EA580C',        // Radiant Divine Saffron
        skinShadow: '#9A3412',
        dhoti: '#DC2626',       // Crimson dhoti
        dhotiShadow: '#7F1D1D',
        gold: '#FACC15',
        hasTilak: true,
        isVanara: true,
      };
    case 'lakshman':
      return {
        skin: '#FCD34D',        // Golden skin
        skinShadow: '#D97706',
        dhoti: '#F59E0B',       // Saffron silk dhoti
        dhotiShadow: '#B45309',
        gold: '#FDE047',
        hasTilak: true,
      };
    case 'ram':
      return {
        skin: '#38BDF8',        // Divine Neel-Megh Sky Blue
        skinShadow: '#0284C7',
        dhoti: '#FACC15',       // Pitambara Yellow Silk
        dhotiShadow: '#B45309',
        gold: '#FEF08A',
        hasTilak: true,
      };
    case 'indrajit':
      return {
        skin: '#475569',        // Slate Smoke Sorcerer
        skinShadow: '#1E293B',
        dhoti: '#7F1D1D',       // Dark Crimson War Kilt
        dhotiShadow: '#450A0A',
        gold: '#D97706',
        hasTilak: false,
        hasMoustache: true,
        eyeColor: '#EF4444',
      };
    case 'ravana':
      return {
        skin: '#0F172A',        // Midnight Demon King
        skinShadow: '#020617',
        dhoti: '#991B1B',       // Royal Blood Silk
        dhotiShadow: '#450A0A',
        gold: '#F59E0B',
        hasTilak: false,
        hasMoustache: true,
        eyeColor: '#EF4444',
      };
    case 'jambavan':
      return {
        skin: '#1E293B',        // Ancient Bear King Dark Fur
        skinShadow: '#0F172A',
        dhoti: '#D97706',
        dhotiShadow: '#78350F',
        gold: '#FACC15',
        hasTilak: true,
      };
  }
}

// ============================================================================
// DEDICATED POSE DRAWING FUNCTIONS (Canvas2D + toon.ts Variable Ink)
// ============================================================================

// 1. STANDING POSE (Bean torso + ink-curved limbs + gold ornaments + breathing bob)
function drawStanding(
  p: Pen,
  pal: Palette,
  frame: number,
  bob: number,
  action: string
) {
  const g = p.g;
  const light = rad(40);
  const thick = rad(75);

  // Ground contact shadow
  g.beginPath();
  g.ellipse(300, 975, 140, 18, 0, 0, Math.PI * 2);
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.fill();

  const soleY = 975;
  const hipY = 670 + bob;

  // Legs with Organic Bézier Curves and Dark Plum Ink Outline
  const leftLeg = curve([250, hipY], [235, 820], [240, soleY]);
  const rightLeg = curve([350, hipY], [365, 820], [360, soleY]);
  p.line(leftLeg, pal.dhoti, 28, true);
  p.line(rightLeg, pal.dhoti, 28, true);

  // Golden Ankle Anklets
  p.stroke([[225, soleY - 12], [255, soleY - 12]], 8, pal.gold);
  p.stroke([[345, soleY - 12], [375, soleY - 12]], 8, pal.gold);

  // Pleated Silk Dhoti Polygon with Thick-Thin Plum Outline
  const dhotiPts: P2[] = [
    [220, hipY - 20], [380, hipY - 20],
    [400, 840], [320, 840], [300, 720], [280, 840], [200, 840]
  ];
  p.gradFill(dhotiPts, pal.dhoti, pal.dhotiShadow, light);
  p.inkRing(dhotiPts, 10, thick);

  // Heavy Royal Gold Waistband
  p.poly([[220, hipY - 25], [380, hipY - 25], [380, hipY - 5], [220, hipY - 5]], pal.gold, 6);
  p.dot(300, hipY - 15, 9, "#DC2626");

  // Bean Torso Contour with Ink Ring
  const T = torsoBlob(1, 115, 120);
  const torsoPts = blobPts(300, 520 + bob, T);
  p.gradFill(torsoPts, pal.skin, pal.skinShadow, light);
  p.inkRing(torsoPts, 10, thick);

  // Gold Royal Neck Torc & Chest Armor
  p.stroke([[260, 440 + bob], [300, 470 + bob], [340, 440 + bob]], 10, pal.gold);
  p.dot(300, 470 + bob, 8, "#DC2626");

  // Arms with Organic Bézier Curves and Ink Outline
  if (action === 'hold_torch') {
    // Right arm holding burning torch high
    const rightArm = curve([370, 460 + bob], [440, 480 + bob], [450, 400 + bob]);
    p.line(rightArm, pal.skin, 24, true);
    p.dot(450, 400 + bob, 15, pal.gold); // Golden wrist vanki

    // Torch Wooden Shaft
    p.stroke([[450, 440 + bob], [450, 320 + bob]], 12, "#78350F");
    // Multi-layer Blazing Fire Torch
    const flameFlicker = Math.sin(frame * 0.3) * 6;
    g.beginPath();
    g.ellipse(450, 290 + bob, 20 + flameFlicker, 35, 0, 0, Math.PI * 2);
    g.fillStyle = "rgba(249, 115, 22, 0.45)";
    g.fill();
    g.beginPath();
    g.ellipse(450, 295 + bob, 14 + flameFlicker * 0.5, 26, 0, 0, Math.PI * 2);
    g.fillStyle = "#F59E0B";
    g.fill();
    g.beginPath();
    g.ellipse(450, 300 + bob, 8, 16, 0, 0, Math.PI * 2);
    g.fillStyle = "#FEF08A";
    g.fill();

    // Left arm relaxed along side
    const leftArm = curve([230, 460 + bob], [200, 540 + bob], [210, 620 + bob]);
    p.line(leftArm, pal.skin, 24, true);
    p.dot(210, 620 + bob, 12, INK);
  } else {
    // Both arms relaxed naturally along torso
    const leftArm = curve([230, 460 + bob], [200, 540 + bob], [210, 620 + bob]);
    const rightArm = curve([370, 460 + bob], [400, 540 + bob], [390, 620 + bob]);
    p.line(leftArm, pal.skin, 24, true);
    p.line(rightArm, pal.skin, 24, true);
    p.dot(210, 620 + bob, 12, INK);
    p.dot(390, 620 + bob, 12, INK);
  }

  // Superellipse Head Contour (H/W 0.94, chin taper)
  const H = headBlob(1, 95, 1);
  const headPts = blobPts(300, 320 + bob, H);
  p.shadedFill(headPts, pal.skin, pal.skinShadow, light, 100);
  p.inkRing(headPts, 11, thick);

  // Facial Features (Deadpan lidded eyes + tapered brows)
  const eyeY = 325 + bob;
  // Eyebrows
  p.stroke([[265, eyeY - 22], [285, eyeY - 20]], 6, INK);
  p.stroke([[315, eyeY - 20], [335, eyeY - 22]], 6, INK);
  // Deadpan lidded half-disc eyes
  p.stroke([[266, eyeY], [286, eyeY]], 3, INK);
  g.beginPath();
  g.arc(276, eyeY + 2, 7, 0, Math.PI);
  g.fillStyle = pal.eyeColor ?? INK;
  g.fill();

  p.stroke([[314, eyeY], [334, eyeY]], 3, INK);
  g.beginPath();
  g.arc(324, eyeY + 2, 7, 0, Math.PI);
  g.fillStyle = pal.eyeColor ?? INK;
  g.fill();

  // Tilak
  if (pal.hasTilak) {
    p.stroke([[300, eyeY - 32], [300, eyeY - 14]], 4, "#FACC15");
    p.dot(300, eyeY - 18, 3, "#DC2626");
  }

  // Moustache / Beard
  if (pal.hasMoustache) {
    p.stroke([[270, eyeY + 24], [300, eyeY + 18], [330, eyeY + 24]], 6, INK);
  }

  // Mouth
  p.stroke([[288, eyeY + 30], [300, eyeY + 32], [312, eyeY + 30]], 4, MOUTH);

  // Ornate Golden Mukut Crown
  const crownBase = 240 + bob;
  const crownPts: P2[] = [
    [245, crownBase + 20], [240, crownBase - 30], [275, crownBase],
    [300, crownBase - 60], [325, crownBase],
    [360, crownBase - 30], [355, crownBase + 20]
  ];
  p.poly(crownPts, pal.gold, 7);
  p.dot(300, crownBase - 25, 8, "#DC2626");
}

// 2. FLYING POSE (Hanuman carrying Dronagiri peak across the sky)
function drawFlying(p: Pen, pal: Palette, frame: number) {
  const g = p.g;
  const light = rad(40);
  const thick = rad(75);
  const wave = Math.sin(frame * 0.15) * 8;

  // 1. Golden Radiant Sunburst Aura behind Mountain
  g.save();
  g.translate(300, 160);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI * 2) / 16;
    g.beginPath();
    g.moveTo(Math.cos(a) * 90, Math.sin(a) * 90);
    g.lineTo(Math.cos(a + 0.1) * 160, Math.sin(a + 0.1) * 160);
    g.lineTo(Math.cos(a - 0.1) * 160, Math.sin(a - 0.1) * 160);
    g.closePath();
    g.fillStyle = "rgba(250, 204, 21, 0.25)";
    g.fill();
  }
  g.restore();

  // 2. Craggy Himalayan Mountain Peak (Layered Green & Gold Ridges)
  const mtnMain: P2[] = [
    [110, 240], [170, 130], [230, 170], [300, 60], [370, 150], [430, 110], [490, 240]
  ];
  p.shadedFill(mtnMain, "#10B981", "#064E3B", light, 180);
  p.inkRing(mtnMain, 10, thick);

  // Mountain Cliff Ridge Shadow Slices
  const ridge1: P2[] = [[230, 170], [300, 60], [280, 240], [210, 240]];
  p.poly(ridge1, "#047857", 0);
  const ridge2: P2[] = [[370, 150], [430, 110], [450, 240], [350, 240]];
  p.poly(ridge2, "#065F46", 0);

  // 4 Radiant Celestial Herb Crystals on the Mountain Peaks
  p.dot(220, 160, 13, "#FDE047", true); // Mritasanjivani (Golden Life Restorer)
  p.dot(300, 100, 15, "#67E8F9", true); // Vishalyakarani (Arrow Extractor)
  p.dot(375, 140, 13, "#F472B6", true); // Sandhanakarani (Bone Joiner)
  p.dot(430, 175, 11, "#A7F3D0", true); // Savarnyakarani (Skin Restorer)

  // 3. Waving Red Celestial Angavastram Sash
  const sashPts: P2[] = [
    [260, 660], [170, 710 + wave], [100, 770 - wave], [120, 800 - wave], [190, 740 + wave], [270, 680]
  ];
  p.poly(sashPts, "#EF4444", 5);

  // 4. Sacred Curling Vanara Tail with Golden Bell
  const tailPts = curve([270, 670], [150, 560], [190, 370], 16);
  p.line(tailPts, pal.skin, 18, true);
  p.dot(190, 370, 9, pal.gold);

  // 5. Aerodynamic Flying Torso (Superellipse Bean)
  const T = torsoBlob(2, 105, 130);
  const torsoPts = blobPts(310, 540, T);
  p.gradFill(torsoPts, pal.skin, pal.skinShadow, light);
  p.inkRing(torsoPts, 10, thick);

  // Royal Golden Chest Armor & Torc
  p.stroke([[270, 460], [310, 490], [350, 460]], 10, pal.gold);
  p.dot(310, 490, 8, "#DC2626");

  // 6. Raised Muscular Arms Lifting Mountain Overhead
  const leftArm = curve([240, 480], [190, 350], [220, 240]);
  const rightArm = curve([380, 480], [430, 350], [400, 240]);
  p.line(leftArm, pal.skin, 26, true);
  p.line(rightArm, pal.skin, 26, true);
  p.dot(220, 240, 16, pal.gold); // Golden wristlets
  p.dot(400, 240, 16, pal.gold);

  // 7. Dynamic Trailing Flight Legs (Knees bent aerodynamically)
  const leftLeg = curve([270, 660], [230, 780], [200, 890 + wave]);
  const rightLeg = curve([340, 660], [310, 770], [280, 880 - wave]);
  p.line(leftLeg, pal.dhoti, 26, true);
  p.line(rightLeg, pal.dhoti, 26, true);
  p.dot(200, 890 + wave, 12, pal.gold);
  p.dot(280, 880 - wave, 12, pal.gold);

  // 8. Superellipse Head Contour with Ink Ring
  const H = headBlob(1, 92, 1);
  const headPts = blobPts(310, 390, H);
  p.shadedFill(headPts, pal.skin, pal.skinShadow, light, 95);
  p.inkRing(headPts, 11, thick);

  // Determined Heroic Eyes
  const eyeY = 395;
  p.stroke([[280, eyeY - 14], [302, eyeY - 12]], 6, INK);
  p.stroke([[318, eyeY - 12], [340, eyeY - 14]], 6, INK);
  p.dot(292, eyeY, 7, INK);
  p.dot(328, eyeY, 7, INK);

  // Tilak
  p.stroke([[310, eyeY - 26], [310, eyeY - 10]], 4, "#FACC15");
  p.dot(310, eyeY - 14, 3, "#DC2626");

  // Mouth
  p.stroke([[298, eyeY + 22], [310, eyeY + 24], [322, eyeY + 22]], 4, MOUTH);

  // Golden Mukut Crown
  const crownPts: P2[] = [
    [265, 320], [260, 270], [285, 300], [310, 240], [335, 300], [360, 270], [355, 320]
  ];
  p.poly(crownPts, pal.gold, 7);
  p.dot(310, 280, 8, "#DC2626");
}

// 3. FALLEN ON GROUND POSE (Lakshman horizontally resting on earth plane, NOT rotated doll!)
function drawFallenOnGround(p: Pen, pal: Palette, frame: number) {
  const g = p.g;
  const light = rad(30);
  const thick = rad(80);

  // Broad Contact shadow grounded on battlefield soil
  g.beginPath();
  g.ellipse(330, 940, 250, 24, 0, 0, Math.PI * 2);
  g.fillStyle = "rgba(0,0,0,0.45)";
  g.fill();

  const groundY = 910;

  // Horizontal Legs with Ink Outline (feet at x=110, knees at x=200, hips at x=280)
  const lowerLeg1 = curve([110, groundY + 12], [190, groundY + 8], [270, groundY]);
  const lowerLeg2 = curve([120, groundY - 6], [200, groundY - 10], [270, groundY]);
  p.line(lowerLeg1, pal.dhoti, 24, true);
  p.line(lowerLeg2, pal.dhoti, 24, true);

  // Golden Ankle Rings
  p.stroke([[120, groundY + 10], [120, groundY - 4]], 6, pal.gold);

  // Torso resting flat on ground (Superellipse bean oriented horizontally)
  const torsoPts: P2[] = [
    [270, groundY - 45], [400, groundY - 40],
    [400, groundY + 25], [270, groundY + 20]
  ];
  p.gradFill(torsoPts, pal.skin, pal.skinShadow, light);
  p.inkRing(torsoPts, 9, thick);

  // Golden Royal Chest Armor
  p.stroke([[320, groundY - 30], [360, groundY - 30], [360, groundY + 15], [320, groundY + 15]], 6, pal.gold);
  p.dot(340, groundY - 8, 7, "#DC2626");

  // Arms limp beside torso with Ink Outline
  const arm1 = curve([360, groundY - 35], [320, groundY - 45], [260, groundY - 40]);
  const arm2 = curve([360, groundY + 20], [390, groundY + 30], [430, groundY + 25]);
  p.line(arm1, pal.skin, 20, true);
  p.line(arm2, pal.skin, 20, true);
  p.dot(260, groundY - 40, 10, pal.gold);
  p.dot(430, groundY + 25, 10, pal.gold);

  // Soft Resting Halo in the Soil
  g.beginPath();
  g.arc(480, groundY - 15, 65, 0, Math.PI * 2);
  g.strokeStyle = "rgba(250, 204, 21, 0.4)";
  g.lineWidth = 3;
  g.stroke();

  // Head resting peacefully on the earth
  const H = headBlob(2, 78, 1);
  const headPts = blobPts(480, groundY - 15, H);
  p.shadedFill(headPts, pal.skin, pal.skinShadow, light, 80);
  p.inkRing(headPts, 9, thick);

  // Serene Closed Eyes (gentle downward curved lash arcs)
  p.stroke([[455, groundY - 20], [465, groundY - 16], [475, groundY - 20]], 3, INK);
  p.stroke([[485, groundY - 20], [495, groundY - 16], [505, groundY - 20]], 3, INK);
  // Relaxed brows
  p.stroke([[455, groundY - 28], [475, groundY - 28]], 4, INK);
  p.stroke([[485, groundY - 28], [505, groundY - 28]], 4, INK);

  // Peaceful slight smile
  p.stroke([[475, groundY], [485, groundY + 2], [495, groundY]], 3, MOUTH);

  // Tilak
  p.stroke([[480, groundY - 38], [480, groundY - 22]], 3, "#FACC15");
  p.dot(480, groundY - 26, 3, "#DC2626");

  // Ornate Mukut Crown resting on the ground behind head
  const crownPts: P2[] = [
    [525, groundY - 45], [565, groundY - 60], [545, groundY - 20], [575, groundY - 10], [525, groundY + 15]
  ];
  p.poly(crownPts, pal.gold, 6);
  p.dot(545, groundY - 25, 6, "#DC2626");
}

// 4. DRAWING BOW POSE (Indrajit pulling Brahmastra on Chariot)
function drawDrawingBow(p: Pen, pal: Palette, frame: number, bob: number) {
  const g = p.g;
  const light = rad(45);
  const thick = rad(75);

  // Ground contact shadow
  g.beginPath();
  g.ellipse(300, 975, 140, 18, 0, 0, Math.PI * 2);
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.fill();

  const hipY = 670 + bob;

  // Wide warrior stance with curved ink legs
  const leg1 = curve([260, hipY], [210, 820], [200, 975]);
  const leg2 = curve([340, hipY], [390, 820], [400, 975]);
  p.line(leg1, pal.dhoti, 28, true);
  p.line(leg2, pal.dhoti, 28, true);

  // Dhoti
  const dhotiPts: P2[] = [
    [230, hipY - 20], [370, hipY - 20],
    [390, 820], [320, 820], [300, 720], [280, 820], [210, 820]
  ];
  p.gradFill(dhotiPts, pal.dhoti, pal.dhotiShadow, light);
  p.inkRing(dhotiPts, 10, thick);

  // Warrior Armor Torso (Superellipse Bean)
  const T = torsoBlob(3, 115, 125);
  const torsoPts = blobPts(300, 520 + bob, T);
  p.gradFill(torsoPts, pal.skin, pal.skinShadow, light);
  p.inkRing(torsoPts, 10, thick);

  // Spiked Sorcerer Shoulder Pauldrons
  p.poly([[220, 440 + bob], [190, 420 + bob], [230, 460 + bob]], pal.gold, 5);
  p.poly([[380, 440 + bob], [410, 420 + bob], [370, 460 + bob]], pal.gold, 5);

  // Kodanda Bow (Left arm fully extended to the left holding the bow grip)
  const bowArm = curve([250, 460 + bob], [170, 460 + bob], [110, 460 + bob]);
  p.line(bowArm, pal.skin, 24, true);
  p.dot(110, 460 + bob, 15, pal.gold);

  // Golden Recurve Composite Bow Arc
  g.beginPath();
  g.arc(110, 460 + bob, 140, rad(100), rad(260));
  g.strokeStyle = INK;
  g.lineWidth = 14;
  g.stroke();
  g.strokeStyle = pal.gold;
  g.lineWidth = 10;
  g.stroke();

  // Bowstring Pulled Back to Cheek by Right Hand (x = 340, y = 440)
  const drawX = 340, drawY = 440 + bob;
  g.beginPath();
  g.moveTo(110 + Math.cos(rad(100)) * 140, 460 + bob + Math.sin(rad(100)) * 140);
  g.lineTo(drawX, drawY);
  g.lineTo(110 + Math.cos(rad(260)) * 140, 460 + bob + Math.sin(rad(260)) * 140);
  g.strokeStyle = "#FFFFFF";
  g.lineWidth = 3;
  g.stroke();

  // Right Arm pulling string back to jaw
  const drawArm = curve([360, 470 + bob], [380, 520 + bob], [drawX, drawY]);
  p.line(drawArm, pal.skin, 24, true);
  p.dot(drawX, drawY, 14, pal.gold);

  // Glowing Fiery Brahmastra Arrow Nocked on the Bow
  g.beginPath();
  g.moveTo(drawX, drawY);
  g.lineTo(20, 460 + bob);
  g.strokeStyle = "#EF4444";
  g.lineWidth = 8;
  g.stroke();
  p.dot(15, 460 + bob, 10, "#FDE047", true);

  // Head Contour with Ink Ring
  const H = headBlob(3, 90, -1);
  const headPts = blobPts(300, 330 + bob, H);
  p.shadedFill(headPts, pal.skin, pal.skinShadow, light, 90);
  p.inkRing(headPts, 10, thick);

  // Menacing Red Archer Eyes Aiming at Target
  const eyeY = 335 + bob;
  p.stroke([[270, eyeY - 18], [290, eyeY - 22]], 6, INK);
  p.stroke([[310, eyeY - 22], [330, eyeY - 18]], 6, INK);
  p.dot(275, eyeY, 7, "#EF4444");
  p.dot(315, eyeY, 7, "#EF4444");

  // Menacing Sorcerer Moustache
  p.stroke([[275, eyeY + 22], [300, eyeY + 16], [325, eyeY + 22]], 6, INK);

  // Spiked Crown
  const crownPts: P2[] = [
    [255, 260 + bob], [240, 200 + bob], [275, 230 + bob], [300, 170 + bob],
    [325, 230 + bob], [360, 200 + bob], [345, 260 + bob]
  ];
  p.poly(crownPts, pal.gold, 7);
  p.dot(300, 210 + bob, 8, "#DC2626");
}

// 5. TEN-HEADED POSE (Ravana casting demons into ocean with 10 heads & 4 arms)
function drawTenHeaded(p: Pen, pal: Palette, frame: number, bob: number) {
  const g = p.g;
  const light = rad(40);
  const thick = rad(75);

  // Broad Contact shadow
  g.beginPath();
  g.ellipse(300, 975, 170, 22, 0, 0, Math.PI * 2);
  g.fillStyle = "rgba(0,0,0,0.4)";
  g.fill();

  // 10-HEADED CRESCENT ARC
  const headRadius = 42;
  const arcRadiusX = 220, arcRadiusY = 60;
  const arcCenterY = 280 + bob;

  for (let i = 0; i < 10; i++) {
    if (i === 4 || i === 5) continue; // Leave center for primary head
    const t = (i / 9) * Math.PI; // Arc from 0 to PI
    const hx = 300 - Math.cos(t) * arcRadiusX;
    const hy = arcCenterY - Math.sin(t) * arcRadiusY;

    // Mini Head Blob
    const miniH = headBlob(i, headRadius, i < 5 ? 1 : -1);
    const mPts = blobPts(hx, hy, miniH);
    p.shadedFill(mPts, pal.skin, pal.skinShadow, light, headRadius);
    p.inkRing(mPts, 7, thick);

    // Glowing Red Eyes
    p.dot(hx - 10, hy, 4, "#EF4444");
    p.dot(hx + 10, hy, 4, "#EF4444");

    // Mini Golden Mukut
    const mCrown: P2[] = [
      [hx - 22, hy - 32], [hx - 15, hy - 55], [hx, hy - 40], [hx + 15, hy - 55], [hx + 22, hy - 32]
    ];
    p.poly(mCrown, pal.gold, 4);
  }

  const hipY = 670 + bob;

  // Stately Royal Legs with Ink Outline
  const leg1 = curve([250, hipY], [230, 830], [230, 975]);
  const leg2 = curve([350, hipY], [370, 830], [370, 975]);
  p.line(leg1, pal.dhoti, 28, true);
  p.line(leg2, pal.dhoti, 28, true);

  // Pleated Royal Silk Dhoti
  const dhotiPts: P2[] = [
    [210, hipY - 20], [390, hipY - 20],
    [410, 840], [325, 840], [300, 720], [275, 840], [190, 840]
  ];
  p.gradFill(dhotiPts, pal.dhoti, pal.dhotiShadow, light);
  p.inkRing(dhotiPts, 10, thick);

  // Heavy Gold Royal Girdle
  p.poly([[210, hipY - 25], [390, hipY - 25], [390, hipY - 5], [210, hipY - 5]], pal.gold, 6);
  p.dot(300, hipY - 15, 9, "#DC2626");

  // Massive Torso with Ink Ring
  const T = torsoBlob(4, 130, 130);
  const torsoPts = blobPts(300, 520 + bob, T);
  p.gradFill(torsoPts, pal.skin, pal.skinShadow, light);
  p.inkRing(torsoPts, 11, thick);

  // Golden Demon Chestplate with Lion Face
  p.stroke([[240, 450 + bob], [300, 490 + bob], [360, 450 + bob]], 12, pal.gold);
  p.dot(300, 490 + bob, 12, "#DC2626");

  // 4 Muscular Throwing Arms with Ink Outline
  // Arm 1 & 2 (Right arms casting demon into ocean)
  const armR1 = curve([380, 460 + bob], [460, 420 + bob], [530, 380 + bob]);
  const armR2 = curve([370, 520 + bob], [450, 550 + bob], [520, 520 + bob]);
  p.line(armR1, pal.skin, 24, true);
  p.line(armR2, pal.skin, 24, true);
  p.dot(530, 380 + bob, 15, pal.gold);
  p.dot(520, 520 + bob, 15, pal.gold);

  // Arm 3 & 4 (Left commanding arms)
  const armL1 = curve([220, 460 + bob], [150, 480 + bob], [90, 440 + bob]);
  const armL2 = curve([230, 520 + bob], [160, 560 + bob], [110, 620 + bob]);
  p.line(armL1, pal.skin, 24, true);
  p.line(armL2, pal.skin, 24, true);
  p.dot(90, 440 + bob, 15, pal.gold);
  p.dot(110, 620 + bob, 15, pal.gold);

  // Central Primary King Head (Largest, most imposing)
  const H = headBlob(4, 98, 0);
  const headPts = blobPts(300, 320 + bob, H);
  p.shadedFill(headPts, pal.skin, pal.skinShadow, light, 100);
  p.inkRing(headPts, 11, thick);

  // Menacing Red Primary Eyes
  const eyeY = 325 + bob;
  p.stroke([[265, eyeY - 22], [290, eyeY - 20]], 6, INK);
  p.stroke([[310, eyeY - 20], [335, eyeY - 22]], 6, INK);
  p.dot(276, eyeY, 8, "#EF4444");
  p.dot(324, eyeY, 8, "#EF4444");

  // Imposing King Moustache
  p.stroke([[265, eyeY + 24], [300, eyeY + 16], [335, eyeY + 24]], 7, INK);

  // Primary Massive Royal Mukut Crown
  const crownPts: P2[] = [
    [245, 240 + bob], [240, 180 + bob], [275, 210 + bob], [300, 150 + bob],
    [325, 210 + bob], [360, 180 + bob], [355, 240 + bob]
  ];
  p.poly(crownPts, pal.gold, 8);
  p.dot(300, 190 + bob, 9, "#DC2626");
}
