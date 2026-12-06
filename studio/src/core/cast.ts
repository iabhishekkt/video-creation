// Lit billboard sprites in 3D space (Pool, Actor, Fx, shadow blobs, keyframed choreography, blink + lip sync).
import * as THREE from "three";
import {
  Pen,
  bodyFront,
  bodySide,
  fxBurst,
  fxContact,
  fxMoney,
  fxNote,
  fxPuff,
  fxRadarRing,
  fxShadow,
  fxShock,
  fxSweat,
  Outfit,
  Expr,
} from "./toon";
import { LIGHTS, MoodPreset } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { ActorCastDef, ActorKeyframe, FxCue } from "../types/episode";

type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };

const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { cv, tex, w, h };
};

export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) {
      const l = want.get(r.key);
      if (l) l.push(r);
      else want.set(r.key, [r]);
    }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0];
        const i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, e.w, e.h);
        g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

const blank = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 2;
  return new THREE.CanvasTexture(c);
})();

export const SU = 0.00216;
const BODY = (() => {
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU);
  g.translate(0, (975 - 500) * SU, 0);
  return g;
})();
const CARD = new THREE.PlaneGeometry(1, 1);

export class ActorMesh {
  mesh: THREE.Mesh;
  mat: THREE.MeshLambertMaterial;
  dmat: THREE.MeshDepthMaterial;
  r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => {
      const rt = r.getRenderTarget();
      CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920;
    };
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ";
    this.mesh.renderOrder = 1;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() {
    const t = this.r?.tex;
    if (t) {
      this.mat.map = t;
      this.dmat.map = t;
    }
  }
}

export class FxMesh {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  soft: THREE.MeshBasicMaterial;
  blob: THREE.MeshBasicMaterial;
  r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) {
    this.mesh.material = soft ? this.soft : this.mat;
  }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) {
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter;
        t.needsUpdate = true;
      }
      this.blob.map = t;
      this.mesh.material = this.blob;
      this.mesh.renderOrder = 0.5;
    } else {
      this.mat.map = t;
      this.soft.map = t;
      this.mesh.renderOrder = 0;
    }
  }
}

const hh = (i: number, s = 0) => {
  const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1500, 2500, 2.5] : d < 6.5 ? [900, 1500, 1.5] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

const LID = [0.5, 1, 1, 0.5];
const lidAt = (f: number, actorIdx: number, swapFrames: number[]) => {
  for (const sf of swapFrames) {
    const k = f - (sf - 2);
    if (k >= 0 && k < 4) return LID[k];
  }
  let s = Math.round(-60 * hh(actorIdx, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(20 + 48 * hh(actorIdx * 31 + n, 13));
  }
  return 0;
};

const sampleKeyframes = (keys: ActorKeyframe[], f: number): {
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  moving: boolean;
  expr: Expr;
  look: number;
  facing: -1 | 0 | 1;
  mode: "march" | "stroll" | "stand" | "sit" | "fall";
  armPose: ActorKeyframe["armPose"];
  prop: ActorKeyframe["prop"];
  scale: number;
  headTilt: number;
  tilt: number;
  speaking: boolean;
  swaps: number[];
} => {
  const swaps = keys.map((k) => k.frame);
  if (keys.length === 0) {
    return { x: 0, y: 0, z: 0, dx: 0, dz: 1, moving: false, expr: "neutral", look: 0, facing: 0, mode: "stand", armPose: "idle", prop: null, scale: 1, headTilt: 0, tilt: 0, speaking: false, swaps };
  }
  if (f <= keys[0].frame || keys.length === 1) {
    const k = keys[0];
    return {
      x: k.x,
      y: k.y ?? 0,
      z: k.z,
      dx: k.facing ?? 0,
      dz: 1,
      moving: false,
      expr: k.expr ?? "neutral",
      look: k.look ?? 0,
      facing: k.facing ?? 0,
      mode: k.mode ?? "stand",
      armPose: k.armPose ?? "idle",
      prop: k.prop ?? null,
      scale: k.scale ?? 1,
      headTilt: k.headTilt ?? 0,
      tilt: k.tilt ?? 0,
      speaking: !!k.speaking,
      swaps,
    };
  }
  let idx = keys.length - 1;
  for (let i = 0; i < keys.length - 1; i++) {
    if (f >= keys[i].frame && f < keys[i + 1].frame) {
      idx = i;
      break;
    }
  }
  const a = keys[idx];
  const b = keys[Math.min(idx + 1, keys.length - 1)];
  const span = Math.max(1, b.frame - a.frame);
  const t = f >= b.frame ? 1 : Math.max(0, Math.min(1, (f - a.frame) / span));
  const x = a.x + (b.x - a.x) * t;
  const y = (a.y ?? 0) + ((b.y ?? 0) - (a.y ?? 0)) * t;
  const z = a.z + (b.z - a.z) * t;
  const vx = b.x - a.x;
  const vz = b.z - a.z;
  const dist = Math.hypot(vx, vz);
  const moving = t < 1 && dist > 0.15;
  // Expression flips 2 frames before next keyframe, hidden by blink
  const useNextExpr = f >= b.frame - 2;
  const cur = useNextExpr ? b : a;
  return {
    x,
    y,
    z,
    dx: moving ? vx / dist : (cur.facing ?? 0),
    dz: moving ? vz / dist : 1,
    moving,
    expr: cur.expr ?? "neutral",
    look: cur.look ?? 0,
    facing: cur.facing ?? 0,
    mode: moving ? (a.mode === "march" ? "march" : "stroll") : (cur.mode ?? "stand"),
    armPose: cur.armPose ?? "idle",
    prop: cur.prop ?? null,
    scale: a.scale ?? 1,
    headTilt: cur.headTilt ?? 0,
    tilt: cur.tilt ?? 0,
    speaking: !!cur.speaking,
    swaps,
  };
};

const toSrgb = (v: number) => {
  const c = Math.max(0, Math.min(1, v));
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
};
const hexOf = (c: [number, number, number], k: number) =>
  "#" +
  c
    .map((v) =>
      Math.round(255 * toSrgb(1 - (1 - v) * k))
        .toString(16)
        .padStart(2, "0")
    )
    .join("");

export class StageCastManager {
  private pool = new Pool();
  private actorMeshes: ActorMesh[] = [];
  private fxMeshes: FxMesh[] = [];
  private tmp = new THREE.Vector3();

  constructor(private root: THREE.Object3D) {}

  update(
    f: number,
    fps: number,
    mood: MoodPreset,
    camPos: THREE.Vector3,
    camRight: THREE.Vector3,
    sunDir: THREE.Vector3,
    actors: ActorCastDef[],
    fxCues: FxCue[],
    mouthEnergy = 0
  ) {
    const yaw = Math.atan2(camPos.x - 0, camPos.z - 0);
    const L = LIGHTS[mood];
    let ai = 0;
    let fi = 0;

    for (let idx = 0; idx < actors.length; idx++) {
      const def = actors[idx];
      const st = sampleKeyframes(def.keyframes, f);
      while (ai >= this.actorMeshes.length) this.actorMeshes.push(new ActorMesh(this.root));
      const m = this.actorMeshes[ai++];

      const d = camPos.distanceTo(this.tmp.set(st.x, st.y + 1.2, st.z)) / st.scale;
      const [w, h, k] = tier(d);
      // Camera-to-actor vector determines front vs side profile automatically when moving laterally
      const tx = camPos.x - st.x, tz = camPos.z - st.z, tl = Math.hypot(tx, tz) || 1;
      const sideCos = st.moving ? (tx * st.dx + tz * st.dz) / tl : 1;
      const useSide = st.moving && Math.abs(sideCos) < 0.65;
      const mirror = useSide && (st.dx * camRight.x + st.dz * camRight.z < 0);

      const sx = sunDir.dot(camRight) * (mirror ? -1 : 1);
      const sy = -sunDir.y;
      const light2D = Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
      const blink = lidAt(f, idx + 1, st.swaps);
      const walkPhase = st.moving ? ((f / fps) * 1.15) % 1 : 0;
      const qPhase = Math.round(walkPhase * 60) / 60;
      const mouthQ = st.speaking ? Math.round(mouthEnergy * 8) / 8 : 0;
      const seed = idx + 1;

      const key = `${def.id}|${useSide ? "S" : "F"}|${w}|${st.expr}|${st.mode}|${qPhase}|${blink}|${mouthQ}|${st.look}|${st.facing}|${st.armPose}|${JSON.stringify(st.prop)}|${light2D}`;
      m.r = this.pool.req(key, w, h, k, (p) => {
        if (useSide) {
          bodySide(p, def.outfit, {
            phase: qPhase,
            expr: st.expr,
            mode: st.mode === "fall" ? "stand" : st.mode,
            blink,
            mouthOpen: mouthQ,
            prop: st.prop,
            armPose: st.armPose,
            light: light2D,
            seed,
          });
        } else {
          bodyFront(p, def.outfit, {
            phase: qPhase,
            expr: st.expr,
            mode: st.mode,
            look: st.look,
            blink,
            mouthOpen: mouthQ,
            prop: st.prop,
            armPose: st.armPose,
            tilt: st.tilt,
            headTilt: st.headTilt,
            facing: st.facing,
            light: light2D,
            seed,
          });
        }
      });

      m.mesh.visible = true;
      m.mesh.position.set(st.x, st.y, st.z);
      const billYaw = Math.atan2(camPos.x - st.x, camPos.z - st.z);
      m.mesh.rotation.set(0, billYaw, 0);
      m.mesh.scale.set((mirror ? -1 : 1) * st.scale, st.scale, 1);
      m.mesh.castShadow = L.actorShadow;

      // Ground contact blob under actor's feet so nobody ever floats!
      if (st.mode !== "fall") {
        const contactCol = hexOf([0.2, 0.21, 0.34], 0.9);
        while (fi >= this.fxMeshes.length) this.fxMeshes.push(new FxMesh(this.root));
        const bf = this.fxMeshes[fi++];
        bf.r = this.pool.req(`blob|contact|${contactCol}`, 128, 128, 1, (p) => fxContact(p, contactCol));
        bf.mesh.visible = true;
        bf.mesh.position.set(st.x, st.y + 0.018, st.z);
        bf.mesh.rotation.set(-Math.PI / 2, 0, billYaw);
        bf.mesh.scale.set(0.62 * st.scale, 0.45 * st.scale, 1);

        // Directional ground shadow tail
        const hl = Math.hypot(sunDir.x, sunDir.z) || 1;
        const ox = -sunDir.x / hl, oz = -sunDir.z / hl;
        const tailCol = hexOf([0.42, 0.44, 0.62], 0.85);
        while (fi >= this.fxMeshes.length) this.fxMeshes.push(new FxMesh(this.root));
        const tf = this.fxMeshes[fi++];
        tf.r = this.pool.req(`blob|tail|${tailCol}`, 128, 256, 1, (p) => fxShadow(p, tailCol));
        tf.mesh.visible = true;
        tf.mesh.position.set(st.x + ox * 0.45 * st.scale, st.y + 0.015, st.z + oz * 0.45 * st.scale);
        tf.mesh.rotation.set(-Math.PI / 2, 0, Math.atan2(-ox, -oz));
        tf.mesh.scale.set(0.75 * st.scale, 1.5 * st.scale, 1);
      }
    }

    // Active 2D cartoon FX sprites
    for (const cue of fxCues) {
      if (f < cue.startFrame || f >= cue.startFrame + cue.durFrames) continue;
      const t = (f - cue.startFrame) / Math.max(1, cue.durFrames);
      const qt = Math.round(t * 24) / 24;
      while (fi >= this.fxMeshes.length) this.fxMeshes.push(new FxMesh(this.root));
      const fm = this.fxMeshes[fi++];
      const sc = cue.scale ?? 1.2;
      const cw = 400, ch = 400;
      const drawFn = (p: Pen) => {
        if (cue.kind === "burst") fxBurst(p, qt, cue.color);
        else if (cue.kind === "shock") fxShock(p, qt, cue.color);
        else if (cue.kind === "money") fxMoney(p, qt);
        else if (cue.kind === "radar") fxRadarRing(p, qt, cue.color);
        else if (cue.kind === "puff") fxPuff(p, qt);
        else if (cue.kind === "sweat") fxSweat(p, qt);
        else fxNote(p, cue.color);
      };
      fm.r = this.pool.req(`fx|${cue.kind}|${qt}|${cue.color ?? ""}`, cw, ch, cw / 500, drawFn);
      fm.use(cue.kind === "puff" || cue.kind === "radar");
      fm.mesh.visible = true;
      fm.mesh.position.set(cue.x, cue.y, cue.z);
      if (cue.kind === "radar") {
        fm.mesh.rotation.set(-Math.PI / 2, 0, 0);
      } else {
        const billYaw = Math.atan2(camPos.x - cue.x, camPos.z - cue.z);
        fm.mesh.rotation.set(0, billYaw, 0);
      }
      fm.mesh.scale.set(sc, sc, 1);
    }

    for (let i = ai; i < this.actorMeshes.length; i++) this.actorMeshes[i].mesh.visible = false;
    for (let i = fi; i < this.fxMeshes.length; i++) this.fxMeshes[i].mesh.visible = false;

    this.pool.flush();
    for (let i = 0; i < ai; i++) this.actorMeshes[i].bind();
    for (let i = 0; i < fi; i++) this.fxMeshes[i].bind();
    void yaw;
  }
}
