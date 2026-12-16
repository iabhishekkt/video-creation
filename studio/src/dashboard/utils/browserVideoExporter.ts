import { inferBeatAction, inferWorldEnvironment } from "../../fern/AnimatedStoryScene";
import { inferCharacterVisuals } from "../../fern/storyArt";
import { FernEpisodeManifest } from "../../fern/types";

function pickSupportedRecorderMime(): { mimeType: string; ext: "mp4" | "webm" } {
  const cands: Array<{ mimeType: string; ext: "mp4" | "webm" }> = [
    { mimeType: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", ext: "mp4" },
    { mimeType: "video/mp4", ext: "mp4" },
    { mimeType: "video/webm;codecs=vp9,opus", ext: "webm" },
    { mimeType: "video/webm;codecs=vp8,opus", ext: "webm" },
    { mimeType: "video/webm", ext: "webm" },
  ];
  for (const c of cands) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: "", ext: "webm" };
}

function drawCanvasActor(
  ctx: CanvasRenderingContext2D,
  traits: ReturnType<typeof inferCharacterVisuals>,
  cx: number,
  cy: number,
  scale: number,
  facing: "left" | "right",
  frame: number,
  relFrame: number,
  durFrames: number,
  isSpeaking: boolean,
  action: ReturnType<typeof inferBeatAction>,
  seed: number
) {
  const progress = Math.max(0, Math.min(1, relFrame / Math.max(1, durFrames - 1)));
  const isWalking = action === "walk";
  const isKneeling = action === "kneel";
  const walkCycle = frame * 0.24 + seed * 1.5;
  const walkBobY = isWalking ? -Math.abs(Math.sin(walkCycle)) * 10 : isKneeling ? 40 : 0;
  const travelX = isWalking ? (-50 + 100 * progress) * (facing === "left" ? -1 : 1) : 0;
  const breath = Math.sin(frame * 0.085 + seed) * 4;
  const legL = isWalking ? Math.sin(walkCycle) * 0.42 : isKneeling ? -0.7 : 0;
  const legR = isWalking ? -Math.sin(walkCycle) * 0.42 : isKneeling ? 0.35 : 0;
  const armDeg =
    action === "hand_raise"
      ? -1.25 + Math.sin(frame * 0.12) * 0.08
      : isWalking
        ? -Math.sin(walkCycle) * 0.38
        : -0.3 + Math.sin(frame * 0.14 + seed) * (isSpeaking ? 0.22 : 0.07);

  ctx.save();
  ctx.translate(cx + travelX, cy + walkBobY);
  ctx.scale(scale * (facing === "left" ? -1 : 1), scale);

  // Sacred halo
  if (traits.hasHalo) {
    const grad = ctx.createRadialGradient(0, -78, 12, 0, -78, 114);
    grad.addColorStop(0, "rgba(253, 224, 71, 0.72)");
    grad.addColorStop(0.6, "rgba(245, 158, 11, 0.22)");
    grad.addColorStop(1, "rgba(245, 158, 11, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -78, 114, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs
  for (const [lx, ang] of [[-22, legL], [22, legR]] as const) {
    ctx.save();
    ctx.translate(lx, 128);
    ctx.rotate(ang);
    ctx.fillStyle = traits.domain === "biblical" ? "#451a03" : "#111827";
    ctx.strokeStyle = "#090b10";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-13, 0, 26, 92, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Lower tunic skirt
  if (traits.garmentStyle === "biblical_robe" || traits.garmentStyle === "mythic_silk") {
    ctx.fillStyle = traits.garmentPrimary;
    ctx.strokeStyle = "#120d08";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-62, 126);
    ctx.lineTo(-70, 218);
    ctx.lineTo(70, 218);
    ctx.lineTo(62, 126);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Torso
  ctx.save();
  ctx.translate(0, breath);
  ctx.fillStyle = traits.garmentPrimary;
  ctx.strokeStyle = "#090b10";
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-78, 140);
  ctx.quadraticCurveTo(-78, 22, -32, 8);
  ctx.lineTo(32, 8);
  ctx.quadraticCurveTo(78, 22, 78, 140);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cloak / Scarf drape
  ctx.fillStyle = traits.garmentSecondary;
  ctx.beginPath();
  ctx.moveTo(-60, 12);
  ctx.lineTo(58, 140);
  ctx.lineTo(78, 140);
  ctx.lineTo(34, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Leading Arm + optional staff
  ctx.save();
  ctx.translate(60, 28 + breath);
  ctx.rotate(armDeg);
  ctx.fillStyle = traits.garmentPrimary;
  ctx.strokeStyle = "#090b10";
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-14, 0, 28, 96, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = traits.skinBase;
  ctx.beginPath();
  ctx.arc(0, 98, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (traits.hasStaff) {
    ctx.fillStyle = "#78350f";
    ctx.fillRect(6, -120, 8, 230);
  }
  ctx.restore();

  // Head + Hair + Beard + Crown + Mouth
  ctx.save();
  ctx.translate(0, breath * 0.65);
  if (traits.hairStyle === "wavy_long" || traits.hairStyle === "bob_cut") {
    ctx.fillStyle = traits.hairColor;
    ctx.beginPath();
    ctx.roundRect(-52, -104, 104, 128, 28);
    ctx.fill();
  }
  ctx.fillStyle = traits.skinBase;
  ctx.strokeStyle = "#090b10";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, -68, 42, 48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (traits.hasBeard) {
    ctx.fillStyle = traits.hairColor;
    ctx.beginPath();
    ctx.ellipse(0, -40, 34, 24, 0, 0, Math.PI);
    ctx.fill();
  }

  // Eyes
  ctx.fillStyle = "#0b0f19";
  ctx.beginPath();
  ctx.ellipse(-18, -73, 6, 7.2, 0, 0, Math.PI * 2);
  ctx.ellipse(18, -73, 6, 7.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Speaking mouth
  const mouthOpen = isSpeaking ? 3 + Math.abs(Math.sin(frame * 0.68)) * 5 : 0;
  if (mouthOpen > 0.5) {
    ctx.fillStyle = "#230e14";
    ctx.beginPath();
    ctx.ellipse(0, -37, 8.5, mouthOpen, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = "#18120e";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-9, -37);
    ctx.quadraticCurveTo(0, -34, 9, -37);
    ctx.stroke();
  }

  if (traits.hasCrown) {
    ctx.fillStyle = "#f59e0b";
    ctx.strokeStyle = "#422006";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-36, -100);
    ctx.lineTo(-28, -128);
    ctx.lineTo(0, -138);
    ctx.lineTo(28, -128);
    ctx.lineTo(36, -100);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (traits.hasPeacockFeather) {
    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.ellipse(10, -162, 13, 19, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0ea5e9";
    ctx.beginPath();
    ctx.ellipse(10, -162, 7, 11, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

export async function exportManifestToVideoFile(
  manifest: FernEpisodeManifest,
  title: string,
  episodeNumber: number,
  onProgress: (pct: number) => void,
  signal?: AbortSignal
): Promise<{ filename: string; ext: string }> {
  const fps = 30;
  const width = 720;
  const height = 1280;
  const totalFrames = Math.max(60, manifest.totalFrames || 180);
  const durationMs = (totalFrames / fps) * 1000;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unsupported in this browser.");

  const { mimeType, ext } = pickSupportedRecorderMime();
  const canvasStream = canvas.captureStream(fps);
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

  let audioCtx: AudioContext | null = null;
  let audioSrc: AudioBufferSourceNode | null = null;
  if (manifest.audioMixFile) {
    try {
      const resp = await fetch(manifest.audioMixFile);
      if (resp.ok) {
        const arr = await resp.arrayBuffer();
        audioCtx = new AudioContext();
        const decoded = await audioCtx.decodeAudioData(arr);
        const dest = audioCtx.createMediaStreamDestination();
        audioSrc = audioCtx.createBufferSource();
        audioSrc.buffer = decoded;
        audioSrc.connect(dest);
        dest.stream.getAudioTracks().forEach((t) => tracks.push(t));
      }
    } catch {
      // Export silent video gracefully if audio fetch fails
    }
  }

  const combinedStream = new MediaStream(tracks);
  const recorder = new MediaRecorder(
    combinedStream,
    mimeType ? { mimeType, videoBitsPerSecond: 3_500_000 } : { videoBitsPerSecond: 3_500_000 }
  );
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const donePromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
    recorder.onerror = () => reject(new Error("Browser video recording failed."));
  });

  const renderFrame = (frame: number) => {
    const shots = manifest.shots || [];
    const shotIdx = Math.max(0, shots.findIndex((s) => frame >= s.startFrame && frame < s.endFrame));
    const shot = shots[shotIdx] || shots[shots.length - 1];
    if (!shot) return;

    const rel = Math.max(0, frame - shot.startFrame);
    const dur = Math.max(1, shot.endFrame - shot.startFrame);
    const castMap = manifest.cast || {};
    const cids =
      shot.presentCastIds && shot.presentCastIds.length > 0
        ? shot.presentCastIds
        : shot.speakerCastId && castMap[shot.speakerCastId]
          ? [shot.speakerCastId]
          : Object.keys(castMap).filter((k) => k !== "subject_01").slice(0, 2);
    const actorIds = cids.filter((id) => castMap[id]);
    const firstTraits = inferCharacterVisuals(castMap[actorIds[0]], 0);
    const blob = `${manifest.title || ""} ${shot.sceneDirective || ""} ${shot.scenePrompt || ""} ${shot.worldBackdrop || ""}`.toLowerCase();
    const envKind = inferWorldEnvironment(blob, firstTraits.domain);
    const isGold = envKind === "vedic_kurukshetra" || envKind === "biblical_city" || envKind === "desert_sinai";

    ctx.save();
    ctx.scale(width / 1080, height / 1920);

    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, 1920);
    sky.addColorStop(0, envKind === "sea_galilee" ? "#07142b" : isGold ? "#161b38" : "#070b14");
    sky.addColorStop(0.58, envKind === "sea_galilee" ? "#13355c" : isGold ? "#6b3d1e" : "#0f223d");
    sky.addColorStop(1, "#05070c");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1080, 1920);

    // Moving environment layer
    if (envKind === "sea_galilee") {
      const waveShift = (frame * 3.2) % 360;
      ctx.fillStyle = "#0c2d52";
      ctx.beginPath();
      ctx.moveTo(-360 + waveShift, 1060);
      for (let x = -360 + waveShift; x <= 1440; x += 180) {
        ctx.quadraticCurveTo(x + 90, 1015, x + 180, 1060);
      }
      ctx.lineTo(1440, 1920);
      ctx.lineTo(-360, 1920);
      ctx.closePath();
      ctx.fill();
    } else if (envKind === "vedic_kurukshetra") {
      ctx.fillStyle = "#1f140d";
      ctx.fillRect(0, 1140, 1080, 780);
      ctx.save();
      ctx.translate(220, 1175);
      ctx.rotate((frame * 1.45 * Math.PI) / 180);
      ctx.strokeStyle = "#d97706";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(0, 0, 104, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (envKind === "biblical_city" || envKind === "desert_sinai") {
      ctx.fillStyle = "#2c1d12";
      ctx.fillRect(0, 1140, 1080, 780);
    }

    // Characters
    const isSpeaking = (manifest.words || []).some((w) => w.beatId === shot.beatId && frame >= w.startFrame && frame <= w.endFrame);
    const action = inferBeatAction(shot, shotIdx);
    if (actorIds.length === 1) {
      drawCanvasActor(ctx, inferCharacterVisuals(castMap[actorIds[0]], shotIdx), 540, 990, 2.55, shotIdx % 2 === 1 ? "left" : "right", frame, rel, dur, isSpeaking, action, shotIdx);
    } else if (actorIds.length >= 2) {
      const sp = shot.speakerCastId || actorIds[0];
      drawCanvasActor(ctx, inferCharacterVisuals(castMap[actorIds[0]], 0), 345, 975, 2.42, "right", frame, rel, dur, isSpeaking && sp === actorIds[0], sp === actorIds[0] ? action : "speak_gesture", 0);
      drawCanvasActor(ctx, inferCharacterVisuals(castMap[actorIds[1]], 1), 735, 1015, 2.28, "left", frame, rel, dur, isSpeaking && sp === actorIds[1], sp === actorIds[1] ? action : "speak_gesture", 1);
    }

    // Floating particles
    ctx.fillStyle = isGold ? "#fde047" : "#bae6fd";
    for (let i = 0; i < 18; i++) {
      const px = ((i * 197 + 80) % 1020) + Math.sin(frame * 0.045 + i) * 28;
      const py = isGold ? 1880 - ((frame * (2.4 + (i % 4)) + i * 110) % 1920) : (frame * 5 + i * 95) % 1920;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Captions
    const page = (manifest.captionPages || []).find((p) => frame >= p.startFrame && frame < p.endFrame);
    if (page && page.words?.length) {
      const line = page.words.map((w) => w.text).join(" ");
      ctx.font = "900 54px sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 10;
      ctx.strokeStyle = "rgba(0,0,0,0.85)";
      ctx.strokeText(line, 540, 1590);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(line, 540, 1590);
    }
    ctx.restore();
  };

  recorder.start(250);
  if (audioSrc && audioCtx) {
    await audioCtx.resume();
    audioSrc.start(0);
  }

  const startTime = performance.now();
  await new Promise<void>((resolve, reject) => {
    const step = () => {
      if (signal?.aborted) {
        try { recorder.stop(); } catch {}
        reject(new Error("Export cancelled."));
        return;
      }
      const elapsed = performance.now() - startTime;
      const f = Math.min(totalFrames - 1, Math.floor((elapsed / 1000) * fps));
      renderFrame(f);
      onProgress(Math.min(99, Math.round((elapsed / durationMs) * 100)));
      if (elapsed >= durationMs) {
        onProgress(100);
        try { recorder.stop(); } catch {}
        resolve();
        return;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  if (audioSrc) {
    try { audioSrc.stop(); } catch {}
  }
  if (audioCtx) {
    try { await audioCtx.close(); } catch {}
  }

  const blob = await donePromise;
  const safeBase = (title || "rinoshek_story").replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "");
  const filename = `${safeBase || "rinoshek_story"}_Part${episodeNumber}.${ext}`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return { filename, ext };
}
