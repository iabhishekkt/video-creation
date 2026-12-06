import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { getCachedQuaterniusRigBundle } from "./assets";
import { makeLightBeamMat } from "./sets";
import {
  FernAccessory,
  FernActorMode,
  FernCharacterDef,
  FernEyewear,
  FernFaceStyle,
  FernHairStyle,
  FernHeadgear,
  FernOutfitStyle,
} from "./types";

export type ArticulatedMannequin = {
  root: THREE.Group;
  upperBody: THREE.Group;
  head: THREE.Group;
  lShoulder: THREE.Group;
  lElbow: THREE.Group;
  rShoulder: THREE.Group;
  rElbow: THREE.Group;
  lHip: THREE.Group;
  lKnee: THREE.Group;
  rHip: THREE.Group;
  rKnee: THREE.Group;
  coatMat: THREE.MeshStandardMaterial;
  trouserMat: THREE.MeshStandardMaterial;
  clayMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  lEye?: THREE.Mesh;
  rEye?: THREE.Mesh;
  lBrow?: THREE.Mesh;
  rBrow?: THREE.Mesh;
  mouth?: THREE.Mesh;
  flashlightCone?: THREE.Mesh;
  flashlightLight?: THREE.SpotLight;
  phoneGlow?: THREE.Mesh;
  // Quaternius GLB rigged animation extensions
  isGlbRig?: boolean;
  mixer?: THREE.AnimationMixer;
  actions?: Record<string, THREE.AnimationAction>;
  activeClipName?: string;
  headBone?: THREE.Object3D;
};

let cachedClayBump: THREE.DataTexture | null = null;
const getClayBumpTex = (): THREE.DataTexture => {
  if (cachedClayBump) return cachedClayBump;
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  let s = 1337;
  for (let i = 0; i < size * size; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const v = 112 + ((s >>> 24) & 31);
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  cachedClayBump = tex;
  return tex;
};

export const disposeObject3D = (obj: THREE.Object3D) => {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry && !child.userData?.sharedGlbGeometry) {
      mesh.geometry.dispose();
    }
    if (!child.userData?.sharedGlbMaterial) {
      const mat = (mesh as { material?: THREE.Material | THREE.Material[] }).material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else if (mat) {
        mat.dispose();
      }
    }
  });
};

const addOutlineClone = (
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  outlineMat: THREE.MeshBasicMaterial,
  pos: [number, number, number],
  scale: [number, number, number] = [1, 1, 1],
  thickness = 1.028
) => {
  const m = new THREE.Mesh(geo, outlineMat);
  m.position.set(...pos);
  m.scale.set(scale[0] * thickness, scale[1] * thickness, scale[2] * thickness);
  parent.add(m);
};

const resolveNonClippingTraits = (def: FernCharacterDef) => {
  const faceStyle: FernFaceStyle = def.faceStyle ?? "minimal_eyes";
  const headgear: FernHeadgear = def.headgear ?? "none";
  const rawHair: FernHairStyle = def.hairStyle ?? "none";
  const rawEyewear: FernEyewear = def.eyewear ?? "none";

  // Mutual exclusion: visor_noir hides overlapping glasses/visors cleanly
  const eyewear: FernEyewear = faceStyle === "visor_noir" ? "none" : rawEyewear;

  // Mutual exclusion: caps/beanies/hoods/helmets clamp tall spiky hair tufts so hats never clip
  const hairStyle: FernHairStyle =
    headgear !== "none" && (rawHair === "messy_crop" || rawHair === "ponytail") ? "buzz" : rawHair;

  // Nudge hair slightly upward when paired with visor_noir
  const hairYOffset = faceStyle === "visor_noir" ? 0.015 : 0;

  return { faceStyle, headgear, hairStyle, eyewear, hairYOffset };
};

const addHeadgear = (head: THREE.Group, kind: FernHeadgear, coatMat: THREE.MeshStandardMaterial, scaleAdj = 1.0) => {
  if (kind === "none") return;
  if (kind === "cap") {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.142 * scaleAdj, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      coatMat
    );
    dome.position.y = 0.04 * scaleAdj;
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.21 * scaleAdj, 0.02 * scaleAdj, 0.16 * scaleAdj), coatMat);
    brim.position.set(0, 0.032 * scaleAdj, 0.122 * scaleAdj);
    head.add(dome, brim);
  } else if (kind === "beanie") {
    const knit = new THREE.Mesh(
      new THREE.SphereGeometry(0.144 * scaleAdj, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      coatMat
    );
    knit.position.y = 0.048 * scaleAdj;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.132 * scaleAdj, 0.028 * scaleAdj, 10, 20), coatMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = 0.042 * scaleAdj;
    head.add(knit, cuff);
  } else if (kind === "hood") {
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.165 * scaleAdj, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.72),
      coatMat
    );
    hood.rotation.x = -0.35;
    hood.position.set(0, 0.018 * scaleAdj, -0.02 * scaleAdj);
    head.add(hood);
  } else if (kind === "helmet") {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.158 * scaleAdj, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.38, metalness: 0.42 })
    );
    shell.position.y = 0.036 * scaleAdj;
    head.add(shell);
  }
};

const addHair = (head: THREE.Group, style: FernHairStyle, coatColor: string, yOff = 0, scaleAdj = 1.0) => {
  if (style === "none") return;
  const hairCol = new THREE.Color(coatColor).lerp(new THREE.Color("#14151a"), 0.76);
  const hairMat = new THREE.MeshStandardMaterial({ color: hairCol, roughness: 0.84, metalness: 0.04 });

  if (style === "buzz") {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.132 * scaleAdj, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat);
    cap.position.set(0, (0.026 + yOff) * scaleAdj, -0.006 * scaleAdj);
    head.add(cap);
  } else if (style === "slick_back") {
    const top = new THREE.Mesh(new THREE.CapsuleGeometry(0.082 * scaleAdj, 0.12 * scaleAdj, 8, 12), hairMat);
    top.rotation.x = 1.28;
    top.scale.set(1.18, 1.0, 0.72);
    top.position.set(0, (0.095 + yOff) * scaleAdj, -0.015 * scaleAdj);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.195 * scaleAdj, 0.14 * scaleAdj, 0.075 * scaleAdj), hairMat);
    back.position.set(0, (0.02 + yOff) * scaleAdj, -0.095 * scaleAdj);
    head.add(top, back);
  } else if (style === "messy_crop") {
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.136 * scaleAdj, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
    base.position.set(0, (0.032 + yOff) * scaleAdj, -0.01 * scaleAdj);
    head.add(base);
    for (const [tx, ty, tz, rz] of [
      [-0.045, 0.128, 0.068, 0.35],
      [0.018, 0.136, 0.078, -0.2],
      [0.065, 0.118, 0.05, -0.4],
    ] as Array<[number, number, number, number]>) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.042 * scaleAdj, 0.09 * scaleAdj, 6), hairMat);
      tuft.position.set(tx * scaleAdj, (ty + yOff) * scaleAdj, tz * scaleAdj);
      tuft.rotation.z = rz;
      tuft.rotation.x = 0.55;
      head.add(tuft);
    }
  } else if (style === "bob_cut") {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.14 * scaleAdj, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    crown.position.set(0, (0.028 + yOff) * scaleAdj, -0.012 * scaleAdj);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.052 * scaleAdj, 0.18 * scaleAdj, 0.15 * scaleAdj), hairMat);
    sideL.position.set(-0.118 * scaleAdj, (-0.035 + yOff) * scaleAdj, -0.025 * scaleAdj);
    sideL.rotation.z = 0.14;
    const sideR = sideL.clone();
    sideR.position.x = 0.118 * scaleAdj;
    sideR.rotation.z = -0.14;
    const backCurtain = new THREE.Mesh(new THREE.BoxGeometry(0.21 * scaleAdj, 0.2 * scaleAdj, 0.068 * scaleAdj), hairMat);
    backCurtain.position.set(0, (-0.035 + yOff) * scaleAdj, -0.102 * scaleAdj);
    head.add(crown, sideL, sideR, backCurtain);
  } else if (style === "ponytail") {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.136 * scaleAdj, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    cap.position.set(0, (0.028 + yOff) * scaleAdj, -0.01 * scaleAdj);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.04 * scaleAdj, 0.17 * scaleAdj, 8, 10), hairMat);
    tail.position.set(0, (-0.02 + yOff) * scaleAdj, -0.165 * scaleAdj);
    tail.rotation.x = 0.35;
    head.add(cap, tail);
  }
};

const addEyewear = (head: THREE.Group, eyewear: FernEyewear, accentMat: THREE.MeshStandardMaterial, scaleAdj = 1.0) => {
  if (eyewear === "none") return;
  if (eyewear === "wire_glasses") {
    const wireMat = new THREE.MeshStandardMaterial({ color: "#cbd5e1", metalness: 0.78, roughness: 0.28 });
    const lRing = new THREE.Mesh(new THREE.TorusGeometry(0.03 * scaleAdj, 0.004 * scaleAdj, 8, 18), wireMat);
    lRing.position.set(-0.042 * scaleAdj, 0.01 * scaleAdj, 0.128 * scaleAdj);
    const rRing = lRing.clone();
    rRing.position.x = 0.042 * scaleAdj;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.026 * scaleAdj, 0.004 * scaleAdj, 0.005 * scaleAdj), wireMat);
    bridge.position.set(0, 0.012 * scaleAdj, 0.13 * scaleAdj);
    head.add(lRing, rRing, bridge);
  } else if (eyewear === "noir_shades") {
    const shadeMat = new THREE.MeshStandardMaterial({ color: "#090b10", metalness: 0.68, roughness: 0.18 });
    const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.064 * scaleAdj, 0.038 * scaleAdj, 0.02 * scaleAdj), shadeMat);
    lensL.position.set(-0.042 * scaleAdj, 0.01 * scaleAdj, 0.125 * scaleAdj);
    const lensR = lensL.clone();
    lensR.position.x = 0.042 * scaleAdj;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16 * scaleAdj, 0.01 * scaleAdj, 0.02 * scaleAdj), shadeMat);
    bar.position.set(0, 0.024 * scaleAdj, 0.125 * scaleAdj);
    head.add(lensL, lensR, bar);
  } else if (eyewear === "tech_visor") {
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.132 * scaleAdj, 0.132 * scaleAdj, 0.048 * scaleAdj, 20, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
      accentMat
    );
    visor.position.set(0, 0.012 * scaleAdj, 0.005 * scaleAdj);
    head.add(visor);
  }
};

const addMinimalFaceDetails = (
  head: THREE.Group,
  faceStyle: FernFaceStyle,
  accentMat: THREE.MeshStandardMaterial,
  scaleAdj = 1.0
) => {
  let lEye: THREE.Mesh | undefined;
  let rEye: THREE.Mesh | undefined;
  let lBrow: THREE.Mesh | undefined;
  let rBrow: THREE.Mesh | undefined;
  let mouth: THREE.Mesh | undefined;

  if (faceStyle === "minimal_eyes") {
    const eyeMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.22, metalness: 0.18 });
    const eyeGeo = new THREE.SphereGeometry(0.017 * scaleAdj, 12, 10);
    lEye = new THREE.Mesh(eyeGeo, eyeMat);
    lEye.scale.set(0.85, 1.18, 0.55);
    lEye.position.set(-0.04 * scaleAdj, 0.01 * scaleAdj, 0.118 * scaleAdj);
    rEye = new THREE.Mesh(eyeGeo, eyeMat);
    rEye.scale.set(0.85, 1.18, 0.55);
    rEye.position.set(0.04 * scaleAdj, 0.01 * scaleAdj, 0.118 * scaleAdj);

    const glintMat = new THREE.MeshBasicMaterial({ color: "#cbd5e1" });
    const lGlint = new THREE.Mesh(new THREE.SphereGeometry(0.004 * scaleAdj, 6, 6), glintMat);
    lGlint.position.set(-0.004 * scaleAdj, 0.005 * scaleAdj, 0.014 * scaleAdj);
    lEye.add(lGlint);
    rEye.add(lGlint.clone());

    const browMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.85 });
    lBrow = new THREE.Mesh(new THREE.BoxGeometry(0.042 * scaleAdj, 0.009 * scaleAdj, 0.014 * scaleAdj), browMat);
    lBrow.position.set(-0.04 * scaleAdj, 0.04 * scaleAdj, 0.118 * scaleAdj);
    lBrow.rotation.z = 0.08;
    rBrow = lBrow.clone();
    rBrow.position.x = 0.04 * scaleAdj;
    rBrow.rotation.z = -0.08;

    const mouthMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.9 });
    mouth = new THREE.Mesh(new THREE.BoxGeometry(0.036 * scaleAdj, 0.006 * scaleAdj, 0.012 * scaleAdj), mouthMat);
    mouth.position.set(0, -0.056 * scaleAdj, 0.112 * scaleAdj);

    head.add(lEye, rEye, lBrow, rBrow, mouth);
  } else if (faceStyle === "visor_noir") {
    const visorMat = new THREE.MeshStandardMaterial({ color: "#090b10", roughness: 0.14, metalness: 0.85 });
    const strip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13 * scaleAdj, 0.13 * scaleAdj, 0.048 * scaleAdj, 22, 1, true, -Math.PI * 0.34, Math.PI * 0.68),
      visorMat
    );
    strip.position.set(0, 0.01 * scaleAdj, 0.006 * scaleAdj);
    const edgeGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.132 * scaleAdj, 0.132 * scaleAdj, 0.007 * scaleAdj, 22, 1, true, -Math.PI * 0.34, Math.PI * 0.68),
      accentMat
    );
    edgeGlow.position.set(0, -0.014 * scaleAdj, 0.006 * scaleAdj);
    const mouthMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.9 });
    mouth = new THREE.Mesh(new THREE.BoxGeometry(0.032 * scaleAdj, 0.005 * scaleAdj, 0.012 * scaleAdj), mouthMat);
    mouth.position.set(0, -0.058 * scaleAdj, 0.112 * scaleAdj);
    head.add(strip, edgeGlow, mouth);
  } else {
    const mouthMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.9 });
    mouth = new THREE.Mesh(new THREE.BoxGeometry(0.032 * scaleAdj, 0.005 * scaleAdj, 0.012 * scaleAdj), mouthMat);
    mouth.position.set(0, -0.056 * scaleAdj, 0.112 * scaleAdj);
    head.add(mouth);
  }

  return { lEye, rEye, lBrow, rBrow, mouth };
};

const attachHandProps = (
  rHandMount: THREE.Object3D,
  lHandMount: THREE.Object3D,
  acc: FernAccessory
) => {
  let flashlightCone: THREE.Mesh | undefined;
  let flashlightLight: THREE.SpotLight | undefined;
  let phoneGlow: THREE.Mesh | undefined;

  if (acc === "briefcase") {
    const caseMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.26, 0.36),
      new THREE.MeshStandardMaterial({ color: "#1a1714", roughness: 0.48, metalness: 0.28 })
    );
    caseMesh.position.set(0.03, -0.14, 0.03);
    caseMesh.castShadow = true;
    rHandMount.add(caseMesh);
  } else if (acc === "folder") {
    const fold = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.26, 0.21),
      new THREE.MeshStandardMaterial({ color: "#c2a66d", roughness: 0.85 })
    );
    fold.position.set(-0.03, -0.05, 0.07);
    lHandMount.add(fold);
  } else if (acc === "phone_glow") {
    phoneGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.15, 0.014),
      new THREE.MeshBasicMaterial({ color: new THREE.Color("#7dd3fc").multiplyScalar(1.22), toneMapped: false })
    );
    phoneGlow.position.set(0, -0.02, 0.06);
    phoneGlow.rotation.x = -0.45;
    rHandMount.add(phoneGlow);
  } else if (acc === "flashlight") {
    const torchPivot = new THREE.Group();
    torchPivot.position.set(0, -0.01, 0.04);
    torchPivot.rotation.x = 0.22;
    const torch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.02, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.42, metalness: 0.65 })
    );
    torch.rotation.x = Math.PI / 2;
    torch.position.set(0, 0, 0.06);
    torchPivot.add(torch);

    flashlightCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 2.6, 24, 1, true),
      makeLightBeamMat("#dbeafe", 0.065)
    );
    flashlightCone.rotation.x = -Math.PI / 2;
    flashlightCone.position.set(0, 0, 1.4);
    torchPivot.add(flashlightCone);

    flashlightLight = new THREE.SpotLight("#e0f2fe", 11, 8, Math.PI * 0.18, 0.72, 1.5);
    flashlightLight.position.set(0, 0, 0.14);
    const tgt = new THREE.Object3D();
    tgt.position.set(0, -0.15, 3.2);
    torchPivot.add(flashlightLight, tgt);
    flashlightLight.target = tgt;
    rHandMount.add(torchPivot);
  }

  return { flashlightCone, flashlightLight, phoneGlow };
};

const buildQuaterniusGlbMannequin = (
  def: FernCharacterDef,
  accOverride?: FernAccessory
): ArticulatedMannequin | null => {
  const bundle = getCachedQuaterniusRigBundle("UAL1_Standard.glb");
  if (!bundle) return null;

  const root = new THREE.Group();
  const s = Math.max(0.88, Math.min(1.12, def.heightScale ?? 1.0));
  root.scale.setScalar(s);

  const bump = getClayBumpTex();
  const coatMat = new THREE.MeshStandardMaterial({
    color: def.coatColor || "#222b3a",
    roughness: 0.78,
    metalness: 0.06,
    bumpMap: bump,
    bumpScale: 0.008,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: def.trouserColor || "#131924",
    roughness: 0.82,
    metalness: 0.08,
  });
  const clayMat = new THREE.MeshStandardMaterial({
    color: def.skinTone || "#cbd5e1",
    roughness: 0.84,
    metalness: 0.02,
    bumpMap: bump,
    bumpScale: 0.005,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accentColor || "#38bdf8",
    roughness: 0.56,
    metalness: 0.14,
  });

  const glbRoot = cloneSkinned(bundle.scene) as THREE.Group;
  let headBone: THREE.Object3D | undefined;
  let rHandBone: THREE.Object3D | undefined;
  let lHandBone: THREE.Object3D | undefined;
  let spineBone: THREE.Object3D | undefined;

  glbRoot.traverse((obj) => {
    if (obj.name === "Head") headBone = obj;
    else if (obj.name === "hand_r") rHandBone = obj;
    else if (obj.name === "hand_l") lHandBone = obj;
    else if (obj.name === "spine_03") spineBone = obj;

    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.sharedGlbGeometry = true;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const nextMats = mats.map((orig) => {
        const nm = (orig?.name || "").toLowerCase();
        if (nm.includes("joint") || nm.includes("accent") || nm.includes("trim")) {
          return trouserMat;
        }
        return coatMat;
      });
      m.material = Array.isArray(m.material) ? nextMats : nextMats[0];
    }
  });

  root.add(glbRoot);

  // Compute mounts in exact REST bind pose BEFORE playing Idle_Loop so eyes/hair/props track bone animations!
  glbRoot.updateMatrixWorld(true);
  const headWorldPos = new THREE.Vector3();
  if (headBone) headBone.getWorldPosition(headWorldPos);
  const headCenterOffsetY = headBone ? Math.max(0.05, Math.min(0.16, 1.707 - headWorldPos.y)) : 0.11;

  // Helper creating an upright world-aligned child anchor inside any skeleton bone in rest pose
  const createWorldAlignedMount = (bone: THREE.Object3D | undefined, localOffset: [number, number, number]) => {
    const mount = new THREE.Group();
    if (bone) {
      const wq = new THREE.Quaternion();
      bone.getWorldQuaternion(wq);
      mount.quaternion.copy(wq).invert();
      const offsetVec = new THREE.Vector3(...localOffset).applyQuaternion(mount.quaternion);
      mount.position.copy(offsetVec);
      bone.add(mount);
    }
    return mount;
  };

  const traits = resolveNonClippingTraits(def);
  const faceMount = createWorldAlignedMount(headBone, [0, headCenterOffsetY, 0.008]);
  const faceDetails = addMinimalFaceDetails(faceMount, traits.faceStyle, accentMat, 0.8);
  addEyewear(faceMount, traits.eyewear, accentMat, 0.8);

  const crownMount = createWorldAlignedMount(headBone, [0, headCenterOffsetY + 0.008, 0.002]);
  addHair(crownMount, traits.hairStyle, def.coatColor, traits.hairYOffset, 0.72);
  addHeadgear(crownMount, traits.headgear, coatMat, 0.74);

  const spineMount = createWorldAlignedMount(spineBone, [0, 0.08, 0.125]);
  const acc = accOverride ?? def.accessory ?? "none";
  if (acc === "badge") {
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.075, 0.016),
      new THREE.MeshStandardMaterial({ color: "#d97706", roughness: 0.34, metalness: 0.78 })
    );
    badge.position.set(0.095, 0.02, 0.02);
    spineMount.add(badge);
  }

  const rHandMount = createWorldAlignedMount(rHandBone, [0.035, -0.02, 0.02]);
  const lHandMount = createWorldAlignedMount(lHandBone, [-0.065, -0.035, 0.02]);
  const handProps = attachHandProps(rHandMount, lHandMount, acc);

  // Build AnimationMixer & bind UAL1 clips AFTER rest-pose bone attachments are anchored
  const mixer = new THREE.AnimationMixer(glbRoot);
  const actions: Record<string, THREE.AnimationAction> = {};
  for (const clip of bundle.animations) {
    actions[clip.name] = mixer.clipAction(clip);
  }
  const idleAct = actions["Idle_Loop"];
  if (idleAct) {
    idleAct.play();
    mixer.setTime(0);
  }
  glbRoot.updateMatrixWorld(true);

  const aoDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.27, 20),
    new THREE.MeshBasicMaterial({ color: "#020408", transparent: true, opacity: 0.38, depthWrite: false })
  );
  aoDisc.rotation.x = -Math.PI / 2;
  aoDisc.position.y = 0.008;
  root.add(aoDisc);

  const dummyGroup = new THREE.Group();
  return {
    root,
    upperBody: spineMount,
    head: faceMount,
    lShoulder: dummyGroup,
    lElbow: lHandMount,
    rShoulder: dummyGroup,
    rElbow: rHandMount,
    lHip: dummyGroup,
    lKnee: dummyGroup,
    rHip: dummyGroup,
    rKnee: dummyGroup,
    coatMat,
    trouserMat,
    clayMat,
    accentMat,
    ...faceDetails,
    ...handProps,
    isGlbRig: true,
    mixer,
    actions,
    activeClipName: "Idle_Loop",
    headBone,
  };
};

export const buildArticulatedMannequin = (
  def: FernCharacterDef,
  accOverride?: FernAccessory
): ArticulatedMannequin => {
  if (def.rigModel !== "stylized_clay") {
    const glbRig = buildQuaterniusGlbMannequin(def, accOverride);
    if (glbRig) return glbRig;
  }

  // Fallback / Explicit Upgraded Stylized Clay Rig (Zero Clipping, Smooth Joints, Tailored Proportions)
  const root = new THREE.Group();
  const s = Math.max(0.88, Math.min(1.12, def.heightScale ?? 1.0));
  root.scale.setScalar(s);

  const bump = getClayBumpTex();
  const clay = new THREE.MeshStandardMaterial({
    color: def.skinTone || "#cbd5e1",
    roughness: 0.84,
    metalness: 0.02,
    bumpMap: bump,
    bumpScale: 0.005,
  });
  const coat = new THREE.MeshStandardMaterial({
    color: def.coatColor || "#222b3a",
    roughness: 0.80,
    metalness: 0.07,
    bumpMap: bump,
    bumpScale: 0.009,
  });
  const trousers = new THREE.MeshStandardMaterial({
    color: def.trouserColor || "#131924",
    roughness: 0.86,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accentColor || "#38bdf8",
    roughness: 0.54,
    metalness: 0.14,
  });
  const outlineMat = new THREE.MeshBasicMaterial({ color: "#05070c", side: THREE.BackSide });

  // Pelvis anchor
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.142, 0.16, 18), trousers);
  pelvis.position.y = 0.92;
  pelvis.castShadow = true;
  root.add(pelvis);

  // Upper Body pivot at waist
  const upperBody = new THREE.Group();
  upperBody.position.y = 0.98;
  root.add(upperBody);

  const torsoGeo = new THREE.CapsuleGeometry(0.175, 0.34, 12, 24);
  const torso = new THREE.Mesh(torsoGeo, coat);
  torso.scale.set(1.14, 1.0, 0.76);
  torso.position.y = 0.28;
  torso.castShadow = true;
  torso.receiveShadow = true;
  upperBody.add(torso);
  addOutlineClone(upperBody, torsoGeo, outlineMat, [0, 0.28, 0], [1.14, 1.0, 0.76], 1.028);

  // Tailored Outerwear Silhouette (no flat orange triangle!)
  const outfit: FernOutfitStyle = def.outfitStyle ?? "trench_coat";
  if (outfit === "trench_coat") {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.184, 0.226, 0.28, 18, 1, true), coat);
    skirt.scale.set(1.12, 1.0, 0.78);
    skirt.position.y = -0.04;
    skirt.castShadow = true;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.192, 0.192, 0.04, 18), trousers);
    belt.scale.set(1.14, 1.0, 0.78);
    belt.position.y = 0.08;
    const collarUp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.118, 0.108, 0.095, 16, 1, true, Math.PI * 0.22, Math.PI * 1.56),
      coat
    );
    collarUp.position.y = 0.56;
    const placketMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.78 });
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.28, 0.018), placketMat);
    placket.position.set(0, 0.38, 0.134);
    const lapelMat = coat.clone();
    lapelMat.color.multiplyScalar(0.84);
    const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.24, 0.022), lapelMat);
    lapelL.position.set(-0.058, 0.41, 0.136);
    lapelL.rotation.z = -0.22;
    const lapelR = lapelL.clone();
    lapelR.position.x = 0.058;
    lapelR.rotation.z = 0.22;
    upperBody.add(skirt, belt, collarUp, placket, lapelL, lapelR);
  } else if (outfit === "hoodie") {
    const hoodBack = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.048, 10, 18, Math.PI * 1.2), coat);
    hoodBack.rotation.x = Math.PI * 0.42;
    hoodBack.rotation.z = Math.PI * 0.9;
    hoodBack.position.set(0, 0.56, -0.05);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.04), coat);
    pocket.position.set(0, 0.12, 0.138);
    const drawL = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), accentMat);
    drawL.position.set(-0.042, 0.41, 0.142);
    const drawR = drawL.clone();
    drawR.position.x = 0.042;
    upperBody.add(hoodBack, pocket, drawL, drawR);
  } else if (outfit === "blazer_tie") {
    const shirtMat = new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.68 });
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.23, 0.018), shirtMat);
    placket.position.set(0, 0.41, 0.13);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.23, 0.02), accentMat);
    tie.position.set(0, 0.35, 0.142);
    const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.22, 0.025), coat);
    lapelL.position.set(-0.068, 0.42, 0.136);
    lapelL.rotation.z = -0.25;
    const lapelR = lapelL.clone();
    lapelR.position.x = 0.068;
    lapelR.rotation.z = 0.25;
    upperBody.add(placket, tie, lapelL, lapelR);
  } else if (outfit === "utility_vest") {
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.198, 0.194, 0.34, 16), trousers);
    vest.scale.set(1.12, 1.0, 0.78);
    vest.position.y = 0.28;
    const pouchL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.095, 0.045), accentMat);
    pouchL.position.set(-0.09, 0.22, 0.148);
    const pouchR = pouchL.clone();
    pouchR.position.x = 0.09;
    upperBody.add(vest, pouchL, pouchR);
  } else if (outfit === "puffer_jacket") {
    for (const py of [0.16, 0.28, 0.4]) {
      const baffle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.055, 10, 22), coat);
      baffle.rotation.x = Math.PI / 2;
      baffle.scale.set(1.12, 0.78, 1.0);
      baffle.position.y = py;
      upperBody.add(baffle);
    }
    const zipLine = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.38, 0.02), accentMat);
    zipLine.position.set(0, 0.31, 0.155);
    upperBody.add(zipLine);
  }

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.03, 12, 22), coat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.55;
  upperBody.add(collar);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.11, 14), clay);
  neck.position.y = 0.62;
  upperBody.add(neck);

  const acc = accOverride ?? def.accessory ?? "none";
  if (acc === "badge") {
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.075, 0.016),
      new THREE.MeshStandardMaterial({ color: "#d97706", roughness: 0.34, metalness: 0.78 })
    );
    badge.position.set(0.105, 0.42, 0.148);
    upperBody.add(badge);
  }

  // Sculpted slimmer cranium (0.84 width ratio) + enforced zero-clipping hair/eyewear/headgear
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0);
  const cranGeo = new THREE.SphereGeometry(0.132, 24, 24);
  const cranium = new THREE.Mesh(cranGeo, clay);
  cranium.scale.set(0.84, 1.08, 0.94);
  cranium.castShadow = true;
  head.add(cranium);
  addOutlineClone(head, cranGeo, outlineMat, [0, 0, 0], [0.84, 1.08, 0.94], 1.03);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.032, 4), clay);
  nose.rotation.x = Math.PI * 0.45;
  nose.rotation.y = Math.PI / 4;
  nose.position.set(0, -0.016, 0.124);
  head.add(nose);

  const traits = resolveNonClippingTraits(def);
  const faceDetails = addMinimalFaceDetails(head, traits.faceStyle, accentMat, 0.95);
  addHair(head, traits.hairStyle, def.coatColor, traits.hairYOffset, 0.95);
  addEyewear(head, traits.eyewear, accentMat, 0.95);
  addHeadgear(head, traits.headgear, coat, 0.95);
  upperBody.add(head);

  // 2-joint Arm builder with smooth sphere caps at shoulder & elbow joints
  const makeArm = (sx: number) => {
    const sh = new THREE.Group();
    sh.position.set(sx * 0.24, 0.5, 0);
    const shCap = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), coat);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.2, 8, 12), coat);
    upper.position.y = -0.12;
    upper.castShadow = true;
    sh.add(shCap, upper);

    const elb = new THREE.Group();
    elb.position.y = -0.25;
    const elbCap = new THREE.Mesh(new THREE.SphereGeometry(0.039, 10, 10), coat);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.19, 8, 12), coat);
    fore.position.y = -0.11;
    fore.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.041, 12, 12), clay);
    hand.position.y = -0.24;
    elb.add(elbCap, fore, hand);
    sh.add(elb);
    upperBody.add(sh);
    return { sh, elb, hand };
  };

  const { sh: lShoulder, elb: lElbow, hand: lHand } = makeArm(-1);
  const { sh: rShoulder, elb: rElbow, hand: rHand } = makeArm(1);
  const handProps = attachHandProps(rHand, lHand, acc);

  // 2-joint Leg builder with smooth knee/hip joint spheres + chunky boots
  const bootMat = new THREE.MeshStandardMaterial({ color: "#0b0d12", roughness: 0.68, metalness: 0.14 });
  const makeLeg = (sx: number) => {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.095, 0.88, 0);
    const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), trousers);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.34, 8, 14), trousers);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    hip.add(hipCap, thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.44;
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), trousers);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.34, 8, 14), trousers);
    shin.position.y = -0.2;
    shin.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.075, 0.225), bootMat);
    shoe.position.set(0, -0.405, 0.048);
    shoe.castShadow = true;
    knee.add(kneeCap, shin, shoe);
    hip.add(knee);
    root.add(hip);
    return { hip, knee };
  };

  const { hip: lHip, knee: lKnee } = makeLeg(-1);
  const { hip: rHip, knee: rKnee } = makeLeg(1);

  const aoDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.27, 20),
    new THREE.MeshBasicMaterial({ color: "#020408", transparent: true, opacity: 0.4, depthWrite: false })
  );
  aoDisc.rotation.x = -Math.PI / 2;
  aoDisc.position.y = 0.008;
  root.add(aoDisc);

  return {
    root,
    upperBody,
    head,
    lShoulder,
    lElbow,
    rShoulder,
    rElbow,
    lHip,
    lKnee,
    rHip,
    rKnee,
    coatMat: coat,
    trouserMat: trousers,
    clayMat: clay,
    accentMat,
    ...faceDetails,
    ...handProps,
    isGlbRig: false,
  };
};

const pickGlbClipName = (
  actions: Record<string, THREE.AnimationAction>,
  mode: FernActorMode,
  isSpeaking: boolean,
  acc: FernAccessory
): string => {
  if (mode === "walk" || mode === "pace") {
    return actions["Walk_Formal_Loop"] ? "Walk_Formal_Loop" : actions["Walk_Loop"] ? "Walk_Loop" : "Idle_Loop";
  }
  if (mode === "sit_desk") {
    if (isSpeaking && actions["Sitting_Talking_Loop"]) return "Sitting_Talking_Loop";
    return actions["Sitting_Idle_Loop"] ? "Sitting_Idle_Loop" : "Idle_Loop";
  }
  if (mode === "inspect") {
    return actions["Interact"] ? "Interact" : actions["Fixing_Kneeling"] ? "Fixing_Kneeling" : "Idle_Loop";
  }
  if (acc === "flashlight" && actions["Idle_Torch_Loop"]) {
    return "Idle_Torch_Loop";
  }
  if (isSpeaking && actions["Idle_Talking_Loop"]) {
    return "Idle_Talking_Loop";
  }
  return "Idle_Loop";
};

export const poseMannequin = (
  rig: ArticulatedMannequin,
  mode: FernActorMode,
  relFrame: number,
  durFrames: number,
  startPos: [number, number, number],
  endPos?: [number, number, number],
  facingDeg = 0,
  acc: FernAccessory = "none",
  opts?: { isSpeaking?: boolean; blinkSeed?: number; speechAmp?: number }
) => {
  const t = Math.min(1, Math.max(0, relFrame / Math.max(1, durFrames)));
  const p = endPos
    ? [
        THREE.MathUtils.lerp(startPos[0], endPos[0], t),
        THREE.MathUtils.lerp(startPos[1], endPos[1], t),
        THREE.MathUtils.lerp(startPos[2], endPos[2], t),
      ]
    : startPos;

  const amp = opts?.speechAmp ?? (opts?.isSpeaking ? 0.52 : 0);

  // Drive Quaternius Skeleton AnimationMixer deterministically on relFrame / 30
  if (rig.isGlbRig && rig.mixer && rig.actions) {
    const desiredClip = pickGlbClipName(rig.actions, mode, Boolean(opts?.isSpeaking), acc);
    if (rig.activeClipName !== desiredClip) {
      if (rig.activeClipName && rig.actions[rig.activeClipName]) {
        rig.actions[rig.activeClipName].stop();
      }
      const nextAct = rig.actions[desiredClip] ?? rig.actions["Idle_Loop"];
      if (nextAct) {
        nextAct.reset().play();
      }
      rig.activeClipName = desiredClip;
    }
    rig.mixer.setTime(Math.max(0, relFrame) / 30);

    if (mode === "turn_head" && rig.headBone) {
      const turnP = Math.min(1, relFrame / 24);
      rig.headBone.rotation.y += THREE.MathUtils.lerp(0, -0.48, turnP);
    }
    if (rig.mouth) {
      rig.mouth.scale.y = 1 + amp * 2.1;
    }
    if (rig.lEye && rig.rEye) {
      const cyc = (relFrame + (opts?.blinkSeed ?? 17)) % 105;
      const blinkScale = cyc >= 0 && cyc <= 3 ? 0.12 : 1.18;
      rig.lEye.scale.y = blinkScale;
      rig.rEye.scale.y = blinkScale;
    }
    if (rig.lBrow && rig.rBrow) {
      const express = amp;
      rig.lBrow.position.y = 0.038 + express * 0.005;
      rig.rBrow.position.y = 0.038 + express * 0.005;
    }
    const ySitOffset = mode === "sit_desk" ? -0.1 : 0;
    rig.root.position.set(p[0], p[1] + ySitOffset, p[2]);
    rig.root.rotation.y = (facingDeg * Math.PI) / 180;
    return;
  }

  // Stylized Clay Rig Pose & Audio-Amplitude Driven Expression
  rig.upperBody.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.lShoulder.rotation.set(0, 0, 0.06);
  rig.rShoulder.rotation.set(0, 0, -0.06);
  rig.lElbow.rotation.set(-0.15, 0, 0);
  rig.rElbow.rotation.set(-0.15, 0, 0);
  rig.lHip.rotation.set(0, 0, 0);
  rig.rHip.rotation.set(0, 0, 0);
  rig.lKnee.rotation.set(0, 0, 0);
  rig.rKnee.rotation.set(0, 0, 0);

  let yOff = 0;
  if (mode === "walk" || mode === "pace") {
    const spd = mode === "pace" ? 0.3 : 0.24;
    const ph = relFrame * spd;
    const s = Math.sin(ph);
    const c = Math.cos(ph);
    yOff = Math.abs(s) * 0.034;
    rig.lHip.rotation.x = s * 0.42;
    rig.rHip.rotation.x = -s * 0.42;
    rig.lKnee.rotation.x = Math.max(0, -c) * 0.55 + 0.06;
    rig.rKnee.rotation.x = Math.max(0, c) * 0.55 + 0.06;
    rig.lShoulder.rotation.x = -s * 0.3;
    rig.rShoulder.rotation.x = s * 0.3;
    rig.upperBody.rotation.x = 0.05;
  } else if (mode === "sit_desk") {
    yOff = -0.34;
    rig.lHip.rotation.x = -1.42;
    rig.rHip.rotation.x = -1.42;
    rig.lKnee.rotation.x = 1.45;
    rig.rKnee.rotation.x = 1.45;
    rig.lShoulder.rotation.x = -0.55;
    rig.rShoulder.rotation.x = -0.55;
    rig.lElbow.rotation.x = -0.75;
    rig.rElbow.rotation.x = -0.75;
    rig.head.rotation.x = 0.12 + Math.sin(relFrame * 0.04) * 0.025;
  } else if (mode === "turn_head") {
    const turnP = Math.min(1, relFrame / 24);
    rig.head.rotation.y = THREE.MathUtils.lerp(0, -0.52, turnP);
    rig.head.rotation.x = THREE.MathUtils.lerp(0, -0.14, turnP);
    yOff = Math.sin(relFrame * 0.05) * 0.004;
  } else if (mode === "inspect") {
    rig.upperBody.rotation.x = 0.16;
    rig.head.rotation.x = 0.24;
    rig.rShoulder.rotation.x = -0.45;
    rig.rElbow.rotation.x = -0.65;
  } else {
    yOff = Math.sin(relFrame * 0.05) * 0.004;
    rig.head.rotation.y = Math.sin(relFrame * 0.025) * 0.05;
  }

  // Audio-envelope driven mouth + natural subtle torso weight (replaces robotic sine bobbing)
  if (rig.mouth) {
    rig.mouth.scale.y = 1 + amp * 2.2;
  }
  if (opts?.isSpeaking && mode !== "turn_head") {
    rig.upperBody.rotation.y += Math.sin(relFrame * 0.09) * (0.025 + amp * 0.03);
    rig.upperBody.rotation.x += 0.02 + amp * 0.025;
    rig.head.rotation.x += amp * 0.035;
    if (rig.lBrow && rig.rBrow) {
      rig.lBrow.position.y = 0.04 + amp * 0.007;
      rig.rBrow.position.y = 0.04 + amp * 0.007;
      rig.lBrow.rotation.z = 0.08 + amp * 0.07;
      rig.rBrow.rotation.z = -0.08 - amp * 0.07;
    }
    if (acc === "none" || acc === "badge" || acc === "folder") {
      rig.rShoulder.rotation.x = -0.26 - amp * 0.16;
      rig.rElbow.rotation.x = -0.48 - amp * 0.22;
    }
  } else if (rig.lBrow && rig.rBrow) {
    rig.lBrow.position.y = 0.04;
    rig.rBrow.position.y = 0.04;
    rig.lBrow.rotation.z = 0.08;
    rig.rBrow.rotation.z = -0.08;
  }

  if (rig.lEye && rig.rEye) {
    const cyc = (relFrame + (opts?.blinkSeed ?? 17)) % 105;
    const blinkScale = cyc >= 0 && cyc <= 3 ? 0.12 : 1.18;
    rig.lEye.scale.y = blinkScale;
    rig.rEye.scale.y = blinkScale;
  }

  if (acc === "flashlight") {
    rig.rShoulder.rotation.x = -0.62 + Math.sin(relFrame * 0.05) * 0.04;
    rig.rElbow.rotation.x = -0.45;
  } else if (acc === "phone_glow" && mode !== "sit_desk") {
    rig.rShoulder.rotation.x = -0.55;
    rig.rElbow.rotation.x = -0.95;
    rig.head.rotation.x = 0.22;
  }

  rig.root.position.set(p[0], p[1] + yOff, p[2]);
  rig.root.rotation.y = (facingDeg * Math.PI) / 180;
};
