import React from "react";
import type { VisualTraitsResolved } from "./storyArt";
import type { FernCharacterDef } from "./types";

type FaceProps = {
  character: Partial<FernCharacterDef>;
  traits: VisualTraitsResolved;
  seed: number;
  frame: number;
  expression: string;
  viseme: number;
  blink: boolean;
  glance: number;
};

// Local origin is the base of the neck. All details follow the same head turn.
export function StoryFace({character, traits: t, seed, frame, expression, viseme, blink, glance}: FaceProps) {
  const id = React.useId().replace(/[^a-z0-9]/gi, "");
  const paint = (part: string) => "url(#" + id + part + ")";
  const hair = t.hairColor;
  const ink = "#201526";
  const details = [character.physicalTraits, character.signatureAttire, character.iconicMarkers, character.role, character.customPrompt].join(" ");
  const long = ["wavy_long","bob_cut","ponytail"].includes(t.hairStyle);
  const bun = t.hairStyle === "ponytail";
  const jewel = t.hasCrown || /earring|jewel|pendant|princess|jhumka/i.test(details);
  const gold = paint("gold");
  const fear = /shocked|panic/.test(expression);
  const sad = /guilt|conflict|grief|sad/.test(expression);
  const angry = /angry|determined/.test(expression);
  const smile = /smirk|serene|happy/.test(expression);
  const tilt = angry ? 19 : sad ? -19 : fear ? -9 : expression === "suspicious" ? 12 : 3;
  const eyeSize = (0.91 + (seed % 7) * .023) * (fear ? 1.13 : 1);
  const iris = /green eyes/i.test(details) ? "#208175" : /blue eyes/i.test(details) ? "#2584b4" : ["#753724","#a55528","#61433e","#704330"][seed%4];
  const swing = Math.sin(frame * .115 + seed) * 5;
  const chin = t.hasBeard ? 3 : -4 + seed%6;
  const head = "M-55 -85 Q-55 -129 0 -129 Q55 -129 55 -82 L52 -51 Q49 -22 10 "+chin+" Q3 "+(chin+3)+" -6 "+chin+" Q-46 -10 -53 -52Z";
  return <g strokeLinejoin="round" strokeLinecap="round">
    <defs>
      <linearGradient id={id+"gold"} x2=".85" y2=".5">
        {["#a24a20","#ffb83c","#fff6a6","#ec9229","#ffda64"].map((c,i)=><stop key={i} offset={i/4} stopColor={c}/>)}
      </linearGradient>
      <radialGradient id={id+"skin"} cx=".68" cy=".44" r=".72">
        <stop stopColor={t.skinHighlight}/><stop offset=".58" stopColor={t.skinBase}/><stop offset="1" stopColor={t.skinShadow}/>
      </radialGradient>
      <linearGradient id={id+"hair"} x2=".3" y2="1">
        <stop stopColor={hair}/><stop offset=".25" stopColor={hair === "#cbd5e1" ? "#fff4d6" : hair === "#0c0f17" ? "#42334a" : hair}/>
        <stop offset=".7" stopColor={hair}/>
      </linearGradient>
    </defs>
    {long && <g transform={`rotate(${swing} 0 -94)`}>
      <path d="M-53 -109 C-80 -71 -51 -6 -87 24 Q-40 46 -14 1 L31 8 Q58 36 80 5 Q59 -9 63 -77Z" fill={hair} stroke={ink} strokeWidth="3"/>
      <path d="M-58 -77 Q-55 7 -77 16 Q-49 11 -58 -77" fill="#ed9c59" opacity=".5"/>
    </g>}
    {bun && <g transform="translate(-32 -136)">
      <circle r="34" fill={paint("hair")} stroke={ink} strokeWidth="3"/>
      <path d="M-27 8 Q-39 -25 4 -31 Q-27 -21 -27 8" fill="#ffcf83"/>
      <path d="M-26 14 Q-6 -6 22 -6" stroke={gold} strokeWidth="7" fill="none"/>
    </g>}
    {[-1,1].map(d=><g key={d} transform={`translate(${d*53} -57)`}>
      <ellipse rx="12" ry="16" fill={t.skinBase} stroke={ink} strokeWidth="3"/>
      <path d="M-6 -3 Q0 -12 5 -2 L0 4" fill="none" stroke={t.skinShadow} strokeWidth="3"/>
      {jewel && <g transform={`translate(0 12) rotate(${swing*1.6})`}>
        <circle r="5" fill={gold}/><path d="M0 3 L7 16 L0 24 L-7 16Z" fill={gold} stroke="#953e1d" strokeWidth="1.5"/>
        <circle cy="15" r="3.4" fill="#18b3ac"/>
      </g>}
    </g>)}
    <path d={head} fill={paint("skin")} stroke={ink} strokeWidth="3"/>
    <path d="M-51 -83 Q-50 -119 1 -124 Q-31 -114 -29 -90 Q-52 -43 -20 -10 Q-59 -22 -51 -83" fill="#802137" opacity=".18"/>
    <path d="M52 -91 Q57 -30 25 -16 Q50 -40 52 -91" fill="#ffe4a3"/>
    {t.hasBeard && <path d="M-54 -64 Q-40 -23 -16 -36 Q3 -41 20 -35 Q44 -24 53 -62 Q57 -7 19 11 L6 17 L-5 12 L-7 15 Q-58 0 -54 -64" fill={paint("hair")} stroke={ink} strokeWidth="2"/>}
    <g transform={`translate(${3+glance*.6} 0)`}>
      {[-1,1].map(d=><g key={d} transform={`translate(${d*24} -62) scale(${d} 1)`}>
        {!t.hasBeard && <ellipse cy="18" cx="9" rx="11" ry="4.5" fill="#d1444b" opacity=".29"/>}
        {blink ? <path d="M-14 0Q1 10 16 0" stroke={ink} strokeWidth="4" fill="none"/> :
        <g transform={`scale(${eyeSize} ${eyeSize*(angry ? .82 : 1)})`}>
          <path d="M-15 1 Q-12 -18 4 -15 Q19 -13 16 4 Q14 15 1 15 Q-14 15 -15 1" fill="#fff8ec"/>
          <g transform={`translate(${(glance+2)*d} 0)`}>
            <ellipse rx="11.6" ry="13.8" fill={iris} stroke={ink} strokeWidth="1.8"/>
            <ellipse cy="-2" rx={fear?5.5:8.5} ry={fear?7:10} fill="#130e1c"/>
            <circle cx={-d*4} cy="-6" r="4.1" fill="white"/>
            <circle cx={4*d} cy="6" r="1.8" fill="#fff4b8"/>
          </g>
          <path d="M-16 3 C-15 -17 6 -23 17 -11 L21 -14 L18 -6 Q19 -2 16 4 Q13 -12 3 -13 Q-11 -14 -16 3" fill={ink}/>
          <path d="M-7 13 Q4 19 12 11" fill="none" stroke="#452534" strokeWidth="1.5"/>
        </g>}
        <path transform={`translate(0 ${fear?-6:expression==="suspicious"&&d<0?-5:0}) rotate(${-tilt} 0 -22)`}
          d="M-15 -23 Q1 -33 18 -21 Q2 -26 -12 -17 Q-17 -18 -15 -23" fill={ink}/>
        {sad && !blink && <path d="M9 12 Q14 16 17 8 Q19 19 14 21Z" fill="#cefbff"/>}
      </g>)}
      <path d="M1 -55 L6 -43 Q3 -39 -2 -42" fill="#9c413d" opacity=".5"/>
      <path d="M-1 -45 L3 -46" stroke="#fff1cc" strokeWidth="2"/>
      {t.hasTilak && <path d="M-5 -100 Q-4 -75 0 -83 Q4 -75 5 -100 M0 -95 L0 -87" fill="none" stroke="#fff3be" strokeWidth="2.4"/>}
      {/bindi/i.test(details) && <circle cy="-88" r="4" fill="#a31b36"/>}
      {viseme || fear ? <g transform={`translate(2 -23) scale(${fear ? .7 : 1} ${viseme?[0,.3,.69,1][viseme]:.8})`}>
        <ellipse rx="11" ry="9" fill="#44152b" stroke={ink} strokeWidth="2"/>
        <path d="M-8 -5 Q0 -10 8 -5 L6 -2 H-6Z" fill="white"/>
        <path d="M-7 5 Q0 0 7 5 Q0 10 -7 5" fill="#f08080"/>
      </g> : <path d={smile?"M-11 -26 Q1 -14 15 -28":sad?"M-9 -20 Q0 -29 12 -20": "M-9 -23 Q0 -25 11 -23"} fill="none" stroke={t.hasBeard?"#cd8a75":ink} strokeWidth="3"/>}
      {t.hasBeard && <path d="M1 -36 Q-5 -42 -19 -32 L-28 -33 Q-15 -21 1 -32 Q18 -22 28 -33 L18 -32 Q9 -41 1 -36" fill={hair} stroke={ink} strokeWidth="1.4"/>}
      {t.eyewear !== "none" && <g fill={t.eyewear==="noir_shades"?"#131829":t.eyewear==="visor"?"#23d9ff66":"#ffffff15"} stroke={ink} strokeWidth="3"><circle cx="-24" cy="-62" r="20"/><circle cx="24" cy="-62" r="20"/><path d="M-4 -64H4"/></g>}
    </g>
    <path d={long?"M-55 -58 Q-80 -134 -16 -139 Q53 -151 61 -100 L54 -61 Q49 -103 9 -109 Q-16 -84 -43 -90Z":
      t.hairStyle==="buzz"?"M-56 -64 Q-70 -141 0 -136 Q69 -134 55 -63 L43 -99 Q-1 -111 -42 -100Z":
      t.hairStyle==="slick_back"?"M-56 -58 Q-65 -104 -52 -115 L-66 -128 Q-25 -121 19 -142 Q72 -145 54 -60 L40 -103 Q16 -113 -24 -99 L-43 -103Z":
      "M-55 -58 L-69 -101 L-56 -99 L-69 -123 L-32 -118 L-39 -144 L-5 -131 Q28 -157 57 -132 L48 -124 L68 -124 L53 -63 L37 -108 L8 -95 L14 -109 L-21 -91 L-16 -102 L-44 -96Z"}
      fill={paint("hair")} stroke={ink} strokeWidth="3"/>
    <path d="M-55 -109 Q-41 -137 -4 -132 Q-39 -125 -55 -109" fill="#ffdc9b" opacity=".7"/>
    {character.headgear==="cap" && <path d="M-61 -97 Q-54 -158 2 -145 Q51 -143 58 -110 L81 -103 Q86 -89 44 -95Z" fill={t.garmentPrimary} stroke={ink} strokeWidth="3"/>}
    {t.hasLaurel && <path d="M-56 -120 Q0 -95 56 -120" stroke={gold} fill="none" strokeDasharray="7 3" strokeWidth="8"/>}
    {t.hasHelmetPlume ? <><path d="M-61 -70 Q-74 -206 62 -101 L53 -69 Q0 -127 -61 -70" fill="#93a5bd" stroke={ink} strokeWidth="3"/><path d="M0 -130 Q-14 -175 -48 -147" stroke="#e54532" strokeWidth="14" fill="none"/></> :
      t.hasCrown && <g stroke="#663219" strokeWidth="2">
        <path d="M-54 -103 L-59 -140 L-36 -126 L-29 -152 L-17 -136 L0 -169 L17 -136 L31 -152 L37 -126 L59 -140 L54 -103 Q0 -116 -54 -103" fill={gold}/>
        <path d="M-53 -109 Q0 -122 53 -109" stroke="#fff4aa" strokeWidth="4" fill="none"/>
        {[-38,-21,0,21,38].map(x=><g key={x} transform={`translate(${x} ${x?-122:-134}) scale(${x ? .55 : 1})`}>
          <path d="M0 -18 L11 0 L0 18 L-11 0Z" fill={x?"#008d92":"#a31849"} stroke="#fff1a2" strokeWidth="3"/>
          <path d="M0 -12 L-6 1 L0 -2" fill="#fff" stroke="none"/>
        </g>)}
      </g>}
    {t.hasPeacockFeather && <g transform={`translate(8 -157) rotate(${20+swing})`}>
      <path d="M0 17V-47" stroke="#fcda75" strokeWidth="3"/>
      <ellipse cy="-33" rx="19" ry="30" fill="#14ac82"/><circle cy="-33" r="14" fill="#ffcf51"/><circle cy="-32" r="10" fill="#147bcb"/><circle cy="-30" r="6" fill="#252558"/>
    </g>}
  </g>;
}
