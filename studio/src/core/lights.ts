// Mood lighting presets: day, golden, night_neon, indoor_warm
export type MoodPreset = "day" | "golden" | "night_neon" | "indoor_warm";
type C3 = [number, number, number];

export type LightPreset = {
  az: number;
  el: number;
  lit: C3;
  shade: C3;
  lift: C3;
  lambert: number;
  sideK: number;
  term: number;
  charTint: C3;
  charShade: number;
  charGrad: number;
  bodyGrad: number;
  sideTint: C3;
  blob: C3;
  actorShadow: boolean;
  top: string;
  hor: string;
  skyCurve: C3;
  fog: string;
  fogNear: number;
  fogFar: number;
  sunDisc: string;
  sunCol: string;
  sunI: number;
  sky: string;
  ground: string;
  hemiI: number;
  bias: number;
  normalBias: number;
};

export const LIGHTS: Record<MoodPreset, LightPreset> = {
  day: {
    az: 75,
    el: 48,
    lit: [1.58, 1.5, 1.33],
    shade: [0.3, 0.29, 0.36],
    lift: [0.05, 0.06, 0.11],
    lambert: 0.35,
    sideK: 0.84,
    term: 0.2,
    charTint: [1.0, 0.94, 0.92],
    charShade: 0.86,
    charGrad: 0.07,
    bodyGrad: 0.2,
    sideTint: [0.92, 0.9, 0.96],
    blob: [0.62, 0.58, 0.58],
    actorShadow: false,
    top: "#3e7fd2",
    hor: "#b8d0ec",
    skyCurve: [0.0, 0.5, 0.6],
    fog: "#b8d0ec",
    fogNear: 25,
    fogFar: 300,
    sunDisc: "#000000",
    sunCol: "#fff3e0",
    sunI: 2.8,
    sky: "#dcecff",
    ground: "#b49a78",
    hemiI: 0.55,
    bias: -0.00025,
    normalBias: 0.015,
  },
  golden: {
    az: 6,
    el: 7,
    lit: [1.5, 0.68, 0.24],
    shade: [0.15, 0.15, 0.3],
    lift: [0.04, 0.06, 0.17],
    lambert: 0.35,
    sideK: 0.82,
    term: 0.07,
    charTint: [1.0, 0.78, 0.56],
    charShade: 0.88,
    charGrad: 0.1,
    bodyGrad: 0.25,
    sideTint: [0.85, 0.8, 0.95],
    blob: [0.75, 0.74, 0.9],
    actorShadow: true,
    top: "#6a4f8c",
    hor: "#ffd08a",
    skyCurve: [0.05, 0.6, 1.0],
    fog: "#efb489",
    fogNear: 50,
    fogFar: 380,
    sunDisc: "#ffcf9e",
    sunCol: "#ffab5e",
    sunI: 5.5,
    sky: "#d8b0b8",
    ground: "#8a6a60",
    hemiI: 0.5,
    bias: -0.0006,
    normalBias: 0.03,
  },
  night_neon: {
    az: 125,
    el: 34,
    lit: [1.05, 1.15, 1.48],
    shade: [0.22, 0.24, 0.42],
    lift: [0.06, 0.08, 0.16],
    lambert: 0.4,
    sideK: 0.82,
    term: 0.22,
    charTint: [0.9, 0.94, 1.04],
    charShade: 0.82,
    charGrad: 0.09,
    bodyGrad: 0.24,
    sideTint: [0.78, 0.82, 1.0],
    blob: [0.55, 0.55, 0.68],
    actorShadow: false,
    top: "#090f24",
    hor: "#1f2a4f",
    skyCurve: [0.05, 0.5, 0.9],
    fog: "#162040",
    fogNear: 20,
    fogFar: 220,
    sunDisc: "#c8dcff",
    sunCol: "#a2c8ff",
    sunI: 1.9,
    sky: "#283968",
    ground: "#1e2238",
    hemiI: 0.65,
    bias: -0.0004,
    normalBias: 0.02,
  },
  indoor_warm: {
    az: 135,
    el: 55,
    lit: [1.46, 1.38, 1.24],
    shade: [0.36, 0.35, 0.48],
    lift: [0.07, 0.07, 0.13],
    lambert: 0.38,
    sideK: 0.86,
    term: 0.25,
    charTint: [1.0, 0.95, 0.9],
    charShade: 0.88,
    charGrad: 0.06,
    bodyGrad: 0.18,
    sideTint: [0.9, 0.89, 0.96],
    blob: [0.6, 0.58, 0.65],
    actorShadow: false,
    top: "#6b9ed9",
    hor: "#cbdcf2",
    skyCurve: [0.0, 0.5, 0.8],
    fog: "#cbdcf2",
    fogNear: 40,
    fogFar: 260,
    sunDisc: "#000000",
    sunCol: "#ffeed6",
    sunI: 2.5,
    sky: "#dfeaf8",
    ground: "#8f8172",
    hemiI: 0.72,
    bias: -0.0003,
    normalBias: 0.015,
  },
};

export type WorldLook = {
  sky: { c: string[]; e: number[] };
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;
  sat: number;
  cloud: { lit: string; mid: string; shade: string };
};

export const LOOK: Record<MoodPreset, WorldLook> = {
  day: {
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
  night_neon: {
    sky: { c: ["#243059", "#1c264a", "#141c38", "#0d1329", "#070b1a"], e: [0, 4, 12, 24, 45] },
    water: { near: "#13294b", mid: "#0f2140", far: "#0a162e", crest: "#4cc9f0", trough: "#070f21", glint: "#f72585", shade: [0.35, 0.38, 0.65] },
    cloud: { lit: "#3f4f80", mid: "#283359", shade: "#19213d" },
    bounce: [0.02, 0.03, 0.06],
    sat: 1.14,
  },
  indoor_warm: {
    sky: { c: ["#dce8f5", "#b8cfe8", "#89b2de", "#6496d1", "#467bbf"], e: [0, 4, 10, 20, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0.02, 0.02, 0.0],
    sat: 1.06,
  },
};
