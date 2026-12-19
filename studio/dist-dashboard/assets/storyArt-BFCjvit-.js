var e=new Set([`#d5dde8`,`#d7dfeb`,`#cbd5e1`,``]);function t(e){for(let[t,n]of[[/\bpurple|\bviolet|\bamethyst/,`#6d28d9`],[/\bpitambara|\bgolden[- ]yellow|\byellow silk|\bgold silk/,`#eab308`],[/\bsaffron|\bmarigold|\borange/,`#ea580c`],[/\bcrimson|\bscarlet|\bblood[- ]red|\bred (robe|cape|chiton|tunic|cloak|armor)/,`#b91c1c`],[/\bemerald|\bforest green|\bgreen (robe|tunic|cloak|hoodie)/,`#047857`],[/\bindigo|\bnavy|\broyal blue|\bblue (robe|tunic|chiton|hoodie|suit)/,`#1d4ed8`],[/\bivory|\bcream|\bwhite (robe|chiton|toga|tunic|suit|spacesuit)/,`#e7e5e4`],[/\bbronze|\bcopper/,`#92400e`],[/\bsilver|\bsteel|\biron/,`#64748b`],[/\bgold|\bgolden/,`#ca8a04`],[/\bcharcoal|\bblack (hoodie|coat|suit|armor|cloak|robe)/,`#1e293b`],[/\bbrown|\bchestnut|\bumber/,`#78350f`]])if(t.test(e))return n;return null}function n(e,t,n,r,i){if(r||/\bblue skin|\bdark[- ]cloud blue|\brain[- ]cloud|\bazure skin|\bblue[- ]skinned/.test(e))return{base:`#3b82f6`,shadow:`#1e3a8a`,hi:`#93c5fd`};if(i||/\brock[- ]like|\bcarapace|\bobsidian|\bmetallic skin/.test(e))return{base:`#78716c`,shadow:`#44403c`,hi:`#d6d3d1`};if(/\bdark brown|\bdeep brown|\bebony|\bdark skin/.test(e))return{base:`#7c4a2e`,shadow:`#4a2a18`,hi:`#b0744e`};if(/\bsun[- ]bronzed|\bbronzed|\bolive|\bmediterranean|\btan|\bwheatish/.test(e))return{base:`#c88d65`,shadow:`#855233`,hi:`#e6b896`};if(/\bpale|\bfair|\bivory skin|\blight skin/.test(e))return{base:`#f2cfb3`,shadow:`#c29272`,hi:`#fce8d5`};if(n===`vedic`)return{base:`#cf9368`,shadow:`#8a5634`,hi:`#ecc29f`};if(n===`greek_roman`)return{base:`#d69e76`,shadow:`#915d3a`,hi:`#f0c8a8`};if(n===`biblical`)return{base:`#c9926b`,shadow:`#825436`,hi:`#e6bc9c`};let a=[{base:`#e2b698`,shadow:`#9c6d4f`,hi:`#f7dac5`},{base:`#d29d76`,shadow:`#8c5c3a`,hi:`#efc5a4`},{base:`#c68b59`,shadow:`#7f4e2b`,hi:`#e5b58a`},{base:`#f0c8a8`,shadow:`#b08262`,hi:`#fae4d0`}];return a[Math.abs(t)%a.length]}function r(e,t){let n=Object.entries(t||{}).filter(([,e])=>e&&e.name);if(n.length===0)return[];let r=new Set((Array.isArray(e.presentCastIds)?e.presentCastIds:[]).filter(e=>t[e])),i=`${e.sceneDirective||``} ${e.scenePrompt||``}`.toLowerCase().match(/[a-z0-9]+/g)||[],a=new Set([`lord`,`lady`,`king`,`queen`,`prince`,`princess`,`det`,`dr`,`mr`,`ms`,`the`,`saint`,`general`,`captain`]);for(let[e,t]of n){if(r.has(e))continue;let n=String(t.name||``).toLowerCase().match(/[a-z0-9]+/g)||[],o=n.filter(e=>!a.has(e));(o.length>0?o:n).some(e=>{if(e.length<3)return!1;let t=e.slice(0,Math.min(5,e.length));return i.some(n=>n.includes(e)||n.length>=4&&e.includes(n)||t.length>=4&&n.startsWith(t))})&&r.add(e)}if(r.size===0&&e.shotScale!==`object_macro`){if(e.speakerCastId&&t[e.speakerCastId])r.add(e.speakerCastId);else{let e=n.filter(([e])=>e!==`subject_01`);(e.length>0?e:n).slice(0,2).forEach(([e])=>r.add(e))}}return Array.from(r).slice(0,3)}function i(r,i=0,a){let o=String(r?.name||``).toLowerCase(),s=String(r?.role||``).toLowerCase(),c=String(r?.archetype||``).toLowerCase(),l=Array.isArray(r?.iconicMarkers)?r.iconicMarkers.join(` `).toLowerCase():``,u=[o,s,c,r?.physicalTraits||``,r?.signatureAttire||``,r?.customPrompt||``,r?.customPromptNotes||``,r?.baseAppearance||``,l].join(` `).toLowerCase(),d=[a?.artDirection||``,a?.environmentArchetype||``,a?.colorPalette||``].join(` `).toLowerCase(),f=`${u} ${d}`,p=/\bkrishna|\bgovinda|\bmadhava|\bvasudeva|\bbansuri|\bpeacock feather/.test(u),m=/\barjun|\barjuna|\bgandiva|\bpartha|\bpandava/.test(u),h=/\bjesus|\bchrist|\bmessiah|\bnazarene/.test(u),g=/\brock[- ]like|\balien|\beridian|\brock\b|\bcarapace|\btentacle|\bfive[- ]leg/.test(u)&&!/rocky road/.test(u),_=p||m||/\bvedic|\bmahabharat|\bgita|\bkurukshetra|\bkarna|\bbhishma|\bduryodhan|\brama|\bhanuman|\bshiva|\bpitambara|\bdhoti|\btilak|\bchariot/.test(u)||!/\bjesus|\bchrist|\bbible|\bgreek|\broman|\bspace|\balien/.test(u)&&/\bvedic|\bmahabharat|\bgita|\bkurukshetra/.test(d),v=!_&&(h||/\bbiblic|\bjesus|\bmoses|\bdavid|\bprophet|\bapostle|\bdisciple|\bjerusalem|\bgalilee|\bprophet|\bangel|\bhebrew|\bpeter|\bpaul|\bmary/.test(u)||!/\bspace|\bgreek|\broman|\bnoir/.test(u)&&/\bbiblical|\bjerusalem|\bgalilee|\bsinai/.test(d)),y=!_&&!v&&(/\bgreek|\broman|\bzeuxis|\bparrhasius|\bchiton|\btoga|\bsocrates|\bplato|\bphilosoph|\bcenturion|\blegion|\bspartan|\bathens|\bclassical|\bpainter/.test(u)||/\bgreek|\broman|\bathens|\bclassical/.test(d)),b=!_&&!v&&!y&&/\bknight|\bmedieval|\bking|\bqueen|\bsamurai|\bviking|\bcastle|\bpaladin|\bwarrior|\bsoldier|\barcher/.test(u),x=!_&&!v&&!y&&(g||/\bspace|\bastronaut|\bspacesuit|\bsci[- ]?fi|\bstarship|\bairlock|\bplanet|\brobot|\bcyborg|\bgalaxy|\bryland|\bgrace/.test(f)),S=!_&&!v&&!y&&!b&&!x&&/\bstartup|\bfounder|\bsinger|\bartist|\bdj|\bproducer|\bstudent|\bmodern|\bhud|\bphone|\bpodcast|\bcreator/.test(f),C=_?`vedic`:v?`biblical`:y?`greek_roman`:b?`medieval`:x?`scifi`:S?`modern`:`noir`,w=(y||v||b)&&/\broman|\bcenturion|\bguard|\blegion|\bsoldier|\bspartan/.test(u),T=t(`${r?.signatureAttire||``} ${r?.customPrompt||``} ${u}`),E=n(u,i,C,p,g);r?.skinTone&&!e.has(r.skinTone.trim().toLowerCase())&&!p&&(E={...E,base:r.skinTone.trim()});let D=`trench_coat`,O=T||(r?.coatColor&&r.coatColor!==`#222b3a`?r.coatColor:`#1e293b`),k=`#0f172a`,A=r?.accentColor||`#38bdf8`,j=/\bcape|\bcloak|\bmantle|\bshawl/.test(u),M=T||`#991b1b`;g?(D=`alien_carapace`,O=`#57534e`,k=`#292524`,A=`#a8a29e`):x?(D=`spacesuit`,O=T||`#e2e8f0`,k=`#334155`,A=`#38bdf8`):p?(D=`mythic_silk`,O=`#eab308`,k=`#dc2626`,A=`#fde047`,j=!0,M=`#dc2626`):m||_&&/\bwarrior|\barcher|\bsoldier|\bprince|\barmor|\barmour/.test(u)?(D=`warrior_armor`,O=T||`#b45309`,k=`#7c2d12`,A=`#fbbf24`,j=!0,M=`#ea580c`):_?(D=`mythic_silk`,O=T||(i%2==0?`#eab308`:`#ea580c`),k=`#991b1b`,A=`#fde047`,j=!0,M=`#b91c1c`):w?(D=`roman_armor`,O=`#94a3b8`,k=`#991b1b`,A=`#fbbf24`,j=!0,M=`#991b1b`):y?(D=`greek_chiton`,O=T||(i%2==0?`#e7e5e4`:`#6d28d9`),k=i%2==0?`#b45309`:`#d97706`,A=`#fbbf24`,j=!0,M=i%2==0?`#a16207`:`#5b21b6`):v?(D=`biblical_robe`,O=T||(h?`#f5f5f4`:i%2==0?`#78350f`:`#1e3a5f`),k=h?`#b91c1c`:`#a16207`,A=`#fde68a`):b?(D=`warrior_armor`,O=T||`#475569`,k=`#1e293b`,A=`#f59e0b`,j=!0,M=`#991b1b`):r?.outfitStyle===`hoodie`||/hoodie|street|founder|student/.test(u)?(D=`hoodie`,O=T||`#334155`):(r?.outfitStyle===`blazer_tie`||/suit|blazer|executive|ceo|lawyer/.test(u))&&(D=`blazer_tie`,O=T||`#1e293b`);let N=`messy_crop`;p||h||/\blong hair|\bwavy/.test(u)?N=`wavy_long`:/\bbob|woman|female|girl|princess|queen|goddess|she\b|her\b/.test(u)?N=`bob_cut`:r?.hairStyle&&[`slick_back`,`bob_cut`,`messy_crop`,`ponytail`,`buzz`,`wavy_long`].includes(r.hairStyle)?N=r.hairStyle:i%2==1&&(N=`slick_back`);let P=/silver hair|white hair|grey hair|gray hair|elder|old/.test(u)?`#cbd5e1`:/blonde|golden hair/.test(u)?`#d97706`:v?`#3b2314`:y?`#2c1e16`:`#0c0f17`,F=p||_&&/peacock|morpankh/.test(u),I=p||m||_&&/\bcrown|\bmukut|\bprince|\bking|\bqueen|\bgod|\bdeity/.test(u)||/\bcrown\b|\bmukut\b|\btiara\b/.test(u),L=p||_&&/flute|bansuri/.test(u),R=m||/\bbow\b|gandiva|arrow|quiver|archer/.test(u),z=!R&&/\bsword|blade|katana|dagger|warrior|knight/.test(u),B=w||/\bspear|shield|lance|phalanx|hoplite/.test(u),V=w||/\bhelmet|spartan|centurion/.test(u),H=/\bpaint|brush|canvas|zeuxis|parrhasius|artist/.test(u),U=H||/\bpalette|pigment/.test(u),W=/\bscroll|script|manuscript|tome|book|letter|philosoph/.test(u),G=y&&!w&&/\blaurel|master|poet|emperor|caesar/.test(u),K=!_&&(v||/\bstaff|shepherd|rod|wand|wizard|sage/.test(u))&&!w,q=p||h||/\bhalo\b|\baura\b|\bangel\b|\bdivine\b|\bradiant\b/.test(u),J=_,Y=!p&&!g&&(h||y&&!/\byoung|boy|girl|woman|female/.test(u)||/\bbeard|mustache|moustache|stubble|sage|moses|prophet|disciple|apostle|paul|peter|philosoph|zeuxis/.test(u)),X=x&&!g&&/\bhelmet|visor|space|suit/.test(u)?`visor`:/shades|sunglasses/.test(u)?`noir_shades`:/glasses|spectacles/.test(u)?`wire_glasses`:r?.eyewear===`wire_glasses`||r?.eyewear===`noir_shades`?r.eyewear:`none`,Z=/calm|serene|wise|compassion|mercy|peace|gentle/.test(u)?`serene`:/grief|conflict|devastated|sorrow|sad|despair|weep/.test(u)?`conflicted`:/fierce|angry|war|determined|intense|focus/.test(u)?`determined`:`focused`;return{domain:C,skinBase:E.base,skinShadow:E.shadow,skinHighlight:E.hi,hairColor:P,hairStyle:N,garmentStyle:D,garmentPrimary:O,garmentSecondary:k,accentColor:A,capeColor:M,hasCape:j,hasCrown:I,hasPeacockFeather:F,hasFlute:L,hasBowQuiver:R,hasSword:z,hasSpearShield:B,hasHelmetPlume:V,hasPaintbrush:H,hasPalette:U,hasScroll:W,hasLaurel:G,hasStaff:K,hasHalo:q,hasTilak:J,hasBeard:Y,eyewear:X,expression:Z}}function a(e){return String(e||``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`)}function o(e,t,n){let r=i(e,t,n.bible),{cx:o,cy:s,scale:c,uid:l}=n;if(r.garmentStyle===`alien_carapace`)return`<g transform="translate(${o},${s-20}) scale(${c})">
      <path d="M -52 10 Q -85 45 -72 92 M -26 24 Q -42 62 -36 102 M 26 24 Q 42 62 36 102 M 52 10 Q 85 45 72 92" fill="none" stroke="#44403c" stroke-width="14" stroke-linecap="round" />
      <polygon points="0,-68 58,-28 46,42 0,68 -46,42 -58,-28" fill="#78716c" stroke="#1c1917" stroke-width="4" />
      <circle cx="-18" cy="-4" r="7" fill="#fde047" />
      <circle cx="18" cy="-4" r="7" fill="#fde047" />
    </g>`;let u=r.hasHalo?`
      <circle cx="0" cy="-78" r="108" fill="url(#haloGrad_${l})" opacity="0.92" />
      <circle cx="0" cy="-78" r="76" fill="none" stroke="#fde68a" stroke-width="2.2" stroke-dasharray="5 7" opacity="0.7" />
      <circle cx="0" cy="-78" r="92" fill="none" stroke="#fbbf24" stroke-width="1.3" opacity="0.4" />`:``,d=r.hasBowQuiver?`
      <g transform="translate(38,-40) rotate(14)">
        <rect x="-8" y="-58" width="18" height="72" rx="5" fill="#78350f" stroke="#18120c" stroke-width="2.6" />
        <line x1="-2" y1="-74" x2="-4" y2="-56" stroke="#fde68a" stroke-width="2.5" />
        <polygon points="-2,-78 -6,-70 2,-70" fill="#fef08a" />
        <line x1="6" y1="-72" x2="4" y2="-56" stroke="#fde68a" stroke-width="2.5" />
        <polygon points="6,-76 2,-68 10,-68" fill="#fef08a" />
      </g>
      <path d="M -68 50 Q -92 -45 -60 -130" fill="none" stroke="#f59e0b" stroke-width="5.5" stroke-linecap="round" />
      <line x1="-68" y1="50" x2="-60" y2="-130" stroke="#fef3c7" stroke-width="1.4" opacity="0.85" />`:``,f=r.hairStyle===`wavy_long`?`<path d="M -52 -96 C -68 -55, -66 2, -46 30 L 46 30 C 66 2, 68 -55, 52 -96 Z" fill="${r.hairColor}" stroke="#090b10" stroke-width="3.2" />`:r.hairStyle===`bob_cut`?`<path d="M -48 -95 C -60 -50, -56 0, -40 24 L 40 24 C 56 0, 60 -50, 48 -95 Z" fill="${r.hairColor}" stroke="#090b10" stroke-width="3.2" />`:``,p=``;p=r.garmentStyle===`biblical_robe`?`
      <path d="M -84 145 C -86 64, -70 18, -32 8 L 32 8 C 70 18, 86 64, 84 145 Z" fill="${r.garmentPrimary}" stroke="#1c1917" stroke-width="3.2" />
      <path d="M -68 12 C -26 48, 22 96, 62 145 L 82 145 C 78 72, 64 24, 34 8 Z" fill="${r.garmentSecondary}" opacity="0.92" stroke="#1c1917" stroke-width="2.5" />
      <path d="M -26 10 Q 0 28 26 10" fill="none" stroke="#d6d3d1" stroke-width="4" />`:r.garmentStyle===`roman_armor`?`
      <path d="M -86 145 C -88 60, -70 16, -34 6 L 34 6 C 70 16, 88 60, 86 145 Z" fill="#94a3b8" stroke="#0f172a" stroke-width="3.4" />
      <path d="M -56 14 L 56 138" stroke="#991b1b" stroke-width="22" opacity="0.92" />
      <circle cx="0" cy="52" r="13" fill="#fbbf24" stroke="#422006" stroke-width="2.4" />`:r.garmentStyle===`mythic_silk`?`
      <path d="M -82 145 C -86 64, -72 18, -32 8 L 32 8 C 72 18, 86 64, 82 145 Z" fill="${r.garmentPrimary}" stroke="#120d08" stroke-width="3.4" />
      <path d="M -68 12 C -26 48, 22 96, 62 145 L 82 145 C 78 72, 64 24, 34 8 Z" fill="#dc2626" opacity="0.85" stroke="#120d08" stroke-width="2.5" />
      <path d="M -30 8 C -16 32, 16 32, 30 8" fill="none" stroke="#fde047" stroke-width="6.5" stroke-linecap="round" />
      <path d="M -26 12 C -18 82, 18 82, 26 12" fill="none" stroke="#fef08a" stroke-width="3.6" stroke-dasharray="5 4" />`:r.garmentStyle===`warrior_armor`?`
      <path d="M -86 145 C -88 60, -70 16, -34 6 L 34 6 C 70 16, 88 60, 86 145 Z" fill="${r.garmentPrimary}" stroke="#120d08" stroke-width="3.4" />
      <path d="M -82 20 Q -54 -6 -32 18 L -38 48 Q -64 44 -82 20 Z" fill="#fbbf24" stroke="#120d08" stroke-width="2.8" />
      <path d="M 82 20 Q 54 -6 32 18 L 38 48 Q 64 44 82 20 Z" fill="#fbbf24" stroke="#120d08" stroke-width="2.8" />
      <path d="M -52 24 L 54 135" stroke="#991b1b" stroke-width="18" opacity="0.88" />
      <circle cx="0" cy="54" r="14" fill="#fde047" stroke="#120d08" stroke-width="2.5" />`:r.garmentStyle===`greek_chiton`?`
      <path d="M -84 145 C -86 64, -70 18, -32 8 L 32 8 C 70 18, 86 64, 84 145 Z" fill="${r.garmentPrimary}" stroke="#1c1917" stroke-width="3.2" />
      <path d="M -54 12 L 58 136" stroke="${r.garmentSecondary}" stroke-width="20" opacity="0.9" />
      <path d="M -78 96 L 78 96" stroke="#fbbf24" stroke-width="6" />`:r.garmentStyle===`spacesuit`?`
      <path d="M -84 145 C -86 64, -70 18, -32 8 L 32 8 C 70 18, 86 64, 84 145 Z" fill="${r.garmentPrimary}" stroke="#0f172a" stroke-width="3.4" />
      <rect x="-32" y="34" width="64" height="44" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="2.6" />
      <circle cx="-12" cy="56" r="5" fill="#22c55e" />
      <circle cx="6" cy="56" r="5" fill="#38bdf8" />`:r.garmentStyle===`hoodie`?`
      <path d="M -80 145 C -82 66, -68 20, -32 10 L 32 10 C 68 20, 82 66, 80 145 Z" fill="${r.garmentPrimary}" stroke="#090b10" stroke-width="3.4" />
      <path d="M -42 14 Q 0 38 42 14" fill="none" stroke="${r.accentColor}" stroke-width="3" />`:`
      <path d="M -84 145 C -86 64, -70 18, -32 8 L 32 8 C 70 18, 86 64, 84 145 Z" fill="${r.garmentPrimary}" stroke="#090b10" stroke-width="3.4" />
      <polygon points="-24,10 24,10 0,68" fill="#0f172a" stroke="#090b10" stroke-width="2.5" />
      <path d="M -32 8 L -50 42 L -14 66 L 0 42 Z" fill="${r.garmentSecondary}" stroke="#090b10" stroke-width="2.6" />
      <path d="M 32 8 L 50 42 L 14 66 L 0 42 Z" fill="${r.garmentSecondary}" stroke="#090b10" stroke-width="2.6" />`;let m=r.hairStyle===`wavy_long`?`<path d="M -46 -88 C -48 -134, 48 -134, 46 -88 C 32 -106, 12 -102, 0 -92 C -14 -104, -32 -104, -46 -88 Z" fill="${r.hairColor}" stroke="#090b10" stroke-width="3" />`:r.hairStyle===`slick_back`?`<path d="M -44 -86 C -42 -136, 44 -136, 44 -86 C 30 -106, -30 -106, -44 -86 Z" fill="${r.hairColor}" stroke="#090b10" stroke-width="3" />`:`<path d="M -45 -88 C -44 -134, 44 -134, 45 -88 L 30 -102 L 16 -88 L 0 -104 L -16 -88 L -32 -102 Z" fill="${r.hairColor}" stroke="#090b10" stroke-width="3" />`,h=r.hasCrown?`
      <g transform="translate(0, -112)">
        <path d="M -38 14 L -30 -18 L -14 -6 L 0 -28 L 14 -6 L 30 -18 L 38 14 Z" fill="url(#goldGrad_${l})" stroke="#422006" stroke-width="2.5" stroke-linejoin="round" />
        <rect x="-40" y="10" width="80" height="12" rx="4" fill="#f59e0b" stroke="#422006" stroke-width="2.4" />
        <circle cx="0" cy="16" r="4" fill="#ef4444" />
        <circle cx="-22" cy="16" r="3" fill="#38bdf8" />
        <circle cx="22" cy="16" r="3" fill="#38bdf8" />
      </g>`:``,g=r.hasPeacockFeather?`
      <g transform="translate(8, -142) rotate(18)">
        <path d="M 0 26 Q -4 -6 2 -32" fill="none" stroke="#fef08a" stroke-width="2.6" stroke-linecap="round" />
        <ellipse cx="2" cy="-24" rx="14" ry="20" fill="#10b981" stroke="#064e3b" stroke-width="2" />
        <ellipse cx="2" cy="-24" rx="9" ry="13" fill="#0ea5e9" />
        <ellipse cx="2" cy="-25" rx="5.5" ry="8" fill="#1e1b4b" />
        <circle cx="2" cy="-27" r="2.2" fill="#fde047" />
      </g>`:``,_=r.hasTilak?`<path d="M -5 -96 L -4 -82 L 0 -79 L 4 -82 L 5 -96" fill="none" stroke="#fef08a" stroke-width="2.4" stroke-linecap="round" />
       <ellipse cx="0" cy="-86" rx="1.6" ry="4" fill="#ef4444" />`:``,v=r.eyewear===`visor`?`<rect x="-38" y="-92" width="76" height="34" rx="14" fill="rgba(56,189,248,0.28)" stroke="#38bdf8" stroke-width="3.2" />`:r.eyewear===`noir_shades`?`<g fill="#090b10" stroke="#94a3b8" stroke-width="2.2">
           <rect x="-32" y="-82" width="26" height="14" rx="3" />
           <rect x="6" y="-82" width="26" height="14" rx="3" />
           <line x1="-6" y1="-76" x2="6" y2="-76" />
         </g>`:r.eyewear===`wire_glasses`?`<g fill="rgba(255,255,255,0.12)" stroke="#cbd5e1" stroke-width="2">
             <rect x="-31" y="-83" width="24" height="16" rx="5" />
             <rect x="7" y="-83" width="24" height="16" rx="5" />
             <line x1="-7" y1="-75" x2="7" y2="-75" />
           </g>`:``,y=r.hasBeard?`<path d="M -38 -62 C -38 -26, -16 -14, 0 -14 C 16 -14, 38 -26, 38 -62 C 26 -38, -26 -38, -38 -62 Z" fill="${r.hairColor}" opacity="0.88" />`:``,b=r.expression===`serene`?`<path d="M -9 -38 Q 0 -33 9 -38" fill="none" stroke="#18120e" stroke-width="2.6" stroke-linecap="round" />`:r.expression===`conflicted`?`<path d="M -9 -35 Q 0 -40 9 -35" fill="none" stroke="#18120e" stroke-width="2.6" stroke-linecap="round" />`:`<path d="M -10 -37 Q 0 -35 10 -37" fill="none" stroke="#18120e" stroke-width="2.6" stroke-linecap="round" />`,x=r.hasFlute?`
      <g transform="translate(6, 22) rotate(-18)">
        <rect x="-74" y="-5" width="148" height="10" rx="5" fill="#fde047" stroke="#713f12" stroke-width="2.2" />
        <circle cx="-35" cy="0" r="2" fill="#422006" />
        <circle cx="-18" cy="0" r="2" fill="#422006" />
        <circle cx="-1" cy="0" r="2" fill="#422006" />
        <circle cx="16" cy="0" r="2" fill="#422006" />
        <circle cx="33" cy="0" r="2" fill="#422006" />
      </g>`:``;return e.customPrompt&&a(String(e.customPrompt).slice(0,60)),`
    <g transform="translate(${o}, ${s}) scale(${c})">
      ${u}
      ${d}
      ${r.hasStaff?`<g transform="translate(66, 0) rotate(6)">
         <rect x="-4" y="-110" width="8" height="255" rx="4" fill="#78350f" stroke="#271406" stroke-width="2.2" />
         <path d="M -4 -110 Q 12 -128 22 -106" fill="none" stroke="#78350f" stroke-width="7" stroke-linecap="round" />
       </g>`:``}
      ${f}
      ${p}
      <!-- Neck -->
      <rect x="-15" y="-28" width="30" height="42" rx="10" fill="${r.skinShadow}" stroke="#090b10" stroke-width="2.6" />
      <!-- Ears & Earrings -->
      <ellipse cx="-44" cy="-68" rx="7" ry="12" fill="${r.skinBase}" stroke="#090b10" stroke-width="2.6" />
      <ellipse cx="44" cy="-68" rx="7" ry="12" fill="${r.skinBase}" stroke="#090b10" stroke-width="2.6" />
      ${r.hasCrown?`<circle cx="-44" cy="-54" r="4.2" fill="#fde047" stroke="#713f12" stroke-width="1.6" /><circle cx="44" cy="-54" r="4.2" fill="#fde047" stroke="#713f12" stroke-width="1.6" />`:``}
      <!-- Head -->
      <path d="M -42 -96 C -44 -48, -28 -22, 0 -20 C 28 -22, 44 -48, 42 -96 C 40 -122, -40 -122, -42 -96 Z" fill="${r.skinBase}" stroke="#090b10" stroke-width="3" />
      <path d="M -40 -90 C -40 -52, -26 -24, -4 -22 L -14 -88 Z" fill="${r.skinShadow}" opacity="0.28" />
      ${y}
      ${m}
      ${_}
      <!-- Eyes & Brows -->
      <ellipse cx="-18" cy="-73" rx="6.2" ry="7.4" fill="#0b0f19" />
      <circle cx="-19.5" cy="-75.5" r="2.1" fill="#ffffff" />
      <ellipse cx="18" cy="-73" rx="6.2" ry="7.4" fill="#0b0f19" />
      <circle cx="16.5" cy="-75.5" r="2.1" fill="#ffffff" />
      <path d="M -28 -86 Q -18 -90 -8 -85" fill="none" stroke="#090b10" stroke-width="3.2" stroke-linecap="round" />
      <path d="M 8 -85 Q 18 -90 28 -86" fill="none" stroke="#090b10" stroke-width="3.2" stroke-linecap="round" />
      ${v}
      ${b}
      ${h}
      ${g}
      ${x}
    </g>
  `}function s(e,t=0,n){let r=i(e,t,n),a=`p${Math.abs(t)}`,s=r.hasHalo?`#1e1b4b`:r.garmentStyle===`warrior_armor`?`#2d160c`:`#0f172a`,c=r.hasHalo?`#312e81`:r.garmentStyle===`warrior_armor`?`#7c2d12`:`#1e293b`,l=r.hasHalo?`#fbbf24`:r.accentColor||`#38bdf8`,u=String(n?.artDirection||``).toLowerCase(),d=u.includes(`gold`)||u.includes(`vedic`)||u.includes(`myth`)||r.hasCrown;return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
    <defs>
      <linearGradient id="bg_${a}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${d?`#191c3d`:s}" />
        <stop offset="65%" stop-color="${d?`#4c2c16`:c}" />
        <stop offset="100%" stop-color="#090b10" />
      </linearGradient>
      <radialGradient id="haloGrad_${a}" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${l}" stop-opacity="0.72" />
        <stop offset="55%" stop-color="${l}" stop-opacity="0.24" />
        <stop offset="100%" stop-color="${l}" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="goldGrad_${a}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fef08a" />
        <stop offset="50%" stop-color="#f59e0b" />
        <stop offset="100%" stop-color="#b45309" />
      </linearGradient>
    </defs>
    <rect width="240" height="240" fill="url(#bg_${a})" />
    <circle cx="120" cy="96" r="88" fill="url(#haloGrad_${a})" opacity="0.55" />
    ${o(e,t,{cx:120,cy:170,scale:.94,uid:a,bible:n})}
  </svg>`}function c(e){return`data:image/svg+xml;utf8,${encodeURIComponent(e)}`}export{c as i,s as n,r,i as t};