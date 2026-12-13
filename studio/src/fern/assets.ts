import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { continueRender, delayRender, getRemotionEnvironment, staticFile } from "remotion";

export const resolveFernAsset = (relPath: string): string => {
  if (/^(data:|blob:|https?:|\/api\/|\/exports\/|\/audio\/)/i.test(relPath)) return relPath;
  const clean = relPath.replace(/^\/+/, "");
  if (typeof window !== "undefined") {
    const port = window.location.port;
    if (port === "8765" || port === "5173" || port === "4173") {
      return `/${clean}`;
    }
  }
  return staticFile(clean);
};

const texCache = new Map<string, THREE.Texture>();
const texLoader = new THREE.TextureLoader();

export const loadPermTexture = (
  filename: string,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.Texture => {
  const cacheKey = `${filename}|${repeatX}x${repeatY}|${isColor ? 1 : 0}`;
  const hit = texCache.get(cacheKey);
  if (hit) return hit;

  const url = resolveFernAsset(`fern_assets/textures/${filename}`);
  const env = getRemotionEnvironment();
  const handle = env.isRendering ? delayRender(`tex:${filename}`) : null;

  const tex = texLoader.load(
    url,
    () => {
      if (handle !== null) continueRender(handle);
    },
    undefined,
    () => {
      if (handle !== null) continueRender(handle);
    }
  );
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  texCache.set(cacheKey, tex);
  return tex;
};

const gltfLoader = new GLTFLoader();
const glbPromises = new Map<string, Promise<THREE.Group | null>>();
const glbResolved = new Map<string, THREE.Group>();

export const attachPermanentProp = (
  parent: THREE.Object3D,
  filename: string,
  opts: {
    pos: [number, number, number];
    rotY?: number;
    scale?: number;
    tint?: string;
    onReady?: () => void;
  }
) => {
  const holder = new THREE.Group();
  holder.position.set(...opts.pos);
  if (opts.rotY) holder.rotation.y = opts.rotY;
  if (opts.scale) holder.scale.setScalar(opts.scale);
  parent.add(holder);

  const prepClone = (src: THREE.Group) => {
    const clone = src.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.sharedGlbGeometry = true;
        if (opts.tint && mesh.material) {
          const m = (mesh.material as THREE.MeshStandardMaterial).clone();
          m.color.multiply(new THREE.Color(opts.tint));
          m.roughness = Math.max(0.45, m.roughness ?? 0.65);
          mesh.material = m;
        } else {
          mesh.userData.sharedGlbMaterial = true;
        }
      }
    });
    holder.add(clone);
  };

  const cached = glbResolved.get(filename);
  if (cached) {
    prepClone(cached);
    return holder;
  }

  const env = getRemotionEnvironment();
  const mountHandle = env.isRendering ? delayRender(`glb_mount:${filename}`) : null;

  let p = glbPromises.get(filename);
  if (!p) {
    const url = resolveFernAsset(`fern_assets/props/${filename}`);
    p = new Promise<THREE.Group | null>((resolve) => {
      gltfLoader.load(
        url,
        (gltf) => {
          glbResolved.set(filename, gltf.scene);
          resolve(gltf.scene);
        },
        undefined,
        () => {
          resolve(null);
        }
      );
    });
    glbPromises.set(filename, p);
  }

  p.then((scene) => {
    if (scene && holder.children.length === 0) {
      prepClone(scene);
      opts.onReady?.();
    }
    if (mountHandle !== null) continueRender(mountHandle);
  });

  return holder;
};

// ------------------------------------------------------------------ Studio HDRI Environment (PMREM)
const hdrLoader = new RGBELoader();
const hdrDataPromises = new Map<string, Promise<THREE.Texture | null>>();
const pmremCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();

export const getRoomFallbackEnvTexture = (gl: THREE.WebGLRenderer): THREE.Texture => {
  const hit = pmremCache.get(gl);
  if (hit) return hit;
  const pmrem = new THREE.PMREMGenerator(gl);
  const room = new RoomEnvironment();
  const rt = pmrem.fromScene(room, 0.04);
  room.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = (m as { material?: THREE.Material | THREE.Material[] }).material;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else if (mat) mat.dispose();
  });
  pmrem.dispose();
  pmremCache.set(gl, rt.texture);
  return rt.texture;
};

export const loadStudioEnvTexture = (
  gl: THREE.WebGLRenderer,
  filename = "studio_night.hdr"
): Promise<THREE.Texture> => {
  const cached = pmremCache.get(gl);
  if (cached && cached.userData?.isStudioHdri) return Promise.resolve(cached);

  const env = getRemotionEnvironment();
  const handle = env.isRendering ? delayRender(`hdr:${filename}`) : null;
  let dataP = hdrDataPromises.get(filename);
  if (!dataP) {
    const url = resolveFernAsset(`fern_assets/env/${filename}`);
    dataP = new Promise<THREE.Texture | null>((resolve) => {
      hdrLoader.load(
        url,
        (hdrTex) => {
          hdrTex.mapping = THREE.EquirectangularReflectionMapping;
          resolve(hdrTex);
        },
        undefined,
        () => resolve(null)
      );
    });
    hdrDataPromises.set(filename, dataP);
  }

  return dataP.then((hdrTex) => {
    try {
      if (hdrTex) {
        const pmrem = new THREE.PMREMGenerator(gl);
        pmrem.compileEquirectangularShader();
        const rt = pmrem.fromEquirectangular(hdrTex);
        pmrem.dispose();
        rt.texture.userData = { isStudioHdri: true };
        pmremCache.set(gl, rt.texture);
        return rt.texture;
      }
    } catch {
      // Fallback cleanly to RoomEnvironment if HDR equirectangular fails
    } finally {
      if (handle !== null) continueRender(handle);
    }
    return getRoomFallbackEnvTexture(gl);
  });
};

// ------------------------------------------------------------------ Quaternius CC0 Rigged Character + Animation GLB Loader
export type QuaterniusRigBundle = {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
};

const charPromises = new Map<string, Promise<QuaterniusRigBundle | null>>();
const charResolved = new Map<string, QuaterniusRigBundle>();

export const getCachedQuaterniusRigBundle = (filename = "UAL1_Standard.glb"): QuaterniusRigBundle | null =>
  charResolved.get(filename) ?? null;

export const loadQuaterniusRigBundle = (filename = "UAL1_Standard.glb"): Promise<QuaterniusRigBundle | null> => {
  const hit = charResolved.get(filename);
  if (hit) return Promise.resolve(hit);

  const env = getRemotionEnvironment();
  const handle = env.isRendering ? delayRender(`char:${filename}`) : null;

  let p = charPromises.get(filename);
  if (!p) {
    const url = resolveFernAsset(`fern_assets/characters/${filename}`);
    p = new Promise<QuaterniusRigBundle | null>((resolve) => {
      gltfLoader.load(
        url,
        (gltf) => {
          const bundle: QuaterniusRigBundle = {
            scene: gltf.scene,
            animations: gltf.animations || [],
          };
          charResolved.set(filename, bundle);
          console.info(`[FernAssets] Loaded character bundle ${url} (${bundle.animations.length} clips)`);
          resolve(bundle);
        },
        undefined,
        (err) => {
          console.error(`[FernAssets] Failed to load character bundle ${url}:`, err);
          resolve(null);
        }
      );
    });
    charPromises.set(filename, p);
  }

  return p.then((bundle) => {
    if (handle !== null) continueRender(handle);
    return bundle;
  });
};
