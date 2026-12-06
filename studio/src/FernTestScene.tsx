import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import manifestRaw from "./data/fern_test_manifest.json";
import { LensBlur } from "./core/lensblur";
import { ctex, rep, rng } from "./core/paint";

type WordItem = {
  text: string;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
  isHighlight?: boolean;
};

type PageItem = {
  pageIndex: number;
  startFrame: number;
  endFrame: number;
  words: WordItem[];
};

const manifest = manifestRaw as {
  fps: number;
  totalFrames: number;
  splitFrame: number;
  audioMixFile: string;
  words: WordItem[];
  captionPages: PageItem[];
};

const makeConcreteTextures = () => {
  const albedo = ctex("fern_conc_alb_v2", 512, 512, (g, r) => {
    g.fillStyle = "#2b3444";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.032)" : "rgba(0,0,0,0.07)";
      g.fillRect(r() * 512, r() * 512, 3 + r() * 9, 2 + r() * 6);
    }
    g.strokeStyle = "rgba(10,14,22,0.7)";
    g.lineWidth = 3;
    for (let p = 0; p < 512; p += 128) {
      g.beginPath();
      g.moveTo(p, 0);
      g.lineTo(p, 512);
      g.moveTo(0, p);
      g.lineTo(512, p);
      g.stroke();
    }
  });

  const rough = ctex("fern_conc_rgh_v2", 512, 512, (g, r) => {
    g.fillStyle = "#565656";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 190; i++) {
      g.fillStyle = r() > 0.42 ? "rgba(20,20,20,0.45)" : "rgba(130,130,130,0.28)";
      g.beginPath();
      g.ellipse(r() * 512, r() * 512, 20 + r() * 65, 12 + r() * 35, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
  });
  return { albedo, rough };
};

const makeLightBeamMat = (hex: string, opacity: number) =>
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
        float fresnel = pow(abs(dot(normalize(vNormalV), normalize(vViewPos))), 1.75);
        float vertical = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.28, vUv.y);
        float a = fresnel * vertical * uOpacity;
        gl_FragColor = vec4(uColor * (0.85 + 0.35 * vUv.y), a);
      }
    `,
  });

type MannequinRig = {
  root: THREE.Group;
  head: THREE.Group;
  lArm: THREE.Group;
  rArm: THREE.Group;
  lLeg: THREE.Group;
  rLeg: THREE.Group;
};

const buildFernMannequin = (): MannequinRig => {
  const root = new THREE.Group();
  const clay = new THREE.MeshStandardMaterial({ color: "#d5dde8", roughness: 0.62, metalness: 0.04 });
  const jacket = new THREE.MeshStandardMaterial({ color: "#222b3a", roughness: 0.72, metalness: 0.08 });
  const trousers = new THREE.MeshStandardMaterial({ color: "#131924", roughness: 0.78, metalness: 0.1 });

  // Sleek non-clipping sculpted torso + smooth shoulder joints (zero Z-fighting!)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.36, 12, 24), jacket);
  torso.scale.set(1.08, 1.0, 0.78);
  torso.position.y = 1.24;
  torso.castShadow = true;
  torso.receiveShadow = true;
  root.add(torso);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.16, 18), trousers);
  pelvis.position.y = 0.92;
  pelvis.castShadow = true;
  root.add(pelvis);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 12, 24), jacket);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.53;
  root.add(collar);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.12, 14), clay);
  neck.position.y = 1.61;
  root.add(neck);

  // Smooth matte sculpted head (Fern signature minimalist clay figure)
  const head = new THREE.Group();
  head.position.set(0, 1.75, 0);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.135, 24, 24), clay);
  cranium.scale.set(0.92, 1.12, 0.98);
  cranium.castShadow = true;
  head.add(cranium);
  root.add(head);

  const makeArm = (sx: number) => {
    const g = new THREE.Group();
    g.position.set(sx * 0.225, 1.47, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.41, 8, 14), jacket);
    arm.position.y = -0.23;
    arm.castShadow = true;
    g.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 12), clay);
    hand.position.y = -0.49;
    g.add(hand);
    root.add(g);
    return g;
  };
  const lArm = makeArm(-1);
  const rArm = makeArm(1);

  const makeLeg = (sx: number) => {
    const g = new THREE.Group();
    g.position.set(sx * 0.095, 0.88, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.72, 8, 14), trousers);
    leg.position.y = -0.4;
    leg.castShadow = true;
    g.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.065, 0.21), trousers);
    foot.position.set(0, -0.84, 0.04);
    foot.castShadow = true;
    g.add(foot);
    root.add(g);
    return g;
  };
  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);

  return { root, head, lArm, rArm, lLeg, rLeg };
};

const FernWorld: React.FC<{
  frame: number;
  splitFrame: number;
  pinRef: React.RefObject<HTMLDivElement | null>;
}> = ({ frame, splitFrame, pinRef }) => {
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const isCutaway = frame >= splitFrame;

  const world = useMemo(() => {
    const root = new THREE.Group();
    const { albedo, rough } = makeConcreteTextures();

    const floorMat = new THREE.MeshStandardMaterial({
      map: rep(albedo, 4, 12),
      roughnessMap: rep(rough, 4, 12),
      roughness: 0.36,
      metalness: 0.16,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      map: rep(albedo, 6, 2),
      roughness: 0.78,
      metalness: 0.08,
      color: "#333f52",
    });
    const pillarMat = new THREE.MeshStandardMaterial({ color: "#202836", roughness: 0.68, metalness: 0.2 });
    const slabMat = new THREE.MeshStandardMaterial({ color: "#141a25", roughness: 0.85, metalness: 0.08 });
    const pipeMat = new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.4, metalness: 0.72 });
    const yellowLine = new THREE.MeshStandardMaterial({ color: "#eab308", roughness: 0.42, emissive: "#422006" });
    const doorMat = new THREE.MeshStandardMaterial({ color: "#3b4454", roughness: 0.45, metalness: 0.6 });
    const coldLamp = new THREE.MeshBasicMaterial({ color: new THREE.Color("#dbeafe").multiplyScalar(1.65), toneMapped: false });
    const redEmissive = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff2442").multiplyScalar(2.4), toneMapped: false });
    const cyanEmissive = new THREE.MeshBasicMaterial({ color: new THREE.Color("#38bdf8").multiplyScalar(1.7), toneMapped: false });

    // Concrete Platform + Cutaway Edge Slab
    const floor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.38, 22), floorMat);
    floor.position.set(0, -0.19, -6);
    floor.receiveShadow = true;
    root.add(floor);

    // Cutaway subterranean track trench on left (-x side)
    const pit = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.28, 22), slabMat);
    pit.position.set(-4.2, -0.78, -6);
    root.add(pit);
    for (const rx of [-4.7, -3.55]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 22), pipeMat);
      rail.position.set(rx, -0.58, -6);
      root.add(rail);
    }

    // Yellow tactile edge strip
    const edgeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 22), yellowLine);
    edgeStrip.position.set(-2.55, 0.01, -6);
    root.add(edgeStrip);

    // Architectural Back-Right Wall + Steel Maintenance Door + Conduit Pipes (always open toward camera on -x!)
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 22), wallMat);
    rightWall.position.set(2.8, 1.9, -6);
    rightWall.receiveShadow = true;
    root.add(rightWall);

    // Steel conduit pipes running along the right concrete wall
    for (const py of [2.65, 2.84]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 22, 10), pipeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(2.58, py, -6);
      root.add(pipe);
    }

    // Locked Steel Maintenance Door right by the blind spot (z = -5.8)
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.52, 1.38), pillarMat);
    doorFrame.position.set(2.6, 1.26, -5.8);
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.38, 1.18), doorMat);
    doorPanel.position.set(2.58, 1.2, -5.8);
    const doorExitSign = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.48), redEmissive);
    doorExitSign.position.set(2.56, 2.66, -5.8);
    root.add(doorFrame, doorPanel, doorExitSign);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.8, 0.4), wallMat);
    backWall.position.set(-1.3, 1.9, -17.0);
    root.add(backWall);

    // Ceiling & fluorescent strips (starts at z = -3.8 so nothing crosses top HUD!)
    const ceilingGroup = new THREE.Group();
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.25, 22), slabMat);
    ceiling.position.set(0.0, 3.9, -6);
    ceilingGroup.add(ceiling);
    for (let z = -3.8; z >= -15; z -= 3.8) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 0.28), pillarMat);
      beam.position.set(0, 3.68, z);
      ceilingGroup.add(beam);

      const tube = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.055, 0.09), coldLamp);
      tube.position.set(0, 3.55, z);
      ceilingGroup.add(tube);
    }
    root.add(ceilingGroup);

    // Repeating Structural Pillars (full-height in Shot 1, crisp cutaway stubs in Shot 2!)
    const leftPillars = new THREE.Group();
    const cutawayStubs = new THREE.Group();
    for (const pz of [0.2, -3.1, -9.2, -13.6]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.7, 0.4), pillarMat);
      col.position.set(-1.95, 1.85, pz);
      col.castShadow = true;
      col.receiveShadow = true;
      leftPillars.add(col);

      const stub = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.48, 0.4), pillarMat);
      stub.position.set(-1.95, 0.24, pz);
      stub.castShadow = true;
      stub.receiveShadow = true;
      cutawayStubs.add(stub);
    }
    root.add(leftPillars, cutawayStubs);

    // Security Camera CAM 04 mounted near right wall (z = -2.2) with glowing red LED
    const camRig = new THREE.Group();
    camRig.position.set(2.15, 3.05, -2.2);
    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.42), pillarMat);
    const camLed = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), redEmissive);
    camLed.position.set(-0.08, 0.05, 0.22);
    camRig.add(camBody, camLed);
    root.add(camRig);

    // Subtle Volumetric Spotlight Cone (opacity 0.11 so character + corridor architecture pop crisply!)
    const beamMat = makeLightBeamMat("#a5d8ff", 0.11);
    const beamCone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.7, 36, 1, true), beamMat);
    beamCone.position.set(0.0, 1.85, -4.6);
    root.add(beamCone);

    // Isometric Architectural Cutaway Elements (Shot 2)
    const cutawayGroup = new THREE.Group();
    const cam3Cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.75, 4.4, 24, 1, true),
      makeLightBeamMat("#38bdf8", 0.16)
    );
    cam3Cone.position.set(-0.2, 1.15, -9.4);
    cam3Cone.rotation.x = Math.PI * 0.42;
    cutawayGroup.add(cam3Cone);

    const cam4Cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.65, 4.0, 24, 1, true),
      makeLightBeamMat("#38bdf8", 0.16)
    );
    cam4Cone.position.set(0.4, 1.15, -2.5);
    cam4Cone.rotation.x = -Math.PI * 0.42;
    cutawayGroup.add(cam4Cone);

    // Crimson Blind-Spot Floor Marker right outside the locked maintenance door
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

    // Subtle Fern architectural floor grid plane underneath floating slab
    const archGrid = new THREE.GridHelper(32, 32, "#1e293b", "#0f172a");
    archGrid.position.set(0, -1.05, -6);
    cutawayGroup.add(deadZone, deadRing, pathTrace, archGrid);
    root.add(cutawayGroup);

    // 45 Floating Dust Motes inside beam
    const ptsGeo = new THREE.BufferGeometry();
    const rDust = rng(404);
    const basePos = new Float32Array(45 * 3);
    for (let i = 0; i < 45; i++) {
      basePos[i * 3] = (rDust() - 0.5) * 2.8;
      basePos[i * 3 + 1] = 0.25 + rDust() * 2.9;
      basePos[i * 3 + 2] = -6.2 + rDust() * 3.2;
    }
    ptsGeo.setAttribute("position", new THREE.BufferAttribute(basePos.slice(), 3));
    const dust = new THREE.Points(
      ptsGeo,
      new THREE.PointsMaterial({ color: "#e0f2fe", size: 0.028, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending })
    );
    root.add(dust);

    const actor = buildFernMannequin();
    root.add(actor.root);

    // Key & Rim Lighting (strong architectural readability + moody shadows)
    const hemi = new THREE.HemisphereLight("#6488b4", "#0d1320", 0.85);
    const spot = new THREE.SpotLight("#dbeafe", 34, 14, Math.PI * 0.26, 0.65, 1.3);
    spot.position.set(0, 3.65, -4.6);
    spot.target.position.set(0, 0, -4.6);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);

    const redBeacon = new THREE.PointLight("#ff2442", 5.5, 8.0, 1.7);
    redBeacon.position.set(2.25, 2.55, -5.8);

    const rimDir = new THREE.DirectionalLight("#93c5fd", 2.1);
    rimDir.position.set(-5.5, 6.5, 4.5);
    rimDir.castShadow = true;

    root.add(hemi, spot, spot.target, redBeacon, rimDir);

    return { root, actor, camRig, ceilingGroup, cutawayGroup, leftPillars, cutawayStubs, beamCone, deadRing, dust, basePos, redBeacon };
  }, []);

  useEffect(() => {
    scene.background = new THREE.Color(isCutaway ? "#05070c" : "#070b12");
    scene.fog = isCutaway ? null : new THREE.FogExp2("#070b12", 0.062);
  }, [scene, isCutaway]);

  const fx = useMemo(
    () => ({
      lens: new LensBlur({ maxCoC: 15, nearScale: 1.0 }),
      bloom: new BloomEffect({
        blendFunction: BlendFunction.ADD,
        intensity: 0.56,
        luminanceThreshold: 0.94,
        luminanceSmoothing: 0.26,
        mipmapBlur: true,
        levels: 5,
        radius: 0.55,
      }),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
    }),
    []
  );

  world.ceilingGroup.visible = !isCutaway;
  world.leftPillars.visible = !isCutaway;
  world.cutawayStubs.visible = isCutaway;
  world.beamCone.visible = !isCutaway;
  world.cutawayGroup.visible = isCutaway;

  if (!isCutaway) {
    // Shot 1: Diagonal 3/4 Low-Angle Corridor Push revealing pillars, steel door, red beacon & figure!
    const walkP = Math.min(1, frame / Math.max(1, splitFrame - 28));
    const zPos = interpolate(walkP, [0, 1], [-7.0, -4.6], { easing: Easing.out(Easing.cubic) });
    const stride = frame < splitFrame - 28 ? Math.sin(frame * 0.24) * 0.36 : 0;
    const bob = frame < splitFrame - 28 ? Math.abs(Math.sin(frame * 0.24)) * 0.04 : Math.sin(frame * 0.08) * 0.008;

    world.actor.root.position.set(0.15, bob, zPos);
    world.actor.root.rotation.y = 0.08;
    world.actor.lLeg.rotation.x = stride;
    world.actor.rLeg.rotation.x = -stride;
    world.actor.lArm.rotation.x = -stride * 0.65;
    world.actor.rArm.rotation.x = stride * 0.65;

    const headTurn =
      frame > splitFrame - 28 ? interpolate(frame - (splitFrame - 28), [0, 20], [0, -0.42], { extrapolateRight: "clamp" }) : 0;
    world.actor.head.rotation.y = headTurn;
    world.actor.head.rotation.x = headTurn * 0.3;

    world.camRig.rotation.y = -0.35 + Math.sin(frame * 0.03) * 0.22;
    world.redBeacon.intensity = 4.2 + 2.6 * Math.abs(Math.sin(frame * 0.14));

    const pCam = Math.min(1, frame / Math.max(1, splitFrame));
    const camZ = interpolate(pCam, [0, 1], [1.4, -0.8], { easing: Easing.inOut(Easing.quad) });
    const camX = interpolate(pCam, [0, 1], [-1.05, -0.58]);
    cam.position.set(camX, 1.42 + Math.sin(frame * 0.06) * 0.012, camZ);
    cam.fov = 40;
    cam.lookAt(0.35, 1.32, zPos);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    const posAttr = world.dust.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < 45; i++) {
      posAttr.setY(i, 0.2 + ((world.basePos[i * 3 + 1] + frame * 0.008) % 2.9));
      posAttr.setX(i, world.basePos[i * 3] + Math.sin(frame * 0.03 + i) * 0.08);
    }
    posAttr.needsUpdate = true;

    fx.lens.focus = Math.max(0.5, cam.position.distanceTo(new THREE.Vector3(0.15, 1.35, zPos)));
    fx.lens.cInf = 6.5;
  } else {
    // Shot 2: Open -X Isometric Diorama Cutaway (LOOKING ACROSS TRACKS ONTO DOOR + BLIND SPOT + BOTH CONES!)
    const rel = frame - splitFrame;
    const dur2 = Math.max(1, manifest.totalFrames - splitFrame);
    const p2 = Math.min(1, rel / dur2);

    world.actor.root.position.set(0.25, 0, -5.8);
    world.actor.root.rotation.y = -0.4;
    world.actor.lLeg.rotation.x = 0;
    world.actor.rLeg.rotation.x = 0;
    world.actor.lArm.rotation.x = 0;
    world.actor.rArm.rotation.x = 0;
    world.actor.head.rotation.set(0, 0, 0);

    const sRing = 0.92 + 0.14 * Math.sin(rel * 0.18);
    world.deadRing.scale.set(sRing, sRing, 1);
    world.redBeacon.intensity = 7.0;

    // Open side (-X) isometric sweep — zero wall occlusion!
    const cx = interpolate(p2, [0, 1], [-8.4, -6.2], { easing: Easing.out(Easing.cubic) });
    const cy = interpolate(p2, [0, 1], [6.6, 5.2]);
    const cz = interpolate(p2, [0, 1], [1.4, 3.1]);
    cam.position.set(cx, cy, cz);
    cam.fov = 35;
    cam.lookAt(0.4, 0.75, -5.6);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    fx.lens.focus = cam.position.distanceTo(new THREE.Vector3(0.4, 0.75, -5.6));
    fx.lens.cInf = 3.5;
  }

  if (pinRef.current) {
    if (!isCutaway && frame >= 10) {
      const target3D = new THREE.Vector3(world.actor.root.position.x + 0.1, 1.56, world.actor.root.position.z);
      target3D.project(cam);
      const sx = (target3D.x * 0.5 + 0.5) * 1080;
      const sy = (-target3D.y * 0.5 + 0.5) * 1920;
      pinRef.current.style.opacity = "1";
      pinRef.current.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
    } else {
      pinRef.current.style.opacity = "0";
    }
  }

  return (
    <>
      <primitive object={world.root} dispose={null} />
      <EffectComposer multisampling={4}>
        <primitive object={fx.lens.pre} dispose={null} />
        <primitive object={fx.lens.main} dispose={null} />
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
      </EffectComposer>
    </>
  );
};

export const FernStyleTest: React.FC = () => {
  const frame = useCurrentFrame();
  const pinRef = useRef<HTMLDivElement | null>(null);
  const split = manifest.splitFrame;
  const isCutaway = frame >= split;

  const page = manifest.captionPages.find((p) => frame >= p.startFrame && frame < p.endFrame);
  const cutRel = Math.max(0, frame - split);
  const cardSlide = isCutaway
    ? interpolate(cutRel, [0, 12], [28, 0], { easing: Easing.out(Easing.cubic), extrapolateRight: "clamp" })
    : 0;
  const cardOp = isCutaway ? interpolate(cutRel, [0, 8], [0, 1], { extrapolateRight: "clamp" }) : 0;
  const hlWidth = isCutaway ? interpolate(cutRel, [8, 28], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#05070c", fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.08 }}
        camera={{ fov: 40, near: 0.2, far: 150 }}
      >
        <FernWorld frame={frame} splitFrame={split} pinRef={pinRef} />
      </ThreeCanvas>

      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(circle at 50% 48%, transparent 54%, rgba(3,5,10,0.68) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Top Documentary Viewfinder HUD */}
      <div
        style={{
          position: "absolute",
          top: 128,
          left: 76,
          right: 76,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: "Consolas, ui-monospace, monospace",
          fontSize: 19,
          letterSpacing: 2,
          color: "rgba(226,232,240,0.88)",
          pointerEvents: "none",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: Math.floor(frame / 12) % 2 === 0 ? "#ef4444" : "rgba(239,68,68,0.25)",
            }}
          />
          <span>{isCutaway ? "DIORAMA · LEVEL B2" : "CAM 04 · CORRIDOR B2"}</span>
        </div>
        <span style={{ color: isCutaway ? "#f87171" : "#94a3b8" }}>
          {isCutaway ? "SIGNAL LOST" : `02:14:${String(9 + Math.floor(frame / 30)).padStart(2, "0")}`}
        </span>
      </div>

      {/* 3D-Projected Telemetry Target Pin */}
      <div
        ref={pinRef}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          pointerEvents: "none",
          opacity: 0,
          zIndex: 20,
        }}
      >
        <svg width="310" height="110" viewBox="-15 -90 310 110" style={{ overflow: "visible" }}>
          <rect x="-14" y="-14" width="28" height="28" fill="none" stroke="#ffffff" strokeWidth="1.8" opacity="0.92" />
          <polyline points="14,-6 62,-54 275,-54" fill="none" stroke="rgba(255,255,255,0.88)" strokeWidth="1.5" />
          <text
            x="66"
            y="-64"
            fill="#ffffff"
            fontFamily="Consolas, ui-monospace, monospace"
            fontSize="18"
            fontWeight="700"
            letterSpacing="2"
          >
            SUBJECT 01 · NO ID
          </text>
        </svg>
      </div>

      {/* Shot 2 Documentary Log Card */}
      {isCutaway && (
        <div
          style={{
            position: "absolute",
            top: 215,
            left: 84,
            width: 590,
            backgroundColor: "rgba(9, 13, 22, 0.9)",
            border: "1px solid rgba(148, 163, 184, 0.32)",
            borderLeft: "4px solid #ef4444",
            padding: "20px 26px",
            boxShadow: "0 22px 50px rgba(0,0,0,0.68)",
            opacity: cardOp,
            transform: `translateY(${cardSlide}px)`,
            zIndex: 24,
          }}
        >
          <div style={{ fontFamily: "Consolas, monospace", fontSize: 16, letterSpacing: 2.5, color: "#94a3b8", marginBottom: 8 }}>
            INCIDENT LOG · 02:14:11 AM
          </div>
          <div style={{ fontSize: 32, fontWeight: 700, color: "#f8fafc", lineHeight: 1.25 }}>
            Blind spot between cameras:{" "}
            <span style={{ position: "relative", display: "inline-block", padding: "0 6px" }}>
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  top: 2,
                  bottom: 2,
                  width: `${hlWidth}%`,
                  backgroundColor: "rgba(239, 68, 68, 0.88)",
                  zIndex: 0,
                }}
              />
              <span style={{ position: "relative", zIndex: 1, color: "#ffffff" }}>19 SECONDS MISSING</span>
            </span>
          </div>
        </div>
      )}

      {/* Clean Documentary Captions */}
      {page && (
        <div
          style={{
            position: "absolute",
            bottom: 230,
            left: 90,
            right: 90,
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            columnGap: 16,
            rowGap: 6,
            pointerEvents: "none",
            zIndex: 30,
          }}
        >
          {page.words.map((w, idx) => {
            const cur = frame >= w.startFrame && frame <= w.endFrame;
            const past = frame > w.endFrame;
            const col = cur ? (w.isHighlight ? "#fbbf24" : "#ffffff") : past ? "rgba(226,232,240,0.9)" : "rgba(148,163,184,0.6)";
            return (
              <span
                key={`${page.pageIndex}_${idx}`}
                style={{
                  fontSize: 44,
                  fontWeight: cur ? 800 : 600,
                  color: col,
                  textShadow: "0 4px 16px rgba(0,0,0,0.95)",
                  letterSpacing: -0.4,
                }}
              >
                {w.text}
              </span>
            );
          })}
        </div>
      )}

      {manifest.audioMixFile && <Audio src={staticFile(manifest.audioMixFile)} volume={1.0} />}
    </AbsoluteFill>
  );
};
