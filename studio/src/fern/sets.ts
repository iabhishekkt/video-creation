import * as THREE from "three";
import { screenPanelTex, rng } from "../core/paint";
import { attachPermanentProp, loadPermTexture } from "./assets";
import { FernMood, FernSetKind, FernShotSpec } from "./types";

export type AnchorSlotName = "Primary" | "Doorway" | "Desk" | "Confrontation";

export const SET_ANCHOR_SLOTS: Record<FernSetKind, Record<AnchorSlotName, { pos: [number, number, number]; facingDeg: number }>> = {
  subway_corridor: {
    Primary: { pos: [0.0, 0, -4.6], facingDeg: 0 },
    Doorway: { pos: [1.85, 0, -5.8], facingDeg: -80 },
    Desk: { pos: [-1.1, 0, -3.9], facingDeg: 25 },
    Confrontation: { pos: [0.85, 0, -5.3], facingDeg: -140 },
  },
  isometric_cutaway: {
    Primary: { pos: [0.25, 0, -5.8], facingDeg: -20 },
    Doorway: { pos: [1.85, 0, -5.8], facingDeg: -90 },
    Desk: { pos: [-0.65, 0, -4.2], facingDeg: 20 },
    Confrontation: { pos: [1.0, 0, -6.5], facingDeg: -155 },
  },
  office_control: {
    Primary: { pos: [0.95, 0, -3.55], facingDeg: -22 },
    Doorway: { pos: [2.25, 0, -4.75], facingDeg: -65 },
    Desk: { pos: [-0.25, 0, -3.05], facingDeg: 180 },
    Confrontation: { pos: [-1.85, 0, -3.55], facingDeg: 62 },
  },
  alley_street: {
    Primary: { pos: [-0.8, 0, -5.0], facingDeg: 15 },
    Doorway: { pos: [-2.1, 0, -8.3], facingDeg: 85 },
    Desk: { pos: [1.6, 0, -6.2], facingDeg: -45 },
    Confrontation: { pos: [0.4, 0, -5.8], facingDeg: -120 },
  },
  interrogation_dossier: {
    Primary: { pos: [-0.35, 0, -1.1], facingDeg: 180 },
    Doorway: { pos: [1.85, 0, -3.2], facingDeg: -120 },
    Desk: { pos: [0.35, 0, -3.0], facingDeg: 0 },
    Confrontation: { pos: [1.05, 0, -2.0], facingDeg: -90 },
  },
  city_block_map: {
    Primary: { pos: [0.0, 0, -5.8], facingDeg: 0 },
    Doorway: { pos: [-1.2, 0, -4.2], facingDeg: 45 },
    Desk: { pos: [1.2, 0, -5.8], facingDeg: -90 },
    Confrontation: { pos: [0.0, 0, -7.2], facingDeg: 180 },
  },
  apartment_night: {
    Primary: { pos: [-0.2, 0, -3.8], facingDeg: 15 },
    Doorway: { pos: [2.1, 0, -5.2], facingDeg: -75 },
    Desk: { pos: [-1.1, 0, -4.1], facingDeg: 180 },
    Confrontation: { pos: [0.95, 0, -4.5], facingDeg: -115 },
  },
  car_interior_rain: {
    Primary: { pos: [-0.36, -0.35, -3.2], facingDeg: 10 },
    Doorway: { pos: [0.36, -0.35, -3.2], facingDeg: -10 },
    Desk: { pos: [-0.36, -0.35, -3.2], facingDeg: 0 },
    Confrontation: { pos: [0.36, -0.35, -3.2], facingDeg: -25 },
  },
  evidence_room: {
    Primary: { pos: [-0.35, 0, -3.5], facingDeg: 15 },
    Doorway: { pos: [2.0, 0, -4.9], facingDeg: -85 },
    Desk: { pos: [0.1, 0, -3.2], facingDeg: 180 },
    Confrontation: { pos: [0.95, 0, -3.9], facingDeg: -120 },
  },
  rooftop_night: {
    Primary: { pos: [0.0, 0, -4.6], facingDeg: 0 },
    Doorway: { pos: [-1.9, 0, -6.2], facingDeg: 55 },
    Desk: { pos: [1.2, 0, -4.8], facingDeg: -45 },
    Confrontation: { pos: [0.8, 0, -5.3], facingDeg: -135 },
  },
  parking_garage: {
    Primary: { pos: [-1.12, 0, -4.45], facingDeg: 62 },
    Doorway: { pos: [-2.1, 0, -6.8], facingDeg: 55 },
    Desk: { pos: [0.45, 0, -3.9], facingDeg: -15 },
    Confrontation: { pos: [1.25, 0, -5.1], facingDeg: -120 },
  },
};

export const resolveAnchorSlot = (setKind: FernSetKind, slot?: AnchorSlotName) => {
  const table = SET_ANCHOR_SLOTS[setKind] ?? SET_ANCHOR_SLOTS.subway_corridor;
  return table[slot ?? "Primary"] ?? table.Primary;
};

export const makeLightBeamMat = (hex: string, opacity: number) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(hex) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        float fresnel = pow(abs(dot(normalize(vNormalV), normalize(vViewPos))), 1.7);
        float vertical = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.28, vUv.y);
        float a = fresnel * vertical * uOpacity;
        gl_FragColor = vec4(uColor * (0.88 + 0.32 * vUv.y), a);
      }
    `,
  });

export type BuiltSetHandle = {
  root: THREE.Group;
  fogColor: string | null;
  fogDensity: number;
  bgColor: string;
  update: (relFrame: number, totalFrames: number) => void;
};

const addDustMotes = (parent: THREE.Object3D, bounds: [number, number, number], center: [number, number, number], count = 42, color = "#e0f2fe") => {
  const geo = new THREE.BufferGeometry();
  const r = rng(404 + count);
  const base = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    base[i * 3] = center[0] + (r() - 0.5) * bounds[0];
    base[i * 3 + 1] = center[1] + r() * bounds[1];
    base[i * 3 + 2] = center[2] + (r() - 0.5) * bounds[2];
  }
  geo.setAttribute("position", new THREE.BufferAttribute(base.slice(), 3));
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({ color, size: 0.028, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending })
  );
  parent.add(pts);
  return (relFrame: number) => {
    const posAttr = pts.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      posAttr.setY(i, center[1] + ((base[i * 3 + 1] - center[1] + relFrame * 0.008) % bounds[1]));
      posAttr.setX(i, base[i * 3] + Math.sin(relFrame * 0.03 + i) * 0.06);
    }
    posAttr.needsUpdate = true;
  };
};

const moodPalette = (mood: FernMood) => {
  if (mood === "crimson_alert") return { bg: "#090408", fog: "#0a0408", key: "#fca5a5", accent: "#ef4444", rim: "#f87171" };
  if (mood === "amber_street") return { bg: "#08070a", fog: "#0b090d", key: "#fde68a", accent: "#f59e0b", rim: "#93c5fd" };
  if (mood === "noir_void") return { bg: "#05070c", fog: "#05070c", key: "#e2e8f0", accent: "#38bdf8", rim: "#64748b" };
  return { bg: "#070b12", fog: "#070b12", key: "#dbeafe", accent: "#38bdf8", rim: "#93c5fd" };
};

export const buildFernSet = (shot: FernShotSpec, onAssetReady?: () => void): BuiltSetHandle => {
  const root = new THREE.Group();
  const pal = moodPalette(shot.mood);
  const anims: Array<(relFrame: number, totalFrames: number) => void> = [];

  const slateMat = new THREE.MeshStandardMaterial({
    map: loadPermTexture("slate_tile_alb.png", 4, 12, true),
    roughnessMap: loadPermTexture("slate_tile_rgh.png", 4, 12, false),
    roughness: 0.4,
    metalness: 0.16,
  });
  const concMat = new THREE.MeshStandardMaterial({
    map: loadPermTexture("concrete_dark_alb.png", 6, 2, true),
    roughnessMap: loadPermTexture("concrete_dark_rgh.png", 6, 2, false),
    roughness: 0.8,
    metalness: 0.08,
  });
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: loadPermTexture("asphalt_wet_alb.png", 6, 10, true),
    roughnessMap: loadPermTexture("asphalt_wet_rgh.png", 6, 10, false),
    roughness: 0.34,
    metalness: 0.2,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: loadPermTexture("wood_dark_alb.png", 4, 4, true),
    roughnessMap: loadPermTexture("wood_dark_rgh.png", 4, 4, false),
    roughness: 0.56,
    metalness: 0.06,
  });

  const pillarMat = new THREE.MeshStandardMaterial({ color: "#1c2330", roughness: 0.72, metalness: 0.18 });
  const slabMat = new THREE.MeshStandardMaterial({ color: "#121721", roughness: 0.86, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: "#0b0f17", roughness: 0.74, metalness: 0.22 });
  const redEmissive = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff2442").multiplyScalar(1.32), toneMapped: false });
  const cyanEmissive = new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.accent).multiplyScalar(1.26), toneMapped: false });

  if (shot.set === "subway_corridor") {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.38, 22), slateMat);
    floor.position.set(0, -0.19, -6);
    floor.receiveShadow = true;
    root.add(floor);

    const pit = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.28, 22), slabMat);
    pit.position.set(-4.2, -0.78, -6);
    root.add(pit);
    for (const rx of [-4.7, -3.55]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 22), pillarMat);
      rail.position.set(rx, -0.58, -6);
      root.add(rail);
    }

    const edgeStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.02, 22),
      new THREE.MeshStandardMaterial({ color: "#eab308", roughness: 0.42, emissive: "#422006" })
    );
    edgeStrip.position.set(-2.55, 0.01, -6);
    root.add(edgeStrip);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 22), concMat);
    rightWall.position.set(2.8, 1.9, -6);
    rightWall.receiveShadow = true;
    root.add(rightWall);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.8, 0.4), concMat);
    backWall.position.set(-1.3, 1.9, -17.0);
    root.add(backWall);

    // Door & red beacon (respect persistent locationStates.doorOpen!)
    const doorModel = shot.locationStates?.doorOpen ? "doorwayOpen.glb" : "doorway.glb";
    attachPermanentProp(root, doorModel, { pos: [2.56, 0, -5.8], rotY: -Math.PI / 2, scale: 1.5, tint: "#64748b", onReady: onAssetReady });
    if (shot.locationStates?.cautionTape) {
      const tape = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 0.08, 0.03),
        new THREE.MeshBasicMaterial({ color: "#facc15" })
      );
      tape.position.set(0, 1.05, -5.2);
      tape.rotation.z = 0.06;
      root.add(tape);
    }
    const doorExit = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.48), redEmissive);
    doorExit.position.set(2.55, 2.75, -5.8);
    root.add(doorExit);

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.25, 22), slabMat);
    ceiling.position.set(0.0, 3.9, -6);
    root.add(ceiling);

    const coldLamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.key).multiplyScalar(1.24), toneMapped: false });
    for (let z = -5.6; z >= -16.5; z -= 3.8) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 0.28), pillarMat);
      beam.position.set(0, 3.68, z);
      const tube = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.055, 0.09), coldLamp);
      tube.position.set(0, 3.55, z);
      root.add(beam, tube);
    }

    for (const pz of [0.2, -3.1, -9.2, -13.6]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.7, 0.4), pillarMat);
      col.position.set(-1.95, 1.85, pz);
      col.castShadow = true;
      col.receiveShadow = true;
      root.add(col);
    }

    const camRig = new THREE.Group();
    camRig.position.set(2.15, 3.05, -2.2);
    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.42), pillarMat);
    const camLed = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), redEmissive);
    camLed.position.set(-0.08, 0.05, 0.22);
    camRig.add(camBody, camLed);
    root.add(camRig);

    const beamCone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.7, 36, 1, true), makeLightBeamMat(pal.key, 0.09));
    beamCone.position.set(0.0, 1.85, -4.6);
    root.add(beamCone);

    const spot = new THREE.SpotLight(pal.key, 21, 14, Math.PI * 0.28, 0.7, 1.35);
    spot.position.set(0, 3.65, -4.6);
    spot.target.position.set(0, 0, -4.6);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.bias = -0.0012;
    spot.shadow.normalBias = 0.028;

    const redBeacon = new THREE.PointLight("#ff2442", 3.6, 7.5, 1.7);
    redBeacon.position.set(2.25, 2.55, -5.8);

    const rimDir = new THREE.DirectionalLight(pal.rim, 1.45);
    rimDir.position.set(-5.5, 6.5, 4.5);
    rimDir.castShadow = true;

    root.add(new THREE.HemisphereLight("#6488b4", "#0d1320", 0.38), spot, spot.target, redBeacon, rimDir);
    const updateDust = addDustMotes(root, [2.8, 2.9, 3.2], [0, 0.25, -4.6], 42, pal.key);
    anims.push((rf) => {
      camRig.rotation.y = -0.35 + Math.sin(rf * 0.03) * 0.22;
      redBeacon.intensity = 4.2 + 2.6 * Math.abs(Math.sin(rf * 0.14));
      updateDust(rf);
    });

    return { root, fogColor: pal.fog, fogDensity: 0.042, bgColor: pal.bg, update: (rf, tf) => anims.forEach((f) => f(rf, tf)) };
  }

  if (shot.set === "isometric_cutaway") {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.38, 22), slateMat);
    floor.position.set(0, -0.19, -6);
    floor.receiveShadow = true;
    root.add(floor);

    const pit = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.28, 22), slabMat);
    pit.position.set(-4.2, -0.78, -6);
    root.add(pit);

    const edgeStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.02, 22),
      new THREE.MeshStandardMaterial({ color: "#eab308", roughness: 0.42 })
    );
    edgeStrip.position.set(-2.55, 0.01, -6);
    root.add(edgeStrip);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.4, 22), concMat);
    rightWall.position.set(2.8, 1.7, -6);
    rightWall.receiveShadow = true;
    root.add(rightWall);

    for (const pz of [0.2, -3.1, -9.2, -13.6]) {
      const stub = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.48, 0.4), pillarMat);
      stub.position.set(-1.95, 0.24, pz);
      root.add(stub);
    }

    const doorExit = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.48), redEmissive);
    doorExit.position.set(2.55, 2.65, -5.8);
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.38, 1.18), new THREE.MeshStandardMaterial({ color: "#3b4454", metalness: 0.55 }));
    doorPanel.position.set(2.58, 1.2, -5.8);
    root.add(doorExit, doorPanel);

    const cam3Cone = new THREE.Mesh(new THREE.ConeGeometry(1.75, 4.4, 24, 1, true), makeLightBeamMat(pal.accent, 0.17));
    cam3Cone.position.set(-0.2, 1.15, -9.4);
    cam3Cone.rotation.x = Math.PI * 0.42;
    const cam4Cone = new THREE.Mesh(new THREE.ConeGeometry(1.65, 4.0, 24, 1, true), makeLightBeamMat(pal.accent, 0.17));
    cam4Cone.position.set(0.4, 1.15, -2.5);
    cam4Cone.rotation.x = -Math.PI * 0.42;

    const deadZone = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.04, 2.6),
      new THREE.MeshBasicMaterial({ color: "#ef4444", transparent: true, opacity: 0.36 })
    );
    deadZone.position.set(0.65, 0.03, -5.8);
    const deadRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.04, 42), redEmissive);
    deadRing.rotation.x = -Math.PI / 2;
    deadRing.position.set(0.25, 0.05, -5.8);

    const pathTrace = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 4.4), cyanEmissive);
    pathTrace.position.set(0.15, 0.03, -8.2);

    const gridTex = loadPermTexture("blueprint_grid_alb.png", 10, 10, true);
    const gridFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(32, 32),
      new THREE.MeshBasicMaterial({ map: gridTex })
    );
    gridFloor.rotation.x = -Math.PI / 2;
    gridFloor.position.set(0, -1.06, -6);

    const redBeacon = new THREE.PointLight("#ff2442", 4.5, 9.0, 1.7);
    redBeacon.position.set(2.25, 2.55, -5.8);
    const keyDir = new THREE.DirectionalLight(pal.rim, 1.55);
    keyDir.position.set(-6, 7, 4);
    keyDir.castShadow = true;

    root.add(new THREE.HemisphereLight("#6488b4", "#0d1320", 0.36), keyDir, redBeacon);
    anims.push((rf) => {
      const sRing = 0.92 + 0.14 * Math.sin(rf * 0.18);
      deadRing.scale.set(sRing, sRing, 1);
    });
    return { root, fogColor: null, fogDensity: 0, bgColor: "#05070c", update: (rf, tf) => anims.forEach((f) => f(rf, tf)) };
  }

  if (shot.set === "office_control") {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.25, 10), woodMat);
    floor.position.set(0, -0.125, -2);
    floor.receiveShadow = true;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.4, 0.3), concMat);
    backWall.position.set(0, 2.2, -6.5);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.4, 10), concMat);
    leftWall.position.set(-4.8, 2.2, -2);
    const baseboardBack = new THREE.Mesh(new THREE.BoxGeometry(10, 0.14, 0.08), trimMat);
    baseboardBack.position.set(0, 0.07, -6.32);
    const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 8.5, 8), trimMat);
    conduit.rotation.z = Math.PI / 2;
    conduit.position.set(0, 3.25, -6.32);
    root.add(floor, backWall, leftWall, baseboardBack, conduit);

    // Lit Venetian blind window
    const winBg = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 2.1, 0.08),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.accent).multiplyScalar(1.08), toneMapped: false })
    );
    winBg.position.set(2.3, 2.1, -6.32);
    root.add(winBg);
    for (let i = 0; i < 8; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.07, 0.14), slabMat);
      slat.position.set(2.3, 1.2 + i * 0.24, -6.26);
      root.add(slat);
    }

    // Permanent Kenney & KayKit 3D Office Props (dressed lived-in control hub)
    attachPermanentProp(root, "rug_rectangle_stripes_A.gltf", { pos: [-0.3, 0.01, -3.7], scale: 2.3, onReady: onAssetReady });
    attachPermanentProp(root, "desk.glb", { pos: [-1.1, 0, -4.4], scale: 2.2, tint: "#64748b", onReady: onAssetReady });
    attachPermanentProp(root, "chairDesk.glb", { pos: [-0.25, 0, -2.92], rotY: Math.PI, scale: 1.65, tint: "#475569", onReady: onAssetReady });
    attachPermanentProp(root, "computerScreen.glb", { pos: [-0.45, 0.85, -4.6], scale: 1.9, onReady: onAssetReady });
    attachPermanentProp(root, "laptop.glb", { pos: [0.45, 0.85, -4.4], rotY: -0.35, scale: 1.8, onReady: onAssetReady });
    attachPermanentProp(root, "lampRoundTable.glb", { pos: [-1.25, 0.85, -4.65], scale: 1.8, onReady: onAssetReady });
    attachPermanentProp(root, "cardboardBoxClosed.glb", { pos: [-3.4, 0, -5.2], scale: 1.9, onReady: onAssetReady });
    attachPermanentProp(root, "bookcaseOpen.glb", { pos: [-3.9, 0, -5.6], rotY: 0.15, scale: 1.75, onReady: onAssetReady });
    attachPermanentProp(root, "cabinet_medium_decorated.gltf", { pos: [3.2, 0, -5.9], rotY: -0.1, scale: 1.35, onReady: onAssetReady });
    attachPermanentProp(root, "pottedPlant.glb", { pos: [-3.95, 0, -3.5], scale: 1.8, onReady: onAssetReady });
    attachPermanentProp(root, "lamp_standing.gltf", { pos: [2.7, 0, -5.4], scale: 1.25, onReady: onAssetReady });
    attachPermanentProp(root, "pictureframe_large_A.gltf", { pos: [-4.62, 2.0, -4.2], rotY: Math.PI / 2, scale: 1.4, onReady: onAssetReady });

    // Raised glowing wall monitor screen (y=2.65) so standing foreground actors never block its text!
    const sd = shot.screenData ?? { title: "CASE FILE", value: "02:14:11", sub: "SIGNAL LOST · B2", accent: pal.accent };
    const tex = screenPanelTex("fern_off_" + shot.id, sd.title, sd.value, sd.sub, sd.accent ?? pal.accent);
    const monFrame = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.38, 0.12), slabMat);
    monFrame.position.set(-1.35, 2.65, -6.28);
    const monFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.45, 1.22),
      new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    );
    monFace.position.set(-1.35, 2.65, -6.21);
    root.add(monFrame, monFace);

    const deskSpot = new THREE.SpotLight("#fef3c7", 19, 12, Math.PI * 0.36, 0.78, 1.35);
    deskSpot.position.set(-0.6, 3.8, -4.1);
    deskSpot.target.position.set(-0.2, 0.75, -4.4);
    deskSpot.castShadow = true;
    deskSpot.shadow.bias = -0.0012;
    deskSpot.shadow.normalBias = 0.028;
    const roomFill = new THREE.DirectionalLight(pal.rim, 1.15);
    roomFill.position.set(4.5, 5.5, 3.0);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(2.3, 3.9, 28, 1, true), makeLightBeamMat("#fde68a", 0.038));
    beam.position.set(-0.6, 2.05, -4.2);

    root.add(new THREE.HemisphereLight("#6085b5", "#0b1019", 0.42), deskSpot, deskSpot.target, roomFill, beam);
    return { root, fogColor: pal.fog, fogDensity: 0.035, bgColor: pal.bg, update: () => {} };
  }

  if (shot.set === "alley_street") {
    const road = new THREE.Mesh(new THREE.BoxGeometry(10, 0.25, 28), asphaltMat);
    road.position.set(0, -0.125, -8);
    road.receiveShadow = true;
    root.add(road);

    const bldgL = new THREE.Mesh(new THREE.BoxGeometry(4, 9, 28), concMat);
    bldgL.position.set(-5.2, 4.5, -8);
    const bldgR = new THREE.Mesh(new THREE.BoxGeometry(4, 9, 28), concMat);
    bldgR.position.set(5.2, 4.5, -8);
    root.add(bldgL, bldgR);

    // Sparse amber lit windows in dark alley facades
    const amberWin = new THREE.MeshBasicMaterial({ color: new THREE.Color("#fbbf24").multiplyScalar(1.22), toneMapped: false });
    for (const wz of [-3, -7, -12, -16]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.65), amberWin);
      w.position.set(-3.16, 3.4 + (wz % 2 === 0 ? 0.9 : 0), wz);
      root.add(w);
    }

    // Iron Streetlamp + Volumetric Amber Cone
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.6, 10), pillarMat);
    pole.position.set(-2.4, 2.3, -5.0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.08), pillarMat);
    arm.position.set(-1.9, 4.55, -5.0);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), amberWin);
    bulb.position.set(-1.4, 4.46, -5.0);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.0, 4.5, 32, 1, true), makeLightBeamMat("#fde68a", 0.095));
    cone.position.set(-1.4, 2.25, -5.0);
    root.add(pole, arm, bulb, cone);

    attachPermanentProp(root, "trashcan.glb", { pos: [2.4, 0, -6.2], scale: 1.9, onReady: onAssetReady });
    attachPermanentProp(root, "bench.glb", { pos: [-2.3, 0, -8.5], rotY: Math.PI / 2, scale: 1.7, onReady: onAssetReady });
    attachPermanentProp(root, "stairs.glb", { pos: [2.6, 0, -10.5], rotY: -Math.PI / 2, scale: 1.5, onReady: onAssetReady });

    const streetSpot = new THREE.SpotLight("#fde68a", 22, 15, Math.PI * 0.3, 0.72, 1.35);
    streetSpot.position.set(-1.4, 4.4, -5.0);
    streetSpot.target.position.set(-1.4, 0, -5.0);
    streetSpot.castShadow = true;
    streetSpot.shadow.bias = -0.0012;
    streetSpot.shadow.normalBias = 0.028;

    const coldRim = new THREE.DirectionalLight("#60a5fa", 1.25);
    coldRim.position.set(5, 6, 4);
    root.add(new THREE.HemisphereLight("#4b617d", "#090d14", 0.36), streetSpot, streetSpot.target, coldRim);

    const updateRain = addDustMotes(root, [6.5, 4.8, 9.0], [0, 0.2, -5.5], 60, "#cbd5e1");
    anims.push((rf) => updateRain(rf * 2.2));
    return { root, fogColor: pal.fog, fogDensity: 0.058, bgColor: pal.bg, update: (rf, tf) => anims.forEach((f) => f(rf, tf)) };
  }

  if (shot.set === "interrogation_dossier") {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.25, 10), slateMat);
    floor.position.set(0, -0.125, -2);
    floor.receiveShadow = true;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.2, 0.3), concMat);
    backWall.position.set(0, 2.1, -5.8);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.2, 10), concMat);
    leftWall.position.set(-4.6, 2.1, -2);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.2, 10), concMat);
    rightWall.position.set(4.6, 2.1, -2);
    const baseBack = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, 0.08), trimMat);
    baseBack.position.set(0, 0.07, -5.62);
    const twoWayMirror = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 1.5),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.accent).multiplyScalar(0.28), toneMapped: false })
    );
    twoWayMirror.position.set(0, 2.15, -5.62);
    const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.55, 1.65, 0.06), trimMat);
    mirrorFrame.position.set(0, 2.15, -5.64);
    root.add(floor, backWall, leftWall, rightWall, baseBack, mirrorFrame, twoWayMirror);

    // Dressed interrogation chamber with shelving, standing lamp, book stacks & cable drop
    attachPermanentProp(root, "table.glb", { pos: [-0.85, 0, -2.5], scale: 2.0, tint: "#475569", onReady: onAssetReady });
    attachPermanentProp(root, "chair.glb", { pos: [-0.35, 0, -1.0], rotY: Math.PI, scale: 1.9, onReady: onAssetReady });
    attachPermanentProp(root, "chair.glb", { pos: [0.35, 0, -3.1], scale: 1.9, onReady: onAssetReady });
    attachPermanentProp(root, "books.glb", { pos: [-0.2, 0.78, -2.0], scale: 1.6, onReady: onAssetReady });
    attachPermanentProp(root, "book_set.gltf", { pos: [-0.75, 0.78, -2.2], scale: 1.4, onReady: onAssetReady });
    attachPermanentProp(root, "cardboardBoxClosed.glb", { pos: [2.2, 0, -3.4], scale: 1.8, onReady: onAssetReady });
    attachPermanentProp(root, "cabinet_small_decorated.gltf", { pos: [-2.6, 0, -4.9], rotY: 0.25, scale: 1.35, onReady: onAssetReady });
    attachPermanentProp(root, "lamp_standing.gltf", { pos: [2.9, 0, -4.9], scale: 1.35, onReady: onAssetReady });
    attachPermanentProp(root, "rug_oval_A.gltf", { pos: [0, 0.01, -2.1], scale: 2.1, onReady: onAssetReady });

    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.0, 8), pillarMat);
    cord.position.set(0, 3.6, -2.0);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.24, 16, 1, true), pillarMat);
    shade.position.set(0, 2.65, -2.0);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.7, 32, 1, true), makeLightBeamMat("#f8fafc", 0.095));
    beam.position.set(0, 1.35, -2.0);
    root.add(cord, shade, beam);

    const topSpot = new THREE.SpotLight("#f8fafc", 23, 12, Math.PI * 0.34, 0.74, 1.25);
    topSpot.position.set(0, 2.55, -2.0);
    topSpot.target.position.set(0, 0.75, -2.0);
    topSpot.castShadow = true;
    topSpot.shadow.bias = -0.0012;
    topSpot.shadow.normalBias = 0.028;
    const roomRim = new THREE.DirectionalLight(pal.rim, 1.15);
    roomRim.position.set(-4.5, 5.2, 3.5);
    root.add(new THREE.HemisphereLight("#607d9e", "#0b1019", 0.40), topSpot, topSpot.target, roomRim);

    const updateDust = addDustMotes(root, [2.6, 2.3, 2.6], [0, 0.3, -2.0], 35, "#f8fafc");
    anims.push(updateDust);
    return { root, fogColor: "#070b12", fogDensity: 0.038, bgColor: "#070b12", update: (rf, tf) => anims.forEach((f) => f(rf, tf)) };
  }

  if (shot.set === "apartment_night") {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(9, 0.25, 9), woodMat);
    floor.position.set(0, -0.125, -4);
    floor.receiveShadow = true;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(9, 4.0, 0.3), concMat);
    backWall.position.set(0, 2.0, -7.0);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.0, 9), concMat);
    leftWall.position.set(-4.3, 2.0, -4);
    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(9, 0.14, 0.08), trimMat);
    baseboard.position.set(0, 0.07, -6.82);
    root.add(floor, backWall, leftWall, baseboard);

    // Moonlit blind window glow (clamped so it doesn't bloom out)
    const moonWin = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 2.0, 0.08),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.accent).multiplyScalar(1.06), toneMapped: false })
    );
    moonWin.position.set(-2.0, 2.0, -6.82);
    root.add(moonWin);
    for (let i = 0; i < 9; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.06, 0.12), slabMat);
      slat.position.set(-2.0, 1.1 + i * 0.22, -6.76);
      root.add(slat);
    }

    attachPermanentProp(root, "rug_oval_A.gltf", { pos: [-0.2, 0.01, -4.4], scale: 1.45, onReady: onAssetReady });
    attachPermanentProp(root, "bedSingle.glb", { pos: [2.2, 0, -5.8], rotY: -Math.PI / 2, scale: 1.85, onReady: onAssetReady });
    attachPermanentProp(root, "desk.glb", { pos: [-1.4, 0, -4.8], scale: 1.9, tint: "#64748b", onReady: onAssetReady });
    attachPermanentProp(root, "laptop.glb", { pos: [-1.1, 0.8, -4.8], rotY: 0.35, scale: 1.65, onReady: onAssetReady });
    attachPermanentProp(root, "lampRoundTable.glb", { pos: [-1.8, 0.8, -5.0], scale: 1.65, onReady: onAssetReady });
    attachPermanentProp(root, "doorway.glb", { pos: [2.4, 0, -4.5], rotY: -Math.PI / 2, scale: 1.5, onReady: onAssetReady });
    attachPermanentProp(root, "armchair_pillows.gltf", { pos: [0.95, 0, -5.85], rotY: -0.45, scale: 0.78, onReady: onAssetReady });
    attachPermanentProp(root, "shelf_B_small_decorated.gltf", { pos: [-3.9, 0, -5.2], rotY: Math.PI / 2, scale: 0.92, onReady: onAssetReady });
    attachPermanentProp(root, "pottedPlant.glb", { pos: [-3.6, 0, -3.3], scale: 1.5, onReady: onAssetReady });
    attachPermanentProp(root, "pictureframe_medium.gltf", { pos: [0.6, 2.05, -6.82], scale: 0.92, onReady: onAssetReady });

    const lampSpot = new THREE.SpotLight("#fde68a", 18, 11, Math.PI * 0.42, 0.74, 1.35);
    lampSpot.position.set(-1.6, 2.8, -4.6);
    lampSpot.target.position.set(-0.6, 0.2, -4.2);
    lampSpot.castShadow = true;
    const moonRim = new THREE.DirectionalLight(pal.rim, 1.25);
    moonRim.position.set(-3, 5, -2);
    root.add(new THREE.HemisphereLight("#4b617d", "#07090f", 0.36), lampSpot, lampSpot.target, moonRim);

    const updateDust = addDustMotes(root, [3.2, 2.6, 3.2], [0, 0.3, -4.5], 28, "#fde68a");
    anims.push(updateDust);
    return { root, fogColor: pal.fog, fogDensity: 0.04, bgColor: pal.bg, update: (rf, tf) => anims.forEach((f) => f(rf, tf)) };
  }

  if (shot.set === "car_interior_rain") {
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, 4.2), slabMat);
    cabin.position.set(0, -0.45, -3.6);
    const dash = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 0.9), pillarMat);
    dash.position.set(0, 0.15, -4.85);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 3.6), slabMat);
    roof.position.set(0, 1.48, -3.5);
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.16), pillarMat);
    pillarL.position.set(-0.98, 0.85, -4.55);
    pillarL.rotation.x = 0.42;
    const pillarR = pillarL.clone();
    pillarR.position.x = 0.98;
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 10, 20), pillarMat);
    wheel.position.set(-0.36, 0.56, -4.35);
    wheel.rotation.x = -0.35;
    const speedo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.55, 0.24),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.accent).multiplyScalar(1.25), toneMapped: false })
    );
    speedo.position.set(0, 0.44, -4.38);
    root.add(cabin, dash, roof, pillarL, pillarR, wheel, speedo);

    // Passing blurred amber streetlights outside wet windshield
    const passLights: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 12),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 2 === 0 ? "#fbbf24" : "#ef4444").multiplyScalar(1.3), toneMapped: false })
      );
      orb.position.set((i % 2 === 0 ? -2.2 : 2.2), 1.4, -7 - i * 4);
      root.add(orb);
      passLights.push(orb);
    }

    const dashLight = new THREE.PointLight(pal.accent, 4.2, 5.0, 1.4);
    dashLight.position.set(0, 0.65, -4.1);
    const rim = new THREE.DirectionalLight(pal.rim, 1.25);
    rim.position.set(3, 4, -6);
    root.add(new THREE.HemisphereLight("#3b5578", "#05070c", 0.34), dashLight, rim);

    const updateRain = addDustMotes(root, [5.0, 3.0, 5.0], [0, 0.3, -6.5], 65, "#93c5fd");
    anims.push((rf) => {
      updateRain(rf * 2.5);
      passLights.forEach((orb, idx) => {
        orb.position.z = -5 - ((rf * 0.22 + idx * 4.5) % 18);
      });
    });
    return { root, fogColor: pal.fog, fogDensity: 0.06, bgColor: pal.bg, update: (rf, tf) => anims.forEach((f) => f(rf, tf)) };
  }

  if (shot.set === "evidence_room") {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.25, 10), slateMat);
    floor.position.set(0, -0.125, -3.5);
    floor.receiveShadow = true;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.2, 0.3), concMat);
    wall.position.set(0, 2.1, -6.2);
    const baseWall = new THREE.Mesh(new THREE.BoxGeometry(10, 0.14, 0.08), trimMat);
    baseWall.position.set(0, 0.07, -6.02);
    const corkFrame = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.3, 0.14), pillarMat);
    corkFrame.position.set(-0.2, 2.0, -5.98);
    const corkFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 2.1),
      new THREE.MeshStandardMaterial({ color: "#4a3728", roughness: 0.92 })
    );
    corkFace.position.set(-0.2, 2.0, -5.9);
    root.add(floor, wall, baseWall, corkFrame, corkFace);

    // Pinned paper clue notes + red yarn threads on cork wall
    const noteMat = new THREE.MeshStandardMaterial({ color: "#d6d0c4", roughness: 0.88 });
    for (const [nx, ny] of [[-1.5, 2.4], [-0.4, 1.8], [0.9, 2.5], [1.4, 1.6]] as Array<[number, number]>) {
      const note = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.64, 0.02), noteMat);
      note.position.set(nx, ny, -5.88);
      note.rotation.z = nx * 0.08;
      root.add(note);
    }

    attachPermanentProp(root, "rug_rectangle_stripes_A.gltf", { pos: [-0.2, 0.01, -4.0], scale: 2.2, onReady: onAssetReady });
    attachPermanentProp(root, "table.glb", { pos: [-0.8, 0, -4.1], scale: 2.0, tint: "#64748b", onReady: onAssetReady });
    attachPermanentProp(root, "books.glb", { pos: [-0.4, 0.78, -3.8], scale: 1.7, onReady: onAssetReady });
    attachPermanentProp(root, "cardboardBoxOpen.glb", { pos: [1.5, 0, -4.4], scale: 1.8, onReady: onAssetReady });
    attachPermanentProp(root, "lampRoundTable.glb", { pos: [-1.1, 0.78, -4.1], scale: 1.7, onReady: onAssetReady });
    attachPermanentProp(root, "shelf_B_large_decorated.gltf", { pos: [-3.4, 0, -5.5], rotY: 0.2, scale: 1.35, onReady: onAssetReady });
    attachPermanentProp(root, "cabinet_small_decorated.gltf", { pos: [2.8, 0, -5.4], rotY: -0.25, scale: 1.35, onReady: onAssetReady });
    attachPermanentProp(root, "lamp_standing.gltf", { pos: [2.6, 0, -3.8], scale: 1.25, onReady: onAssetReady });

    const deskSpot = new THREE.SpotLight("#fbbf24", 20, 12, Math.PI * 0.36, 0.74, 1.35);
    deskSpot.position.set(-0.2, 3.6, -4.0);
    deskSpot.target.position.set(-0.2, 1.2, -5.2);
    deskSpot.castShadow = true;
    root.add(new THREE.HemisphereLight("#475569", "#07090f", 0.38), deskSpot, deskSpot.target);
    return { root, fogColor: pal.fog, fogDensity: 0.045, bgColor: pal.bg, update: () => {} };
  }

  if (shot.set === "rooftop_night") {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(11, 0.4, 11), concMat);
    deck.position.set(0, -0.2, -5.5);
    deck.receiveShadow = true;
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(11, 0.85, 0.35), pillarMat);
    parapet.position.set(0, 0.425, -9.8);
    root.add(deck, parapet);

    const rSky = rng(303);
    const winLit = new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.accent).multiplyScalar(1.18), toneMapped: false });
    for (let sx = -9; sx <= 9; sx += 2.6) {
      const h = 4 + rSky() * 8;
      const twr = new THREE.Mesh(new THREE.BoxGeometry(1.9, h, 2.2), slabMat);
      twr.position.set(sx, h / 2 - 4.0, -14.5 - rSky() * 6);
      root.add(twr);
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.06), winLit);
      band.position.set(sx, h - 4.8, twr.position.z + 1.12);
      root.add(band);
    }

    attachPermanentProp(root, "cardboardBoxClosed.glb", { pos: [-2.1, 0, -6.2], scale: 1.9, onReady: onAssetReady });
    const fanBase = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 1.2), pillarMat);
    fanBase.position.set(2.3, 0.45, -7.2);
    root.add(fanBase);

    const roofRim = new THREE.DirectionalLight(pal.rim, 1.65);
    roofRim.position.set(-4, 6, -9);
    roofRim.castShadow = true;
    const redBeacon = new THREE.PointLight("#ff2442", 4.0, 9.0, 1.7);
    redBeacon.position.set(2.3, 1.4, -7.2);
    root.add(new THREE.HemisphereLight("#4b617d", "#07090f", 0.36), roofRim, redBeacon);
    const updateMist = addDustMotes(root, [6.5, 3.6, 6.5], [0, 0.3, -5.5], 45, pal.key);
    anims.push((rf) => {
      updateMist(rf * 1.6);
      redBeacon.intensity = 3.2 + 1.8 * Math.abs(Math.sin(rf * 0.12));
    });
    return { root, fogColor: pal.fog, fogDensity: 0.048, bgColor: pal.bg, update: (rf, tf) => anims.forEach((f) => f(rf, tf)) };
  }

  if (shot.set === "parking_garage") {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 24), asphaltMat);
    floor.position.set(0, -0.15, -6);
    floor.receiveShadow = true;
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(14, 0.28, 24), slabMat);
    ceiling.position.set(0, 3.55, -6);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(14, 3.7, 0.35), concMat);
    backWall.position.set(0, 1.85, -14.5);
    root.add(floor, ceiling, backWall);

    // Parking bay striping & concrete wheel stops
    const stripeMat = new THREE.MeshStandardMaterial({ color: "#ca8a04", roughness: 0.65 });
    for (const sx of [-1.4, 2.2]) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.015, 6.2), stripeMat);
      line.position.set(sx, 0.01, -5.6);
      root.add(line);
    }
    const wheelStop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.22), pillarMat);
    wheelStop.position.set(0.4, 0.06, -8.3);
    root.add(wheelStop);

    // Concrete structural pillars with yellow/black hazard wraps
    const hazardMat = new THREE.MeshStandardMaterial({ color: "#eab308", roughness: 0.55 });
    for (const [px, pz] of [[-2.75, -3.2], [-2.75, -8.5], [2.75, -3.2], [2.75, -8.5]] as Array<[number, number]>) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.5, 0.55), pillarMat);
      col.position.set(px, 1.75, pz);
      col.castShadow = true;
      col.receiveShadow = true;
      const band1 = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.24, 0.57), hazardMat);
      band1.position.set(px, 0.65, pz);
      const band2 = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.18, 0.57), trimMat);
      band2.position.set(px, 0.86, pz);
      root.add(col, band1, band2);
    }

    // Overhead fluorescent cage tubes
    const cageLamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.key).multiplyScalar(1.22), toneMapped: false });
    for (const lz of [-3.4, -7.8, -11.5]) {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 0.26), trimMat);
      housing.position.set(0.2, 3.36, lz);
      const tube = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.05, 0.12), cageLamp);
      tube.position.set(0.2, 3.29, lz);
      root.add(housing, tube);
    }

    // Parked Sedan Silhouette + Open Trunk & Inspection Glow (centered at [0.45, 0, -5.8])
    const car = new THREE.Group();
    car.position.set(0.55, 0, -6.15);
    car.rotation.y = -0.18;
    const carPaint = new THREE.MeshStandardMaterial({ color: "#151a23", roughness: 0.32, metalness: 0.62 });
    const glassMat = new THREE.MeshStandardMaterial({ color: "#090d14", roughness: 0.12, metalness: 0.85 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.56, 4.15), carPaint);
    chassis.position.y = 0.52;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.48, 2.05), glassMat);
    cabin.position.set(0, 1.0, -0.15);
    cabin.castShadow = true;
    const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 18);
    for (const [wx, wz] of [[-0.86, -1.28], [0.86, -1.28], [-0.86, 1.28], [0.86, 1.28]] as Array<[number, number]>) {
      const w = new THREE.Mesh(wheelGeo, trimMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.3, wz);
      car.add(w);
    }
    const trunkLid = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, 0.92), carPaint);
    trunkLid.position.set(0, 1.02, 1.48);
    trunkLid.rotation.x = -0.95;
    const trunkGlow = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.08, 0.66),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.accent).multiplyScalar(1.26), toneMapped: false })
    );
    trunkGlow.position.set(0, 0.78, 1.56);
    for (const tx of [-0.68, 0.68]) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.08), redEmissive);
      tail.position.set(tx, 0.64, 2.08);
      car.add(tail);
    }
    car.add(chassis, cabin, trunkLid, trunkGlow);
    root.add(car);

    attachPermanentProp(root, "trashcan.glb", { pos: [-2.15, 0, -3.5], scale: 1.85, onReady: onAssetReady });
    attachPermanentProp(root, "cardboardBoxOpen.glb", { pos: [-1.85, 0, -5.2], scale: 1.7, onReady: onAssetReady });

    const garSpot = new THREE.SpotLight(pal.key, 21, 14, Math.PI * 0.34, 0.72, 1.35);
    garSpot.position.set(0.2, 3.25, -3.8);
    garSpot.target.position.set(0.2, 0.2, -4.8);
    garSpot.castShadow = true;
    garSpot.shadow.bias = -0.0012;
    garSpot.shadow.normalBias = 0.028;
    const trunkPt = new THREE.PointLight(pal.accent, 3.2, 4.5, 1.6);
    trunkPt.position.set(0.3, 1.05, -4.45);
    const tailRed = new THREE.PointLight("#ef4444", 2.0, 4.2, 1.7);
    tailRed.position.set(0.25, 0.72, -3.95);
    root.add(new THREE.HemisphereLight("#4a627f", "#07090f", 0.36), garSpot, garSpot.target, trunkPt, tailRed);

    const updateDust = addDustMotes(root, [5.5, 3.0, 5.5], [0, 0.25, -4.8], 40, pal.key);
    anims.push((rf) => {
      updateDust(rf);
      trunkPt.intensity = 2.6 + 0.9 * Math.sin(rf * 0.14);
    });
    return { root, fogColor: pal.fog, fogDensity: 0.048, bgColor: pal.bg, update: (rf, tf) => anims.forEach((f) => f(rf, tf)) };
  }

  // Default / "city_block_map": Extruded dark 3D architectural city terrain + glowing route spline
  const gridTex = loadPermTexture("blueprint_grid_alb.png", 12, 12, true);
  const basePlane = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), new THREE.MeshBasicMaterial({ map: gridTex }));
  basePlane.rotation.x = -Math.PI / 2;
  basePlane.position.set(0, -0.02, -4);
  root.add(basePlane);

  const rCity = rng(909);
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = -7; gz <= -1; gz++) {
      if (gx === 0 && (gz === -3 || gz === -5)) continue;
      const h = 0.8 + rCity() * 3.8;
      const w = 1.1 + rCity() * 0.45;
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), concMat);
      bldg.position.set(gx * 2.1, h / 2, gz * 2.1);
      bldg.castShadow = true;
      bldg.receiveShadow = true;
      root.add(bldg);
    }
  }
  const route = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 8.8), cyanEmissive);
  route.position.set(0, 0.04, -5.8);
  const pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.88, 36), redEmissive);
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.set(0, 0.06, -5.8);
  root.add(route, pulseRing);

  const mapDir = new THREE.DirectionalLight(pal.rim, 1.75);
  mapDir.position.set(-7, 9, 5);
  mapDir.castShadow = true;
  root.add(new THREE.HemisphereLight("#6488b4", "#090d14", 0.42), mapDir);
  anims.push((rf) => {
    const s = 0.88 + 0.18 * Math.sin(rf * 0.16);
    pulseRing.scale.set(s, s, 1);
  });

  return { root, fogColor: null, fogDensity: 0, bgColor: "#05070c", update: (rf, tf) => anims.forEach((f) => f(rf, tf)) };
};
