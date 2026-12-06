import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import manifestRaw from "./data/episode_manifest.json";
import { EpisodeManifest, ShotSpec } from "./types/episode";
import { InkPass, noInkFallback } from "./core/ink";
import { LensBlur } from "./core/lensblur";
import { GradeEffect, GRADES, gradeFor } from "./core/grade";
import { SkyAndLightRig } from "./sets/sky";
import { ModularSetManager } from "./sets/worldBuilder";
import { StageCastManager } from "./core/cast";
import { camAtShotFrame } from "./core/camera";
import { HudLayer } from "./overlays/HudLayer";
import { CaptionLayer } from "./overlays/CaptionLayer";
import { VerdictPoll } from "./overlays/VerdictPoll";

const manifest = manifestRaw as unknown as EpisodeManifest;

const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.45,
    luminanceThreshold: 1.0,
    luminanceSmoothing: 0.22,
    mipmapBlur: true,
    levels: 5,
    radius: 0.55,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const EXTERIOR_SETS = new Set(["city_street", "nature_valley", "house_patio", "car_interior"]);

const InnerWorld: React.FC<{ shot: ShotSpec; mouthEnergy: number }> = ({ shot, mouthEnergy }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;

  const worldRoot = useMemo(() => new THREE.Group(), []);
  const skyRig = useMemo(() => new SkyAndLightRig(worldRoot, scene), [worldRoot, scene]);
  const setMgr = useMemo(() => new ModularSetManager(worldRoot), [worldRoot]);
  const castMgr = useMemo(() => new StageCastManager(worldRoot), [worldRoot]);

  const fx = useMemo(
    () => ({
      ink: new InkPass(scene, cam),
      lens: new LensBlur({ maxCoC: 22, nearScale: 1.2 }),
      bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(GRADES.day, 1),
    }),
    [scene, cam]
  );

  useEffect(() => () => fx.ink.dispose(), [fx]);

  const post = useMemo(
    () => (
      <EffectComposer multisampling={4}>
        <primitive object={fx.ink} dispose={null} />
        <primitive object={fx.lens.pre} dispose={null} />
        <primitive object={fx.lens.main} dispose={null} />
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
      </EffectComposer>
    ),
    [fx]
  );

  // Update 3D Camera
  const camState = camAtShotFrame(shot, f);
  cam.position.set(...camState.pos);
  cam.fov = camState.fov;
  cam.up.set(0, 1, 0);
  const lookV = new THREE.Vector3(...camState.look);
  cam.lookAt(lookV);
  if (camState.roll) {
    const fw = lookV.clone().sub(cam.position).normalize();
    cam.up.applyAxisAngle(fw, camState.roll);
    cam.lookAt(lookV);
  }
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  // Build / animate 3D Set & Lighting
  setMgr.ensureSet(shot, f);
  const isExterior = EXTERIOR_SETS.has(shot.set);
  skyRig.update(shot.mood, cam, lookV, f, isExterior);

  // Update 2D Bean-Head Billboards & FX in 3D World
  const rightV = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
  castMgr.update(f, fps, shot.mood, cam.position, rightV, skyRig.sunDir, shot.actors, shot.fx, mouthEnergy);
  noInkFallback(worldRoot);

  // Thin-lens Depth of Field focus distance along camera forward vector
  const fwd = new THREE.Vector3();
  cam.getWorldDirection(fwd);
  const fpt = shot.focusPoint ? new THREE.Vector3(...shot.focusPoint) : lookV.clone();
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = shot.dofInf;
  gradeFor(fx.grade, shot.mood);

  return (
    <>
      <primitive object={worldRoot} dispose={null} />
      {post}
    </>
  );
};

const ShotCanvas: React.FC<{ shot: ShotSpec; alpha: number; mouthEnergy: number }> = ({
  shot,
  alpha,
  mouthEnergy,
}) => {
  const inputProps = getInputProps() as { dpr?: number };
  return (
    <AbsoluteFill style={{ opacity: alpha }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        {...(inputProps?.dpr ? { dpr: inputProps.dpr } : {})}
        shadows
        gl={{
          antialias: false,
          stencil: false,
          powerPreference: "high-performance",
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 40, near: 0.2, far: 1200 }}
      >
        <InnerWorld shot={shot} mouthEnergy={mouthEnergy} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export const ToonShortMaster: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  const shots = manifest.shots;
  const activeShot = shots.find((s) => f >= s.startFrame && f < s.endFrame) ?? shots[shots.length - 1];

  // Crossfade calculation on shot boundaries
  const layers: Array<{ shot: ShotSpec; alpha: number }> = [];
  let flashOpacity = 0;

  const shotIdx = shots.indexOf(activeShot);
  const xf = activeShot.crossfadeFrames ?? 0;
  if (shotIdx > 0 && xf > 0 && f < activeShot.startFrame + xf) {
    const prevShot = shots[shotIdx - 1];
    const alpha = (f - activeShot.startFrame + 1) / (xf + 1);
    layers.push({ shot: prevShot, alpha: 1 });
    layers.push({ shot: activeShot, alpha });
  } else {
    layers.push({ shot: activeShot, alpha: 1 });
  }

  if (activeShot.flashOnEnter && f >= activeShot.startFrame && f < activeShot.startFrame + 4) {
    flashOpacity = [0.95, 0.72, 0.42, 0.16][f - activeShot.startFrame] ?? 0;
  }

  // Deterministic syllable mouth modulation when any word is currently spoken
  const activeWord = manifest.words.find((w) => f >= w.startFrame && f <= w.endFrame);
  const mouthEnergy = activeWord ? 0.35 + 0.6 * Math.abs(Math.sin((f - activeWord.startFrame) * 0.85)) : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#070b14" }}>
      {layers.map((l) => (
        <ShotCanvas key={l.shot.id} shot={l.shot} alpha={l.alpha} mouthEnergy={mouthEnergy} />
      ))}

      {flashOpacity > 0 && (
        <AbsoluteFill style={{ backgroundColor: "#ffffff", opacity: flashOpacity, pointerEvents: "none", zIndex: 40 }} />
      )}

      {!(manifest.verdict?.enabled && f >= manifest.verdict.startFrame) && <HudLayer shot={activeShot} frame={f} />}
      <VerdictPoll verdict={manifest.verdict} frame={f} />
      <CaptionLayer pages={manifest.captionPages} frame={f} fps={fps} />

      {manifest.audioMixFile && <Audio src={staticFile(manifest.audioMixFile)} volume={1.0} />}
    </AbsoluteFill>
  );
};
