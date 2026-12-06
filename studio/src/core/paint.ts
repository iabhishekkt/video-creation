// Procedural HD Canvas2D painted textures for 3D Toon Worlds (cached).
import * as THREE from "three";

export const rng = (seed: number) => {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

const cache = new Map<string, THREE.CanvasTexture>();

export const ctex = (
  key: string,
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, r: () => number) => void,
  repeat = true
) => {
  let t = cache.get(key);
  if (!t) {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    draw(cv.getContext("2d")!, rng(key.length * 131 + (key.charCodeAt(0) || 17)));
    t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    cache.set(key, t);
  }
  return t;
};

export const rep = (t: THREE.Texture, x: number, y: number) => {
  const c = t.clone();
  c.repeat.set(x, y);
  c.needsUpdate = true;
  return c;
};

const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];
const _jc = new THREE.Color();
const _hsl = { h: 0, s: 0, l: 0 };

export const jit = (r: () => number, hex: string, dv = 0.09, dh = 5, ds = 0.12) => {
  _jc.set(hex).getHSL(_hsl);
  const k = (a: number) => 1 + (r() * 2 - 1) * a;
  _jc.setHSL(
    (_hsl.h + ((r() * 2 - 1) * dh) / 360 + 1) % 1,
    Math.min(1, _hsl.s * k(ds)),
    Math.min(0.97, _hsl.l * k(dv))
  );
  return "#" + _jc.getHexString();
};

export const grassHD = () =>
  ctex("grassHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#68ab46";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 120; i++) {
      g.fillStyle = pick(r, ["rgba(80,145,50,0.35)", "rgba(128,195,88,0.28)"]);
      g.beginPath();
      g.ellipse(r() * 1024, r() * 1024, 45 + r() * 90, 26 + r() * 45, r() * 3, 0, 7);
      g.fill();
    }
    g.lineCap = "round";
    for (let i = 0; i < 5500; i++) {
      const x = r() * 1024;
      const y = r() * 1024;
      const l = 7 + r() * 12;
      g.strokeStyle = pick(r, ["#538f36", "#7ec452", "#619e40", "#8fd060"]);
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 6, y - l);
      g.stroke();
    }
    for (let i = 0; i < 45; i++) {
      g.fillStyle = pick(r, ["#fff7d0", "#ffe066", "#ffb3c8"]);
      g.beginPath();
      g.arc(r() * 1024, r() * 1024, 4, 0, 7);
      g.fill();
    }
  });

export const planksHD = (baseHex = "#b87f4b") =>
  ctex("planksHD_" + baseHex, 1024, 1024, (g, r) => {
    for (let i = 0; i < 16; i++) {
      const y = i * 64;
      g.fillStyle = jit(r, baseHex, 0.1, 4, 0.12);
      g.fillRect(0, y, 1024, 64);
      g.strokeStyle = "rgba(65,38,18,0.28)";
      g.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        const gy = y + 10 + r() * 44;
        g.beginPath();
        g.moveTo(0, gy);
        g.bezierCurveTo(320, gy + (r() - 0.5) * 10, 680, gy + (r() - 0.5) * 10, 1024, gy);
        g.stroke();
      }
      g.fillStyle = "#362113";
      g.fillRect(0, y, 1024, 4);
      const seam = ((i * 317 + Math.floor(r() * 200)) % 900) + 60;
      g.fillRect(seam, y, 4, 64);
      g.fillStyle = "rgba(255,235,205,0.1)";
      g.fillRect(0, y + 4, 1024, 4);
    }
  });

export const tileFloorHD = (colA = "#e8e4d8", colB = "#2b7a78") =>
  ctex(`tile_${colA}_${colB}`, 512, 512, (g, r) => {
    const n = 4;
    const s = 512 / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const c = (x + y) % 2 === 0 ? colA : colB;
        g.fillStyle = jit(r, c, 0.06, 3, 0.08);
        g.fillRect(x * s, y * s, s, s);
        g.strokeStyle = "rgba(24,20,30,0.45)";
        g.lineWidth = 4;
        g.strokeRect(x * s, y * s, s, s);
      }
    }
  });

export const brickWallHD = (base = "#9e5142", mortar = "#443d45") =>
  ctex(`brick_${base}_${mortar}`, 512, 512, (g, r) => {
    g.fillStyle = mortar;
    g.fillRect(0, 0, 512, 512);
    const rows = 8;
    const rh = 512 / rows;
    const bw = 128;
    for (let row = 0; row < rows; row++) {
      const off = (row % 2) * (bw / 2);
      for (let x = -bw; x < 512 + bw; x += bw) {
        g.fillStyle = jit(r, base, 0.12, 6, 0.12);
        g.fillRect(x + off + 3, row * rh + 3, bw - 6, rh - 6);
        g.fillStyle = "rgba(255,255,255,0.08)";
        g.fillRect(x + off + 3, row * rh + 3, bw - 6, 6);
      }
    }
  });

export const plasterWallHD = (base = "#f2e5c6") =>
  ctex(`plaster_${base}`, 512, 512, (g, r) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 80; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.06)" : "rgba(20,18,30,0.04)";
      g.beginPath();
      g.ellipse(r() * 512, r() * 512, 20 + r() * 50, 12 + r() * 35, r() * 3, 0, 7);
      g.fill();
    }
  });

export const asphaltHD = (withCenterLines = true) =>
  ctex(`asphalt_${withCenterLines}`, 512, 512, (g, r) => {
    g.fillStyle = "#363946";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1200; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.14)";
      g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3);
    }
    if (withCenterLines) {
      g.fillStyle = "#e8c458";
      g.fillRect(248, 32, 16, 180);
      g.fillRect(248, 288, 16, 180);
    }
  });

export const soilStrataHD = () =>
  ctex("soilStrataHD", 512, 512, (g, r) => {
    const bands = [
      { y: 0, h: 90, col: "#7c5838" },
      { y: 90, h: 160, col: "#5d3f29" },
      { y: 250, h: 262, col: "#453024" },
    ];
    for (const b of bands) {
      g.fillStyle = b.col;
      g.fillRect(0, b.y, 512, b.h);
      for (let i = 0; i < 160; i++) {
        g.fillStyle = jit(r, b.col, 0.16, 4, 0.14);
        g.beginPath();
        g.ellipse(r() * 512, b.y + r() * b.h, 5 + r() * 14, 3 + r() * 8, r() * 3, 0, 7);
        g.fill();
      }
    }
    g.fillStyle = "#31241c";
    g.fillRect(0, 88, 512, 4);
    g.fillRect(0, 248, 512, 4);
  });

export const skyFacadeHD = (seed: number, wallCol: string, night = false) =>
  ctex(`facade_${seed}_${wallCol}_${night}`, 512, 512, (g, r) => {
    g.fillStyle = wallCol;
    g.fillRect(0, 0, 512, 512);
    const cols = 4;
    const rows = 4;
    for (let ry = 0; ry < rows; ry++) {
      for (let cx = 0; cx < cols; cx++) {
        const x = 34 + cx * 118;
        const y = 32 + ry * 120;
        const lit = night ? r() > 0.42 : r() > 0.78;
        g.fillStyle = "#1e1924";
        g.fillRect(x - 4, y - 4, 72, 88);
        g.fillStyle = lit ? "#ffd88a" : night ? "#1b2847" : "#628ab8";
        g.fillRect(x, y, 64, 80);
        g.strokeStyle = "#1e1924";
        g.lineWidth = 4;
        g.strokeRect(x, y, 64, 80);
        g.beginPath();
        g.moveTo(x + 32, y);
        g.lineTo(x + 32, y + 80);
        g.moveTo(x, y + 40);
        g.lineTo(x + 64, y + 40);
        g.stroke();
      }
    }
  });

export const cloudHD = (seed: number, pal: { lit: string; mid: string; shade: string }) =>
  ctex(
    `cloud_${seed}_${pal.lit}`,
    256,
    128,
    (g, r) => {
      g.clearRect(0, 0, 256, 128);
      const puffs: [number, number, number][] = [
        [68, 76, 36],
        [108, 58, 46],
        [152, 60, 42],
        [188, 78, 32],
        [128, 84, 38],
      ];
      for (const [x, y, rad] of puffs) {
        g.fillStyle = pal.shade;
        g.beginPath();
        g.arc(x + (r() - 0.5) * 6, y + 6, rad, 0, 7);
        g.fill();
      }
      for (const [x, y, rad] of puffs) {
        g.fillStyle = pal.lit;
        g.beginPath();
        g.arc(x, y, rad * 0.92, 0, 7);
        g.fill();
      }
    },
    false
  );

const fillFitText = (
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  weight: string,
  family: string,
  maxPx: number,
  minPx = 20
) => {
  let px = maxPx;
  while (px > minPx) {
    g.font = `${weight} ${px}px ${family}`;
    if (g.measureText(text).width <= maxWidth) break;
    px -= 2;
  }
  g.font = `${weight} ${px}px ${family}`;
  g.fillText(text, x, y, maxWidth);
};

export const screenPanelTex = (
  key: string,
  title: string,
  mainValue: string,
  sub: string,
  accent = "#38bdf8",
  bg = "#081024"
) =>
  ctex(
    `screen_${key}_${title}_${mainValue}_${accent}`,
    512,
    512,
    (g) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, 512, 512);
      g.strokeStyle = accent;
      g.lineWidth = 8;
      g.strokeRect(14, 14, 484, 484);

      g.fillStyle = accent;
      g.textAlign = "center";
      fillFitText(g, title.slice(0, 32), 256, 98, 436, "bold", "monospace", 28, 18);

      g.fillStyle = "#ffffff";
      fillFitText(g, mainValue.slice(0, 22), 256, 246, 430, "900", "sans-serif", 74, 28);

      g.fillStyle = "#94a3b8";
      fillFitText(g, sub.slice(0, 38), 256, 336, 436, "bold", "sans-serif", 26, 16);

      // Clean decorative waveform / bar strip
      g.fillStyle = accent;
      for (let i = 0; i < 16; i++) {
        const h = 24 + Math.abs(Math.sin(i * 0.9 + title.length)) * 68;
        g.fillRect(46 + i * 27, 456 - h, 18, h);
      }
    },
    false
  );
