import { FernCharacterDef, WorldStyleBible } from "./types";

export interface VisualTraitsResolved {
  domain: "biblical" | "vedic" | "scifi" | "noir";
  skinBase: string;
  skinShadow: string;
  skinHighlight: string;
  hairColor: string;
  hairStyle: "wavy_long" | "slick_back" | "bob_cut" | "messy_crop" | "ponytail" | "buzz";
  garmentStyle: "biblical_robe" | "roman_armor" | "mythic_silk" | "warrior_armor" | "trench_coat" | "hoodie" | "blazer_tie";
  garmentPrimary: string;
  garmentSecondary: string;
  accentColor: string;
  hasCrown: boolean;
  hasPeacockFeather: boolean;
  hasFlute: boolean;
  hasBowQuiver: boolean;
  hasStaff: boolean;
  hasHalo: boolean;
  hasTilak: boolean;
  hasBeard: boolean;
  eyewear: "none" | "wire_glasses" | "noir_shades";
  expression: string;
}

const LEGACY_GRAY_SKINS = new Set(["#d5dde8", "#d7dfeb", "#cbd5e1", ""]);

export function inferCharacterVisuals(ch: Partial<FernCharacterDef> | undefined, fallbackSeed = 0): VisualTraitsResolved {
  const name = String(ch?.name || "").toLowerCase();
  const role = String(ch?.role || "").toLowerCase();
  const arch = String(ch?.archetype || "").toLowerCase();
  const markers = Array.isArray(ch?.iconicMarkers) ? ch!.iconicMarkers.join(" ").toLowerCase() : "";
  const blob = [
    name,
    role,
    arch,
    ch?.physicalTraits || "",
    ch?.signatureAttire || "",
    ch?.customPrompt || "",
    ch?.customPromptNotes || "",
    ch?.baseAppearance || "",
    markers,
  ]
    .join(" ")
    .toLowerCase();

  const isKrishna = /\bkrishna\b|\bgovind\b|\bvasudev\b|\bmadhav\b|\bshyam\b|\bkanha\b|\brama\b|\bshiva\b|\bvishnu\b/.test(name);
  const isArjuna = /\barjuna\b|\bpartha\b|\bkarna\b|\bbhima\b|\byudhishthir\b/.test(name);
  const isVedic =
    isKrishna ||
    isArjuna ||
    /\bkurukshetra\b|\bvedic\b|\bdhoti\b|\bpitambara\b|\bmorpankh\b|\bbansuri\b|\bgandiva\b|\bmukut\b|\btilak\b|\bmahabharat\b|\bgita\b/.test(blob);

  const isJesus = /\bjesus\b|\bchrist\b|\bmessiah\b|\bnazarene\b/.test(name);
  const isRoman = !isVedic && /\broman\b|\bcenturion\b|\bpilate\b|\bcaesar\b|\blegion\b/.test(blob);
  const isBiblical =
    !isVedic &&
    (isJesus ||
      isRoman ||
      /\bbible\b|\bbiblical\b|\bgospel\b|\bmoses\b|\bdavid\b|\bpaul\b|\bpeter\b|\bjudas\b|\bmary\b|\bjoseph\b|\bapostle\b|\bdisciple\b|\bshepherd\b|\bgalilee\b|\bjerusalem\b|\bnazareth\b|\bbethlehem\b|\bprophet\b|\bangel\b|\bpharisee\b|\bsinai\b/.test(
        blob
      ));

  const isScifi = !isVedic && !isBiblical && /\bspace\b|\bcyber\b|\bandroid\b|\bastronaut\b|\bsci-?fi\b|\bfutur|\bneon visor\b/.test(blob);
  const domain: VisualTraitsResolved["domain"] = isVedic ? "vedic" : isBiblical ? "biblical" : isScifi ? "scifi" : "noir";

  // Skin palette inference
  let skinBase = (ch?.skinTone || "").trim();
  let skinShadow = "#8d583c";
  let skinHighlight = "#f6d4b8";
  if (isKrishna || /blue skin|dark blue|cloud[- ]blue|sapphire|indigo skin|neela|azure skin|shyam/.test(blob)) {
    skinBase = "#2e5eb8";
    skinShadow = "#172f6b";
    skinHighlight = "#60a5fa";
  } else if (/crimson skin|red skin|demon/.test(blob)) {
    skinBase = "#991b1b";
    skinShadow = "#450a0a";
    skinHighlight = "#ef4444";
  } else if (isBiblical) {
    skinBase = "#d49a6a";
    skinShadow = "#8e5534";
    skinHighlight = "#f0c6a2";
  } else if (isArjuna || /bronze|sun-kissed|wheat|olive|warrior|brown skin/.test(blob)) {
    skinBase = "#c88a5b";
    skinShadow = "#7c4a2a";
    skinHighlight = "#e5b085";
  } else if (!skinBase || LEGACY_GRAY_SKINS.has(skinBase.toLowerCase())) {
    const skins = ["#e2b698", "#d29d76", "#c68b59", "#f0c8a8"];
    skinBase = skins[Math.abs(fallbackSeed) % skins.length];
    skinShadow = "#8e583b";
    skinHighlight = "#fae0c8";
  }

  // Garment & colors
  let garmentStyle: VisualTraitsResolved["garmentStyle"] = "trench_coat";
  let garmentPrimary = ch?.coatColor && ch.coatColor !== "#222b3a" ? ch.coatColor : "#1e293b";
  let garmentSecondary = "#0f172a";
  let accentColor = ch?.accentColor || "#38bdf8";

  if (isJesus || (isBiblical && !isRoman)) {
    garmentStyle = "biblical_robe";
    garmentPrimary = /crimson|red robe/.test(blob) ? "#991b1b" : /blue robe|indigo/.test(blob) ? "#1e3a8a" : "#f1ebd8";
    garmentSecondary = isJesus ? "#991b1b" : /mary|angel/.test(blob) ? "#2563eb" : "#78350f";
    accentColor = isJesus ? "#fde047" : "#f59e0b";
  } else if (isRoman) {
    garmentStyle = "roman_armor";
    garmentPrimary = "#94a3b8";
    garmentSecondary = "#991b1b";
    accentColor = "#fbbf24";
  } else if (isKrishna || (isVedic && /pitambara|dhoti|yellow silk|saffron|golden silk/.test(blob))) {
    garmentStyle = "mythic_silk";
    garmentPrimary = "#eab308";
    garmentSecondary = "#b45309";
    accentColor = "#fde047";
  } else if (isArjuna || (isVedic && /armor|armour|plate|mail|kshatriya|royal cape/.test(blob))) {
    garmentStyle = "warrior_armor";
    garmentPrimary = "#b45309";
    garmentSecondary = "#7f1d1d";
    accentColor = "#fbbf24";
  } else if (isVedic) {
    garmentStyle = "mythic_silk";
    garmentPrimary = "#c2410c";
    garmentSecondary = "#7c2d12";
    accentColor = "#fbbf24";
  } else if (ch?.outfitStyle === "hoodie" || /hoodie|street/.test(blob)) {
    garmentStyle = "hoodie";
  } else if (ch?.outfitStyle === "blazer_tie" || /suit|blazer|executive|ceo/.test(blob)) {
    garmentStyle = "blazer_tie";
  }

  // Hair
  let hairStyle: VisualTraitsResolved["hairStyle"] = "messy_crop";
  if (isVedic || isBiblical || /wavy|curly|long hair|dark locks|shoulder-length/.test(blob)) {
    hairStyle = "wavy_long";
  } else if (ch?.hairStyle && ["slick_back", "bob_cut", "messy_crop", "ponytail", "buzz"].includes(ch.hairStyle)) {
    hairStyle = ch.hairStyle as VisualTraitsResolved["hairStyle"];
  } else if (/sarah|mia|claire|priya|draupadi|radha|sita|mary|queen|princess/.test(blob)) {
    hairStyle = "bob_cut";
  } else if (fallbackSeed % 2 === 1) {
    hairStyle = "slick_back";
  }

  const hairColor = /silver hair|white hair|grey hair/.test(blob)
    ? "#cbd5e1"
    : /blonde|golden hair/.test(blob)
      ? "#d97706"
      : isBiblical
        ? "#3b2314"
        : "#0c0f17";

  const hasPeacockFeather = isKrishna || (isVedic && /peacock|morpankh/.test(blob));
  const hasCrown = isVedic || /\bcrown\b|\bmukut\b|\btiara\b|\bking david\b|\bsolomon\b|\bherod\b/.test(blob);
  const hasFlute = isKrishna || (isVedic && /flute|bansuri/.test(blob));
  const hasBowQuiver = isArjuna || /bow|gandiva|arrow|quiver|archer/.test(blob);
  const hasStaff = !isVedic && (isBiblical || /staff|shepherd|rod|wand/.test(blob)) && !isRoman;
  const hasHalo = isKrishna || isJesus || /\bhalo\b|\baura\b|\bangel\b|\bradiant\b/.test(blob);
  const hasTilak = isVedic;
  const hasBeard =
    !isKrishna &&
    (isJesus ||
      /beard|mustache|moustache|stubble|sage|moses|prophet|disciple|apostle|paul|peter/.test(blob));
  const eyewear: VisualTraitsResolved["eyewear"] = /shades|sunglasses/.test(blob)
    ? "noir_shades"
    : /glasses|spectacles/.test(blob)
      ? "wire_glasses"
      : (ch?.eyewear === "wire_glasses" || ch?.eyewear === "noir_shades" ? ch.eyewear : "none");

  const expression = /calm|serene|wise|compassion|mercy|peace/.test(blob)
    ? "serene"
    : /grief|conflict|devastated|sorrow|sad/.test(blob)
      ? "conflicted"
      : /fierce|angry|war|determined/.test(blob)
        ? "determined"
        : "focused";

  return {
    domain,
    skinBase,
    skinShadow,
    skinHighlight,
    hairColor,
    hairStyle,
    garmentStyle,
    garmentPrimary,
    garmentSecondary,
    accentColor,
    hasCrown,
    hasPeacockFeather,
    hasFlute,
    hasBowQuiver,
    hasStaff,
    hasHalo,
    hasTilak,
    hasBeard,
    eyewear,
    expression,
  };
}

function escapeXml(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderHeroSvgGroup(
  ch: Partial<FernCharacterDef>,
  seed: number,
  opts: { cx: number; cy: number; scale: number; uid: string }
): string {
  const v = inferCharacterVisuals(ch, seed);
  const { cx, cy, scale, uid } = opts;

  const haloSvg = v.hasHalo
    ? `
      <circle cx="0" cy="-78" r="108" fill="url(#haloGrad_${uid})" opacity="0.92" />
      <circle cx="0" cy="-78" r="76" fill="none" stroke="#fde68a" stroke-width="2.2" stroke-dasharray="5 7" opacity="0.7" />
      <circle cx="0" cy="-78" r="92" fill="none" stroke="#fbbf24" stroke-width="1.3" opacity="0.4" />`
    : "";

  const bowSvg = v.hasBowQuiver
    ? `
      <g transform="translate(38,-40) rotate(14)">
        <rect x="-8" y="-58" width="18" height="72" rx="5" fill="#78350f" stroke="#18120c" stroke-width="2.6" />
        <line x1="-2" y1="-74" x2="-4" y2="-56" stroke="#fde68a" stroke-width="2.5" />
        <polygon points="-2,-78 -6,-70 2,-70" fill="#fef08a" />
        <line x1="6" y1="-72" x2="4" y2="-56" stroke="#fde68a" stroke-width="2.5" />
        <polygon points="6,-76 2,-68 10,-68" fill="#fef08a" />
      </g>
      <path d="M -68 50 Q -92 -45 -60 -130" fill="none" stroke="#f59e0b" stroke-width="5.5" stroke-linecap="round" />
      <line x1="-68" y1="50" x2="-60" y2="-130" stroke="#fef3c7" stroke-width="1.4" opacity="0.85" />`
    : "";

  const backHairSvg =
    v.hairStyle === "wavy_long"
      ? `<path d="M -52 -96 C -68 -55, -66 2, -46 30 L 46 30 C 66 2, 68 -55, 52 -96 Z" fill="${v.hairColor}" stroke="#090b10" stroke-width="3.2" />`
      : v.hairStyle === "bob_cut"
        ? `<path d="M -48 -95 C -60 -50, -56 0, -40 24 L 40 24 C 56 0, 60 -50, 48 -95 Z" fill="${v.hairColor}" stroke="#090b10" stroke-width="3.2" />`
        : "";

  let torsoSvg = "";
  if (v.garmentStyle === "biblical_robe") {
    torsoSvg = `
      <path d="M -84 145 C -86 64, -70 18, -32 8 L 32 8 C 70 18, 86 64, 84 145 Z" fill="${v.garmentPrimary}" stroke="#1c1917" stroke-width="3.2" />
      <path d="M -68 12 C -26 48, 22 96, 62 145 L 82 145 C 78 72, 64 24, 34 8 Z" fill="${v.garmentSecondary}" opacity="0.92" stroke="#1c1917" stroke-width="2.5" />
      <path d="M -26 10 Q 0 28 26 10" fill="none" stroke="#d6d3d1" stroke-width="4" />`;
  } else if (v.garmentStyle === "roman_armor") {
    torsoSvg = `
      <path d="M -86 145 C -88 60, -70 16, -34 6 L 34 6 C 70 16, 88 60, 86 145 Z" fill="#94a3b8" stroke="#0f172a" stroke-width="3.4" />
      <path d="M -56 14 L 56 138" stroke="#991b1b" stroke-width="22" opacity="0.92" />
      <circle cx="0" cy="52" r="13" fill="#fbbf24" stroke="#422006" stroke-width="2.4" />`;
  } else if (v.garmentStyle === "mythic_silk") {
    torsoSvg = `
      <path d="M -82 145 C -86 64, -72 18, -32 8 L 32 8 C 72 18, 86 64, 82 145 Z" fill="${v.garmentPrimary}" stroke="#120d08" stroke-width="3.4" />
      <path d="M -68 12 C -26 48, 22 96, 62 145 L 82 145 C 78 72, 64 24, 34 8 Z" fill="#dc2626" opacity="0.85" stroke="#120d08" stroke-width="2.5" />
      <path d="M -30 8 C -16 32, 16 32, 30 8" fill="none" stroke="#fde047" stroke-width="6.5" stroke-linecap="round" />
      <path d="M -26 12 C -18 82, 18 82, 26 12" fill="none" stroke="#fef08a" stroke-width="3.6" stroke-dasharray="5 4" />`;
  } else if (v.garmentStyle === "warrior_armor") {
    torsoSvg = `
      <path d="M -86 145 C -88 60, -70 16, -34 6 L 34 6 C 70 16, 88 60, 86 145 Z" fill="${v.garmentPrimary}" stroke="#120d08" stroke-width="3.4" />
      <path d="M -82 20 Q -54 -6 -32 18 L -38 48 Q -64 44 -82 20 Z" fill="#fbbf24" stroke="#120d08" stroke-width="2.8" />
      <path d="M 82 20 Q 54 -6 32 18 L 38 48 Q 64 44 82 20 Z" fill="#fbbf24" stroke="#120d08" stroke-width="2.8" />
      <path d="M -52 24 L 54 135" stroke="#991b1b" stroke-width="18" opacity="0.88" />
      <circle cx="0" cy="54" r="14" fill="#fde047" stroke="#120d08" stroke-width="2.5" />`;
  } else if (v.garmentStyle === "hoodie") {
    torsoSvg = `
      <path d="M -80 145 C -82 66, -68 20, -32 10 L 32 10 C 68 20, 82 66, 80 145 Z" fill="${v.garmentPrimary}" stroke="#090b10" stroke-width="3.4" />
      <path d="M -42 14 Q 0 38 42 14" fill="none" stroke="${v.accentColor}" stroke-width="3" />`;
  } else {
    torsoSvg = `
      <path d="M -84 145 C -86 64, -70 18, -32 8 L 32 8 C 70 18, 86 64, 84 145 Z" fill="${v.garmentPrimary}" stroke="#090b10" stroke-width="3.4" />
      <polygon points="-24,10 24,10 0,68" fill="#0f172a" stroke="#090b10" stroke-width="2.5" />
      <path d="M -32 8 L -50 42 L -14 66 L 0 42 Z" fill="${v.garmentSecondary}" stroke="#090b10" stroke-width="2.6" />
      <path d="M 32 8 L 50 42 L 14 66 L 0 42 Z" fill="${v.garmentSecondary}" stroke="#090b10" stroke-width="2.6" />`;
  }

  const frontHairSvg =
    v.hairStyle === "wavy_long"
      ? `<path d="M -46 -88 C -48 -134, 48 -134, 46 -88 C 32 -106, 12 -102, 0 -92 C -14 -104, -32 -104, -46 -88 Z" fill="${v.hairColor}" stroke="#090b10" stroke-width="3" />`
      : v.hairStyle === "slick_back"
        ? `<path d="M -44 -86 C -42 -136, 44 -136, 44 -86 C 30 -106, -30 -106, -44 -86 Z" fill="${v.hairColor}" stroke="#090b10" stroke-width="3" />`
        : `<path d="M -45 -88 C -44 -134, 44 -134, 45 -88 L 30 -102 L 16 -88 L 0 -104 L -16 -88 L -32 -102 Z" fill="${v.hairColor}" stroke="#090b10" stroke-width="3" />`;

  const crownSvg = v.hasCrown
    ? `
      <g transform="translate(0, -112)">
        <path d="M -38 14 L -30 -18 L -14 -6 L 0 -28 L 14 -6 L 30 -18 L 38 14 Z" fill="url(#goldGrad_${uid})" stroke="#422006" stroke-width="2.5" stroke-linejoin="round" />
        <rect x="-40" y="10" width="80" height="12" rx="4" fill="#f59e0b" stroke="#422006" stroke-width="2.4" />
        <circle cx="0" cy="16" r="4" fill="#ef4444" />
        <circle cx="-22" cy="16" r="3" fill="#38bdf8" />
        <circle cx="22" cy="16" r="3" fill="#38bdf8" />
      </g>`
    : "";

  const peacockSvg = v.hasPeacockFeather
    ? `
      <g transform="translate(8, -142) rotate(18)">
        <path d="M 0 26 Q -4 -6 2 -32" fill="none" stroke="#fef08a" stroke-width="2.6" stroke-linecap="round" />
        <ellipse cx="2" cy="-24" rx="14" ry="20" fill="#10b981" stroke="#064e3b" stroke-width="2" />
        <ellipse cx="2" cy="-24" rx="9" ry="13" fill="#0ea5e9" />
        <ellipse cx="2" cy="-25" rx="5.5" ry="8" fill="#1e1b4b" />
        <circle cx="2" cy="-27" r="2.2" fill="#fde047" />
      </g>`
    : "";

  const tilakSvg = v.hasTilak
    ? `<path d="M -5 -96 L -4 -82 L 0 -79 L 4 -82 L 5 -96" fill="none" stroke="#fef08a" stroke-width="2.4" stroke-linecap="round" />
       <ellipse cx="0" cy="-86" rx="1.6" ry="4" fill="#ef4444" />`
    : "";

  const eyewearSvg =
    v.eyewear === "noir_shades"
      ? `<g fill="#090b10" stroke="#94a3b8" stroke-width="2.2">
           <rect x="-32" y="-82" width="26" height="14" rx="3" />
           <rect x="6" y="-82" width="26" height="14" rx="3" />
           <line x1="-6" y1="-76" x2="6" y2="-76" />
         </g>`
      : v.eyewear === "wire_glasses"
        ? `<g fill="rgba(255,255,255,0.12)" stroke="#cbd5e1" stroke-width="2">
             <rect x="-31" y="-83" width="24" height="16" rx="5" />
             <rect x="7" y="-83" width="24" height="16" rx="5" />
             <line x1="-7" y1="-75" x2="7" y2="-75" />
           </g>`
        : "";

  const beardSvg = v.hasBeard
    ? `<path d="M -38 -62 C -38 -26, -16 -14, 0 -14 C 16 -14, 38 -26, 38 -62 C 26 -38, -26 -38, -38 -62 Z" fill="${v.hairColor}" opacity="0.88" />`
    : "";

  const mouthSvg =
    v.expression === "serene"
      ? `<path d="M -9 -38 Q 0 -33 9 -38" fill="none" stroke="#18120e" stroke-width="2.6" stroke-linecap="round" />`
      : v.expression === "conflicted"
        ? `<path d="M -9 -35 Q 0 -40 9 -35" fill="none" stroke="#18120e" stroke-width="2.6" stroke-linecap="round" />`
        : `<path d="M -10 -37 Q 0 -35 10 -37" fill="none" stroke="#18120e" stroke-width="2.6" stroke-linecap="round" />`;

  const fluteSvg = v.hasFlute
    ? `
      <g transform="translate(6, 22) rotate(-18)">
        <rect x="-74" y="-5" width="148" height="10" rx="5" fill="#fde047" stroke="#713f12" stroke-width="2.2" />
        <circle cx="-35" cy="0" r="2" fill="#422006" />
        <circle cx="-18" cy="0" r="2" fill="#422006" />
        <circle cx="-1" cy="0" r="2" fill="#422006" />
        <circle cx="16" cy="0" r="2" fill="#422006" />
        <circle cx="33" cy="0" r="2" fill="#422006" />
      </g>`
    : "";

  const commentText = ch.customPrompt ? escapeXml(String(ch.customPrompt).slice(0, 60)) : "";
  void commentText;

  const staffSvg = v.hasStaff
    ? `<g transform="translate(66, 0) rotate(6)">
         <rect x="-4" y="-110" width="8" height="255" rx="4" fill="#78350f" stroke="#271406" stroke-width="2.2" />
         <path d="M -4 -110 Q 12 -128 22 -106" fill="none" stroke="#78350f" stroke-width="7" stroke-linecap="round" />
       </g>`
    : "";

  return `
    <g transform="translate(${cx}, ${cy}) scale(${scale})">
      ${haloSvg}
      ${bowSvg}
      ${staffSvg}
      ${backHairSvg}
      ${torsoSvg}
      <!-- Neck -->
      <rect x="-15" y="-28" width="30" height="42" rx="10" fill="${v.skinShadow}" stroke="#090b10" stroke-width="2.6" />
      <!-- Ears & Earrings -->
      <ellipse cx="-44" cy="-68" rx="7" ry="12" fill="${v.skinBase}" stroke="#090b10" stroke-width="2.6" />
      <ellipse cx="44" cy="-68" rx="7" ry="12" fill="${v.skinBase}" stroke="#090b10" stroke-width="2.6" />
      ${v.hasCrown ? `<circle cx="-44" cy="-54" r="4.2" fill="#fde047" stroke="#713f12" stroke-width="1.6" /><circle cx="44" cy="-54" r="4.2" fill="#fde047" stroke="#713f12" stroke-width="1.6" />` : ""}
      <!-- Head -->
      <path d="M -42 -96 C -44 -48, -28 -22, 0 -20 C 28 -22, 44 -48, 42 -96 C 40 -122, -40 -122, -42 -96 Z" fill="${v.skinBase}" stroke="#090b10" stroke-width="3" />
      <path d="M -40 -90 C -40 -52, -26 -24, -4 -22 L -14 -88 Z" fill="${v.skinShadow}" opacity="0.28" />
      ${beardSvg}
      ${frontHairSvg}
      ${tilakSvg}
      <!-- Eyes & Brows -->
      <ellipse cx="-18" cy="-73" rx="6.2" ry="7.4" fill="#0b0f19" />
      <circle cx="-19.5" cy="-75.5" r="2.1" fill="#ffffff" />
      <ellipse cx="18" cy="-73" rx="6.2" ry="7.4" fill="#0b0f19" />
      <circle cx="16.5" cy="-75.5" r="2.1" fill="#ffffff" />
      <path d="M -28 -86 Q -18 -90 -8 -85" fill="none" stroke="#090b10" stroke-width="3.2" stroke-linecap="round" />
      <path d="M 8 -85 Q 18 -90 28 -86" fill="none" stroke="#090b10" stroke-width="3.2" stroke-linecap="round" />
      ${eyewearSvg}
      ${mouthSvg}
      ${crownSvg}
      ${peacockSvg}
      ${fluteSvg}
    </g>
  `;
}

export function renderCharacterPortraitSvg(ch: Partial<FernCharacterDef>, seed = 0, bible?: WorldStyleBible): string {
  const v = inferCharacterVisuals(ch, seed);
  const uid = `p${Math.abs(seed)}`;
  const bgTop = v.hasHalo ? "#1e1b4b" : v.garmentStyle === "warrior_armor" ? "#2d160c" : "#0f172a";
  const bgMid = v.hasHalo ? "#312e81" : v.garmentStyle === "warrior_armor" ? "#7c2d12" : "#1e293b";
  const glowCol = v.hasHalo ? "#fbbf24" : v.accentColor || "#38bdf8";
  const artHint = String(bible?.artDirection || "").toLowerCase();
  const warmBg = artHint.includes("gold") || artHint.includes("vedic") || artHint.includes("myth") || v.hasCrown;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
    <defs>
      <linearGradient id="bg_${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${warmBg ? "#191c3d" : bgTop}" />
        <stop offset="65%" stop-color="${warmBg ? "#4c2c16" : bgMid}" />
        <stop offset="100%" stop-color="#090b10" />
      </linearGradient>
      <radialGradient id="haloGrad_${uid}" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${glowCol}" stop-opacity="0.72" />
        <stop offset="55%" stop-color="${glowCol}" stop-opacity="0.24" />
        <stop offset="100%" stop-color="${glowCol}" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="goldGrad_${uid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fef08a" />
        <stop offset="50%" stop-color="#f59e0b" />
        <stop offset="100%" stop-color="#b45309" />
      </linearGradient>
    </defs>
    <rect width="240" height="240" fill="url(#bg_${uid})" />
    <circle cx="120" cy="96" r="88" fill="url(#haloGrad_${uid})" opacity="0.55" />
    ${renderHeroSvgGroup(ch, seed, { cx: 120, cy: 170, scale: 0.94, uid })}
  </svg>`;
}

export function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function renderStorySceneSvg(params: {
  directive: string;
  backdrop: string;
  moodGrade: string;
  bible?: WorldStyleBible;
  presentCast: Array<Partial<FernCharacterDef>>;
  shotIndex: number;
  framing?: string;
}): string {
  const { directive, backdrop, moodGrade, bible, presentCast, shotIndex, framing = "medium" } = params;
  const textBlob = [directive, backdrop, bible?.artDirection, bible?.environmentArchetype, bible?.colorPalette, moodGrade]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const isKurukshetra =
    /kurukshetra|chariot|ratha|battlefield|mahabharat|gita|krishna|arjuna|war|horse|dawn/.test(textBlob);
  const isTemplePalace = /temple|palace|throne|shrine|courtyard|sanctum|flame|diya|hall/.test(textBlob);
  const isGoldMythic = isKurukshetra || isTemplePalace || /myth|gold|amber|vedic|ancient|sunset/.test(textBlob);

  const skyTop = isGoldMythic ? "#131836" : /crimson|alert|danger/.test(textBlob) ? "#240a10" : "#070b14";
  const skyMid = isGoldMythic ? "#6b3719" : /crimson|alert/.test(textBlob) ? "#6b1322" : "#0f223d";
  const horizonCol = isGoldMythic ? "#f59e0b" : /crimson/.test(textBlob) ? "#ef4444" : "#38bdf8";
  const groundTop = isGoldMythic ? "#3c2415" : "#0b111e";
  const uid = `sc${shotIndex}_${Math.abs(textBlob.length)}`;

  const rayOriginX = shotIndex % 2 === 0 ? 860 : 220;
  const raysSvg = isGoldMythic
    ? `
      <polygon points="${rayOriginX},-40 ${rayOriginX - 480},1480 ${rayOriginX - 180},1480" fill="#fde68a" opacity="0.14" />
      <polygon points="${rayOriginX},-40 ${rayOriginX - 110},1480 ${rayOriginX + 210},1480" fill="#fbbf24" opacity="0.12" />
      <circle cx="${rayOriginX - 120}" cy="440" r="240" fill="url(#sunGlow_${uid})" opacity="0.58" />`
    : `
      <polygon points="${rayOriginX},-40 ${rayOriginX - 420},1480 ${rayOriginX - 140},1480" fill="${horizonCol}" opacity="0.10" />
      <circle cx="540" cy="520" r="320" fill="url(#sunGlow_${uid})" opacity="0.32" />`;

  let envPropsSvg = "";
  if (isKurukshetra) {
    // Ornate Vedic Chariot + Horses + Army Spears Silhouettes
    envPropsSvg = `
      <g opacity="0.88">
        <!-- Distant Battlefield Hills & Spear Silhouettes -->
        <path d="M 0 1180 Q 260 1120 540 1160 T 1080 1140 L 1080 1920 L 0 1920 Z" fill="#1f140d" />
        <g stroke="#291a10" stroke-width="4" opacity="0.65">
          <line x1="760" y1="1150" x2="770" y2="960" /><line x1="790" y1="1148" x2="795" y2="980" />
          <line x1="830" y1="1146" x2="842" y2="950" /><line x1="880" y1="1144" x2="885" y2="990" />
        </g>
        <!-- Ornate War Chariot Canopy & Spoked Wheel -->
        <g transform="translate(80, 740)">
          <rect x="20" y="210" width="270" height="190" rx="14" fill="#45230e" stroke="#f59e0b" stroke-width="5" />
          <path d="M 0 215 L 40 90 L 250 90 L 290 215 Z" fill="#7c2d12" stroke="#fbbf24" stroke-width="5" />
          <path d="M 145 10 L 145 90" stroke="#fbbf24" stroke-width="6" />
          <polygon points="145,14 235,44 145,74" fill="#ea580c" stroke="#fde047" stroke-width="3" />
          <circle cx="150" cy="435" r="108" fill="none" stroke="#d97706" stroke-width="14" />
          <circle cx="150" cy="435" r="24" fill="#fbbf24" />
          <line x1="42" y1="435" x2="258" y2="435" stroke="#b45309" stroke-width="8" />
          <line x1="150" y1="327" x2="150" y2="543" stroke="#b45309" stroke-width="8" />
          <line x1="74" y1="359" x2="226" y2="511" stroke="#b45309" stroke-width="7" />
          <line x1="226" y1="359" x2="74" y2="511" stroke="#b45309" stroke-width="7" />
        </g>
        <!-- White Stallion Silhouettes Right -->
        <g transform="translate(780, 910)" opacity="0.72" fill="#e2e8f0">
          <path d="M 40 240 C 30 160, 70 110, 120 110 C 160 60, 185 30, 215 48 C 232 62, 218 92, 188 106 L 195 240 L 164 240 L 160 165 L 92 170 L 82 240 Z" />
          <path d="M 100 100 Q 75 50 132 32" fill="none" stroke="#94a3b8" stroke-width="10" stroke-linecap="round" />
        </g>
      </g>`;
  } else if (isTemplePalace) {
    envPropsSvg = `
      <g opacity="0.82">
        <rect x="70" y="340" width="90" height="920" fill="#2c1c12" stroke="#f59e0b" stroke-width="3" opacity="0.55" />
        <rect x="920" y="340" width="90" height="920" fill="#2c1c12" stroke="#f59e0b" stroke-width="3" opacity="0.55" />
        <path d="M 160 440 Q 540 180 920 440" fill="none" stroke="#f59e0b" stroke-width="6" opacity="0.6" />
        <ellipse cx="230" cy="1180" rx="22" ry="44" fill="#fde047" opacity="0.7" />
        <ellipse cx="850" cy="1180" rx="22" ry="44" fill="#fde047" opacity="0.7" />
      </g>`;
  } else {
    // Stylized Noir / City Architectural Pillars + Fog
    envPropsSvg = `
      <g opacity="0.76">
        <rect x="40" y="420" width="160" height="840" fill="#090f1d" stroke="${horizonCol}" stroke-width="2" opacity="0.55" />
        <rect x="240" y="540" width="140" height="720" fill="#0d1526" />
        <rect x="700" y="490" width="170" height="770" fill="#0c1322" />
        <rect x="890" y="380" width="150" height="880" fill="#090f1d" stroke="${horizonCol}" stroke-width="2" opacity="0.45" />
      </g>`;
  }

  // Render 1 or 2 present characters in clean hero framing
  const castToDraw = presentCast.slice(0, 2);
  let charactersSvg = "";
  const heroScale = framing === "closeup" ? 3.55 : framing === "wide" ? 2.25 : 2.9;
  if (castToDraw.length === 1) {
    charactersSvg = renderHeroSvgGroup(castToDraw[0], shotIndex, {
      cx: 540,
      cy: framing === "closeup" ? 1140 : 1090,
      scale: heroScale,
      uid,
    });
  } else if (castToDraw.length >= 2) {
    charactersSvg =
      renderHeroSvgGroup(castToDraw[0], shotIndex, { cx: 360, cy: 1080, scale: 2.65, uid }) +
      renderHeroSvgGroup(castToDraw[1], shotIndex + 1, { cx: 740, cy: 1135, scale: 2.38, uid });
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">
    <defs>
      <linearGradient id="sky_${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${skyTop}" />
        <stop offset="56%" stop-color="${skyMid}" />
        <stop offset="100%" stop-color="${groundTop}" />
      </linearGradient>
      <radialGradient id="sunGlow_${uid}" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${horizonCol}" stop-opacity="0.9" />
        <stop offset="50%" stop-color="${horizonCol}" stop-opacity="0.28" />
        <stop offset="100%" stop-color="${horizonCol}" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="haloGrad_${uid}" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fde047" stop-opacity="0.72" />
        <stop offset="60%" stop-color="#f59e0b" stop-opacity="0.22" />
        <stop offset="100%" stop-color="#f59e0b" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="goldGrad_${uid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fef08a" />
        <stop offset="50%" stop-color="#f59e0b" />
        <stop offset="100%" stop-color="#b45309" />
      </linearGradient>
      <linearGradient id="botFade_${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#05070c" stop-opacity="0" />
        <stop offset="45%" stop-color="#05070c" stop-opacity="0.78" />
        <stop offset="100%" stop-color="#05070c" stop-opacity="0.96" />
      </linearGradient>
    </defs>
    <rect width="1080" height="1920" fill="url(#sky_${uid})" />
    ${raysSvg}
    ${envPropsSvg}
    ${charactersSvg}
    <!-- Atmospheric mist & bottom caption readability band -->
    <rect x="0" y="1320" width="1080" height="600" fill="url(#botFade_${uid})" />
  </svg>`;
}
