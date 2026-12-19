import { inferBeatAction, inferWorldEnvironment } from "../../fern/AnimatedStoryScene";
import { resolveFernAsset } from "../../fern/stageMeta";
import { inferCharacterVisuals, resolveShotCastIds } from "../../fern/storyArt";
import { FernEpisodeManifest, FernShotSpec } from "../../fern/types";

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

async function preloadShotImages(manifest: FernEpisodeManifest): Promise<Map<string, HTMLImageElement>> {
  const map = new Map<string, HTMLImageElement>();
  const urls = Array.from(
    new Set(
      (manifest.shots || [])
        .map((s) => (s.sceneAssetUrl ? resolveFernAsset(s.sceneAssetUrl) : ""))
        .filter((u) => Boolean(u && !u.endsWith(".svg")))
    )
  );
  await Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => {
            map.set(url, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = url;
        })
    )
  );
  return map;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  scale: number,
  dx = 0,
  dy = 0
) {
  const iw = img.naturalWidth || 576;
  const ih = img.naturalHeight || 1024;
  const targetRatio = 1080 / 1920;
  const imgRatio = iw / ih;
  let drawW = 1080;
  let drawH = 1920;
  if (imgRatio > targetRatio) {
    drawH = 1920;
    drawW = 1920 * imgRatio;
  } else {
    drawW = 1080;
    drawH = 1080 / imgRatio;
  }
  ctx.save();
  ctx.translate(540 + dx, 960 + dy);
  ctx.scale(scale, scale);
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(cand).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = cand;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawCutawayScene(
  ctx: CanvasRenderingContext2D,
  shot: FernShotSpec,
  manifest: FernEpisodeManifest,
  imgMap: Map<string, HTMLImageElement>,
  frame: number,
  rel: number,
  dur: number
): boolean {
  const mode = shot.visualMode || "ai_scene";
  const t = Math.min(1, rel / Math.max(1, dur - 1));

  if (mode === "stat_chart") {
    ctx.fillStyle = "#f3efe4";
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.fillStyle = "#fbf8f1";
    ctx.strokeStyle = "rgba(15,23,42,0.14)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(80, 380, 920, 820, 34);
    ctx.fill();
    ctx.stroke();

    const data = shot.chartData;
    ctx.fillStyle = "#64748b";
    ctx.font = "700 26px monospace";
    ctx.fillText((data?.subtitle || "TREND SNAPSHOT").toUpperCase(), 130, 455);
    ctx.fillStyle = "#0f172a";
    ctx.font = "900 54px sans-serif";
    ctx.fillText((data?.title || manifest.title || "TURNING POINT").slice(0, 26).toUpperCase(), 130, 525);

    if (data?.highlightRank) {
      ctx.save();
      ctx.translate(870, 480);
      ctx.rotate(-0.06);
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 6;
      ctx.strokeRect(-72, -44, 144, 80);
      ctx.fillStyle = "#dc2626";
      ctx.font = "900 44px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(data.highlightRank, 0, 12);
      ctx.restore();
    }

    const pts = data?.points?.length ? data.points : [
      { label: "START", value: 18 },
      { label: "DIP", value: 12 },
      { label: "PIVOT", value: 52 },
      { label: "PEAK", value: 94 },
    ];
    const drawProg = Math.min(1, rel / Math.max(12, Math.min(dur - 4, 34)));
    const xs = pts.map((_, i) => 170 + (i / Math.max(1, pts.length - 1)) * 740);
    const ys = pts.map((p) => 1040 - (Math.max(0, Math.min(100, p.value)) / 100) * 380);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    const maxSeg = Math.max(1, Math.floor(drawProg * (pts.length - 1)));
    ctx.moveTo(xs[0], ys[0]);
    for (let i = 1; i <= maxSeg; i += 1) {
      ctx.lineTo(xs[i], ys[i]);
    }
    ctx.stroke();

    for (let i = 0; i < pts.length; i += 1) {
      ctx.fillStyle = "#fbf8f1";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(xs[i], ys[i], 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#475569";
      ctx.font = "700 24px monospace";
      ctx.textAlign = "center";
      ctx.fillText(pts[i].label, xs[i], 1110);
    }
    ctx.textAlign = "left";
    return true;
  }

  if (mode === "document_card" || mode === "kinetic_stamp") {
    ctx.fillStyle = "#f3efe4";
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(15,23,42,0.12)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(96, 420, 888, 760, 28);
    ctx.fill();
    ctx.stroke();

    const doc = shot.documentData;
    ctx.fillStyle = "#2563eb";
    ctx.font = "700 24px monospace";
    ctx.fillText((doc?.kind || "RECORD").toUpperCase(), 148, 492);
    ctx.fillStyle = "#0f172a";
    ctx.font = "900 48px sans-serif";
    const subLines = wrapLines(ctx, doc?.subject || shot.hudHeader || "TURNING POINT", 780).slice(0, 2);
    subLines.forEach((ln, i) => ctx.fillText(ln, 148, 565 + i * 56));
    ctx.fillStyle = "#334155";
    ctx.font = "500 34px sans-serif";
    const bodyLines = wrapLines(ctx, doc?.body || shot.sceneDirective || "", 780).slice(0, 6);
    bodyLines.forEach((ln, i) => ctx.fillText(ln, 148, 710 + i * 48));

    if (doc?.stampText) {
      ctx.save();
      ctx.translate(790, 515);
      ctx.rotate(-0.08);
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 5;
      ctx.strokeRect(-110, -34, 220, 64);
      ctx.fillStyle = "#dc2626";
      ctx.font = "900 28px monospace";
      ctx.textAlign = "center";
      ctx.fillText(doc.stampText, 0, 10);
      ctx.restore();
    }
    return true;
  }

  if (mode === "media_player") {
    ctx.fillStyle = "#090d16";
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.fillStyle = "rgba(30,41,59,0.92)";
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(100, 520, 880, 520, 36);
    ctx.fill();
    ctx.stroke();

    const mp = shot.mediaPlayerData;
    ctx.fillStyle = "#fbbf24";
    ctx.font = "700 24px monospace";
    ctx.fillText((mp?.subtitle || "NOW PLAYING").toUpperCase(), 156, 595);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "900 50px sans-serif";
    ctx.fillText((mp?.title || manifest.title || "Track").slice(0, 26), 156, 700);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 32px sans-serif";
    ctx.fillText((mp?.artist || "Original Story").slice(0, 32), 156, 760);

    const pct = Math.min(0.95, 0.35 + t * 0.35);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.roundRect(156, 875, 768, 14, 7);
    ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.roundRect(156, 875, 768 * pct, 14, 7);
    ctx.fill();
    return true;
  }

  if (mode === "polaroid_outro") {
    ctx.fillStyle = "#090d16";
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.save();
    ctx.translate(540, 820);
    ctx.rotate(-0.04);
    ctx.fillStyle = "#faf7f0";
    ctx.beginPath();
    ctx.roundRect(-370, -450, 740, 900, 18);
    ctx.fill();

    const resolvedUrl = shot.sceneAssetUrl ? resolveFernAsset(shot.sceneAssetUrl) : "";
    const photo = resolvedUrl ? imgMap.get(resolvedUrl) : undefined;
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-332, -412, 664, 520);
    if (photo) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-332, -412, 664, 520);
      ctx.clip();
      ctx.drawImage(photo, -332, -412, 664, 520);
      ctx.restore();
    }

    const pol = shot.polaroidData;
    ctx.fillStyle = "#dc2626";
    ctx.font = "700 24px monospace";
    ctx.textAlign = "center";
    ctx.fillText(pol?.dateLabel || "COMMENT BELOW", 0, 180);
    ctx.fillStyle = "#0f172a";
    ctx.font = "900 44px sans-serif";
    const qLines = wrapLines(ctx, pol?.question || shot.sceneDirective || "What would you do?", 640).slice(0, 3);
    qLines.forEach((ln, i) => ctx.fillText(ln, 0, 245 + i * 52));
    ctx.restore();
    ctx.textAlign = "left";
    return true;
  }

  if (mode === "phone_ui") {
    ctx.fillStyle = "#070b14";
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.fillStyle = "#0e131f";
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(120, 420, 840, 740, 34);
    ctx.fill();
    ctx.stroke();

    const msgs = (shot.overlayData?.phoneMessages || shot.storyInsert?.messages || [{ sender: "Message", text: shot.sceneDirective || "New alert", incoming: true }]).slice(0, 3);
    let y = 510;
    for (const m of msgs) {
      ctx.fillStyle = m.incoming ? "#1e293b" : "#2563eb";
      ctx.beginPath();
      ctx.roundRect(m.incoming ? 170 : 310, y, 560, 140, 24);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.font = "700 20px monospace";
      ctx.fillText(m.sender || "", (m.incoming ? 170 : 310) + 26, y + 40);
      ctx.fillStyle = "#ffffff";
      ctx.font = "600 30px sans-serif";
      const lines = wrapLines(ctx, m.text || "", 500).slice(0, 2);
      lines.forEach((ln, li) => ctx.fillText(ln, (m.incoming ? 170 : 310) + 26, y + 84 + li * 36));
      y += 170;
    }
    return true;
  }

  if (mode === "choice_split") {
    ctx.fillStyle = "#070b14";
    ctx.fillRect(0, 0, 1080, 1920);
    const choices = shot.overlayData?.voteChoices || [
      shot.cliffhangerPoll?.optionA || "OPTION A",
      shot.cliffhangerPoll?.optionB || "OPTION B",
    ];
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 54px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(shot.overlayData?.topPill || shot.cliffhangerPoll?.prompt || "CHOOSE YOUR MOVE", 540, 560);
    choices.slice(0, 2).forEach((ch, idx) => {
      const bx = idx === 0 ? 110 : 560;
      ctx.fillStyle = idx === 0 ? "rgba(56,189,248,0.18)" : "rgba(239,68,68,0.18)";
      ctx.strokeStyle = idx === 0 ? "#38bdf8" : "#ef4444";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(bx, 660, 410, 320, 26);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 42px sans-serif";
      const cLines = wrapLines(ctx, ch, 360).slice(0, 3);
      cLines.forEach((ln, li) => ctx.fillText(ln, bx + 205, 800 + li * 50));
    });
    ctx.textAlign = "left";
    return true;
  }

  void frame;
  void inferCharacterVisuals;
  void inferBeatAction;
  return false;
}

function drawAnimatedStoryScene2D(
  ctx: CanvasRenderingContext2D,
  shot: FernShotSpec,
  manifest: FernEpisodeManifest,
  shotIdx: number,
  frame: number,
  rel: number,
  dur: number,
) {
  const artBible = manifest.worldStyleBible;
  const blob = [
    manifest.title,
    shot.sceneDirective,
    shot.scenePrompt,
    shot.worldBackdrop,
    artBible?.artDirection,
    artBible?.environmentArchetype,
    artBible?.colorPalette,
    shot.moodGrade,
    shot.mood,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const castMap = manifest.cast || {};
  const actorIds = resolveShotCastIds(shot, castMap);
  const firstTraits = inferCharacterVisuals(castMap[actorIds[0]], 0, artBible);
  const envKind = inferWorldEnvironment(blob, firstTraits.domain);

  const palettes: Record<string, [string, string, string, string]> = {
    vedic_kurukshetra: ["#171535", "#7c3f1d", "#f59e0b", "#2a170c"],
    ancient_battlefield: ["#1d0d14", "#6e2318", "#f97316", "#23120e"],
    greek_studio: ["#1b2b48", "#8f6940", "#fde047", "#342419"],
    sea_galilee: ["#07142b", "#13355c", "#38bdf8", "#081c36"],
    biblical_city: ["#181d38", "#6b4123", "#f59e0b", "#3d2616"],
    desert_sinai: ["#0a1026", "#4c2b1a", "#f59e0b", "#2c180b"],
    forest_campfire: ["#060d18", "#162d26", "#fb923c", "#0c1713"],
    scifi_cosmos: ["#050314", "#1b1448", "#a855f7", "#0b0a1f"],
    ocean_pier: ["#171b3d", "#8b3f44", "#fb923c", "#101b36"],
    noir_city: ["#070b14", "#0f223d", "#38bdf8", "#0b111e"],
  };
  const [skyTop, skyMid, horizonCol, groundTop] = palettes[envKind] || palettes.noir_city;
  const bg = ctx.createLinearGradient(0, 0, 0, 1920);
  bg.addColorStop(0, skyTop);
  bg.addColorStop(0.56, skyMid);
  bg.addColorStop(1, groundTop);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1920);

  // Sun / glow orb
  const sunX = shotIdx % 2 === 0 ? 740 : 340;
  const rg = ctx.createRadialGradient(sunX, 410, 20, sunX, 410, 280);
  rg.addColorStop(0, horizonCol);
  rg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = rg;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(sunX, 410, 280, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Ground plane
  ctx.fillStyle = groundTop;
  ctx.fillRect(0, 1130, 1080, 790);

  // Battlefield marching soldiers + spears + shields + banners + flying arrows
  if (envKind === "vedic_kurukshetra" || envKind === "ancient_battlefield") {
    for (let i = 0; i < 14; i++) {
      const left = i < 7;
      const lane = i % 7;
      const dir = left ? 1 : -1;
      const wp = frame * 0.22 + i * 0.9;
      const sx = (left ? 45 + lane * 56 : 700 + lane * 56) + Math.sin(frame * 0.02 + i * 0.7) * 18 * dir;
      const sy = 1110 + (lane % 3) * 26 - Math.abs(Math.sin(wp)) * 7;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(dir, 1);
      ctx.strokeStyle = "#1c1917";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-7, 26);
      ctx.lineTo(-10 + Math.sin(wp) * 10, 62);
      ctx.moveTo(7, 26);
      ctx.lineTo(10 - Math.sin(wp) * 10, 62);
      ctx.stroke();
      ctx.fillStyle = left ? (envKind === "vedic_kurukshetra" ? "#7c2d12" : "#334155") : "#450a0a";
      ctx.fillRect(-13, -10, 26, 40);
      ctx.fillStyle = "#c88d65";
      ctx.beginPath();
      ctx.arc(0, -22, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#94a3b8";
      ctx.beginPath();
      ctx.arc(0, -24, 12, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(10, 30);
      ctx.lineTo(28, -68);
      ctx.stroke();
      ctx.fillStyle = left ? "#d97706" : "#991b1b";
      ctx.beginPath();
      ctx.ellipse(-13, 12, 10, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      if (lane === 1 || lane === 5) {
        ctx.fillStyle = left ? "#ea580c" : "#dc2626";
        ctx.beginPath();
        ctx.moveTo(-10, -88);
        ctx.lineTo(30, -76 + Math.sin(frame * 0.2 + i) * 8);
        ctx.lineTo(-10, -58);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    for (let a = 0; a < 6; a++) {
      const lr = a % 2 === 0;
      const cyc = ((frame * (16 + (a % 3) * 4) + a * 220) % 1300) - 100;
      const ax = lr ? cyc : 1080 - cyc;
      const ay = 490 + a * 48 - Math.sin((cyc / 1200) * Math.PI) * 100;
      ctx.save();
      ctx.translate(ax, ay);
      if (!lr) ctx.scale(-1, 1);
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-40, 0);
      ctx.lineTo(28, 0);
      ctx.stroke();
      ctx.restore();
    }
  } else if (envKind === "greek_studio") {
    ctx.fillStyle = "rgba(214,211,209,0.68)";
    ctx.fillRect(90, 360, 105, 820);
    ctx.fillRect(880, 360, 105, 820);
    const bil = Math.sin(frame * 0.1) * 16;
    ctx.fillStyle = "#6d28d9";
    ctx.beginPath();
    ctx.moveTo(430, 640);
    ctx.lineTo(650, 640);
    ctx.lineTo(650 + bil, 940);
    ctx.lineTo(430 + bil * 0.4, 940);
    ctx.closePath();
    ctx.fill();
  } else if (envKind === "forest_campfire") {
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.moveTo(506, 1220);
    ctx.quadraticCurveTo(540, 1090 + Math.sin(frame * 0.4) * 14, 574, 1220);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(540, 1200, 18, 0, Math.PI * 2);
    ctx.fill();
  } else if (envKind === "scifi_cosmos") {
    ctx.fillStyle = "rgba(76,29,149,0.6)";
    ctx.beginPath();
    ctx.arc(820, 460, 165, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw animated story cast members
  const progress = Math.max(0, Math.min(1, rel / Math.max(1, dur - 1)));
  const action = inferBeatAction(shot, shotIdx);
  const drawActor = (cid: string, cx: number, cy: number, sc: number, facing: 1 | -1, seed: number) => {
    const ch = castMap[cid];
    if (!ch) return;
    const tr = inferCharacterVisuals(ch, seed, artBible);
    const isWalk = action === "walk" || action === "charge";
    const isKneel = action === "kneel";
    const wc = frame * (action === "charge" ? 0.34 : 0.24) + seed * 1.5;
    const tx = isWalk ? (-40 + progress * 80) * facing : 0;
    const bob = isWalk ? -Math.abs(Math.sin(wc)) * 12 : isKneel ? 44 : 0;
    const isSpk = (shot.speakerCastId || actorIds[0]) === cid;
    ctx.save();
    ctx.translate(cx + tx, cy + bob);
    ctx.scale(sc * facing, sc);
    // Shadow
    ctx.fillStyle = "rgba(5,7,12,0.5)";
    ctx.beginPath();
    ctx.ellipse(0, isKneel ? 168 : 220, 74, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Halo
    if (tr.hasHalo) {
      const hg = ctx.createRadialGradient(0, -78, 12, 0, -78, 115);
      hg.addColorStop(0, "rgba(253,224,71,0.75)");
      hg.addColorStop(1, "rgba(253,224,71,0)");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(0, -78, 115, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cape
    if (tr.hasCape) {
      ctx.fillStyle = tr.capeColor;
      ctx.beginPath();
      ctx.moveTo(-45, 16);
      ctx.quadraticCurveTo(-92 + Math.sin(frame * 0.14) * 14, 120, -82 + Math.sin(frame * 0.14) * 18, 200);
      ctx.lineTo(12, 188);
      ctx.closePath();
      ctx.fill();
    }
    // Legs
    ctx.fillStyle = "#1e293b";
    ctx.save();
    ctx.translate(-20, 128);
    ctx.rotate((isWalk ? Math.sin(wc) * 0.38 : isKneel ? -0.7 : 0));
    ctx.fillRect(-12, 0, 24, 88);
    ctx.restore();
    ctx.save();
    ctx.translate(20, 128);
    ctx.rotate((isWalk ? -Math.sin(wc) * 0.38 : isKneel ? 0.4 : 0));
    ctx.fillRect(-12, 0, 24, 88);
    ctx.restore();
    // Torso
    ctx.fillStyle = tr.garmentPrimary;
    ctx.strokeStyle = "#090b10";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-70, 8, 140, 134, 28);
    ctx.fill();
    ctx.stroke();
    // Leading arm
    ctx.save();
    ctx.translate(58, 28);
    ctx.rotate(action === "hand_raise" ? -1.35 : action === "charge" ? -1.4 + Math.sin(frame * 0.32) * 0.5 : -0.35 + Math.sin(frame * 0.14) * (isSpk ? 0.25 : 0.08));
    ctx.fillStyle = tr.garmentPrimary;
    ctx.fillRect(-12, 0, 24, 92);
    ctx.fillStyle = tr.skinBase;
    ctx.beginPath();
    ctx.arc(0, 96, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Head
    ctx.fillStyle = tr.skinBase;
    ctx.strokeStyle = "#090b10";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -68, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Beard
    if (tr.hasBeard) {
      ctx.fillStyle = tr.hairColor;
      ctx.beginPath();
      ctx.arc(0, -56, 36, 0.15, Math.PI - 0.15);
      ctx.fill();
    }
    // Crown / Peacock
    if (tr.hasCrown) {
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.moveTo(-36, -98);
      ctx.lineTo(-26, -128);
      ctx.lineTo(0, -138);
      ctx.lineTo(26, -128);
      ctx.lineTo(36, -98);
      ctx.closePath();
      ctx.fill();
    }
    if (tr.hasPeacockFeather) {
      ctx.fillStyle = "#10b981";
      ctx.beginPath();
      ctx.ellipse(12, -158, 12, 18, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Eyes + mouth
    ctx.fillStyle = "#090b10";
    ctx.beginPath();
    ctx.arc(-16, -72, 6, 0, Math.PI * 2);
    ctx.arc(16, -72, 6, 0, Math.PI * 2);
    ctx.fill();
    const openMouth = isSpk && Math.abs(Math.sin(frame * 0.55)) > 0.38;
    if (openMouth) {
      ctx.fillStyle = "#230e14";
      ctx.beginPath();
      ctx.ellipse(0, -40, 8, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = "#18120e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-9, -40);
      ctx.lineTo(9, -40);
      ctx.stroke();
    }
    ctx.restore();
  };

  if (actorIds.length === 1) {
    drawActor(actorIds[0], 540, 1000, 2.35, shotIdx % 2 === 1 ? -1 : 1, shotIdx);
  } else if (actorIds.length >= 2) {
    drawActor(actorIds[0], 330, 990, 2.15, 1, 0);
    drawActor(actorIds[1], 750, 1010, 2.12, -1, 1);
  }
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

  onProgress(2);
  const imgMap = await preloadShotImages(manifest);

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
    const progress = Math.max(0, Math.min(1, rel / Math.max(1, dur - 1)));

    ctx.save();
    ctx.scale(width / 1080, height / 1920);

    const renderedCutaway = drawCutawayScene(ctx, shot, manifest, imgMap, frame, rel, dur);
    if (!renderedCutaway) {
      const resolvedUrl = shot.sceneAssetUrl ? resolveFernAsset(shot.sceneAssetUrl) : "";
      const img = resolvedUrl ? imgMap.get(resolvedUrl) : undefined;
      if (img) {
        let sc = 1.0 + progress * 0.12;
        let dx = 0;
        let dy = 0;
        if (shot.cameraMotion === "crash_zoom") {
          const zt = Math.min(1, rel / 10);
          sc = 1.24 - zt * 0.24;
        } else if (shot.cameraMotion === "pan_left") {
          sc = 1.12;
          dx = 30 - progress * 60;
        } else if (shot.cameraMotion === "pan_right") {
          sc = 1.12;
          dx = -30 + progress * 60;
        } else if (shot.cameraMotion === "handheld_shake") {
          sc = 1.08;
          dx = Math.sin(rel * 1.15) * 5.5;
          dy = Math.cos(rel * 0.92) * 4.5;
        }
        drawCoverImage(ctx, img, sc, dx, dy);
      } else {
        drawAnimatedStoryScene2D(ctx, shot, manifest, shotIdx, frame, rel, dur);
      }

      // Vignette for crisp typography
      const vig = ctx.createLinearGradient(0, 0, 0, 1920);
      vig.addColorStop(0, "rgba(4,6,11,0.52)");
      vig.addColorStop(0.28, "rgba(4,6,11,0.03)");
      vig.addColorStop(0.68, "rgba(4,6,11,0.06)");
      vig.addColorStop(1, "rgba(4,6,11,0.82)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, 1080, 1920);

      // Subtle atmospheric motes
      const isGold = (shot.moodGrade || "").includes("gold");
      ctx.fillStyle = isGold ? "#fde047" : "#bae6fd";
      for (let i = 0; i < 14; i += 1) {
        const px = ((i * 197 + 80) % 1020) + Math.sin(frame * 0.045 + i) * 24;
        const py = isGold ? 1880 - ((frame * 2.4 + i * 130) % 1920) : (frame * 4.5 + i * 130) % 1920;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Slanted Editorial Label Tape
    if (shot.labelTape && shot.labelTape.trim()) {
      ctx.save();
      ctx.translate(100, 260);
      ctx.rotate(-0.04);
      ctx.font = "900 32px sans-serif";
      const lbl = shot.labelTape.toUpperCase();
      const tw = ctx.measureText(lbl).width + 44;
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.roundRect(0, -34, tw, 54, 8);
      ctx.fill();
      ctx.fillStyle = "#090d16";
      ctx.fillText(lbl, 22, 4);
      ctx.restore();
    }

    // Clean Gold-Highlighted Word Captions (No orange box)
    const page = (manifest.captionPages || []).find((p) => frame >= p.startFrame && frame < p.endFrame);
    if (page && page.words?.length) {
      ctx.font = "900 54px sans-serif";
      const wordWidths = page.words.map((w) => ctx.measureText(w.text).width);
      const gap = 16;
      const totalW = wordWidths.reduce((a, b) => a + b, 0) + gap * (page.words.length - 1);
      let cx = 540 - totalW / 2;
      const cy = 1615;
      ctx.textAlign = "left";
      for (let wi = 0; wi < page.words.length; wi += 1) {
        const w = page.words[wi];
        const isActive = frame >= w.startFrame && frame <= w.endFrame;
        ctx.lineWidth = 10;
        ctx.strokeStyle = "rgba(4,6,11,0.95)";
        ctx.strokeText(w.text, cx, cy);
        ctx.fillStyle = isActive || w.isHighlight ? "#facc15" : "#ffffff";
        ctx.fillText(w.text, cx, cy);
        cx += wordWidths[wi] + gap;
      }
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
