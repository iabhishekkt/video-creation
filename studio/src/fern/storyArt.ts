import type { FernCharacterDef, WorldStyleBible } from "./types";

export interface VisualTraitsResolved {
  domain: "biblical" | "vedic" | "greek_roman" | "medieval" | "scifi" | "modern" | "noir";
  skinBase: string;
  skinShadow: string;
  skinHighlight: string;
  hairColor: string;
  hairStyle: "wavy_long" | "slick_back" | "bob_cut" | "messy_crop" | "ponytail" | "buzz";
  garmentStyle:
    | "biblical_robe"
    | "greek_chiton"
    | "roman_armor"
    | "mythic_silk"
    | "warrior_armor"
    | "spacesuit"
    | "alien_carapace"
    | "trench_coat"
    | "hoodie"
    | "blazer_tie";
  garmentPrimary: string;
  garmentSecondary: string;
  accentColor: string;
  capeColor: string;
  hasCape: boolean;
  hasCrown: boolean;
  hasPeacockFeather: boolean;
  hasFlute: boolean;
  hasBowQuiver: boolean;
  hasSword: boolean;
  hasSpearShield: boolean;
  hasHelmetPlume: boolean;
  hasPaintbrush: boolean;
  hasPalette: boolean;
  hasScroll: boolean;
  hasLaurel: boolean;
  hasStaff: boolean;
  hasHalo: boolean;
  hasTilak: boolean;
  hasBeard: boolean;
  eyewear: "none" | "wire_glasses" | "noir_shades" | "visor";
  expression: string;
}

const LEGACY_GRAY_SKINS = new Set(["#d5dde8", "#d7dfeb", "#cbd5e1", ""]);

function extractGarmentColor(text: string): string | null {
  const rules: Array<[RegExp, string]> = [
    [/\bpurple|\bviolet|\bamethyst/, "#6d28d9"],
    [/\bpitambara|\bgolden[- ]yellow|\byellow silk|\bgold silk/, "#eab308"],
    [/\bsaffron|\bmarigold|\borange/, "#ea580c"],
    [/\bcrimson|\bscarlet|\bblood[- ]red|\bred (robe|cape|chiton|tunic|cloak|armor)/, "#b91c1c"],
    [/\bemerald|\bforest green|\bgreen (robe|tunic|cloak|hoodie)/, "#047857"],
    [/\bindigo|\bnavy|\broyal blue|\bblue (robe|tunic|chiton|hoodie|suit)/, "#1d4ed8"],
    [/\bivory|\bcream|\bwhite (robe|chiton|toga|tunic|suit|spacesuit)/, "#e7e5e4"],
    [/\bbronze|\bcopper/, "#92400e"],
    [/\bsilver|\bsteel|\biron/, "#64748b"],
    [/\bgold|\bgolden/, "#ca8a04"],
    [/\bcharcoal|\bblack (hoodie|coat|suit|armor|cloak|robe)/, "#1e293b"],
    [/\bbrown|\bchestnut|\bumber/, "#78350f"],
  ];
  for (const [re, hex] of rules) {
    if (re.test(text)) return hex;
  }
  return null;
}

function extractSkinTone(blob: string, fallbackSeed: number, domain: VisualTraitsResolved["domain"], isKrishna: boolean, isAlien: boolean): { base: string; shadow: string; hi: string } {
  if (isKrishna || /\bblue skin|\bdark[- ]cloud blue|\brain[- ]cloud|\bazure skin|\bblue[- ]skinned/.test(blob)) {
    return { base: "#3b82f6", shadow: "#1e3a8a", hi: "#93c5fd" };
  }
  if (isAlien || /\brock[- ]like|\bcarapace|\bobsidian|\bmetallic skin/.test(blob)) {
    return { base: "#78716c", shadow: "#44403c", hi: "#d6d3d1" };
  }
  if (/\bdark brown|\bdeep brown|\bebony|\bdark skin/.test(blob)) {
    return { base: "#7c4a2e", shadow: "#4a2a18", hi: "#b0744e" };
  }
  if (/\bsun[- ]bronzed|\bbronzed|\bolive|\bmediterranean|\btan|\bwheatish/.test(blob)) {
    return { base: "#c88d65", shadow: "#855233", hi: "#e6b896" };
  }
  if (/\bpale|\bfair|\bivory skin|\blight skin/.test(blob)) {
    return { base: "#f2cfb3", shadow: "#c29272", hi: "#fce8d5" };
  }
  if (domain === "vedic") return { base: "#cf9368", shadow: "#8a5634", hi: "#ecc29f" };
  if (domain === "greek_roman") return { base: "#d69e76", shadow: "#915d3a", hi: "#f0c8a8" };
  if (domain === "biblical") return { base: "#c9926b", shadow: "#825436", hi: "#e6bc9c" };
  const skins = [
    { base: "#e2b698", shadow: "#9c6d4f", hi: "#f7dac5" },
    { base: "#d29d76", shadow: "#8c5c3a", hi: "#efc5a4" },
    { base: "#c68b59", shadow: "#7f4e2b", hi: "#e5b58a" },
    { base: "#f0c8a8", shadow: "#b08262", hi: "#fae4d0" },
  ];
  return skins[Math.abs(fallbackSeed) % skins.length];
}

export function resolveShotCastIds(
  shot: { presentCastIds?: string[]; speakerCastId?: string; sceneDirective?: string; scenePrompt?: string; shotScale?: string },
  castMap: Record<string, Partial<FernCharacterDef>>,
): string[] {
  const entries = Object.entries(castMap || {}).filter(([, c]) => c && c.name);
  if (entries.length === 0) return [];
  const selected = new Set<string>(
    (Array.isArray(shot.presentCastIds) ? shot.presentCastIds : []).filter((cid) => castMap[cid])
  );
  if (selected.size || shot.shotScale === "object_macro") return [...selected].slice(0, 3);
  const haystack = `${shot.sceneDirective || ""} ${shot.scenePrompt || ""}`.toLowerCase();
  const hayTokens = haystack.match(/[a-z0-9]+/g) || [];
  const stop = new Set(["lord", "lady", "king", "queen", "prince", "princess", "det", "dr", "mr", "ms", "the", "saint", "general", "captain"]);
  for (const [cid, c] of entries) {
    if (selected.has(cid)) continue;
    const words = String(c.name || "").toLowerCase().match(/[a-z0-9]+/g) || [];
    const core = words.filter((w) => !stop.has(w));
    const matchWords = core.length > 0 ? core : words;
    const matched = matchWords.some((nw) => {
      if (nw.length < 3) return false;
      const stem = nw.slice(0, Math.min(5, nw.length));
      return hayTokens.some((tw) => tw.includes(nw) || (tw.length >= 4 && nw.includes(tw)) || (stem.length >= 4 && tw.startsWith(stem)));
    });
    if (matched) selected.add(cid);
  }
  if (selected.size === 0 && shot.shotScale !== "object_macro") {
    if (shot.speakerCastId && castMap[shot.speakerCastId]) selected.add(shot.speakerCastId);
    else {
      const nonPlaceholder = entries.filter(([id]) => id !== "subject_01");
      const pick = nonPlaceholder.length > 0 ? nonPlaceholder : entries;
      pick.slice(0, 2).forEach(([id]) => selected.add(id));
    }
  }
  return Array.from(selected).slice(0, 3);
}

// Casting is independent of blocking, speaking order and the shot number.
export function castSeed(ch: Partial<FernCharacterDef>, episodeId = "") {
  const locked = ch.lockedReference || ch.approvalStatus === "approved";
  const scope = ch.regenCount ? "" : locked ? ch.designEpisodeId || "" : episodeId;
  const key = [scope, ch.id, ch.name, ch.physicalTraits, ch.signatureAttire, ch.regenCount || 0].join("|");
  let seed = 17;
  for (const letter of key) seed = (Math.imul(seed, 31) + letter.charCodeAt(0)) >>> 0;
  return seed % 65521;
}

export function inferCharacterVisuals(
  ch: Partial<FernCharacterDef> | undefined,
  fallbackSeed = 0,
  bible?: WorldStyleBible,
): VisualTraitsResolved {
  const name = String(ch?.name || "").toLowerCase();
  const role = String(ch?.role || "").toLowerCase();
  const arch = String(ch?.archetype || "").toLowerCase();
  const markers = Array.isArray(ch?.iconicMarkers) ? ch!.iconicMarkers.join(" ").toLowerCase() : "";
  const charBlob = [
    name,
    role,
    arch,
    ch?.physicalTraits || "",
    ...(ch?.activeVisualTraits || []),
    ch?.signatureAttire || "",
    ch?.customPrompt || "",
    ch?.customPromptNotes || "",
    ch?.baseAppearance || "",
    markers,
  ]
    .join(" ")
    .toLowerCase();

  const worldBlob = [bible?.artDirection || "", bible?.environmentArchetype || "", bible?.colorPalette || ""].join(" ").toLowerCase();
  const fullBlob = `${charBlob} ${worldBlob}`;

  const isKrishna = /\bkrishna|\bgovinda|\bmadhava|\bvasudeva|\bbansuri|\bpeacock feather/.test(charBlob);
  const isArjuna = /\barjun|\barjuna|\bgandiva|\bpartha|\bpandava/.test(charBlob);
  const isJesus = /\bjesus|\bchrist|\bmessiah|\bnazarene/.test(charBlob);
  const isAlien = /\brock[- ]like|\balien|\beridian|\brock\b|\bcarapace|\btentacle|\bfive[- ]leg/.test(charBlob) && !/rocky road/.test(charBlob);
  const isVedic =
    isKrishna ||
    isArjuna ||
    /\bvedic|\bmahabharat|\bgita|\bkurukshetra|\bkarna|\bbhishma|\bduryodhan|\brama|\bhanuman|\bshiva|\bpitambara|\bdhoti|\btilak|\bchariot/.test(charBlob) ||
    (!/\bjesus|\bchrist|\bbible|\bgreek|\broman|\bspace|\balien/.test(charBlob) && /\bvedic|\bmahabharat|\bgita|\bkurukshetra/.test(worldBlob));
  const isBiblical =
    !isVedic &&
    (isJesus ||
      /\bbiblic|\bjesus|\bmoses|\bdavid|\bprophet|\bapostle|\bdisciple|\bjerusalem|\bgalilee|\bprophet|\bangel|\bhebrew|\bpeter|\bpaul|\bmary/.test(charBlob) ||
      (!/\bspace|\bgreek|\broman|\bnoir/.test(charBlob) && /\bbiblical|\bjerusalem|\bgalilee|\bsinai/.test(worldBlob)));
  const isGreekRoman =
    !isVedic &&
    !isBiblical &&
    (/\bgreek|\broman|\bzeuxis|\bparrhasius|\bchiton|\btoga|\bsocrates|\bplato|\bphilosoph|\bcenturion|\blegion|\bspartan|\bathens|\bclassical|\bpainter/.test(charBlob) ||
      /\bgreek|\broman|\bathens|\bclassical/.test(worldBlob));
  const isMedieval =
    !isVedic &&
    !isBiblical &&
    !isGreekRoman &&
    /\bknight|\bmedieval|\bking|\bqueen|\bsamurai|\bviking|\bcastle|\bpaladin|\bwarrior|\bsoldier|\barcher/.test(charBlob);
  const isScifi =
    !isVedic &&
    !isBiblical &&
    !isGreekRoman &&
    (isAlien ||
      /\bspace|\bastronaut|\bspacesuit|\bsci[- ]?fi|\bstarship|\bairlock|\bplanet|\brobot|\bcyborg|\bgalaxy|\bryland|\bgrace/.test(fullBlob));
  const isModern =
    !isVedic &&
    !isBiblical &&
    !isGreekRoman &&
    !isMedieval &&
    !isScifi &&
    /\bstartup|\bfounder|\bsinger|\bartist|\bdj|\bproducer|\bstudent|\bmodern|\bhud|\bphone|\bpodcast|\bcreator/.test(fullBlob);

  const domain: VisualTraitsResolved["domain"] = isVedic
    ? "vedic"
    : isBiblical
      ? "biblical"
      : isGreekRoman
        ? "greek_roman"
        : isMedieval
          ? "medieval"
          : isScifi
            ? "scifi"
            : isModern
              ? "modern"
              : "noir";

  const isRomanSoldier = (isGreekRoman || isBiblical || isMedieval) && /\broman|\bcenturion|\bguard|\blegion|\bsoldier|\bspartan/.test(charBlob);
  const explicitColor = extractGarmentColor(String(ch?.signatureAttire || "").toLowerCase()) || extractGarmentColor(`${ch?.signatureAttire || ""} ${ch?.customPrompt || ""} ${charBlob}`);

  let skin = extractSkinTone(charBlob, fallbackSeed, domain, isKrishna, isAlien);
  if (ch?.skinTone && !LEGACY_GRAY_SKINS.has(ch.skinTone.trim().toLowerCase()) && !isKrishna) {
    skin = { ...skin, base: ch.skinTone.trim() };
  }

  let garmentStyle: VisualTraitsResolved["garmentStyle"] = "trench_coat";
  let garmentPrimary = explicitColor || (ch?.coatColor && ch.coatColor !== "#222b3a" ? ch.coatColor : "#1e293b");
  let garmentSecondary = "#0f172a";
  let accentColor = ch?.accentColor || "#38bdf8";
  let hasCape = /\bcape|\bcloak|\bmantle|\bshawl/.test(charBlob);
  let capeColor = explicitColor || "#991b1b";

  if (isAlien) {
    garmentStyle = "alien_carapace";
    garmentPrimary = "#57534e";
    garmentSecondary = "#292524";
    accentColor = "#a8a29e";
  } else if (isScifi) {
    garmentStyle = "spacesuit";
    garmentPrimary = explicitColor || "#e2e8f0";
    garmentSecondary = "#334155";
    accentColor = "#38bdf8";
  } else if (isKrishna) {
    garmentStyle = "mythic_silk";
    garmentPrimary = "#eab308";
    garmentSecondary = "#dc2626";
    accentColor = "#fde047";
    hasCape = true;
    capeColor = "#dc2626";
  } else if (isArjuna || (isVedic && /\bwarrior|\barcher|\bsoldier|\bprince|\barmor|\barmour/.test(charBlob))) {
    garmentStyle = "warrior_armor";
    garmentPrimary = explicitColor || "#b45309";
    garmentSecondary = "#7c2d12";
    accentColor = "#fbbf24";
    hasCape = true;
    capeColor = "#ea580c";
  } else if (isVedic) {
    garmentStyle = "mythic_silk";
    garmentPrimary = explicitColor || (fallbackSeed % 2 === 0 ? "#eab308" : "#ea580c");
    garmentSecondary = "#991b1b";
    accentColor = "#fde047";
    hasCape = true;
    capeColor = "#b91c1c";
  } else if (isRomanSoldier) {
    garmentStyle = "roman_armor";
    garmentPrimary = "#94a3b8";
    garmentSecondary = "#991b1b";
    accentColor = "#fbbf24";
    hasCape = true;
    capeColor = "#991b1b";
  } else if (isGreekRoman) {
    garmentStyle = "greek_chiton";
    garmentPrimary = explicitColor || (fallbackSeed % 2 === 0 ? "#e7e5e4" : "#6d28d9");
    garmentSecondary = fallbackSeed % 2 === 0 ? "#b45309" : "#d97706";
    accentColor = "#fbbf24";
    hasCape = true;
    capeColor = fallbackSeed % 2 === 0 ? "#a16207" : "#5b21b6";
  } else if (isBiblical) {
    garmentStyle = "biblical_robe";
    garmentPrimary = explicitColor || (isJesus ? "#f5f5f4" : fallbackSeed % 2 === 0 ? "#78350f" : "#1e3a5f");
    garmentSecondary = isJesus ? "#b91c1c" : "#a16207";
    accentColor = "#fde68a";
  } else if (isMedieval) {
    garmentStyle = "warrior_armor";
    garmentPrimary = explicitColor || "#475569";
    garmentSecondary = "#1e293b";
    accentColor = "#f59e0b";
    hasCape = true;
    capeColor = "#991b1b";
  } else if (ch?.outfitStyle === "hoodie" || /hoodie|street|founder|student/.test(charBlob)) {
    garmentStyle = "hoodie";
    garmentPrimary = explicitColor || "#334155";
  } else if (ch?.outfitStyle === "blazer_tie" || /suit|blazer|executive|ceo|lawyer/.test(charBlob)) {
    garmentStyle = "blazer_tie";
    garmentPrimary = explicitColor || "#1e293b";
  }

  let hairStyle: VisualTraitsResolved["hairStyle"] = "messy_crop";
  if (/ponytail|topknot|hair bun/.test(charBlob)) hairStyle = "ponytail";
  else if (isKrishna || isJesus || /\blong hair|\bwavy/.test(charBlob)) {
    hairStyle = "wavy_long";
  } else if (/\bbob|woman|female|girl|princess|queen|goddess|she\b|her\b/.test(charBlob)) {
    hairStyle = "bob_cut";
  } else if (ch?.hairStyle && ["slick_back", "bob_cut", "messy_crop", "ponytail", "buzz", "wavy_long"].includes(ch.hairStyle)) {
    hairStyle = ch.hairStyle as VisualTraitsResolved["hairStyle"];
  } else if (fallbackSeed % 2 === 1) {
    hairStyle = "slick_back";
  }

  const hairColor = /silver hair|white hair|grey hair|gray hair|elder|\bold\b/.test(charBlob)
    ? "#cbd5e1"
    : /blonde|golden hair/.test(charBlob)
      ? "#d97706"
      : isBiblical
        ? "#3b2314"
        : isGreekRoman
          ? "#2c1e16"
          : "#0c0f17";

  const hasPeacockFeather = isKrishna || (isVedic && /peacock|morpankh/.test(charBlob));
  const hasCrown = /\bking\b|\bqueen\b/.test(charBlob) || isKrishna || isArjuna || (isVedic && /\bcrown|\bmukut|\bprince|\bking|\bqueen|\bgod|\bdeity/.test(charBlob)) || /\bcrown\b|\bmukut\b|\btiara\b/.test(charBlob);
  const hasFlute = isKrishna || (isVedic && /flute|bansuri/.test(charBlob));
  const hasBowQuiver = isArjuna || /\bbow\b|gandiva|arrow|quiver|archer/.test(charBlob);
  const hasSword = !hasBowQuiver && /\bsword|blade|katana|dagger|warrior|knight/.test(charBlob);
  const hasSpearShield = isRomanSoldier || /\bspear|shield|lance|phalanx|hoplite/.test(charBlob);
  const hasHelmetPlume = isRomanSoldier || /\bhelmet|spartan|centurion/.test(charBlob);
  const hasPaintbrush = /\bpaint|brush|canvas|zeuxis|parrhasius|artist/.test(charBlob);
  const hasPalette = hasPaintbrush || /\bpalette|pigment/.test(charBlob);
  const hasScroll = /\bscroll|script|manuscript|tome|book|letter|philosoph/.test(charBlob);
  const hasLaurel = isGreekRoman && !isRomanSoldier && /\blaurel|master|poet|emperor|caesar/.test(charBlob);
  const hasStaff = !isVedic && (isBiblical || /\bstaff|shepherd|rod|wand|wizard|sage/.test(charBlob)) && !isRomanSoldier;
  const hasHalo = isKrishna || isJesus || /\bhalo\b|\baura\b|\bangel\b|\bdivine\b|\bradiant\b/.test(charBlob);
  const hasTilak = isVedic;
  const hasBeard =
    !isKrishna &&
    !isAlien &&
    (isJesus ||
      isGreekRoman && !/\byoung|boy|girl|woman|female/.test(charBlob) ||
      /\bbeard|mustache|moustache|stubble|sage|moses|prophet|disciple|apostle|paul|peter|philosoph|zeuxis/.test(charBlob));

  const eyewear: VisualTraitsResolved["eyewear"] = isScifi && !isAlien && /\bhelmet|visor|space|suit/.test(charBlob)
    ? "visor"
    : /shades|sunglasses/.test(charBlob)
      ? "noir_shades"
      : /glasses|spectacles/.test(charBlob)
        ? "wire_glasses"
        : ch?.eyewear === "wire_glasses" || ch?.eyewear === "noir_shades"
          ? ch.eyewear
          : "none";

  const expression = /calm|serene|wise|compassion|mercy|peace|gentle/.test(charBlob)
    ? "serene"
    : /grief|conflict|devastated|sorrow|sad|despair|weep/.test(charBlob)
      ? "conflicted"
      : /fierce|angry|war|determined|intense|focus/.test(charBlob)
        ? "determined"
        : "focused";

  return {
    domain,
    skinBase: skin.base,
    skinShadow: skin.shadow,
    skinHighlight: skin.hi,
    hairColor,
    hairStyle,
    garmentStyle,
    garmentPrimary,
    garmentSecondary,
    accentColor,
    capeColor,
    hasCape,
    hasCrown,
    hasPeacockFeather,
    hasFlute,
    hasBowQuiver,
    hasSword,
    hasSpearShield,
    hasHelmetPlume,
    hasPaintbrush,
    hasPalette,
    hasScroll,
    hasLaurel,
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
  opts: { cx: number; cy: number; scale: number; uid: string; bible?: WorldStyleBible }
): string {
  const v = inferCharacterVisuals(ch, seed, opts.bible);
  const { cx, cy, scale, uid } = opts;

  if (v.garmentStyle === "alien_carapace") {
    return `<g transform="translate(${cx},${cy - 20}) scale(${scale})">
      <path d="M -52 10 Q -85 45 -72 92 M -26 24 Q -42 62 -36 102 M 26 24 Q 42 62 36 102 M 52 10 Q 85 45 72 92" fill="none" stroke="#44403c" stroke-width="14" stroke-linecap="round" />
      <polygon points="0,-68 58,-28 46,42 0,68 -46,42 -58,-28" fill="#78716c" stroke="#1c1917" stroke-width="4" />
      <circle cx="-18" cy="-4" r="7" fill="#fde047" />
      <circle cx="18" cy="-4" r="7" fill="#fde047" />
    </g>`;
  }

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
  } else if (v.garmentStyle === "greek_chiton") {
    torsoSvg = `
      <path d="M -84 145 C -86 64, -70 18, -32 8 L 32 8 C 70 18, 86 64, 84 145 Z" fill="${v.garmentPrimary}" stroke="#1c1917" stroke-width="3.2" />
      <path d="M -54 12 L 58 136" stroke="${v.garmentSecondary}" stroke-width="20" opacity="0.9" />
      <path d="M -78 96 L 78 96" stroke="#fbbf24" stroke-width="6" />`;
  } else if (v.garmentStyle === "spacesuit") {
    torsoSvg = `
      <path d="M -84 145 C -86 64, -70 18, -32 8 L 32 8 C 70 18, 86 64, 84 145 Z" fill="${v.garmentPrimary}" stroke="#0f172a" stroke-width="3.4" />
      <rect x="-32" y="34" width="64" height="44" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="2.6" />
      <circle cx="-12" cy="56" r="5" fill="#22c55e" />
      <circle cx="6" cy="56" r="5" fill="#38bdf8" />`;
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
    v.eyewear === "visor"
      ? `<rect x="-38" y="-92" width="76" height="34" rx="14" fill="rgba(56,189,248,0.28)" stroke="#38bdf8" stroke-width="3.2" />`
      : v.eyewear === "noir_shades"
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
  const v = inferCharacterVisuals(ch, seed, bible);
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
    ${renderHeroSvgGroup(ch, seed, { cx: 120, cy: 170, scale: 0.94, uid, bible })}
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
