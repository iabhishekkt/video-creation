import React, { useEffect, useRef, useState } from "react";
import { Camera, Lock, MapPin, Mic, Play, Sparkles, Trash2, Unlock, UserPlus, Users, X } from "lucide-react";
import { NoirPuppet2D } from "../../fern/puppet2d";
import { NoirBackdrop2D } from "../../fern/stages2d/NoirBackdrop2D";
import {
  ACCESSORY_OPTIONS,
  EXPRESSION_OPTIONS,
  EYEWEAR_OPTIONS,
  FACE_STYLE_OPTIONS,
  FernAccessory,
  FernActorMode,
  FernCharacterDef,
  FernExpression,
  FernEyewear,
  FernFaceStyle,
  FernHairStyle,
  FernHeadgear,
  FernOutfitStyle,
  FernPoseGesture,
  FernSetKind,
  HAIR_STYLE_OPTIONS,
  OUTFIT_STYLE_OPTIONS,
  POSE_GESTURE_OPTIONS,
  SERIES_SETS,
  VOICE_OPTIONS,
  WorldStyleBible,
} from "../../fern/types";
import { api } from "../api";
import { CastAvatar } from "../CastAvatar";
import { setToast } from "../studioStore";

type Props = {
  accountId?: string;
  seriesId?: string;
  cast: Record<string, FernCharacterDef>;
  initialCastId?: string;
  defaultVoice: string;
  pronunciationMap?: Record<string, string>;
  locationStates?: Record<string, Record<string, boolean>>;
  worldStyleBible?: WorldStyleBible;
  cachedMediaUrls?: Record<string, string>;
  onUpdateLocationState: (setKey: FernSetKind, state: Record<string, boolean>) => Promise<void>;
  onSaveCharacter: (charDef: FernCharacterDef) => Promise<void>;
  onDeleteCharacter: (castId: string) => Promise<void>;
  onCustomizeCast?: (opts: {
    castId: string;
    action: "save" | "regenerate" | "refine";
    patch: FernCharacterDef;
    tweakInstruction?: string;
    artDirection?: string;
    referenceDataUrl?: string;
  }) => Promise<FernCharacterDef | null>;
};

const MODES: FernActorMode[] = ["walk", "stand", "inspect", "sit_desk", "turn_head", "pace"];
const HEADGEAR: FernHeadgear[] = ["none", "cap", "beanie", "hood", "helmet"];
const SKIN_TONE_PRESETS: Array<{ name: string; hex: string }> = [
  { name: "Fair Warm", hex: "#f1d2be" },
  { name: "Light Peach", hex: "#e2b698" },
  { name: "Olive Bronze", hex: "#c48a62" },
  { name: "Deep Espresso", hex: "#8a583b" },
];

const NOIR_PRESETS: Array<{ name: string; coat: string; trouser: string; accent: string }> = [
  { name: "Midnight Slate", coat: "#1e293b", trouser: "#0f172a", accent: "#38bdf8" },
  { name: "Trench Khaki", coat: "#473b2f", trouser: "#1c1917", accent: "#f59e0b" },
  { name: "Storm Charcoal", coat: "#27272a", trouser: "#18181b", accent: "#a1a1aa" },
  { name: "Ash Burgundy", coat: "#4c1d24", trouser: "#1c1214", accent: "#f87171" },
  { name: "Steel Olive", coat: "#2b3830", trouser: "#141a16", accent: "#22c55e" },
  { name: "Espresso Coat", coat: "#3f2e26", trouser: "#181412", accent: "#fb923c" },
];

const SET_DESCRIPTIONS: Record<FernSetKind, { summary: string; states: Array<{ key: string; label: string }> }> = {
  subway_corridor: {
    summary: "Fluorescent transit tunnel with blind-spot corner & security gate.",
    states: [{ key: "doorOpen", label: "Maintenance Door Open" }, { key: "lightsDim", label: "Emergency Dim Lights" }],
  },
  office_control: {
    summary: "Security monitoring desk with live CRT telemetry array.",
    states: [{ key: "alertMode", label: "Crimson Alert Screen" }, { key: "monitorsOff", label: "Power Cut / Monitors Off" }],
  },
  alley_street: {
    summary: "Wet nocturnal exterior streetlamp alley with storm drain.",
    states: [{ key: "rainActive", label: "Heavy Rain Streaks" }, { key: "tapeSealed", label: "Crime Scene Tape" }],
  },
  isometric_cutaway: {
    summary: "Architectural diorama cutaway showing cross-room movement.",
    states: [{ key: "doorOpen", label: "Door B2 Unsealed" }, { key: "gridOverlay", label: "Forensic Measurement Grid" }],
  },
  interrogation_dossier: {
    summary: "Hanging overhead lamp casting cones onto manila case files.",
    states: [{ key: "lampSwing", label: "Swinging Overhead Lamp" }, { key: "filesOpen", label: "Scattered Exhibit Files" }],
  },
  city_block_map: {
    summary: "3D tactical city block tracking signal vectors & vehicles.",
    states: [{ key: "routeActive", label: "Trace Vector Highlight" }, { key: "blackout", label: "District Power Drop" }],
  },
  apartment_night: {
    summary: "Dim studio apartment with venetian blinds & glowing laptop desk.",
    states: [{ key: "lightsDim", label: "Blinds Drawn / Dark" }, { key: "laptopOpen", label: "Active Terminal Screen" }],
  },
  car_interior_rain: {
    summary: "Midnight sedan cabin with passing streetlamp reflections.",
    states: [{ key: "rainActive", label: "Windshield Rain Streaks" }, { key: "dashAlert", label: "Dashboard Warning Glow" }],
  },
  evidence_room: {
    summary: "Forensic corkboard wall connected by red string & evidence table.",
    states: [{ key: "boardLit", label: "Spotlight On Board" }, { key: "doorOpen", label: "Locker Door Unlatched" }],
  },
  rooftop_night: {
    summary: "High-rise concrete overlook framed against distant city towers.",
    states: [{ key: "fogHeavy", label: "Dense Rooftop Fog" }, { key: "beaconOn", label: "Tower Red Beacon" }],
  },
  parking_garage: {
    summary: "Concrete sub-level deck with hazard pillars, pipe cages & open glowing sedan trunk.",
    states: [{ key: "trunkOpen", label: "Sedan Trunk Open" }, { key: "lightsDim", label: "Flickering Corner Tubes" }],
  },
};

export const CastLabPage: React.FC<Props> = ({
  cast,
  initialCastId,
  defaultVoice,
  pronunciationMap,
  locationStates,
  worldStyleBible,
  cachedMediaUrls = {},
  onUpdateLocationState,
  onSaveCharacter,
  onDeleteCharacter,
  onCustomizeCast,
}) => {
  const [section, setSection] = useState<"characters" | "locations">("characters");
  const castList = Object.values(cast || {});

  const [form, setForm] = useState<FernCharacterDef>(
    () =>
      (initialCastId && cast[initialCastId]) ||
      castList[0] || {
        id: "new_subject",
        name: "Subject 02",
        role: "Investigator",
        coatColor: "#1e293b",
        trouserColor: "#0f172a",
        skinTone: "#e2b698",
        accentColor: "#38bdf8",
        heightScale: 1.0,
        headgear: "cap",
        accessory: "flashlight",
        voice: defaultVoice || "andrew",
      }
  );
  const [rightTab, setRightTab] = useState<"blueprint" | "look" | "outfit" | "voice">("blueprint");
  const [stagePreviewMode, setStagePreviewMode] = useState<"puppet" | "reference">("puppet");
  const [artDirInput, setArtDirInput] = useState(worldStyleBible?.artDirection || "");
  const [markerDraft, setMarkerDraft] = useState("");
  const [tweakPrompt, setTweakPrompt] = useState("");
  const [customizingAi, setCustomizingAi] = useState(false);
  const [previewMode, setPreviewMode] = useState<FernActorMode>("stand");
  const [previewExpr, setPreviewExpr] = useState<FernExpression>("suspicious");
  const [previewGesture, setPreviewGesture] = useState<FernPoseGesture>("relaxed");
  const [testLipSync, setTestLipSync] = useState(false);
  const [facingRight, setFacingRight] = useState(true);
  const [stageTick, setStageTick] = useState(0);
  const [saving, setSaving] = useState(false);
  const [auditionUrl, setAuditionUrl] = useState("");
  const [auditioning, setAuditioning] = useState(false);
  const mugshotSvgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (initialCastId && cast[initialCastId]) {
      setForm({ ...cast[initialCastId] });
      setSection("characters");
    }
  }, [initialCastId]);

  useEffect(() => {
    setArtDirInput(worldStyleBible?.artDirection || "");
  }, [worldStyleBible?.artDirection]);

  const resolvedRefImage = form.referenceImageUrl ? cachedMediaUrls[form.referenceImageUrl] || form.referenceImageUrl : "";

  const handleRunAiCastAction = async (action: "save" | "regenerate" | "refine") => {
    if (!onCustomizeCast) {
      await onSaveCharacter(form);
      return;
    }
    setCustomizingAi(true);
    try {
      const updated = await onCustomizeCast({
        castId: form.id || form.name.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
        action,
        patch: form,
        tweakInstruction: tweakPrompt.trim(),
        artDirection: artDirInput.trim(),
        referenceDataUrl: resolvedRefImage.startsWith("data:image/") ? resolvedRefImage : undefined,
      });
      if (updated) {
        setForm({ ...updated });
        if (action !== "save") {
          setStagePreviewMode("reference");
          setTweakPrompt("");
        }
      }
    } finally {
      setCustomizingAi(false);
    }
  };

  useEffect(() => {
    if (section !== "characters") return;
    const id = window.setInterval(() => {
      setStageTick((t) => (t + 1) % 10000);
    }, 45);
    return () => window.clearInterval(id);
  }, [section]);

  const handleAuditionVoice = async () => {
    setAuditioning(true);
    try {
      const sample = `At 2:14 AM, ${form.name || "Subject"} crossed the blind spot before cameras cut.`;
      const res = await api.previewBeatAudio({
        text: sample,
        voice: form.voice || "andrew",
        pronunciationMap,
      });
      setAuditionUrl(res.audioUrl);
    } catch (e) {
      setToast(`Audition failed: ${(e as Error).message}`);
    } finally {
      setAuditioning(false);
    }
  };

  const renderSvgToPngDataUrl = (svgEl: SVGSVGElement): Promise<string> =>
    new Promise((resolve, reject) => {
      try {
        const cloned = svgEl.cloneNode(true) as SVGSVGElement;
        if (!cloned.getAttribute("xmlns")) {
          cloned.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        }
        const xml = new XMLSerializer().serializeToString(cloned);
        const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement("canvas");
            canvas.width = 256;
            canvas.height = 256;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              URL.revokeObjectURL(url);
              reject(new Error("Canvas context unavailable"));
              return;
            }
            ctx.fillStyle = "#0b111c";
            ctx.fillRect(0, 0, 256, 256);
            ctx.drawImage(img, 0, 0, 256, 256);
            URL.revokeObjectURL(url);
            resolve(canvas.toDataURL("image/png"));
          } catch (err) {
            URL.revokeObjectURL(url);
            reject(err);
          }
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error("Failed to rasterize SVG mugshot"));
        };
        img.src = url;
      } catch (err) {
        reject(err);
      }
    });

  const handleSaveAndSnap = async () => {
    setSaving(true);
    try {
      const finalForm = { ...form };
      const svgEl = mugshotSvgRef.current;
      const safeId = (finalForm.id || finalForm.name || "char").toLowerCase().replace(/[^a-z0-9]+/g, "_");
      if (svgEl) {
        try {
          const dataUrl = await renderSvgToPngDataUrl(svgEl);
          const res = await api.saveCastMugshot(safeId, dataUrl);
          finalForm.mugshotUrl = `${res.mugshotUrl}?t=${Date.now()}`;
        } catch {
          // non-blocking mugshot capture
        }
      }
      if (onCustomizeCast) {
        const updated = await onCustomizeCast({
          castId: finalForm.id || safeId,
          action: "save",
          patch: finalForm,
          artDirection: artDirInput.trim(),
        });
        if (updated) setForm({ ...updated });
      } else {
        await onSaveCharacter(finalForm);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      {/* SUB-HEADER: CHARACTERS vs LOCATIONS (11 2D SETS) */}
      <div className="section-head" style={{ padding: "8px 18px" }}>
        <div className="seg-tabs">
          <button className={`seg-tab ${section === "characters" ? "active" : ""}`} onClick={() => setSection("characters")}>
            <Users size={12} /> Characters ({castList.length})
          </button>
          <button className={`seg-tab ${section === "locations" ? "active" : ""}`} onClick={() => setSection("locations")}>
            <MapPin size={12} /> Locations ({SERIES_SETS.length} 2D Sets)
          </button>
        </div>

        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
          {section === "characters"
            ? "Deterministic 2D graphic-novel cast locked cleanly across every Story Part"
            : "Persistent environment states carried between sequential Parts"}
        </span>
      </div>

      {section === "locations" ? (
        <div className="scroll-pane">
          <div className="loc-grid">
            {SERIES_SETS.map((s) => {
              const info = SET_DESCRIPTIONS[s.value];
              const curStates = (locationStates && locationStates[s.value]) || {};
              return (
                <div key={s.value} className="loc-card">
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <strong style={{ fontSize: 13.5 }}>{s.label}</strong>
                    <span className="mono" style={{ fontSize: 10.5, color: "var(--text-muted)" }}>{s.short}</span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.45 }}>
                    {info.summary}
                  </div>
                  <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                    {info.states.map((st) => {
                      const active = Boolean(curStates[st.key]);
                      return (
                        <label key={st.key} className="row" style={{ justifyContent: "space-between", cursor: "pointer", fontSize: 12 }}>
                          <span style={{ color: active ? "var(--text-primary)" : "var(--text-secondary)" }}>{st.label}</span>
                          <input
                            type="checkbox"
                            className="ui-switch"
                            checked={active}
                            onChange={(e) => onUpdateLocationState(s.value, { ...curStates, [st.key]: e.target.checked })}
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="castlab-layout">
          {/* LEFT: VISUAL MUGSHOT ROSTER GRID */}
          <div className="dir-pane">
            <div className="section-head">
              <span className="section-title">Cast ({castList.length})</span>
              <button
                className="hw-btn sm"
                onClick={() =>
                  setForm({
                    id: "",
                    name: "New Subject",
                    role: "Field Witness",
                    coatColor: "#1e293b",
                    trouserColor: "#0f172a",
                    skinTone: "#e2b698",
                    accentColor: "#38bdf8",
                    faceStyle: "minimal_eyes",
                    hairStyle: "slick_back",
                    eyewear: "none",
                    outfitStyle: "trench_coat",
                    heightScale: 1.0,
                    headgear: "none",
                    accessory: "folder",
                    voice: defaultVoice || "christopher",
                  })
                }
              >
                <UserPlus size={12} /> New
              </button>
            </div>

            <div className="scroll-pane">
              <div className="mugshot-grid">
                {castList.map((ch) => (
                  <button
                    key={ch.id}
                    className={`mugshot-card ${form.id === ch.id ? "active" : ""}`}
                    onClick={() => setForm({ ...ch })}
                  >
                    <div style={{ display: "flex", justifyContent: "center", paddingTop: 2 }}>
                      <CastAvatar character={ch} size={64} />
                    </div>
                    <div style={{ width: "100%", textAlign: "center" }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {ch.name}
                      </div>
                      <div style={{ fontSize: 10.5, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {ch.role || ch.voice || "Actor"}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* CENTER: INTERACTIVE 2D NOIR PUPPET STAGE */}
          <div
            className="cast-stage"
            onClick={() => setFacingRight((v) => !v)}
            style={{ cursor: "pointer", backgroundColor: "#060b14" }}
          >
            {/* Atmospheric 2D Subway Backdrop */}
            <div style={{ position: "absolute", inset: 0, opacity: 0.6, pointerEvents: "none" }}>
              <NoirBackdrop2D set="subway_corridor" mood="cold_cyan" frame={stageTick} />
            </div>

            <div
              style={{
                position: "absolute",
                top: 14,
                left: 16,
                right: 16,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                pointerEvents: "auto",
                zIndex: 4,
              }}
            >
              <span className="mono" style={{ fontSize: 11, color: "var(--text-secondary)", pointerEvents: "none" }}>
                {stagePreviewMode === "reference" ? "AI Reference Sheet" : "Click stage to flip facing"} · {form.name || "Character"}
              </span>
              {resolvedRefImage && (
                <div className="seg-tabs" onClick={(e) => e.stopPropagation()}>
                  <button className={`seg-tab ${stagePreviewMode === "puppet" ? "active" : ""}`} onClick={() => setStagePreviewMode("puppet")}>
                    Puppet
                  </button>
                  <button className={`seg-tab ${stagePreviewMode === "reference" ? "active" : ""}`} onClick={() => setStagePreviewMode("reference")}>
                    AI Sheet
                  </button>
                </div>
              )}
            </div>

            {/* Live Illustrated Preview OR AI Character Reference Sheet */}
            <div
              style={{
                position: "relative",
                zIndex: 2,
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                paddingBottom: 92,
                pointerEvents: "none",
              }}
            >
              {stagePreviewMode === "reference" && resolvedRefImage ? (
                <img
                  src={resolvedRefImage}
                  alt={form.name}
                  style={{
                    maxWidth: "82%",
                    maxHeight: "82%",
                    borderRadius: 16,
                    border: "1px solid var(--border-strong)",
                    boxShadow: "0 20px 50px rgba(0,0,0,0.45)",
                    objectFit: "contain",
                  }}
                />
              ) : (
                <NoirPuppet2D
                  character={form}
                  expression={previewExpr}
                  mode={previewMode}
                  poseGesture={previewGesture}
                  framing="medium"
                  mood="cold_cyan"
                  frame={stageTick}
                  isSpeaking={testLipSync}
                  speechAmp={testLipSync ? 0.55 + 0.4 * Math.sin(stageTick * 0.55) : 0}
                  facing={facingRight ? "right" : "left"}
                  lookAt="camera"
                  width={420}
                  height={520}
                />
              )}
            </div>

            {/* Hidden crisp 256x256 mugshot SVG strictly for deterministic PNG rasterization */}
            <div style={{ position: "absolute", width: 0, height: 0, overflow: "hidden", pointerEvents: "none" }}>
              <NoirPuppet2D
                svgRef={mugshotSvgRef}
                character={form}
                expression={previewExpr}
                mode="stand"
                poseGesture={previewGesture}
                framing="mugshot"
                mood="cold_cyan"
                frame={0}
                width={256}
                height={256}
              />
            </div>

            {/* Expression Preview Pills + Pose / Lip-Sync Dock */}
            <div
              className="cast-float-bar"
              onClick={(e) => e.stopPropagation()}
              style={{ flexDirection: "column", gap: 6, maxWidth: "94%", padding: "8px 12px", borderRadius: 14, zIndex: 20 }}
            >
              <div className="row" style={{ gap: 4, flexWrap: "wrap", justifyContent: "center" }}>
                {EXPRESSION_OPTIONS.map((ex) => (
                  <button
                    key={ex}
                    className={`seg-tab ${previewExpr === ex ? "active" : ""}`}
                    style={{ fontSize: 10.5, padding: "3px 8px", textTransform: "capitalize" }}
                    onClick={() => setPreviewExpr(ex)}
                  >
                    {ex}
                  </button>
                ))}
              </div>
              <div className="row" style={{ gap: 4, flexWrap: "wrap", justifyContent: "center" }}>
                {POSE_GESTURE_OPTIONS.map((g) => (
                  <button
                    key={g.value}
                    className={`seg-tab ${previewGesture === g.value ? "active" : ""}`}
                    style={{ fontSize: 10, padding: "2px 7px" }}
                    onClick={() => setPreviewGesture(g.value)}
                  >
                    {g.label}
                  </button>
                ))}
                <div style={{ width: 1, height: 16, background: "var(--border-subtle)", margin: "0 2px" }} />
                {MODES.slice(0, 3).map((m) => (
                  <button
                    key={m}
                    className={`seg-tab ${previewMode === m ? "active" : ""}`}
                    onClick={() => setPreviewMode(m)}
                  >
                    {m.replace("_", " ")}
                  </button>
                ))}
                <div style={{ width: 1, height: 16, background: "var(--border-subtle)", margin: "0 2px" }} />
                <button
                  className={`seg-tab ${testLipSync ? "active" : ""}`}
                  onClick={() => setTestLipSync((x) => !x)}
                >
                  <Mic size={11} /> {testLipSync ? "Lip-Sync On" : "Test Lip-Sync"}
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: GROUPED 3-TAB CHARACTER INSPECTOR */}
          <div className="dir-pane" style={{ borderRight: "none", borderLeft: "1px solid var(--border-subtle)" }}>
            <div className="section-head" style={{ gap: 8 }}>
              <input
                className="doc-title-input"
                style={{ fontSize: 16 }}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Character Name"
              />
              {castList.length > 1 && form.id && (
                <button
                  className="hw-btn sm danger icon"
                  title="Remove Character"
                  onClick={async () => {
                    await onDeleteCharacter(form.id);
                  }}
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>

            <div style={{ padding: "10px 16px 0" }}>
              <div className="seg-tabs" style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
                <button className={`seg-tab ${rightTab === "blueprint" ? "active" : ""}`} onClick={() => setRightTab("blueprint")}>
                  Blueprint
                </button>
                <button className={`seg-tab ${rightTab === "look" ? "active" : ""}`} onClick={() => setRightTab("look")}>
                  Look
                </button>
                <button className={`seg-tab ${rightTab === "outfit" ? "active" : ""}`} onClick={() => setRightTab("outfit")}>
                  Outfit
                </button>
                <button className={`seg-tab ${rightTab === "voice" ? "active" : ""}`} onClick={() => setRightTab("voice")}>
                  Voice
                </button>
              </div>
            </div>

            <div className="scroll-pane" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 14 }}>
              {rightTab === "blueprint" && (
                <>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <span className="hw-label" style={{ margin: 0 }}>Series Reference Lock</span>
                    <button
                      type="button"
                      className={`hw-btn sm ${form.lockedReference ? "mint" : ""}`}
                      onClick={() => setForm({ ...form, lockedReference: !form.lockedReference })}
                      title="Lock approved character reference so storyboard regenerations keep this exact look"
                    >
                      {form.lockedReference ? <Lock size={12} /> : <Unlock size={12} />}
                      {form.lockedReference ? "Locked to Series" : "Lock Reference"}
                    </button>
                  </div>

                  <div>
                    <label className="hw-label">World Art Direction</label>
                    <textarea
                      className="hw-input"
                      rows={2}
                      placeholder="e.g. Painterly mythic 2D epic illustration, warm twilight & gold..."
                      value={artDirInput}
                      onChange={(e) => setArtDirInput(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="hw-label">Physical Traits</label>
                    <input
                      className="hw-input"
                      placeholder="e.g. Serene divine figure, deep dark-blue complexion, curly dark hair"
                      value={form.physicalTraits || ""}
                      onChange={(e) => setForm({ ...form, physicalTraits: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="hw-label">Signature Attire</label>
                    <input
                      className="hw-input"
                      placeholder="e.g. Golden yellow silk pitambara dhoti, jewelled crown"
                      value={form.signatureAttire || ""}
                      onChange={(e) => setForm({ ...form, signatureAttire: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="hw-label">Iconic Markers (Editable Chips)</label>
                    <div className="row" style={{ flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
                      {(form.iconicMarkers || []).map((m, mi) => (
                        <span
                          key={`${m}_${mi}`}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            padding: "4px 9px",
                            borderRadius: 999,
                            fontSize: 11.5,
                            background: "var(--bg-input)",
                            border: "1px solid var(--border-subtle)",
                          }}
                        >
                          {m}
                          <button
                            type="button"
                            onClick={() =>
                              setForm({
                                ...form,
                                iconicMarkers: (form.iconicMarkers || []).filter((_, i) => i !== mi),
                              })
                            }
                            style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", padding: 0, display: "flex" }}
                          >
                            <X size={11} />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="row" style={{ gap: 6 }}>
                      <input
                        className="hw-input"
                        placeholder="Add marker (e.g. peacock feather, bamboo flute)..."
                        value={markerDraft}
                        onChange={(e) => setMarkerDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && markerDraft.trim()) {
                            e.preventDefault();
                            setForm({
                              ...form,
                              iconicMarkers: [...(form.iconicMarkers || []), markerDraft.trim()],
                            });
                            setMarkerDraft("");
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="hw-btn sm"
                        onClick={() => {
                          if (!markerDraft.trim()) return;
                          setForm({
                            ...form,
                            iconicMarkers: [...(form.iconicMarkers || []), markerDraft.trim()],
                          });
                          setMarkerDraft("");
                        }}
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 10 }}>
                    <label className="hw-label">Natural-Language AI Refinement</label>
                    <input
                      className="hw-input"
                      placeholder="e.g. Calmer expression, brighter golden aura, closer waist-up framing"
                      value={tweakPrompt}
                      onChange={(e) => setTweakPrompt(e.target.value)}
                    />
                    <div className="row" style={{ gap: 6, marginTop: 8 }}>
                      <button
                        type="button"
                        className="hw-btn sm"
                        style={{ flex: 1 }}
                        disabled={customizingAi}
                        onClick={() => handleRunAiCastAction("regenerate")}
                      >
                        <Sparkles size={12} /> {customizingAi ? "Generating..." : "Generate Sheet"}
                      </button>
                      {resolvedRefImage && (
                        <button
                          type="button"
                          className="hw-btn sm primary"
                          style={{ flex: 1 }}
                          disabled={customizingAi || !tweakPrompt.trim()}
                          onClick={() => handleRunAiCastAction("refine")}
                        >
                          Refine Current
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}

              {rightTab === "look" && (
                <>
                  <div>
                    <label className="hw-label">Story Role</label>
                    <input
                      className="hw-input"
                      value={form.role || ""}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="hw-label">Height Scale ({(form.heightScale ?? 1).toFixed(2)}x)</label>
                    <input
                      type="range"
                      min="0.88"
                      max="1.15"
                      step="0.01"
                      style={{ width: "100%" }}
                      value={form.heightScale ?? 1.0}
                      onChange={(e) => setForm({ ...form, heightScale: parseFloat(e.target.value) })}
                    />
                  </div>

                  <div>
                    <label className="hw-label">Curated Noir Presets</label>
                    <div className="swatch-presets">
                      {NOIR_PRESETS.map((pr) => (
                        <button
                          key={pr.name}
                          className="swatch-preset-btn"
                          onClick={() =>
                            setForm({
                              ...form,
                              coatColor: pr.coat,
                              trouserColor: pr.trouser,
                              accentColor: pr.accent,
                            })
                          }
                        >
                          <span style={{ width: 10, height: 10, borderRadius: "50%", background: pr.coat, border: `1px solid ${pr.accent}` }} />
                          <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{pr.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid-2">
                    <div>
                      <label className="hw-label">Coat</label>
                      <input type="color" className="hw-input" style={{ padding: 2, height: 32 }} value={form.coatColor} onChange={(e) => setForm({ ...form, coatColor: e.target.value })} />
                    </div>
                    <div>
                      <label className="hw-label">Accent</label>
                      <input type="color" className="hw-input" style={{ padding: 2, height: 32 }} value={form.accentColor || "#38bdf8"} onChange={(e) => setForm({ ...form, accentColor: e.target.value })} />
                    </div>
                    <div>
                      <label className="hw-label">Trousers</label>
                      <input type="color" className="hw-input" style={{ padding: 2, height: 32 }} value={form.trouserColor} onChange={(e) => setForm({ ...form, trouserColor: e.target.value })} />
                    </div>
                    <div>
                      <label className="hw-label">Skin Tone</label>
                      <div className="row" style={{ gap: 6, alignItems: "center" }}>
                        {SKIN_TONE_PRESETS.map((st) => (
                          <button
                            key={st.hex}
                            type="button"
                            title={st.name}
                            onClick={() => setForm({ ...form, skinTone: st.hex })}
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: "50%",
                              background: st.hex,
                              border: (form.skinTone || "").toLowerCase() === st.hex ? "2px solid #ff5722" : "1px solid var(--border-strong)",
                              cursor: "pointer",
                              flexShrink: 0,
                            }}
                          />
                        ))}
                        <input
                          type="color"
                          className="hw-input"
                          style={{ padding: 2, height: 28, width: 38 }}
                          value={form.skinTone || "#e2b698"}
                          onChange={(e) => setForm({ ...form, skinTone: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="hw-label">Face Style</label>
                    <select className="hw-select" value={form.faceStyle || "minimal_eyes"} onChange={(e) => setForm({ ...form, faceStyle: e.target.value as FernFaceStyle })}>
                      {FACE_STYLE_OPTIONS.map((f) => <option key={f} value={f}>{f.replace("_", " ")}</option>)}
                    </select>
                  </div>
                  <div className="grid-2">
                    <div>
                      <label className="hw-label">Hair</label>
                      <select className="hw-select" value={form.hairStyle || "none"} onChange={(e) => setForm({ ...form, hairStyle: e.target.value as FernHairStyle })}>
                        {HAIR_STYLE_OPTIONS.map((h) => <option key={h} value={h}>{h.replace("_", " ")}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="hw-label">Eyewear</label>
                      <select className="hw-select" value={form.eyewear || "none"} onChange={(e) => setForm({ ...form, eyewear: e.target.value as FernEyewear })}>
                        {EYEWEAR_OPTIONS.map((ey) => <option key={ey} value={ey}>{ey.replace("_", " ")}</option>)}
                      </select>
                    </div>
                  </div>
                </>
              )}

              {rightTab === "outfit" && (
                <>
                  <div>
                    <label className="hw-label">Outerwear Silhouette</label>
                    <select className="hw-select" value={form.outfitStyle || "trench_coat"} onChange={(e) => setForm({ ...form, outfitStyle: e.target.value as FernOutfitStyle })}>
                      {OUTFIT_STYLE_OPTIONS.map((o) => <option key={o} value={o}>{o.replace("_", " ")}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="hw-label">Headgear</label>
                    <select className="hw-select" value={form.headgear || "none"} onChange={(e) => setForm({ ...form, headgear: e.target.value as FernHeadgear })}>
                      {HEADGEAR.map((h) => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="hw-label">Signature Held Prop</label>
                    <select className="hw-select" value={form.accessory || "none"} onChange={(e) => setForm({ ...form, accessory: e.target.value as FernAccessory })}>
                      {ACCESSORY_OPTIONS.map((a) => <option key={a} value={a}>{a.replace("_", " ")}</option>)}
                    </select>
                  </div>
                </>
              )}

              {rightTab === "voice" && (
                <>
                  <div>
                    <label className="hw-label">Cast Voice</label>
                    <select className="hw-select" value={form.voice || "andrew"} onChange={(e) => setForm({ ...form, voice: e.target.value })}>
                      {VOICE_OPTIONS.map((v) => <option key={v} value={v}>{v}</option>)}
                    </select>
                  </div>
                  <button className="hw-btn" disabled={auditioning} onClick={handleAuditionVoice}>
                    <Play size={13} /> {auditioning ? "Synthesizing..." : "Audition Sample Line"}
                  </button>
                  {auditionUrl && (
                    <audio src={auditionUrl} controls autoPlay style={{ width: "100%", height: 32 }} />
                  )}
                </>
              )}
            </div>

            <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border-subtle)" }}>
              <button
                className="btn-primary"
                style={{ width: "100%" }}
                disabled={saving || !form.name.trim()}
                onClick={handleSaveAndSnap}
              >
                <Camera size={14} /> {saving ? "Saving & Snapping..." : "Save Cast & Update Mugshot"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
