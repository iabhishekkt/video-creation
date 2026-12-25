import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { StoryFrame, backdropScale, storyBackdrop } from "../../fern/AnimatedStoryScene";
import { ensureFernFontsLoaded } from "../../fern/fonts";
import { drawHud, shotIndexAt } from "../../fern/HudOverlay";
import { resolveFernAsset } from "../../fern/stageMeta";
import type { FernEpisodeManifest, FernShotSpec } from "../../fern/types";

const raster = (url = "") => url && !/\.svg($|[?#])|^data:image\/svg/i.test(url) ? resolveFernAsset(url) : "";
async function preloadShotImages(manifest: FernEpisodeManifest): Promise<Map<string, HTMLImageElement>> {
  const map = new Map<string, HTMLImageElement>();
  const urls = Array.from(
    new Set(
      (manifest.shots || [])
        .map((s) => {
          if (s.visualMode === "video_clip" && s.clipVideoUrl) return "";
          if (s.visualMode === "polaroid_outro") return raster(s.sceneAssetUrl);
          if (s.visualMode && !["ai_scene","generated_scene","legacy_2d","3d_stage","video_clip"].includes(s.visualMode)) return "";
          const backdrop = storyBackdrop(s,manifest);
          return raster(s.sceneAssetUrl) || (backdrop ? resolveFernAsset(backdrop) : "");
        })
        .filter((u) => Boolean(u && !u.endsWith(".svg")))
    )
  );
  await Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve,reject) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => {
            map.set(url, img);
            resolve();
          };
          img.onerror = () => reject(new Error("Scene image unavailable. Regenerate the shot before exporting."));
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

  return false;
}

async function loadClipFrame(clip: HTMLVideoElement, path: string, seconds: number) {
  const wait = (event:string) => new Promise<void>((resolve,reject)=>{
    const timer=setTimeout(()=>finish(false),15000);
    const finish=(ok:boolean)=>{
      clearTimeout(timer);
      clip.onerror=null; clip.removeEventListener(event,ready);
      if(ok) resolve(); else reject(new Error("Could not read the source video. Check the clip and try again."));
    };
    const ready=()=>finish(true);
    clip.addEventListener(event,ready);clip.onerror=()=>finish(false);
  });
  if (clip.getAttribute("src")!==path) {
    const ready=wait("loadeddata");
    clip.src=path;
    await ready;
  }
  const time=Math.min(seconds,Math.max(0,clip.duration-.04));
  if(Math.abs(clip.currentTime-time)>.0001) {
    const seek=wait("seeked");
    clip.currentTime=time;
    await seek;
  }
}

export async function encodeEpisode(
  manifest: FernEpisodeManifest, onProgress: (pct:number)=>void, signal?: AbortSignal
) {
  const {CanvasSource,AudioBufferSource,Output,BufferTarget,Mp4OutputFormat,WebMOutputFormat,
    canEncodeAudio,canEncodeVideo} = await import("mediabunny");
  const fps=manifest.fps || 30;
  const total=manifest.totalFrames;
  if(!manifest.shots.length || !(total>0)) throw new Error("Add a shot before exporting.");
  const width=1080, height=1920, bitrate=12_000_000;
  const canvas=document.createElement("canvas");
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d",{alpha:false});
  if(!ctx) throw new Error("Canvas is unavailable.");
  onProgress(1);
  const imgs=await preloadShotImages(manifest);
  await ensureFernFontsLoaded();
  await document.fonts.ready;
  let audio: AudioBuffer | undefined;
  if(manifest.audioMixFile) {
    try {
      const res=await fetch(resolveFernAsset(manifest.audioMixFile),{signal});
      if(!res.ok) throw new Error("Missing mix");
      const mix=new OfflineAudioContext(2,Math.ceil(total*48000/fps),48000);
      const track=mix.createBufferSource();
      track.buffer=await mix.decodeAudioData(await res.arrayBuffer());
      track.connect(mix.destination);
      track.start(0);
      audio=await mix.startRendering();
    } catch {
      signal?.throwIfAborted();
      throw new Error("Could not load the soundtrack. Sync Audio before downloading.");
    }
  }
  const mp4=await canEncodeVideo("avc",{width,height,bitrate}) &&
    (!audio || await canEncodeAudio("aac",{numberOfChannels:2,sampleRate:48000,bitrate:192000}));
  if(!mp4 && !(await canEncodeVideo("vp9",{width,height,bitrate}) && (!audio || await canEncodeAudio("opus"))))
    throw new Error("HD encoding requires WebCodecs. Use a recent desktop Chrome or the full-render server.");
  const target=new BufferTarget();
  const output=new Output({format:mp4?new Mp4OutputFormat({fastStart:"in-memory"}):new WebMOutputFormat(),target});
  const video=new CanvasSource(canvas,{codec:mp4?"avc":"vp9",bitrate,keyFrameInterval:2});
  output.addVideoTrack(video,{frameRate:fps});
  const sound=audio ? new AudioBufferSource({codec:mp4?"aac":"opus",bitrate:192000}) : null;
  if(sound) output.addAudioTrack(sound);
  const clip=document.createElement("video");
  clip.crossOrigin="anonymous";clip.muted=true;
  const mount=document.createElement("div");
  const root=createRoot(mount);
  const xml=new XMLSerializer();
  const image=new Image();
  try {
    await output.start();
    if(sound && audio) {await sound.add(audio);sound.close();}
    for(let frame=0;frame<total;frame++){
      signal?.throwIfAborted();
      const resolvedIdx=shotIndexAt(manifest,frame);
      const shot=manifest.shots[resolvedIdx];
      const relFrame=Math.max(0,frame-shot.startFrame);
      const durFrames=Math.max(1,shot.endFrame-shot.startFrame);
      const progress=Math.min(1,relFrame/Math.max(1,durFrames-1));
      const props={manifest,shot,resolvedIdx,frame,relFrame};
      ctx.save();
      ctx.fillStyle="#090d19";ctx.fillRect(0,0,width,height);
      if(!drawCutawayScene(ctx,shot,manifest,imgs,frame,relFrame,durFrames)){
        const img=imgs.get(raster(shot.sceneAssetUrl));
        if(shot.visualMode==="video_clip" && shot.clipVideoUrl){
          await loadClipFrame(clip,resolveFernAsset(shot.clipVideoUrl),relFrame/fps);
          const sc=Math.max(width/clip.videoWidth,height/clip.videoHeight);
          ctx.drawImage(clip,(width-clip.videoWidth*sc)/2,(height-clip.videoHeight*sc)/2,clip.videoWidth*sc,clip.videoHeight*sc);
        } else if(img){
          const motion=shot.cameraMotion;
          const pan=motion==="pan_left"?1:motion==="pan_right"?-1:0;
          const shake=motion==="handheld_shake";
          const z=motion==="crash_zoom"?1+.24*Math.pow(1-Math.min(1,relFrame/10),3)
            :motion?.startsWith("static")?1:pan?1.12:shake?1.08:1+.12*progress;
          drawCoverImage(ctx,img,z,shake?Math.sin(relFrame*1.15)*5.5:pan*(32-64*progress),shake?Math.cos(relFrame*.92)*4.5:0);
        } else {
          const backdrop=storyBackdrop(shot,manifest);
          const plate=backdrop && imgs.get(resolveFernAsset(backdrop));
          if(plate) drawCoverImage(ctx,plate,backdropScale(shot,frame));
          const isSpeaking=manifest.words.some(w=>w.beatId===shot.beatId && frame>=w.startFrame && frame<=w.endFrame);
          const peaks=manifest.waveformPeaks||[];
          const speechAmp=isSpeaking?Math.max(.2,Math.min(1,peaks[Math.floor(frame*peaks.length/total)]??.55)):0;
          flushSync(()=>root.render(createElement(StoryFrame,{...props,durFrames,isSpeaking,speechAmp})));
          const markup=xml.serializeToString(mount.firstElementChild!);
          const url=URL.createObjectURL(new Blob([markup],{type:"image/svg+xml"}));
          try {
            image.src=url;
            await image.decode();
            ctx.drawImage(image,0,0);
          } finally {URL.revokeObjectURL(url);}
        }
        const shade=ctx.createLinearGradient(0,0,0,height);
        shade.addColorStop(0,"#04060b85");shade.addColorStop(.26,"#04060b08");
        shade.addColorStop(.64,"#04060b0f");shade.addColorStop(1,"#04060bcc");
        ctx.fillStyle=shade;ctx.fillRect(0,0,width,height);
      }
      ctx.restore();
      const page=manifest.captionPages.find(p=>frame>=p.startFrame && frame<p.endFrame);
      drawHud(ctx,{...props,page,isColdOpenPhase:(manifest.episodeNumber||1)>1 && frame<(manifest.coldOpenEndFrame||0)});
      await video.add(frame/fps,1/fps,{keyFrame:relFrame===0});
      if(frame%5===0) onProgress(2+Math.floor(frame/total*97));
    }
    video.close();
    await output.finalize();
    onProgress(100);
    const ext=mp4?"mp4":"webm";
    return {blob:new Blob([target.buffer!],{type:"video/"+ext}),ext};
  } catch(error) {
    if(output.state==="started") await output.cancel();
    throw error;
  } finally {
    root.unmount();
    clip.removeAttribute("src");clip.load();
  }
}

export async function exportManifestToVideoFile(
  manifest: FernEpisodeManifest, title: string, episodeNumber: number,
  onProgress: (pct: number) => void, signal?: AbortSignal
) {
  const {blob,ext}=await encodeEpisode(manifest,onProgress,signal);
  const safeBase=(title||"").replace(/[^a-z0-9]+/gi,"_").replace(/^_+|_+$/g,"");
  const filename=`${safeBase||"rinoshek_story"}_Part${episodeNumber}.${ext}`;
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");
  a.href=url;a.download=filename;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  return {filename,ext};
}
