import React from "react";
import { ensureFernFontsLoaded, FERN_FONTS } from "./fonts";
import type { CaptionPage, FernEpisodeManifest, FernShotSpec } from "./types";

export type HudOverlayProps = {
  shot: FernShotSpec;
  manifest: FernEpisodeManifest;
  resolvedIdx: number;
  frame: number;
  relFrame: number;
  page?: CaptionPage;
  isColdOpenPhase?: boolean;
  accentColor?: string;
};

export function shotIndexAt(m: FernEpisodeManifest, frame: number) {
  // Keep the last image through breath gaps and the audio tail.
  let index = 0;
  while (index+1<m.shots.length && m.shots[index+1].startFrame<=frame) index++;
  return index;
}

export function drawHud(ctx: CanvasRenderingContext2D, props: HudOverlayProps) {
  const {shot,manifest:m,resolvedIdx,frame,relFrame,page}=props;
  const fps = m.fps || 30;
  const accent = props.accentColor || (shot.mood === "crimson_alert" ? "#ff7352" : "#ffd460");
  ctx.save();
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.shadowColor = "#070616cc";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  const words = page?.words.filter(w=>!props.isColdOpenPhase || w.beatId!=="recap") || [];
  if(words.length) {
    const index = words.reduce((n,w,i)=>frame>=w.startFrame?i:n,0);
    // Split long source pages at stable word boundaries rather than clipping either edge.
    ctx.font = "800 64px "+FERN_FONTS.sans;
    const groups: typeof words[] = [[]];
    let width = 0;
    for (const w of words) {
      const advance = ctx.measureText(w.text).width + 22;
      if (width && width+advance>850) {groups.push([]);width=0;}
      groups[groups.length-1].push(w);
      width+=advance;
    }
    const group = groups.find(g=>g.includes(words[index]))!;
    const widths = group.map(w=>Math.min(820,ctx.measureText(w.text).width));
    const total = widths.reduce((sum,w)=>sum+w,0) + (group.length-1)*22;
    let x = 526-total/2;
    group.forEach((w,i)=>{
      const active = w===words[index] && frame>=w.startFrame;
      const bump = active ? Math.sin(Math.min(1,(frame-w.startFrame)/(fps*.22))*Math.PI) : 0;
      const cx = x+widths[i]/2;
      ctx.strokeStyle = "#0b0716";
      ctx.lineWidth = 12;
      ctx.strokeText(w.text,cx,1604-bump*6,820);
      ctx.fillStyle = active ? "#ffda4c" : "#fffef7";
      ctx.fillText(w.text,cx,1604-bump*6,820);
      x+=widths[i]+22;
    });
  }
  const clock = frame-(m.coldOpenEndFrame||0);
  const opening = clock>=0 && clock<fps*2 && (m.hookHeadline||m.coverHeadline);
  const heading = String(opening || shot.hudHeader || shot.labelTape || "").trim();
  const stats = new Map<string, string|number>();
  for (const s of m.shots.slice(0,resolvedIdx+1)) {
    for(const [k,v] of Object.entries(s.hudMutations || s.hudUpdates || {})) {
      stats.delete(k);
      stats.set(k,v);
    }
  }
  if (heading || stats.size) {
    const g = ctx.createLinearGradient(0,0,0,470);
    g.addColorStop(0,"#05081acf"); g.addColorStop(1,"#06071900");
    ctx.fillStyle=g; ctx.fillRect(0,0,1080,470);
    const intro = 1-Math.pow(1-Math.min(1,Math.max(0,opening?clock:relFrame)/(fps*.32)),3);
    let y = 165;
    if(heading) {
      ctx.font="900 88px "+FERN_FONTS.display;
      const lines = [""];
      for(const word of heading.toUpperCase().split(/\s+/)){
        const prev=lines[lines.length-1];
        if(prev && ctx.measureText(prev+" "+word).width>852 && lines.length<2) lines.push(word);
        else lines[lines.length-1]=(prev+" "+word).trim();
      }
      lines.forEach((line,i)=>{
        y+=i?86:50;
        ctx.fillStyle= i===lines.length-1 ? "#ffda73" : "#fffdf5";
        ctx.strokeStyle="#120d1e";ctx.lineWidth=6;
        ctx.strokeText(line,540,y+22*(1-intro),856);
        ctx.fillText(line,540,y+22*(1-intro),856);
      });
      y+=62;
    }
    if (!opening) {
      const list=Array.from(stats.entries()).slice(-3);
      const step=864/list.length;
      list.forEach(([k,v],i)=>{
        const x=540+(i-(list.length-1)/2)*step;
        ctx.font="600 27px "+FERN_FONTS.mono;
        const label=(k+"  "+v).toUpperCase();
        const size=Math.min(step-10,ctx.measureText(label).width+44);
        ctx.fillStyle="#070d1bee";ctx.beginPath();ctx.roundRect(x-size/2,y-36,size,52,15);ctx.fill();
        ctx.fillStyle=accent;ctx.fillText(label,x,y,size-24);
      });
    }
  }
  ctx.restore();
}

export function HudOverlay(props: HudOverlayProps) {
  const ref=React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(()=>{
    const ctx=ref.current?.getContext("2d");
    if(!ctx) return;
    const paint=()=>{ctx.clearRect(0,0,1080,1920);drawHud(ctx,props);};
    paint();
    if (document.fonts.status==="loaded" && document.fonts.check("800 64px "+FERN_FONTS.sans)) return;
    let live=true;
    ensureFernFontsLoaded().then(()=>{if(live) paint();});
    return ()=>{live=false;};
  },[props]);
  return <canvas width={1080} height={1920} ref={ref} style={{position:"absolute",inset:0,zIndex:32,pointerEvents:"none"}}/>;
}
