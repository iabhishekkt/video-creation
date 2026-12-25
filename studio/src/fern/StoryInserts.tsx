import React from "react";

export function StoryProp({kind, frame, progress:p,closed,twice}: {kind:string;frame:number;progress:number;closed?:boolean;twice?:boolean}) {
  const id = React.useId().replace(/[^a-z0-9]/gi,"");
  const metal = "url(#"+id+")";
  const phase = twice ? (frame-22)*Math.PI/45 : frame*Math.PI/48;
  const damping = twice ? Math.exp(-Math.max(0,frame-68)/16) : 1;
  const ring = Math.cos(phase)*damping;
  return <g transform="translate(540 925)" strokeLinejoin="round">
    <defs>
      <linearGradient id={id}>
        {["#ffe996","#9c491b","#61232a","#df8627","#fff6b4","#dc8029","#941d1a","#ffdc67"].map((c,i)=><stop key={i} offset={i/7} stopColor={c}/>)}
      </linearGradient>
      <radialGradient id={id+"glow"}><stop stopColor="#ffe187" stopOpacity=".88"/><stop offset="1" stopColor="#fe6023" stopOpacity="0"/></radialGradient>
    </defs>
    <circle r={520+ring*35} fill={"url(#"+id+"glow)"}/>
    {kind==="bell" ? <>
      {[0,1,2].map(i=>{
        const k=twice ? (frame-(22+i*45))/33 : (frame/48+i/3)%1;
        if(k<0 || k>1 || (twice && i===2)) return null;
        return <ellipse key={i} cy="210" rx={260+490*k} ry={82+220*k} fill="none" stroke="#fff5b5" opacity={(1-k)*.82} strokeWidth={8-6*k}/>;
      })}
      <g transform={`rotate(${ring*12} 0 -408)`} stroke="#58262a" strokeWidth="7">
        <path d="M0 -1180V-390" stroke="#cf8838" strokeWidth="23"/>
        <circle cy="-364" r="62" stroke={metal} strokeWidth="32" fill="none"/>
        <path d="M-330 215 Q-211 150 -213 -64 Q-210 -246 -60 -290 L-51 -330H51L60 -290 Q210 -246 213 -64 Q211 150 330 215Z" fill={metal}/>
        {[-208,-183,78,112,142].map((y,i)=><ellipse key={i} cy={y} rx={[171,188,245,260,274][i]} ry="20" fill={metal}/>)}
        <path d="M-216 -93 Q0 -45 216 -93 M-226 43 Q0 90 226 43" stroke="#ffe6a0" strokeWidth="10" fill="none"/>
        {[-2,-1,0,1,2].map(i=><path key={i} transform={`translate(${i*84} ${-i*i*4})`} d="M0 -52L30 -5L0 42L-30 -5Z" fill="#6b2425" stroke="#ffe390" strokeWidth="6"/>)}
        <ellipse cy="226" rx="342" ry="91" fill="#321321" stroke={metal} strokeWidth="30"/>
        <g transform={`rotate(${-27*Math.cos(phase-.28)*damping} 0 130)`}>
          <path d="M0 144V319" stroke="#da8734" strokeWidth="36"/>
          <circle cy="323" r="63" fill={metal}/>
        </g>
      </g>
    </> : kind==="key" ? <g transform={`rotate(${-36+Math.min(1,p*1.5)*125}) scale(${.88+p*.25})`}>
      <path d="M-29 -104V380H45V348H123V278H62V238H134V172H32V-104Z" fill={metal} stroke="#fff8bd" strokeWidth="6"/>
      <circle cy="-204" r="133" fill="none" stroke={metal} strokeWidth="55"/>
      <path d="M-75 -204L0 -288L75 -204L0 -120Z" fill="#0a747f" stroke="#fff0a6" strokeWidth="22"/>
      <path d="M-45 -204L0 -257L0 -195Z" fill="#b4fff4"/>
      <rect x="-72" y="-61" width="144" height="44" rx="10" fill={metal}/>
    </g> : kind==="canal" ? <g fill="none" strokeLinecap="round">
      <path d="M380 -670C-700 -390 730 -155 -245 570" stroke="#021533" strokeWidth="137"/>
      <path d="M380 -670C-700 -390 730 -155 -245 570" stroke="#19b5ca" strokeWidth="109"/>
      <path d="M380 -670C-700 -390 730 -155 -245 570" stroke="#c3ffff" strokeDasharray="58 32" strokeDashoffset={-frame*9} strokeWidth="9"/>
      <path d="M50 240L-381 -162L-155 -670" stroke="#101531" strokeWidth="78"/>
      <path d="M50 240L-381 -162L-155 -670" stroke="#ffcb54" strokeWidth="48" pathLength="1" strokeDasharray="1" strokeDashoffset={1-Math.min(1,p*1.45)}/>
      <g transform="translate(-322 -110)" fill="#341b2d" stroke="#fff2bb" strokeWidth="7">
        <path d="M-91 55V-55L-50 -22L0 -87L50 -22L91 -55V55Z"/><circle r="16" fill="#fbba3b"/>
      </g>
    </g> : kind==="gate" ? <>
      {[-1,1].map(d=><g key={d} transform={`scale(${d} 1) translate(${closed?0:Math.min(1,p*p*2)*520} 0)`}>
        <rect x="0" y="-1050" width="700" height="2250" fill="#341a29" stroke="#ffd482" strokeWidth="18"/>
        {[1,2,3,4,5].map(i=><path key={i} d={`M${i*109} -1050V1150`} stroke="#623237" strokeWidth="94"/>)}
        {[-620,-240,270,680].map(y=><rect key={y} x="0" y={y} width="650" height="61" fill={metal}/>)}
        <circle cx="161" r="89" fill="none" stroke={metal} strokeWidth="32"/>
      </g>)}
    </> : kind==="ring" ? <g transform={`rotate(${-24+p*40})`}><ellipse cy="60" rx="206" ry="235" fill="none" stroke={metal} strokeWidth="82"/><path d="M-142 -230L-80 -300H80L142 -230L0 -101Z" fill="#11b4b3" stroke="#ffe798" strokeWidth="24"/><path d="M-112 -222H104L0 -134Z" fill="#06757d"/></g> :
    <g transform={`rotate(${-9+14*p})`}><rect x="-227" y="-430" width="454" height="860" rx="72" fill="#101a30" stroke="#b4d1e7" strokeWidth="14"/><rect x="-70" y="-395" width="140" height="24" rx="12" fill="#02050e"/><path d="M-156 -104H156V68H-26L-110 134V68H-156Z" fill="#43cbea"/>{[-1,0,1].map(i=><circle key={i} cx={i*67} cy={Math.sin(frame*.25-i)*11-12} r="17" fill="#16213c"/>)}</g>}
  </g>;
}

export function Flood({frame,level}:{frame:number;level:number}) {
  return <g transform={`translate(0 ${level})`}>
    {[0,1,2,3].map(i=><g key={i} transform={`translate(${-400+(frame*(i%2?-1:1)*(3+i))%240} ${i*104})`}>
      <path d={"M-200 0 "+ "q60 -50 120 0 t120 0 ".repeat(11)+"v2200H-200Z"} fill={["#3aaebe","#117b94","#154767","#122343"][i]} opacity=".88" stroke="#8ef4f5" strokeWidth="8"/>
      {Array.from({length:23},(_,j)=><path key={j} d={`M${j*92} ${53+Math.sin(j*13+frame*.08)*25}h${j%3*21+14}`} stroke="#caffff" strokeWidth="6" opacity=".6" strokeLinecap="round"/>)}
    </g>)}
  </g>;
}
