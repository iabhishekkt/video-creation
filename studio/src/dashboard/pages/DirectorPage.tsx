import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Player, PlayerRef } from "@remotion/player";
import { DndContext, DragEndEvent, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, horizontalListSortingStrategy, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  Film,
  GripVertical,
  Image as ImageIcon,
  Maximize2,
  Pause,
  Play,
  Plus,
  Scissors,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Square,
  Star,
  Trash2,
  Volume2,
  Wand2,
  X,
} from "lucide-react";
import { FernCoverScene } from "../../fern/FernCoverScene";
import { FernMasterScene } from "../../fern/FernMasterScene";
import { resolveAnchorSlot } from "../../fern/stageMeta";
import {
  ACCESSORY_OPTIONS,
  ACTOR_MODE_OPTIONS,
  AnchorSlotName,
  CAMERA_PRESETS,
  CameraMotion,
  EXPRESSION_OPTIONS,
  FernActorPlacement,
  FernCharacterDef,
  FernCommentCard,
  FernEditorialCard,
  FernEpisodeManifest,
  FernExpression,
  FernFraming,
  FernPoseGesture,
  FernSetKind,
  FernStoryInsert,
  FernStoryInsertKind,
  FernVisualType,
  FRAMING_OPTIONS,
  INSERT_KIND_OPTIONS,
  MOOD_SWATCHES,
  POSE_GESTURE_OPTIONS,
  SERIES_SETS,
  SHOT_SCALE_OPTIONS,
  ShotScale,
  VISUAL_MODE_OPTIONS,
  VISUAL_TYPE_OPTIONS,
  VisualMode,
  VOICE_OPTIONS,
  WorldStyleBible,
} from "../../fern/types";
import { api } from "../api";
import { CastingApprovalPane } from "../components/CastingApprovalPane";
import { setToast } from "../studioStore";
import { BackgroundTaskItem, BeatSpec, HookCandidate } from "../types";
import { renderPayload } from "../utils/renderSignature";
import { exportManifestToVideoFile } from "../utils/browserVideoExporter";

export type DirectorPageProps = {
  accountId?: string;
  seriesId?: string;
  manifest: FernEpisodeManifest;
  sourceManifest?: FernEpisodeManifest;
  draftTitle: string;
  draftLogline: string;
  draftRecapLine?: string;
  draftCoverHeadline?: string;
  draftHookHeadline?: string;
  draftBeats: BeatSpec[];
  draftDirty: boolean;
  audioStale: boolean;
  cast: Record<string, FernCharacterDef>;
  pronunciationMap?: Record<string, string>;
  hooks?: HookCandidate[];
  hookVariants?: Record<string, string>;
  studioMode?: "full" | "serverless" | string;
  lastExportMp4?: string;
  lastRenderSig?: string;
  activeRenderTask?: BackgroundTaskItem;
  onStartRenderExport?: () => Promise<void> | void;
  onCancelRender?: (jobId: string) => void;
  onOpenSettings?: () => void;
  onChangeTitle: (v: string) => void;
  onChangeLogline: (v: string) => void;
  onChangeRecapLine: (v: string) => void;
  onChangeCoverHeadline: (v: string) => void;
  onChangeBeats: (beats: BeatSpec[], narrationChanged?: boolean) => void;
  onChangeHookVariants: (nv: Record<string, string>) => void;
  onSaveBeats: () => Promise<void>;
  onBuildAudio: (engine: "edge" | "gemini") => Promise<void>;
  onGenerateVisuals?: () => Promise<void>;
  worldStyleBible?: WorldStyleBible;
  cachedMediaUrls?: Record<string, string>;
  onAddCharacter?: () => Promise<void>;
  onDeleteCharacter?: (castId: string) => Promise<void>;
  onGenerateCast?: (castId: string, customPrompt?: string) => Promise<void>;
  onRefineCast?: (castId: string, instruction: string, patch?: Partial<FernCharacterDef>) => Promise<void>;
  onApproveCast?: (castId: string, approved: boolean) => Promise<void>;
  onUpdateCastLocal?: (castId: string, patch: Partial<FernCharacterDef>) => void;
  onSaveWorldBible?: (bible: WorldStyleBible) => Promise<void>;
  onGenerateScenes?: (opts?: { shotGroupId?: string; force?: boolean; onProgress?: (text: string) => void }) => Promise<{ ok: boolean; missingCastIds?: string[] } | void>;
};

const SFX_OPTIONS = [
  "shutter", "sub_drop", "radar_ping", "alert_chime", "paper_flip",
  "footstep", "imessage_pop", "stamp_thud", "whoosh_cut", "cctv_static", "none",
] as const;
const TONE_OPTIONS = ["subway_hum", "rain_night", "office_ac", "void_pulse"] as const;
const ANCHOR_SLOTS: AnchorSlotName[] = ["Primary", "Doorway", "Desk", "Confrontation"];

const SET_GLYPH: Record<FernSetKind, string> = {
  subway_corridor: "M3 16h18M5 16V6l7-2 7 2v10M9 16v-5h6v5",
  isometric_cutaway: "M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5",
  office_control: "M4 6h16v9H4zM8 19h8M12 15v4",
  alley_street: "M4 4h5v16H4zM15 4h5v16h-5zM9 18l6-12",
  interrogation_dossier: "M5 14h14M7 14v5M17 14v5M12 4v5m-3 0h6",
  city_block_map: "M4 17h4v-7H4v7zm6 0h4V5h-4v12zm6 0h4v-9h-4v9z",
  apartment_night: "M3 18h18M5 18V9h14v9M7 13h5v5",
  car_interior_rain: "M4 16l2-7h12l2 7M7 16v2m10-2v2M6 12h12",
  evidence_room: "M3 5h18v12H3zM8 9l4 4 4-3",
  rooftop_night: "M3 17h18M6 17V9h4v8m4 0V6h4v11",
  parking_garage: "M3 7h18M5 7v12M19 7v12M8 14h8v4H8z",
};

const fmtSec = (sec: number) => {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = s - m * 60;
  return `${String(m).padStart(2, "0")}:${rem.toFixed(2).padStart(5, "0")}`;
};

const buildDefaultInsert = (kind: FernStoryInsertKind, castIds: string[]): FernStoryInsert | null => {
  if (kind === "none") return null;
  const c0 = castIds[0] || "subject_01";
  const c1 = castIds[1] || c0;
  if (kind === "sms_thread") {
    return {
      kind,
      sender: "Control Desk",
      messages: [
        { sender: "Control Desk", text: "Did you clear Sector B2 at 2:14?", time: "02:14 AM", incoming: true },
        { sender: "Me", text: "Wasn't me. Look at badge #4419.", time: "02:15 AM", incoming: false },
      ],
    };
  }
  if (kind === "cctv_feed") return { kind, title: "CAM 04 // LOCKDOWN", subtitle: "MOTION DETECTED" };
  if (kind === "dossier_zoom") {
    return {
      kind,
      title: "BADGE #4419 USED AFTER LOCKDOWN",
      subtitle: "EXHIBIT B · TRANSIT RECORD",
      highlightText: "AFTER LOCKDOWN",
      stamp: "MATCHED",
    };
  }
  if (kind === "corkboard_link") {
    return { kind, title: "LINKED EVIDENCE", fromCastId: c0, toCastId: c1, clueLabel: "EXPIRED KEYCARD" };
  }
  return { kind: "xray_map_pin", title: "SIGNAL VECTOR", clueLabel: "SECTOR B2 EXIT" };
};

const buildVisualTypePatch = (beat: BeatSpec, vType: FernVisualType, castIds: string[]): Partial<BeatSpec> => {
  const words = (beat.narration || "").split(/\s+/).filter(Boolean);
  const shortHead = words.slice(0, 6).join(" ").replace(/[.,!?]+$/g, "").toUpperCase() || "RECORD MISMATCH";
  const span = shortHead.split(/\s+/).slice(-2).join(" ");
  if (vType === "editorial_card") {
    const cur: FernEditorialCard = beat.editorialCard || {
      eyebrow: beat.hudLeft || "CASE EXHIBIT",
      headline: shortHead,
      highlightSpan: span,
      counterFrom: "",
      counterTo: "",
      stampText: "FLAGGED",
      stampColor: "#dc2626",
    };
    return { visualType: vType, editorialCard: cur };
  }
  if (vType === "phone_pov") {
    return {
      visualType: vType,
      storyInsert: beat.storyInsert?.kind === "sms_thread" ? beat.storyInsert : buildDefaultInsert("sms_thread", castIds),
    };
  }
  if (vType === "tactical_map") {
    return {
      visualType: vType,
      storyInsert: beat.storyInsert?.kind === "xray_map_pin" ? beat.storyInsert : buildDefaultInsert("xray_map_pin", castIds),
    };
  }
  if (vType === "evidence_board") {
    return {
      visualType: vType,
      storyInsert: beat.storyInsert?.kind === "corkboard_link" ? beat.storyInsert : buildDefaultInsert("corkboard_link", castIds),
    };
  }
  if (vType === "cctv_freeze") {
    return {
      visualType: vType,
      storyInsert: beat.storyInsert?.kind === "cctv_feed" ? beat.storyInsert : buildDefaultInsert("cctv_feed", castIds),
    };
  }
  if (vType === "comment_spotlight") {
    const curComment: FernCommentCard = beat.commentCard || {
      username: "@top_comment",
      likes: "42.8K",
      text: beat.narration || "Wait — what happens in the next beat?",
      avatarBg: "#ff5722",
    };
    return { visualType: vType, commentCard: curComment };
  }
  return { visualType: vType };
};

const WaveformCanvas: React.FC<{ peaks?: number[]; audioStale: boolean; hasMix: boolean }> = ({ peaks, audioStale, hasMix }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const draw = () => {
      const rect = cvs.getBoundingClientRect();
      const w = Math.max(120, Math.floor(rect.width));
      const h = Math.max(24, Math.floor(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cvs.width = w * dpr;
      cvs.height = h * dpr;
      const ctx = cvs.getContext("2d");
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const bars = peaks && peaks.length > 0 ? peaks : Array.from({ length: 140 }, (_, i) => (i % 7 === 0 ? 0.16 : 0.08));
      const count = bars.length;
      const step = w / count;
      const barW = Math.max(1.2, step * 0.65);
      const midY = h / 2;

      ctx.fillStyle = !hasMix ? "rgba(148,163,184,0.22)" : audioStale ? "#f5a623" : "#10b981";
      for (let i = 0; i < count; i++) {
        const amp = Math.max(0.06, Math.min(1, bars[i]));
        const bh = Math.max(2, amp * (h - 6));
        ctx.fillRect(i * step, midY - bh / 2, barW, bh);
      }
    };
    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, [peaks, audioStale, hasMix]);

  return <canvas ref={canvasRef} className="waveform-canvas" />;
};

const PlatformMobileMask: React.FC<{ mode: "none" | "ig" | "yt" }> = ({ mode }) => {
  if (mode === "none") return null;
  if (mode === "ig") {
    return (
      <div className="platform-mask">
        <div className="mask-right-rail">IG REELS ICONS</div>
        <div className="mask-bottom-ui" style={{ height: "21%" }}>
          IG CAPTION + AUDIO DEADZONE (Keep Captions Above Here)
        </div>
      </div>
    );
  }
  return (
    <div className="platform-mask">
      <div className="mask-top-yt" />
      <div className="mask-right-rail">YT SHORTS ICONS</div>
      <div className="mask-bottom-ui" style={{ height: "19%" }}>
        YT TITLE &amp; CHANNEL BAR DEADZONE
      </div>
    </div>
  );
};

const SortableFilmstripThumb: React.FC<{
  beat: BeatSpec;
  idx: number;
  dur: string;
  speakerLabel?: string;
  thumbUrl: string;
  active: boolean;
  onSelect: () => void;
}> = ({ beat, idx, dur, speakerLabel, thumbUrl, active, onSelect }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: beat.id });
  const style: React.CSSProperties = {
    transform: transform ? `translate3d(${Math.round(transform.x)}px, 0, 0)` : undefined,
    transition,
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`filmstrip-card ${active ? "active" : ""}`}
      onClick={onSelect}
      title={`Beat ${idx + 1} (${dur}s): ${beat.narration || ""}`}
    >
      <div
        style={{
          height: 38,
          background: "var(--bg-well)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          position: "relative",
        }}
      >
        {thumbUrl ? (
          <img src={thumbUrl} alt={`Beat ${idx + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 30%" }} />
        ) : (
          <span className="mono" style={{ fontSize: 9, color: beat.sceneError ? "#f87171" : "var(--text-secondary)", textAlign: "center", padding: "0 4px" }}>
            {beat.sceneError
              ? "RETRY"
              : (beat.visualMode || "ai_scene") === "ai_scene" || (beat.visualMode || "ai_scene") === "legacy_2d"
                ? "ANIMATED CAST"
                : (beat.visualMode || "ai_scene").replace(/_/g, " ").toUpperCase()}
          </span>
        )}
        {beat.sceneProviderBadge && thumbUrl && (
          <span
            className="mono"
            style={{
              position: "absolute",
              left: 4,
              bottom: 3,
              fontSize: 7.5,
              fontWeight: 700,
              padding: "1px 4px",
              borderRadius: 3,
              background: "rgba(5,7,12,0.82)",
              color: "#7dd3fc",
              letterSpacing: 0.2,
            }}
          >
            {beat.sceneProviderBadge}
          </span>
        )}
        {beat.sceneError && (
          <span
            title={beat.sceneError}
            style={{
              position: "absolute",
              right: 4,
              bottom: 3,
              fontSize: 8.5,
              fontWeight: 800,
              padding: "0 4px",
              borderRadius: 3,
              background: "rgba(220,38,38,0.92)",
              color: "#fff",
            }}
          >
            !
          </span>
        )}
        <span
          className="mono"
          style={{
            position: "absolute",
            left: 4,
            top: 4,
            fontSize: 9,
            fontWeight: 700,
            padding: "1px 5px",
            borderRadius: 4,
            background: active ? "var(--accent-brand, #0a84ff)" : "rgba(5,7,12,0.82)",
            color: "#ffffff",
          }}
        >
          B{String(idx + 1).padStart(2, "0")}
        </span>
        <span
          className="mono"
          style={{
            position: "absolute",
            right: 4,
            top: 4,
            fontSize: 9,
            padding: "1px 5px",
            borderRadius: 4,
            background: "rgba(5,7,12,0.80)",
            color: "#e2e8f0",
          }}
        >
          {dur}s
        </span>
      </div>
      <div style={{ padding: "5px 7px 6px", display: "flex", flexDirection: "column", gap: 2 }}>
        {speakerLabel && (
          <span className="mono" style={{ fontSize: 9.5, fontWeight: 700, color: active ? "var(--accent-brand, #38bdf8)" : "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {speakerLabel}
          </span>
        )}
        <div
          style={{
            fontSize: 10.5,
            lineHeight: 1.26,
            color: "var(--text-primary)",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            minHeight: 26,
          }}
        >
          {beat.narration || "..."}
        </div>
      </div>
    </div>
  );
};

const SortableBeatCard: React.FC<{
  beat: BeatSpec;
  idx: number;
  total: number;
  dur: string;
  selected: boolean;
  auditioning: boolean;
  castList: FernCharacterDef[];
  onSelect: () => void;
  onAudition: () => void;
  onPatch: (patch: Partial<BeatSpec>, narrationChanged?: boolean) => void;
  onToggleWord: (tok: string) => void;
  onSetKindChange: (setKind: FernSetKind) => void;
  onMove: (delta: number) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onSplit: () => void;
  onPunchUp: () => void;
  onExtendAfter: () => void;
  aiBusy?: boolean;
  punchVariants?: Array<{ style: string; narration: string }>;
  onApplyPunchVariant?: (text: string) => void;
}> = ({
  beat,
  idx,
  total,
  dur,
  selected,
  auditioning,
  castList,
  onSelect,
  onAudition,
  onPatch,
  onToggleWord,
  onSetKindChange,
  onMove,
  onDuplicate,
  onDelete,
  onSplit,
  onPunchUp,
  onExtendAfter,
  aiBusy = false,
  punchVariants,
  onApplyPunchVariant,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: beat.id });
  const style: React.CSSProperties = {
    transform: transform ? `translate3d(${Math.round(transform.x)}px, ${Math.round(transform.y)}px, 0)` : undefined,
    transition,
  };

  const hlSet = new Set((beat.highlightWords || []).map((w) => w.toUpperCase()));
  const tokens = beat.narration.split(/\s+/).filter(Boolean);
  const insKind = beat.storyInsert?.kind || "none";
  const shortSet = SERIES_SETS.find((s) => s.value === beat.set)?.short || beat.set;

  if (!selected) {
    return (
      <div ref={setNodeRef} style={style} className="beat-row-collapsed" onClick={onSelect}>
        <span
          {...attributes}
          {...listeners}
          onClick={(e) => e.stopPropagation()}
          style={{ cursor: "grab", color: "var(--text-muted)", display: "inline-flex" }}
          title="Drag to reorder beat"
        >
          <GripVertical size={14} />
        </span>
        <span className="mono" style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", flexShrink: 0 }}>
          B{String(idx + 1).padStart(2, "0")}
        </span>
        <div
          style={{
            flex: 1,
            minWidth: 0,
            fontSize: 13,
            color: "var(--text-primary)",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {beat.narration || "Empty beat..."}
        </div>
        <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)", flexShrink: 0 }}>
          {shortSet} · {dur}s
        </span>
      </div>
    );
  }

  return (
    <div ref={setNodeRef} style={style} className="beat-card-expanded" onClick={onSelect}>
      {/* Active Beat Header */}
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div className="row" style={{ gap: 8 }}>
          <span
            {...attributes}
            {...listeners}
            style={{ cursor: "grab", color: "var(--text-muted)", display: "inline-flex" }}
            title="Drag to reorder beat"
          >
            <GripVertical size={15} />
          </span>
          <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: "var(--accent)" }}>
            BEAT {String(idx + 1).padStart(2, "0")} · {dur}s
          </span>
          <div className="row" style={{ gap: 5, marginLeft: 4 }}>
            {MOOD_SWATCHES.map((m) => (
              <button
                key={m.value}
                title={`Lighting: ${m.label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onPatch({ mood: m.value });
                }}
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: "50%",
                  background: m.color,
                  border: beat.mood === m.value ? "2px solid var(--text-primary)" : "1px solid var(--border-strong)",
                  cursor: "pointer",
                  padding: 0,
                }}
              />
            ))}
          </div>
        </div>

        <div className="row" style={{ gap: 4 }}>
          <button
            className={`hw-btn sm ${auditioning ? "brand" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              onAudition();
            }}
            title="Preview 1s voice clip"
          >
            {auditioning ? <Square size={12} /> : <Volume2 size={12} />}
            {auditioning ? "Stop" : "Hear"}
          </button>
          <button className="hw-btn sm icon" disabled={idx === 0} onClick={(e) => { e.stopPropagation(); onMove(-1); }} title="Move up">
            <ArrowUp size={12} />
          </button>
          <button className="hw-btn sm icon" disabled={idx === total - 1} onClick={(e) => { e.stopPropagation(); onMove(1); }} title="Move down">
            <ArrowDown size={12} />
          </button>
          <button className="hw-btn sm icon" disabled={aiBusy} onClick={(e) => { e.stopPropagation(); onPunchUp(); }} title="AI Punch-Up (3 snappy rewrites)">
            <Wand2 size={12} />
          </button>
          <button className="hw-btn sm icon" disabled={aiBusy} onClick={(e) => { e.stopPropagation(); onExtendAfter(); }} title="AI Extend (+2 tension beats after)">
            <Sparkles size={12} />
          </button>
          <button className="hw-btn sm icon" disabled={tokens.length < 6} onClick={(e) => { e.stopPropagation(); onSplit(); }} title="Split beat into 2 faster cuts">
            <Scissors size={12} />
          </button>
          <button className="hw-btn sm icon" onClick={(e) => { e.stopPropagation(); onDuplicate(); }} title="Duplicate beat">
            <Copy size={12} />
          </button>
          <button className="hw-btn sm danger icon" disabled={total <= 1} onClick={(e) => { e.stopPropagation(); onDelete(); }} title="Delete beat">
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* Clean Narration Input */}
      <textarea
        className="hw-textarea"
        style={{ minHeight: 56, fontSize: 13.5 }}
        value={beat.narration}
        onChange={(e) => onPatch({ narration: e.target.value }, true)}
        placeholder="Spoken line for this beat..."
      />

      {punchVariants && punchVariants.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginTop: 6, padding: "8px 10px", borderRadius: 8, background: "var(--bg-well)", border: "1px solid var(--border-subtle)" }}>
          <div className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: "var(--accent-brand)" }}>
            AI PUNCH-UP SUGGESTIONS (CLICK TO APPLY)
          </div>
          {punchVariants.map((pv, pi) => (
            <button
              key={pi}
              type="button"
              className="hw-btn sm"
              style={{ justifyContent: "flex-start", textAlign: "left", whiteSpace: "normal", height: "auto", padding: "5px 8px" }}
              onClick={(e) => {
                e.stopPropagation();
                onApplyPunchVariant?.(pv.narration);
              }}
            >
              <strong style={{ marginRight: 6 }}>{pv.style}:</strong>
              <span>{pv.narration}</span>
            </button>
          ))}
        </div>
      )}

      {/* Gold Highlight Word Pills */}
      <div className="word-chips-wrap">
        {tokens.map((tok, ti) => {
          const clean = tok.replace(/[^\w:-]/g, "").toUpperCase();
          const lit = clean.length > 0 && hlSet.has(clean);
          return (
            <button
              key={`${ti}_${tok}`}
              className={`word-chip ${lit ? "lit" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleWord(tok);
              }}
              title="Toggle gold highlight in captions"
            >
              {tok}
            </button>
          );
        })}
      </div>

      {/* Visual Stage | Expression | Framing | Set | Speaker | Camera */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
        <div>
          <label className="hw-label">Visual Type</label>
          <select
            className="hw-select"
            value={beat.visualType || "scene_2d"}
            onChange={(e) =>
              onPatch(buildVisualTypePatch(beat, e.target.value as FernVisualType, castList.map((c) => c.id)))
            }
          >
            {VISUAL_TYPE_OPTIONS.map((v) => (
              <option key={v.value} value={v.value}>{v.short}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="hw-label">Expression</label>
          <select
            className="hw-select"
            value={beat.expression || beat.actors[0]?.expression || "suspicious"}
            onChange={(e) => {
              const ex = e.target.value as FernExpression;
              const nextActors = beat.actors.map((a, ai) => (ai === 0 ? { ...a, expression: ex } : a));
              onPatch({ expression: ex, actors: nextActors });
            }}
          >
            {EXPRESSION_OPTIONS.map((ex) => (
              <option key={ex} value={ex}>{ex}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="hw-label">Framing</label>
          <select
            className="hw-select"
            value={beat.framing || "medium"}
            onChange={(e) => onPatch({ framing: e.target.value as FernFraming })}
          >
            {FRAMING_OPTIONS.map((fr) => (
              <option key={fr.value} value={fr.value}>{fr.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="hw-label">Set</label>
          <select
            className="hw-select"
            value={beat.set}
            onChange={(e) => onSetKindChange(e.target.value as FernSetKind)}
          >
            {SERIES_SETS.map((s) => (
              <option key={s.value} value={s.value}>{s.short}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="hw-label">Speaker</label>
          <select
            className="hw-select"
            value={beat.actors[0]?.castId || beat.speakerCastId}
            onChange={(e) => {
              const cid = e.target.value;
              const nextActors = beat.actors.map((a, ai) => (ai === 0 ? { ...a, castId: cid } : a));
              onPatch({ actors: nextActors, speakerCastId: cid }, true);
            }}
          >
            {castList.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="hw-label">Proof / Insert</label>
          <select
            className="hw-select"
            value={insKind}
            onChange={(e) => {
              const k = e.target.value as FernStoryInsertKind;
              onPatch({ storyInsert: buildDefaultInsert(k, castList.map((c) => c.id)) });
            }}
          >
            {INSERT_KIND_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Inline Cream Editorial Card Editor */}
      {beat.visualType === "editorial_card" && beat.editorialCard && (
        <div style={{ background: "var(--bg-well)", border: "1px solid var(--line-strong)", borderRadius: 6, padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="grid-2">
            <input
              className="hw-input"
              placeholder="Cream Card Headline (<= 6 words)"
              value={beat.editorialCard.headline || ""}
              onChange={(e) => onPatch({ editorialCard: { ...beat.editorialCard!, headline: e.target.value } })}
            />
            <input
              className="hw-input"
              placeholder="Highlight Words"
              value={beat.editorialCard.highlightSpan || ""}
              onChange={(e) => onPatch({ editorialCard: { ...beat.editorialCard!, highlightSpan: e.target.value } })}
            />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
            <input
              className="hw-input"
              placeholder="Counter From (opt)"
              value={beat.editorialCard.counterFrom || ""}
              onChange={(e) => onPatch({ editorialCard: { ...beat.editorialCard!, counterFrom: e.target.value } })}
            />
            <input
              className="hw-input"
              placeholder="Counter To (opt)"
              value={beat.editorialCard.counterTo || ""}
              onChange={(e) => onPatch({ editorialCard: { ...beat.editorialCard!, counterTo: e.target.value } })}
            />
            <input
              className="hw-input"
              placeholder="Red Stamp (e.g. FLAGGED)"
              value={beat.editorialCard.stampText || ""}
              onChange={(e) => onPatch({ editorialCard: { ...beat.editorialCard!, stampText: e.target.value } })}
            />
          </div>
        </div>
      )}

      {/* Inline Comment Spotlight Editor */}
      {beat.visualType === "comment_spotlight" && beat.commentCard && (
        <div style={{ background: "var(--bg-well)", border: "1px solid var(--line-strong)", borderRadius: 6, padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="grid-2">
            <input
              className="hw-input"
              placeholder="@username"
              value={beat.commentCard.username || ""}
              onChange={(e) => onPatch({ commentCard: { ...beat.commentCard!, username: e.target.value } })}
            />
            <input
              className="hw-input"
              placeholder="Likes (e.g. 42.8K)"
              value={beat.commentCard.likes || ""}
              onChange={(e) => onPatch({ commentCard: { ...beat.commentCard!, likes: e.target.value } })}
            />
          </div>
          <input
            className="hw-input"
            placeholder="Viewer Comment Quote"
            value={beat.commentCard.text || ""}
            onChange={(e) => onPatch({ commentCard: { ...beat.commentCard!, text: e.target.value } })}
          />
        </div>
      )}

      {/* Minimal Inline Insert Editor ONLY when an insert is active */}
      {beat.storyInsert && beat.storyInsert.kind !== "none" && (
        <div style={{ background: "var(--bg-well)", border: "1px solid var(--line-strong)", borderRadius: 6, padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
          {beat.storyInsert.kind === "sms_thread" ? (
            <>
              <div className="row" style={{ gap: 6 }}>
                <span className="hw-label" style={{ marginBottom: 0 }}>Phone Mode:</span>
                <button
                  type="button"
                  className={`hw-btn sm ${(beat.storyInsert.phoneMode || "imessage") === "imessage" ? "signal" : ""}`}
                  onClick={() => onPatch({ storyInsert: { ...beat.storyInsert!, phoneMode: "imessage" } })}
                >
                  iMessage
                </button>
                <button
                  type="button"
                  className={`hw-btn sm ${beat.storyInsert.phoneMode === "app_alert" ? "signal" : ""}`}
                  onClick={() => onPatch({ storyInsert: { ...beat.storyInsert!, phoneMode: "app_alert" } })}
                >
                  App Alert / Counter
                </button>
              </div>
              {beat.storyInsert.phoneMode === "app_alert" ? (
                <>
                  <div className="grid-2">
                    <input
                      className="hw-input"
                      placeholder="Alert App (e.g. BANK ALERT)"
                      value={beat.storyInsert.alertApp || ""}
                      onChange={(e) => onPatch({ storyInsert: { ...beat.storyInsert!, alertApp: e.target.value } })}
                    />
                    <input
                      className="hw-input"
                      placeholder="Headline (e.g. WIRE FROZEN)"
                      value={beat.storyInsert.title || ""}
                      onChange={(e) => onPatch({ storyInsert: { ...beat.storyInsert!, title: e.target.value } })}
                    />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
                    <input
                      className="hw-input"
                      placeholder="From ($10,000)"
                      value={beat.storyInsert.balanceFrom || ""}
                      onChange={(e) => onPatch({ storyInsert: { ...beat.storyInsert!, balanceFrom: e.target.value } })}
                    />
                    <input
                      className="hw-input"
                      placeholder="To ($0)"
                      value={beat.storyInsert.balanceTo || ""}
                      onChange={(e) => onPatch({ storyInsert: { ...beat.storyInsert!, balanceTo: e.target.value } })}
                    />
                    <input
                      className="hw-input"
                      placeholder="Badge (LOCKED)"
                      value={beat.storyInsert.badgeText || ""}
                      onChange={(e) => onPatch({ storyInsert: { ...beat.storyInsert!, badgeText: e.target.value } })}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid-2">
                    <input
                      className="hw-input"
                      placeholder="Contact Name"
                      value={beat.storyInsert.sender || ""}
                      onChange={(e) => onPatch({ storyInsert: { ...beat.storyInsert!, sender: e.target.value } })}
                    />
                    <input
                      className="hw-input"
                      placeholder="Message 1 (Incoming)"
                      value={beat.storyInsert.messages?.[0]?.text || ""}
                      onChange={(e) => {
                        const msgs = [...(beat.storyInsert?.messages || [{ sender: "Contact", text: "", incoming: true }])];
                        msgs[0] = { ...msgs[0], text: e.target.value, incoming: true };
                        onPatch({ storyInsert: { ...beat.storyInsert!, messages: msgs } });
                      }}
                    />
                  </div>
                  <input
                    className="hw-input"
                    placeholder="Reply Message 2 (Blue Sent)"
                    value={beat.storyInsert.messages?.[1]?.text || ""}
                    onChange={(e) => {
                      const base = beat.storyInsert?.messages || [
                        { sender: "Contact", text: "Hello?", incoming: true },
                        { sender: "Me", text: "", incoming: false },
                      ];
                      const msgs = [...base];
                      msgs[1] = { ...(msgs[1] || { sender: "Me", incoming: false }), text: e.target.value, incoming: false };
                      onPatch({ storyInsert: { ...beat.storyInsert!, messages: msgs } });
                    }}
                  />
                </>
              )}
            </>
          ) : (
            <div className="grid-2">
              <input
                className="hw-input"
                placeholder="Card / Board Title"
                value={beat.storyInsert.title || ""}
                onChange={(e) => onPatch({ storyInsert: { ...beat.storyInsert!, title: e.target.value } })}
              />
              <input
                className="hw-input"
                placeholder={beat.storyInsert.kind === "dossier_zoom" ? "Red Stamp (e.g. MATCHED)" : "Clue / Sub-label"}
                value={beat.storyInsert.kind === "dossier_zoom" ? (beat.storyInsert.stamp || "") : (beat.storyInsert.clueLabel || beat.storyInsert.subtitle || "")}
                onChange={(e) =>
                  onPatch({
                    storyInsert:
                      beat.storyInsert!.kind === "dossier_zoom"
                        ? { ...beat.storyInsert!, stamp: e.target.value }
                        : { ...beat.storyInsert!, clueLabel: e.target.value, subtitle: e.target.value },
                  })
                }
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const DirectorPage: React.FC<DirectorPageProps> = ({
  accountId: propAccountId,
  seriesId: propSeriesId,
  manifest,
  sourceManifest = manifest,
  draftTitle,
  draftRecapLine = "",
  draftCoverHeadline = "",
  draftHookHeadline,
  draftBeats,
  draftDirty,
  audioStale,
  cast,
  pronunciationMap,
  hooks = [],
  hookVariants = {},
  studioMode = "full",
  lastExportMp4 = "",
  lastRenderSig = "",
  activeRenderTask,
  onStartRenderExport,
  onCancelRender,
  onOpenSettings,
  onChangeTitle,
  onChangeRecapLine,
  onChangeCoverHeadline,
  onChangeBeats,
  onChangeHookVariants,
  onBuildAudio,
  onGenerateVisuals,
  worldStyleBible,
  cachedMediaUrls = {},
  onAddCharacter,
  onDeleteCharacter,
  onGenerateCast,
  onRefineCast,
  onApproveCast,
  onUpdateCastLocal,
  onSaveWorldBible,
  onGenerateScenes,
}) => {
  const playerRef = useRef<PlayerRef>(null);
  const playheadRef = useRef<HTMLDivElement>(null);
  const timecodeRef = useRef<HTMLSpanElement>(null);
  const scrubRef = useRef<HTMLInputElement>(null);
  const timelineLaneRef = useRef<HTMLDivElement>(null);
  const auditionAudioRef = useRef<HTMLAudioElement | null>(null);

  const [advancedTimeline, setAdvancedTimeline] = useState(false);
  const [stageView, setStageView] = useState<"video" | "cover">("video");
  const [hooksOpen, setHooksOpen] = useState(false);
  const [studioOptsOpen, setStudioOptsOpen] = useState(false);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [currentDraftSig, setCurrentDraftSig] = useState("");
  const [platformMask, setPlatformMask] = useState<"none" | "ig" | "yt">("none");
  const [busyCastId, setBusyCastId] = useState<string | null>(null);
  const [missingCastIds, setMissingCastIds] = useState<string[]>([]);
  const [generatingScenes, setGeneratingScenes] = useState(false);
  const [sceneProgressText, setSceneProgressText] = useState("");
  const [browserExportPct, setBrowserExportPct] = useState<number | null>(null);
  const browserExportAbortRef = useRef<AbortController | null>(null);
  const [hudKeyInput, setHudKeyInput] = useState("");
  const [hudValInput, setHudValInput] = useState("");
  const [previewAudioOn, setPreviewAudioOn] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const selectedIdxRef = useRef(0);
  selectedIdxRef.current = selectedIdx;

  const [inspectorTab, setInspectorTab] = useState<"stage" | "cast" | "overlays">("stage");
  const [rightPaneTab, setRightPaneTab] = useState<"inspector" | "dialogues">("inspector");
  const [renderQuality, setRenderQuality] = useState<"draft" | "cinema">("draft");
  const [hideLeft, setHideLeft] = useState(false);
  const [hideRight, setHideRight] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const [voiceEngine, setVoiceEngine] = useState<"edge" | "gemini">("edge");
  const [buildingAudio, setBuildingAudio] = useState(false);
  const [animatingBeatId, setAnimatingBeatId] = useState<string | null>(null);
  const [auditioningId, setAuditioningId] = useState<string | null>(null);
  const [beatAiBusyId, setBeatAiBusyId] = useState<string | null>(null);
  const [punchVariantsById, setPunchVariantsById] = useState<
    Record<string, Array<{ style: string; narration: string }>>
  >({});

  const [nleHeight, setNleHeight] = useState<number>(() => {
    const saved = Number(window.localStorage.getItem("fern_nle_h") || 178);
    return Number.isFinite(saved) ? Math.max(132, Math.min(290, saved)) : 178;
  });
  const [splitting, setSplitting] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const safeIdx = Math.min(Math.max(0, selectedIdx), Math.max(0, draftBeats.length - 1));
  const activeBeat = draftBeats[safeIdx];
  const castList = useMemo(() => Object.values(cast || {}), [cast]);
  const fps = manifest.fps || 30;
  const totalFrames = Math.max(30, manifest.totalFrames || 180);
  const epNum = manifest.episodeNumber || 1;

  const stageManifest = useMemo<FernEpisodeManifest>(() => {
    const mergedShots = (manifest.shots || []).map((sh, i) => {
      const b = draftBeats[i];
      if (!b) return sh;
      return {
        ...sh,
        set: b.set,
        mood: b.mood,
        cameraPreset: b.cameraPreset,
        visualType: b.visualType,
        expression: b.expression,
        framing: b.framing,
        editorialCard: b.editorialCard,
        stakesHud: b.stakesHud,
        commentCard: b.commentCard,
        storyInsert: b.storyInsert,
        actors: b.actors,
        telemetryPin: b.telemetryPin,
        evidenceCard: b.evidenceCard,
        screenData: b.screenData,
        cliffhangerPoll: b.cliffhangerPoll,
        hudLeft: b.hudLeft,
        hudRight: b.hudRight,
        speakerCastId: b.speakerCastId,
        voice: b.voice,
        visualMode: b.visualMode || sh.visualMode,
        shotGroupId: b.shotGroupId || sh.shotGroupId,
        worldBackdrop: b.worldBackdrop ?? sh.worldBackdrop,
        sceneDirective: b.sceneDirective ?? sh.sceneDirective,
        scenePrompt: b.sceneDirective || b.scenePrompt || sh.scenePrompt,
        sceneAssetUrl: b.sceneAssetUrl ? cachedMediaUrls[b.sceneAssetUrl] || b.sceneAssetUrl : sh.sceneAssetUrl,
        sceneProviderBadge: b.sceneProviderBadge ?? sh.sceneProviderBadge,
        scenePromptUsed: b.scenePromptUsed ?? sh.scenePromptUsed,
        sceneError: b.sceneError ?? sh.sceneError,
        sceneImageHash: b.sceneImageHash ?? sh.sceneImageHash,
        clipVideoUrl: b.clipVideoUrl || sh.clipVideoUrl,
        shotScale: b.shotScale || sh.shotScale,
        labelTape: b.labelTape ?? sh.labelTape,
        chartData: b.chartData ?? sh.chartData,
        documentData: b.documentData ?? sh.documentData,
        mediaPlayerData: b.mediaPlayerData ?? sh.mediaPlayerData,
        polaroidData: b.polaroidData ?? sh.polaroidData,
        presentCastIds: b.presentCastIds || sh.presentCastIds,
        cameraMotion: b.cameraMotion || sh.cameraMotion,
        moodGrade: b.moodGrade || sh.moodGrade,
        hudHeader: b.hudHeader ?? sh.hudHeader,
        hudMutations: b.hudMutations ?? sh.hudMutations,
        hudUpdates: b.hudMutations || b.hudUpdates || sh.hudUpdates,
        overlayData: b.overlayData || sh.overlayData,
      };
    });
    return {
      ...manifest,
      cast,
      hookHeadline: draftHookHeadline ?? manifest.hookHeadline,
      coverHeadline: draftCoverHeadline || manifest.coverHeadline,
      worldStyleBible: worldStyleBible || manifest.worldStyleBible,
      audioMixFile: previewAudioOn ? manifest.audioMixFile : "",
      shots: mergedShots,
      renderQuality,
    };
  }, [manifest, cast, draftHookHeadline, draftCoverHeadline, draftBeats, renderQuality, worldStyleBible, cachedMediaUrls, previewAudioOn]);

  useEffect(() => {
    let alive = true;
    const payload = renderPayload({ ...sourceManifest, cast });
    if (window.crypto?.subtle) {
      window.crypto.subtle
        .digest("SHA-256", new TextEncoder().encode(payload))
        .then((buf) => {
          if (!alive) return;
          const hex = Array.from(new Uint8Array(buf))
            .map((byte) => byte.toString(16).padStart(2, "0"))
            .join("")
            .slice(0, 20);
          setCurrentDraftSig(hex);
        })
        .catch(() => {});
    }
    return () => {
      alive = false;
    };
  }, [cast, sourceManifest]);

  const mp4DownloadUrl = useMemo(() => {
    const taskMp4 = (activeRenderTask?.result as { mp4Url?: string } | null)?.mp4Url;
    const raw = (activeRenderTask?.status === "done" ? taskMp4 : "") || lastExportMp4 || "";
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) return raw;
    const norm = raw.replace(/\\/g, "/");
    const idx = norm.lastIndexOf("/exports/");
    if (idx >= 0) return norm.slice(idx);
    if (norm.startsWith("/exports/")) return norm;
    return "";
  }, [activeRenderTask?.status, activeRenderTask?.result, lastExportMp4]);

  const isRenderActive = Boolean(activeRenderTask && (activeRenderTask.status === "queued" || activeRenderTask.status === "running"));
  const hasUnrenderedEdits = Boolean(
    draftDirty ||
      audioStale ||
      !mp4DownloadUrl ||
      (lastRenderSig && currentDraftSig && currentDraftSig !== lastRenderSig)
  );

  const effectiveHookMap = useMemo(() => {
    const m: Record<string, string> = { ...hookVariants };
    if (Object.keys(m).length === 0 && hooks.length > 0) {
      hooks.slice(0, 3).forEach((h, i) => {
        if (h.hookLine) m[String.fromCharCode(65 + i)] = h.hookLine;
      });
    }
    return m;
  }, [hookVariants, hooks]);

  const updatePlayheadVisual = useCallback(
    (frame: number) => {
      const ratio = Math.max(0, Math.min(1, frame / Math.max(1, totalFrames)));
      if (playheadRef.current) {
        playheadRef.current.style.left = `calc(112px + ((100% - 112px) * ${ratio.toFixed(5)}))`;
      }
      if (scrubRef.current) {
        scrubRef.current.value = String(Math.round(frame));
      }
      if (timecodeRef.current) {
        timecodeRef.current.textContent = `${fmtSec(frame / fps)} / ${fmtSec(totalFrames / fps)}`;
      }
    },
    [fps, totalFrames]
  );

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    const onFrame = (e: { detail: { frame: number } }) => {
      const f = e.detail.frame;
      updatePlayheadVisual(f);
      const shotIdx = manifest.shots.findIndex((s) => f >= s.startFrame && f < s.endFrame);
      if (shotIdx >= 0 && shotIdx !== selectedIdxRef.current) {
        setSelectedIdx(shotIdx);
      }
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    player.addEventListener("frameupdate", onFrame);
    player.addEventListener("play", onPlay);
    player.addEventListener("pause", onPause);
    return () => {
      player.removeEventListener("frameupdate", onFrame);
      player.removeEventListener("play", onPlay);
      player.removeEventListener("pause", onPause);
    };
  }, [manifest.shots, updatePlayheadVisual, advancedTimeline]);

  const seekToBeat = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(draftBeats.length - 1, idx));
      setSelectedIdx(clamped);
      const shot = manifest.shots[clamped];
      if (shot && playerRef.current) {
        playerRef.current.seekTo(shot.startFrame);
        updatePlayheadVisual(shot.startFrame);
      }
    },
    [draftBeats.length, manifest.shots, updatePlayheadVisual]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        playerRef.current?.toggle();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        seekToBeat(selectedIdxRef.current - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        seekToBeat(selectedIdxRef.current + 1);
      } else if (e.key.toLowerCase() === "s" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setPlatformMask((m) => (m === "none" ? "ig" : m === "ig" ? "yt" : "none"));
      } else if (e.key.toLowerCase() === "f" && !e.ctrlKey && !e.metaKey && advancedTimeline) {
        e.preventDefault();
        setFocusMode((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [seekToBeat, advancedTimeline]);

  const patchBeat = (idx: number, patch: Partial<BeatSpec>, narrationChanged = false) => {
    const next = draftBeats.map((b, i) => (i === idx ? { ...b, ...patch } : b));
    onChangeBeats(next, narrationChanged);
  };

  const toggleHighlightWord = (idx: number, rawToken: string) => {
    const clean = rawToken.replace(/[^\w:-]/g, "").toUpperCase();
    if (!clean) return;
    const b = draftBeats[idx];
    const cur = (b.highlightWords || []).map((w) => w.toUpperCase());
    const exists = cur.includes(clean);
    const nextHl = exists ? cur.filter((w) => w !== clean) : [...cur, clean].slice(-6);
    patchBeat(idx, { highlightWords: nextHl }, false);
  };

  const handleAuditionBeat = async (b: BeatSpec) => {
    if (auditioningId === b.id && auditionAudioRef.current) {
      auditionAudioRef.current.pause();
      auditionAudioRef.current = null;
      setAuditioningId(null);
      return;
    }
    setAuditioningId(b.id);
    try {
      const voice = b.voice || cast[b.speakerCastId]?.voice || "andrew";
      const res = await api.previewBeatAudio({ text: b.narration, voice, pronunciationMap });
      if (auditionAudioRef.current) auditionAudioRef.current.pause();
      const el = new Audio(res.audioUrl);
      auditionAudioRef.current = el;
      el.onended = () => setAuditioningId(null);
      el.onerror = () => setAuditioningId(null);
      await el.play();
    } catch {
      try {
        if ("speechSynthesis" in window && b.narration) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(b.narration);
          u.rate = 1.05;
          u.onend = () => setAuditioningId(null);
          u.onerror = () => setAuditioningId(null);
          window.speechSynthesis.speak(u);
          return;
        }
      } catch {
        // ignore speech fallback failure
      }
      setAuditioningId(null);
    }
  };

  const addBeat = () => {
    const template = activeBeat || draftBeats[0];
    const firstCast = castList[0]?.id || "narrator";
    const slot = resolveAnchorSlot(template?.set || "apartment_night", "Primary");
    const nextIdx = draftBeats.length + 1;
    const newB: BeatSpec = {
      id: `b_${Date.now().toString(36).slice(-4)}`,
      narration: "Right then, everything changed completely.",
      speakerCastId: firstCast,
      presentCastIds: firstCast !== "narrator" ? [firstCast] : [],
      set: template?.set || "apartment_night",
      mood: template?.mood || "amber_street",
      cameraPreset: "dolly_push",
      visualType: "scene_2d",
      visualMode: "ai_scene",
      shotGroupId: `sg_${nextIdx}`,
      shotScale: "medium_action",
      cameraMotion: "slow_push",
      sceneDirective: "Continuation beat matching the active story aesthetic",
      expression: "focused",
      framing: "medium",
      sfxTrigger: "radar_ping",
      roomTone: template?.roomTone || "subway_hum",
      pauseAfterMs: 240,
      highlightWords: ["EVERYTHING", "CHANGED"],
      actors: firstCast !== "narrator"
        ? [{ castId: firstCast, startPos: slot.pos, facingDeg: slot.facingDeg, mode: "stand", anchorSlot: "Primary", expression: "focused" }]
        : [],
    };
    const next = [...draftBeats, newB];
    onChangeBeats(next, true);
    setSelectedIdx(next.length - 1);
  };

  const duplicateBeat = (idx: number) => {
    const src = draftBeats[idx];
    if (!src) return;
    const copy = JSON.parse(JSON.stringify(src)) as BeatSpec;
    copy.id = `b_${Date.now().toString(36).slice(-4)}`;
    const next = [...draftBeats.slice(0, idx + 1), copy, ...draftBeats.slice(idx + 1)];
    onChangeBeats(next, true);
    setSelectedIdx(idx + 1);
  };

  const deleteBeat = (idx: number) => {
    if (draftBeats.length <= 1) return;
    const next = draftBeats.filter((_, i) => i !== idx);
    onChangeBeats(next, true);
    setSelectedIdx(Math.max(0, Math.min(idx, next.length - 1)));
  };

  const moveBeat = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= draftBeats.length || fromIdx === toIdx) return;
    const next = arrayMove(draftBeats, fromIdx, toIdx);
    onChangeBeats(next, true);
    setSelectedIdx(toIdx);
  };

  const splitBeat = (idx: number) => {
    const src = draftBeats[idx];
    if (!src) return;
    const words = (src.narration || "").trim().split(/\s+/).filter(Boolean);
    if (words.length < 6) return;
    let splitIdx = -1;
    const mid = Math.floor(words.length / 2);
    for (let off = 0; off <= mid - 3; off += 1) {
      for (const cand of [mid + off, mid - off]) {
        if (cand >= 3 && cand <= words.length - 3 && /[.!?,;:—-]$/.test(words[cand - 1])) {
          splitIdx = cand;
          break;
        }
      }
      if (splitIdx > 0) break;
    }
    if (splitIdx <= 0) splitIdx = mid;
    const b1: BeatSpec = {
      ...JSON.parse(JSON.stringify(src)),
      narration: words.slice(0, splitIdx).join(" "),
      pauseAfterMs: Math.min(140, src.pauseAfterMs ?? 140),
      cliffhangerPoll: null,
    };
    const b2: BeatSpec = {
      ...JSON.parse(JSON.stringify(src)),
      id: `b_${Date.now().toString(36).slice(-4)}`,
      narration: words.slice(splitIdx).join(" "),
      framing: src.framing === "closeup" ? "medium" : "closeup",
      cameraPreset: src.cameraPreset === "low_hero" ? "dolly_push" : "low_hero",
    };
    const next = [...draftBeats.slice(0, idx), b1, b2, ...draftBeats.slice(idx + 1)];
    onChangeBeats(next, true);
    setSelectedIdx(idx + 1);
  };

  const handlePunchUpBeat = async (idx: number) => {
    const b = draftBeats[idx];
    if (!b) return;
    const accId = propAccountId || manifest.accountId;
    const serId = propSeriesId || manifest.seriesId;
    if (!accId || !serId) {
      setToast("Select a project before using AI beat tools.");
      return;
    }
    setBeatAiBusyId(b.id);
    try {
      const res = await api.beatAi(accId, serId, {
        action: "punch_up",
        beatIndex: idx,
        narration: b.narration,
        beats: draftBeats,
      });
      setPunchVariantsById((prev) => ({ ...prev, [b.id]: res.variants || [] }));
    } catch (err) {
      setToast(`Punch-up error: ${(err as Error).message}`);
    } finally {
      setBeatAiBusyId(null);
    }
  };

  const handleExtendAfterBeat = async (idx: number) => {
    const b = draftBeats[idx];
    if (!b) return;
    const accId = propAccountId || manifest.accountId;
    const serId = propSeriesId || manifest.seriesId;
    if (!accId || !serId) {
      setToast("Select a project before using AI beat tools.");
      return;
    }
    setBeatAiBusyId(b.id);
    try {
      const res = await api.beatAi(accId, serId, {
        action: "extend",
        beatIndex: idx,
        narration: b.narration,
        beats: draftBeats,
      });
      const added = res.beats || [];
      if (added.length > 0) {
        const stamped = added.map((nb, j) => ({
          ...nb,
          id: nb.id || `b_${Date.now().toString(36).slice(-4)}_${j}`,
        }));
        const next = [...draftBeats.slice(0, idx + 1), ...stamped, ...draftBeats.slice(idx + 1)];
        onChangeBeats(next, true);
        setSelectedIdx(idx + 1);
        setToast(`Inserted ${stamped.length} continuation beats (${res.provider})`);
      }
    } catch (err) {
      setToast(`Extend error: ${(err as Error).message}`);
    } finally {
      setBeatAiBusyId(null);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = draftBeats.findIndex((b) => b.id === active.id);
    const newIndex = draftBeats.findIndex((b) => b.id === over.id);
    if (oldIndex >= 0 && newIndex >= 0) moveBeat(oldIndex, newIndex);
  };

  const updateSetKind = (idx: number, setKind: FernSetKind) => {
    const b = draftBeats[idx];
    if (!b) return;
    const updatedActors = b.actors.map((a) => {
      const slotName = (a.anchorSlot || "Primary") as AnchorSlotName;
      const slot = resolveAnchorSlot(setKind, slotName);
      return { ...a, startPos: slot.pos, facingDeg: slot.facingDeg, anchorSlot: slotName };
    });
    patchBeat(idx, { set: setKind, actors: updatedActors }, false);
  };

  const startSplitterDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    setSplitting(true);
    const startY = e.clientY;
    const startH = nleHeight;
    const onMove = (ev: PointerEvent) => setNleHeight(Math.max(132, Math.min(290, startH + (startY - ev.clientY))));
    const onUp = (ev: PointerEvent) => {
      window.localStorage.setItem("fern_nle_h", String(Math.max(132, Math.min(290, startH + (startY - ev.clientY)))));
      setSplitting(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startPauseTrim = (e: React.PointerEvent, idx: number) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const baseMs = draftBeats[idx]?.pauseAfterMs ?? 240;
    const onMove = (ev: PointerEvent) => patchBeat(idx, { pauseAfterMs: Math.max(120, Math.min(800, baseMs + Math.round((ev.clientX - startX) * 6))) }, false);
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const scrubTimelineAt = (clientX: number) => {
    const lane = timelineLaneRef.current;
    if (!lane) return;
    const rect = lane.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const f = Math.round(frac * (totalFrames - 1));
    playerRef.current?.seekTo(f);
    updatePlayheadVisual(f);
  };

  const triggerBuildAudio = async () => {
    setBuildingAudio(true);
    try {
      await onBuildAudio(voiceEngine);
    } finally {
      setBuildingAudio(false);
    }
  };

  const triggerGenerateScenes = async (opts?: { shotGroupId?: string; force?: boolean }) => {
    setGeneratingScenes(true);
    setSceneProgressText(opts?.shotGroupId ? `Generating ${opts.shotGroupId}...` : "Starting shots...");
    setMissingCastIds([]);
    try {
      if (onGenerateScenes) {
        const res = await onGenerateScenes({
          ...opts,
          onProgress: (txt) => setSceneProgressText(txt),
        });
        if (res && !res.ok && res.missingCastIds?.length) {
          setMissingCastIds(res.missingCastIds);
        }
      } else if (onGenerateVisuals) {
        await onGenerateVisuals();
      }
    } finally {
      setGeneratingScenes(false);
      setSceneProgressText("");
    }
  };

  const triggerAnimateShot = async (beat: BeatSpec, idx: number) => {
    if (!propAccountId || !propSeriesId) return;
    if (!beat.sceneAssetUrl) {
      setToast("Generate the scene image first before animating it to video.");
      return;
    }
    setAnimatingBeatId(beat.id);
    try {
      const res = await api.animateBeatShot(propAccountId, propSeriesId, beat.id, {
        motionPrompt: beat.sceneDirective || beat.scenePrompt || beat.narration,
        imageUrl: cachedMediaUrls[beat.sceneAssetUrl] || beat.sceneAssetUrl,
      });
      if (res.videoUrl) {
        patchBeat(idx, { clipVideoUrl: res.videoUrl, visualMode: "video_clip" });
        setToast(`Animated Beat ${idx + 1} (${res.provider || "I2V"})`);
      }
    } catch (e) {
      setToast((e as Error).message || "I2V animation unavailable");
    } finally {
      setAnimatingBeatId(null);
    }
  };

  // ============================================================================
  // DEFAULT MODE: macOS 3-PANE STUDIO (Casting | NLE Player + Filmstrip | Inspector)
  // ============================================================================
  if (!advancedTimeline) {
    const activeBeatObj = draftBeats[safeIdx];
    const activeShotObj = manifest.shots[safeIdx];
    const beatDurLabel = activeShotObj ? `${((activeShotObj.endFrame - activeShotObj.startFrame) / fps).toFixed(1)}s` : "3.0s";
    const beatVMode: VisualMode = activeBeatObj?.visualMode || "ai_scene";
    const isLegacy2D = beatVMode === "legacy_2d" || beatVMode === "3d_stage";
    const activeWords = (activeBeatObj?.narration || "").split(/\s+/).filter(Boolean);
    const hlSet = new Set((activeBeatObj?.highlightWords || []).map((w) => w.toUpperCase()));
    const activeHudMuts = activeBeatObj?.hudMutations || activeBeatObj?.hudUpdates || {};

    return (
      <div className="studio-3pane">
        {/* LEFT PANE: VISUAL CASTING & APPROVAL */}
        <CastingApprovalPane
          episodeId={manifest.episodeId}
          cast={cast}
          worldStyleBible={worldStyleBible}
          cachedMediaUrls={cachedMediaUrls}
          highlightedCastIds={missingCastIds}
          busyCastId={busyCastId}
          generatingScenes={generatingScenes}
          sceneProgressText={sceneProgressText}
          onAddCharacter={async () => {
            if (onAddCharacter) await onAddCharacter();
          }}
          onDeleteCharacter={
            onDeleteCharacter
              ? async (cid) => {
                  await onDeleteCharacter(cid);
                }
              : undefined
          }
          onGenerateCast={async (cid, customP) => {
            setBusyCastId(cid);
            try {
              if (onGenerateCast) await onGenerateCast(cid, customP);
              setMissingCastIds((prev) => prev.filter((x) => x !== cid));
            } finally {
              setBusyCastId(null);
            }
          }}
          onRefineCast={async (cid, instruction, patch) => {
            setBusyCastId(cid);
            try {
              if (onRefineCast) await onRefineCast(cid, instruction, patch);
            } finally {
              setBusyCastId(null);
            }
          }}
          onApproveCast={async (cid, approved) => {
            setBusyCastId(cid);
            try {
              if (onApproveCast) await onApproveCast(cid, approved);
              if (approved) setMissingCastIds((prev) => prev.filter((x) => x !== cid));
            } finally {
              setBusyCastId(null);
            }
          }}
          onUpdateCastLocal={(cid, patch) => {
            if (onUpdateCastLocal) onUpdateCastLocal(cid, patch);
          }}
          onSaveWorldBible={async (bible) => {
            if (onSaveWorldBible) await onSaveWorldBible(bible);
          }}
          onGenerateAllScenes={() => triggerGenerateScenes()}
        />

        {/* CENTER PANE: NLE STORYBOARD PLAYER + VISUAL FILMSTRIP */}
        <div className="stage-pane">
          <div style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6, padding: "8px 14px", borderBottom: "1px solid var(--border-subtle)" }}>
            <div className="row" style={{ gap: 6, flexShrink: 0 }}>
              <span className="mono" style={{ fontSize: 10.5, fontWeight: 700, color: "var(--accent)", background: "var(--accent-soft)", padding: "3px 8px", borderRadius: 6 }}>
                PART {String(epNum).padStart(2, "0")}
              </span>
              <div className="seg-tabs">
                <button className={`seg-tab ${stageView === "video" ? "active" : ""}`} onClick={() => setStageView("video")}>
                  <Film size={12} /> Video
                </button>
                <button className={`seg-tab ${stageView === "cover" ? "active" : ""}`} onClick={() => setStageView("cover")}>
                  <ImageIcon size={12} /> Cover
                </button>
              </div>
              {stageView === "video" && (
                <button
                  className={`hw-btn sm ${platformMask !== "none" ? "brand" : ""}`}
                  onClick={() => setPlatformMask((m) => (m === "none" ? "ig" : m === "ig" ? "yt" : "none"))}
                  title="Toggle Reels / Shorts safezone guide overlay (hidden in exports)"
                >
                  <Eye size={12} /> {platformMask === "none" ? "Guides" : platformMask.toUpperCase()}
                </button>
              )}
            </div>

            <div className="row" style={{ gap: 5, position: "relative", flexWrap: "wrap", justifyContent: "flex-end" }}>
              <button
                className={`hw-btn sm ${audioStale || !manifest.audioMixFile ? "primary" : "mint"}`}
                disabled={buildingAudio}
                onClick={triggerBuildAudio}
              >
                <Volume2 size={12} />
                {buildingAudio ? "Syncing..." : audioStale || !manifest.audioMixFile ? "Sync Audio" : "Synced"}
              </button>

              {/* 4-STATE IN-EDITOR DOWNLOAD VIDEO BUTTON */}
              {browserExportPct !== null ? (
                <div
                  className="row"
                  style={{
                    gap: 6,
                    padding: "4px 10px",
                    borderRadius: 999,
                    background: "var(--accent-soft)",
                    border: "1px solid var(--accent)",
                    fontSize: 12,
                    fontWeight: 600,
                    color: "var(--accent)",
                  }}
                >
                  <span>Saving {browserExportPct}%</span>
                  <button
                    type="button"
                    onClick={() => browserExportAbortRef.current?.abort()}
                    title="Cancel export"
                    style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", padding: 0, display: "flex" }}
                  >
                    <X size={12} />
                  </button>
                </div>
              ) : isRenderActive ? (
                <div
                  className="row"
                  style={{
                    gap: 6,
                    padding: "4px 10px",
                    borderRadius: 999,
                    background: "var(--accent-soft)",
                    border: "1px solid var(--accent)",
                    fontSize: 12,
                    fontWeight: 600,
                    color: "var(--accent)",
                  }}
                >
                  <span>Rendering {Math.round(activeRenderTask?.progressPct ?? 10)}%</span>
                  {onCancelRender && activeRenderTask?.jobId && (
                    <button
                      type="button"
                      onClick={() => onCancelRender(activeRenderTask.jobId)}
                      title="Cancel render"
                      style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", padding: 0, display: "flex" }}
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              ) : studioMode === "serverless" ? (
                <div className="row" style={{ gap: 2 }}>
                  <button
                    type="button"
                    className="hw-btn sm primary"
                    onClick={async () => {
                      setStudioOptsOpen(false);
                      setDownloadMenuOpen(false);
                      const ac = new AbortController();
                      browserExportAbortRef.current = ac;
                      setBrowserExportPct(1);
                      try {
                        const out = await exportManifestToVideoFile(
                          { ...stageManifest, audioMixFile: manifest.audioMixFile },
                          draftTitle,
                          epNum,
                          (pct) => setBrowserExportPct(pct),
                          ac.signal
                        );
                        setToast(`Download started for ${out.filename}`);
                      } catch (err) {
                        if (!ac.signal.aborted) setToast((err as Error).message || "Could not export video");
                      } finally {
                        setBrowserExportPct(null);
                        browserExportAbortRef.current = null;
                      }
                    }}
                    title="Download in 1080p using frame-by-frame encoding"
                  >
                    <Download size={12} /> Download Video
                  </button>
                  <button
                    type="button"
                    className="hw-btn sm icon"
                    onClick={() => {
                      setStudioOptsOpen(false);
                      setDownloadMenuOpen((o) => !o);
                    }}
                    title="More export formats (Script JSON, WAV, 1080p Local Bridge)"
                  >
                    <ChevronDown size={11} />
                  </button>
                </div>
              ) : mp4DownloadUrl && !hasUnrenderedEdits ? (
                <a className="btn-primary sm" href={mp4DownloadUrl} download title="Fresh MP4 ready — click to download">
                  <Download size={12} /> Download Video
                </a>
              ) : (
                <button
                  type="button"
                  className="hw-btn sm primary"
                  onClick={() => {
                    setStudioOptsOpen(false);
                    setDownloadMenuOpen((o) => !o);
                  }}
                  title={mp4DownloadUrl ? "Unrendered edits exist — render latest or download previous MP4" : "Render & download 1080x1920 MP4"}
                >
                  <Download size={12} />
                  <span>{mp4DownloadUrl ? "Download •" : "Download Video"}</span>
                  <ChevronDown size={11} />
                </button>
              )}

              {downloadMenuOpen && (
                <div className="float-popover" style={{ width: 290 }}>
                  {studioMode === "serverless" ? (
                    <>
                      <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-primary)" }}>
                        1080x1920 MP4 Export
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--text-secondary)", lineHeight: 1.45 }}>
                        Full Remotion + FFmpeg MP4 rendering requires the local or remote render bridge.
                      </div>
                      <button
                        type="button"
                        className="hw-btn sm primary"
                        onClick={async () => {
                          await navigator.clipboard?.writeText("start_fern_studio.bat").catch(() => {});
                          setToast("Copied start_fern_studio.bat to clipboard");
                          setDownloadMenuOpen(false);
                        }}
                      >
                        <Copy size={12} /> Copy Render Bridge Command
                      </button>
                      {onOpenSettings && (
                        <button
                          type="button"
                          className="hw-btn sm"
                          onClick={() => {
                            setDownloadMenuOpen(false);
                            onOpenSettings();
                          }}
                        >
                          <Settings size={12} /> Connect Remote URL (API Keys)
                        </button>
                      )}
                      <button
                        type="button"
                        className="hw-btn sm"
                        onClick={() => {
                          const blob = new Blob([JSON.stringify({ title: draftTitle, beats: draftBeats, manifest }, null, 2)], {
                            type: "application/json",
                          });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `${(draftTitle || "rinoshek_script").replace(/[^a-z0-9]+/gi, "_")}.json`;
                          a.click();
                          URL.revokeObjectURL(url);
                          setDownloadMenuOpen(false);
                        }}
                      >
                        <Download size={12} /> Download Script JSON
                      </button>
                      {manifest?.audioMixFile && (
                        <a
                          className="hw-btn sm"
                          href={manifest.audioMixFile}
                          download={`${(draftTitle || "voiceover").replace(/[^a-z0-9]+/gi, "_")}.wav`}
                          onClick={() => setDownloadMenuOpen(false)}
                        >
                          <Download size={12} /> Download Voiceover (.wav)
                        </a>
                      )}
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn-primary sm"
                        onClick={async () => {
                          setDownloadMenuOpen(false);
                          if (onStartRenderExport) await onStartRenderExport();
                        }}
                      >
                        <Download size={12} /> Render Latest &amp; Download
                      </button>
                      {mp4DownloadUrl && (
                        <a
                          className="hw-btn sm"
                          href={mp4DownloadUrl}
                          download
                          onClick={() => setDownloadMenuOpen(false)}
                        >
                          <Download size={12} /> Download Last Version
                        </a>
                      )}
                    </>
                  )}
                </div>
              )}

              <button
                className="hw-btn sm icon"
                onClick={() => {
                  setDownloadMenuOpen(false);
                  setStudioOptsOpen((o) => !o);
                }}
                title="Voice Engine, Preview Quality & Advanced Timeline"
                aria-label="Studio Options"
              >
                <Settings size={13} />
              </button>

              {studioOptsOpen && (
                <div className="float-popover" style={{ width: 264 }}>
                  <div>
                    <label className="hw-label">Voice Engine</label>
                    <select
                      className="hw-select"
                      value={voiceEngine}
                      onChange={(e) => setVoiceEngine(e.target.value as "edge" | "gemini")}
                    >
                      <option value="edge">Edge-TTS Neural (Free)</option>
                      <option value="gemini">Gemini Pro Multi-Voice TTS</option>
                    </select>
                  </div>

                  <div>
                    <label className="hw-label">Stage Preview Quality</label>
                    <div className="seg-tabs" style={{ width: "100%", display: "grid", gridTemplateColumns: "1fr 1fr" }}>
                      <button
                        className={`seg-tab ${renderQuality === "draft" ? "active" : ""}`}
                        onClick={() => setRenderQuality("draft")}
                      >
                        Draft (Fast)
                      </button>
                      <button
                        className={`seg-tab ${renderQuality === "cinema" ? "active" : ""}`}
                        onClick={() => setRenderQuality("cinema")}
                      >
                        Cinema (Bloom)
                      </button>
                    </div>
                  </div>

                  <label
                    className="row"
                    style={{
                      justifyContent: "space-between",
                      cursor: "pointer",
                      fontSize: 12.5,
                      paddingTop: 6,
                      borderTop: "1px solid var(--border-subtle)",
                    }}
                  >
                    <span className="row" style={{ gap: 6 }}>
                      <SlidersHorizontal size={12} /> Advanced Timeline
                    </span>
                    <input
                      type="checkbox"
                      className="ui-switch"
                      checked={advancedTimeline}
                      onChange={(e) => {
                        setAdvancedTimeline(e.target.checked);
                        setStudioOptsOpen(false);
                      }}
                    />
                  </label>
                </div>
              )}
            </div>
          </div>

          <div className="stage-viewport-wrap" style={{ padding: "14px 16px" }}>
            <div className="viewport-box">
              {stageView === "video" ? (
                <>
                  <Player
                    ref={playerRef}
                    component={FernMasterScene}
                    inputProps={{ manifest: stageManifest, showSafeGuides: platformMask !== "none" }}
                    durationInFrames={totalFrames}
                    compositionWidth={1080}
                    compositionHeight={1920}
                    fps={fps}
                    style={{ width: "100%", height: "100%" }}
                    controls={false}
                    loop
                  />
                  {platformMask !== "none" && <PlatformMobileMask mode={platformMask} />}
                </>
              ) : (
                <Player
                  component={FernCoverScene}
                  inputProps={{ manifest: { ...stageManifest, coverHeadline: draftCoverHeadline || stageManifest.coverHeadline } }}
                  durationInFrames={1}
                  compositionWidth={1080}
                  compositionHeight={1920}
                  fps={30}
                  style={{ width: "100%", height: "100%" }}
                />
              )}
            </div>
          </div>

          {stageView === "video" && (
            <div className="stage-capsule" style={{ marginBottom: 8 }}>
              <button className="hw-btn sm icon" onClick={() => playerRef.current?.toggle()} title="Play / Pause (Space)">
                {isPlaying ? <Pause size={13} /> : <Play size={13} />}
              </button>
              <button className="hw-btn sm icon" disabled={safeIdx === 0} onClick={() => seekToBeat(safeIdx - 1)} title="Previous beat">
                <ChevronLeft size={13} />
              </button>
              <input
                ref={scrubRef}
                type="range"
                min={0}
                max={Math.max(1, totalFrames - 1)}
                defaultValue={0}
                style={{ flex: 1 }}
                onChange={(e) => {
                  const f = Number(e.target.value);
                  playerRef.current?.seekTo(f);
                  updatePlayheadVisual(f);
                }}
              />
              <button className="hw-btn sm icon" disabled={safeIdx >= draftBeats.length - 1} onClick={() => seekToBeat(safeIdx + 1)} title="Next beat">
                <ChevronRight size={13} />
              </button>
              <span ref={timecodeRef} className="mono" style={{ fontSize: 11, color: "var(--text-secondary)", flexShrink: 0 }}>
                00:00.00 / {fmtSec(totalFrames / fps)}
              </span>
              <button
                type="button"
                className={`hw-btn sm ${previewAudioOn ? "mint" : ""}`}
                onClick={() => setPreviewAudioOn((x) => !x)}
                title="Toggle voiceover preview during playback"
                style={{ fontSize: 11 }}
              >
                <Volume2 size={11} /> {previewAudioOn ? "Audio On" : "Muted"}
              </button>
            </div>
          )}

          {/* HORIZONTAL VISUAL FILMSTRIP (Click to seek, drag to reorder, shows generated sceneAssetUrl thumbnails) */}
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={draftBeats.map((b) => b.id)} strategy={horizontalListSortingStrategy}>
              <div className="filmstrip-rail">
                {draftBeats.map((b, idx) => {
                  const sh = manifest.shots[idx];
                  const dur = sh ? ((sh.endFrame - sh.startFrame) / fps).toFixed(1) : "3.0";
                  const spName =
                    (b.speakerCastId && cast[b.speakerCastId]?.name) ||
                    (b.presentCastIds?.[0] && cast[b.presentCastIds[0]]?.name) ||
                    "Narrator";
                  const thumbUrl = b.sceneAssetUrl ? cachedMediaUrls[b.sceneAssetUrl] || b.sceneAssetUrl : "";
                  return (
                    <SortableFilmstripThumb
                      key={b.id}
                      beat={b}
                      idx={idx}
                      dur={dur}
                      speakerLabel={spName}
                      thumbUrl={thumbUrl}
                      active={idx === safeIdx}
                      onSelect={() => seekToBeat(idx)}
                    />
                  );
                })}
                <button
                  type="button"
                  onClick={addBeat}
                  className="filmstrip-card"
                  style={{
                    justifyContent: "center",
                    alignItems: "center",
                    borderStyle: "dashed",
                    gap: 4,
                    minHeight: 74,
                    color: "var(--text-muted)",
                    fontSize: 11,
                  }}
                  title="Add new beat"
                >
                  <Plus size={14} />
                  <span>Beat</span>
                </button>
              </div>
            </SortableContext>
          </DndContext>
        </div>

        {/* RIGHT PANE: DIRECTOR & ALL BEAT DIALOGUES */}
        <div className="studio-pane-col inspector">
          <div className="section-head" style={{ padding: "8px 12px", borderBottom: "1px solid var(--border-subtle)", flexWrap: "wrap", gap: 6 }}>
            <div className="seg-tabs" style={{ flex: 1 }}>
              <button
                type="button"
                className={`seg-tab ${rightPaneTab === "inspector" ? "active" : ""}`}
                onClick={() => setRightPaneTab("inspector")}
                style={{ fontSize: 11 }}
              >
                Inspector · B{String(safeIdx + 1).padStart(2, "0")}
              </button>
              <button
                type="button"
                className={`seg-tab ${rightPaneTab === "dialogues" ? "active" : ""}`}
                onClick={() => setRightPaneTab("dialogues")}
                style={{ fontSize: 11 }}
              >
                All Dialogues ({draftBeats.length})
              </button>
            </div>
            {rightPaneTab === "inspector" && activeBeatObj && (
              <div className="row" style={{ gap: 4 }}>
                <button className="hw-btn sm icon" disabled={safeIdx === 0} onClick={() => moveBeat(safeIdx, safeIdx - 1)} title="Move beat earlier">
                  <ArrowUp size={12} />
                </button>
                <button className="hw-btn sm icon" disabled={safeIdx === draftBeats.length - 1} onClick={() => moveBeat(safeIdx, safeIdx + 1)} title="Move beat later">
                  <ArrowDown size={12} />
                </button>
                <button className="hw-btn sm icon" onClick={() => duplicateBeat(safeIdx)} title="Duplicate beat">
                  <Copy size={12} />
                </button>
                <button className="hw-btn sm danger icon" disabled={draftBeats.length <= 1} onClick={() => deleteBeat(safeIdx)} title="Delete beat">
                  <Trash2 size={12} />
                </button>
              </div>
            )}
          </div>

          {rightPaneTab === "dialogues" ? (
            <div className="scroll-pane" style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
              {draftBeats.map((b, bi) => {
                const sh = manifest.shots[bi];
                const isActive = bi === safeIdx;
                const spName =
                  (b.speakerCastId && cast[b.speakerCastId]?.name) ||
                  (b.presentCastIds?.[0] && cast[b.presentCastIds[0]]?.name) ||
                  "Narrator";
                const durSec = sh ? ((sh.endFrame - sh.startFrame) / fps).toFixed(1) : "3.0";
                return (
                  <div
                    key={b.id}
                    onClick={() => seekToBeat(bi)}
                    style={{
                      padding: "9px 10px",
                      borderRadius: 10,
                      border: `1.5px solid ${isActive ? "var(--accent)" : "var(--border-subtle)"}`,
                      background: isActive ? "var(--accent-soft)" : "var(--bg-surface)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                      cursor: "pointer",
                    }}
                  >
                    <div className="row" style={{ justifyContent: "space-between", fontSize: 10.5 }}>
                      <div className="row" style={{ gap: 6 }}>
                        <span className="mono" style={{ fontWeight: 700, color: isActive ? "var(--accent)" : "var(--text-secondary)" }}>
                          B{String(bi + 1).padStart(2, "0")} · {durSec}s
                        </span>
                        <span className="ep-pill" style={{ fontSize: 9.5, padding: "1px 6px" }}>
                          {spName}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="hw-btn sm"
                        style={{ padding: "2px 7px", fontSize: 10 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleAuditionBeat(b);
                        }}
                      >
                        <Volume2 size={10} /> Hear
                      </button>
                    </div>
                    <textarea
                      className="hw-textarea"
                      style={{ minHeight: 46, fontSize: 12, padding: "6px 8px" }}
                      value={b.narration}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => patchBeat(bi, { narration: e.target.value }, true)}
                      placeholder="Dialogue for this beat..."
                    />
                  </div>
                );
              })}
            </div>
          ) : activeBeatObj && (
            <div className="scroll-pane" style={{ padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
              {/* Episode Header + Hook Selector */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingBottom: 10, borderBottom: "1px solid var(--border-subtle)" }}>
                <input
                  className="hw-input"
                  style={{ fontWeight: 700, fontSize: 13 }}
                  value={draftTitle}
                  onChange={(e) => onChangeTitle(e.target.value)}
                  placeholder="Episode Title..."
                />
                <div className="grid-2" style={{ gap: 6 }}>
                  <input
                    className="hw-input"
                    style={{ fontSize: 11.5 }}
                    value={draftCoverHeadline}
                    onChange={(e) => onChangeCoverHeadline(e.target.value)}
                    placeholder="Cover Headline..."
                  />
                  {Object.keys(effectiveHookMap).length > 0 && (
                    <div style={{ position: "relative" }}>
                      <button className="hw-btn sm" style={{ width: "100%" }} onClick={() => setHooksOpen((o) => !o)}>
                        <Star size={11} color="var(--status-warn)" />
                        <span>Hooks ({Object.keys(effectiveHookMap).length})</span>
                      </button>
                      {hooksOpen && (
                        <div className="float-popover" style={{ width: 290, gap: 6 }}>
                          {["A", "B", "C"].map((lbl, hIdx) => {
                            const txt = effectiveHookMap[lbl];
                            if (!txt) return null;
                            return (
                              <button
                                key={lbl}
                                className="pitch-card"
                                style={{ padding: "7px 9px" }}
                                onClick={() => {
                                  onChangeHookVariants({ ...effectiveHookMap, [lbl]: txt });
                                  patchBeat(0, { narration: txt }, true);
                                  seekToBeat(0);
                                  setHooksOpen(false);
                                }}
                              >
                                <span className="mono" style={{ fontSize: 10, color: "var(--accent)" }}>
                                  HOOK {lbl} {hooks[hIdx]?.angle ? `· ${hooks[hIdx].angle}` : ""}
                                </span>
                                <span style={{ fontSize: 12 }}>&ldquo;{txt}&rdquo;</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Visual Mode Selector */}
              <div>
                <label className="hw-label">Visual Mode</label>
                <select
                  className="hw-select"
                  value={beatVMode}
                  onChange={(e) => patchBeat(safeIdx, { visualMode: e.target.value as VisualMode })}
                >
                  {VISUAL_MODE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  <option value="legacy_2d">Legacy 2D Set</option>
                </select>
              </div>

              {/* Shot Group + Regenerate + Optional Animate I2V */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <span className="mono" style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                    SHOT GROUP: <strong>{(activeBeatObj.shotGroupId || `sg_${safeIdx + 1}`).toUpperCase()}</strong>
                  </span>
                  {activeBeatObj.sceneProviderBadge && (
                    <span
                      className="mono"
                      style={{
                        fontSize: 9.5,
                        fontWeight: 700,
                        padding: "1px 6px",
                        borderRadius: 999,
                        border: "1px solid var(--border-subtle)",
                        background: "var(--bg-well)",
                        color: "var(--accent-brand, #38bdf8)",
                      }}
                    >
                      {activeBeatObj.sceneProviderBadge}
                    </span>
                  )}
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <button
                    type="button"
                    className="hw-btn sm"
                    disabled={generatingScenes}
                    onClick={() => void triggerGenerateScenes({ shotGroupId: activeBeatObj.shotGroupId || `sg_${safeIdx + 1}` })}
                  >
                    <Sparkles size={11} /> {generatingScenes ? (sceneProgressText || "Regen...") : "Regen Shot"}
                  </button>
                  <button
                    type="button"
                    className="hw-btn sm"
                    disabled={animatingBeatId === activeBeatObj.id}
                    onClick={() => void triggerAnimateShot(activeBeatObj, safeIdx)}
                    title="Convert scene image to 5s AI video clip (requires FAL_KEY)"
                  >
                    <Film size={11} /> {animatingBeatId === activeBeatObj.id ? "Animating..." : "Animate I2V"}
                  </button>
                </div>
              </div>
              {activeBeatObj.sceneError && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    padding: "6px 8px",
                    borderRadius: 8,
                    border: "1px solid rgba(248,113,113,0.45)",
                    background: "rgba(220,38,38,0.12)",
                    color: "#fecaca",
                    fontSize: 11,
                  }}
                >
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>Shot failed: {activeBeatObj.sceneError}</span>
                  <button
                    type="button"
                    className="hw-btn sm"
                    disabled={generatingScenes}
                    onClick={() => void triggerGenerateScenes({ shotGroupId: activeBeatObj.shotGroupId || `sg_${safeIdx + 1}` })}
                    style={{ flexShrink: 0, borderColor: "rgba(248,113,113,0.6)", color: "#fff" }}
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Shot Scale & Tilted Label Tape */}
              <div className="grid-2" style={{ gap: 8 }}>
                <div>
                  <label className="hw-label">Shot Scale / Framing</label>
                  <select
                    className="hw-select"
                    value={activeBeatObj.shotScale || "medium_action"}
                    onChange={(e) => patchBeat(safeIdx, { shotScale: e.target.value as ShotScale })}
                  >
                    {SHOT_SCALE_OPTIONS.map((sc) => (
                      <option key={sc.value} value={sc.value}>{sc.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="hw-label">Editorial Tape Label</label>
                  <input
                    className="hw-input"
                    style={{ fontSize: 11.5 }}
                    placeholder="e.g. SANTA MONICA"
                    value={activeBeatObj.labelTape || ""}
                    onChange={(e) => patchBeat(safeIdx, { labelTape: e.target.value })}
                  />
                </div>
              </div>

              {/* Cutaway Payload Quick Editor */}
              {beatVMode === "stat_chart" && (
                <div className="stack" style={{ gap: 6, padding: 10, borderRadius: 10, background: "var(--bg-well)", border: "1px solid var(--border-subtle)" }}>
                  <label className="hw-label">Chart Headline &amp; Rank Badge</label>
                  <div className="grid-2" style={{ gap: 6 }}>
                    <input
                      className="hw-input"
                      placeholder="SINGLES CHART"
                      value={activeBeatObj.chartData?.title || ""}
                      onChange={(e) =>
                        patchBeat(safeIdx, {
                          chartData: {
                            title: e.target.value,
                            subtitle: activeBeatObj.chartData?.subtitle || "TRAJECTORY",
                            highlightLabel: activeBeatObj.chartData?.highlightLabel || "PEAK",
                            highlightRank: activeBeatObj.chartData?.highlightRank || "#1",
                            points: activeBeatObj.chartData?.points || [
                              { label: "START", value: 18 },
                              { label: "DIP", value: 12 },
                              { label: "TURN", value: 52 },
                              { label: "PEAK", value: 94 },
                            ],
                          },
                        })
                      }
                    />
                    <input
                      className="hw-input"
                      placeholder="#1 / +400%"
                      value={activeBeatObj.chartData?.highlightRank || ""}
                      onChange={(e) =>
                        patchBeat(safeIdx, {
                          chartData: {
                            title: activeBeatObj.chartData?.title || "CHART",
                            subtitle: activeBeatObj.chartData?.subtitle || "TRAJECTORY",
                            highlightLabel: activeBeatObj.chartData?.highlightLabel || "PEAK",
                            highlightRank: e.target.value,
                            points: activeBeatObj.chartData?.points || [
                              { label: "START", value: 18 },
                              { label: "DIP", value: 12 },
                              { label: "TURN", value: 52 },
                              { label: "PEAK", value: 94 },
                            ],
                          },
                        })
                      }
                    />
                  </div>
                </div>
              )}

              {beatVMode === "document_card" && (
                <div className="stack" style={{ gap: 6, padding: 10, borderRadius: 10, background: "var(--bg-well)", border: "1px solid var(--border-subtle)" }}>
                  <label className="hw-label">Document Subject &amp; Stamp</label>
                  <div className="grid-2" style={{ gap: 6 }}>
                    <input
                      className="hw-input"
                      placeholder="Subject line..."
                      value={activeBeatObj.documentData?.subject || ""}
                      onChange={(e) =>
                        patchBeat(safeIdx, {
                          documentData: {
                            kind: activeBeatObj.documentData?.kind || "note",
                            subject: e.target.value,
                            body: activeBeatObj.documentData?.body || activeBeatObj.narration,
                            stampText: activeBeatObj.documentData?.stampText || "",
                          },
                        })
                      }
                    />
                    <input
                      className="hw-input"
                      placeholder="Stamp (e.g. REJECTED)"
                      value={activeBeatObj.documentData?.stampText || ""}
                      onChange={(e) =>
                        patchBeat(safeIdx, {
                          documentData: {
                            kind: activeBeatObj.documentData?.kind || "note",
                            subject: activeBeatObj.documentData?.subject || "NOTE",
                            body: activeBeatObj.documentData?.body || activeBeatObj.narration,
                            stampText: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                </div>
              )}

              {beatVMode === "media_player" && (
                <div className="stack" style={{ gap: 6, padding: 10, borderRadius: 10, background: "var(--bg-well)", border: "1px solid var(--border-subtle)" }}>
                  <label className="hw-label">Media Track Title &amp; Artist</label>
                  <div className="grid-2" style={{ gap: 6 }}>
                    <input
                      className="hw-input"
                      placeholder="Track / Title"
                      value={activeBeatObj.mediaPlayerData?.title || ""}
                      onChange={(e) =>
                        patchBeat(safeIdx, {
                          mediaPlayerData: {
                            title: e.target.value,
                            artist: activeBeatObj.mediaPlayerData?.artist || "",
                          },
                        })
                      }
                    />
                    <input
                      className="hw-input"
                      placeholder="Artist / Creator"
                      value={activeBeatObj.mediaPlayerData?.artist || ""}
                      onChange={(e) =>
                        patchBeat(safeIdx, {
                          mediaPlayerData: {
                            title: activeBeatObj.mediaPlayerData?.title || draftTitle,
                            artist: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                </div>
              )}

              {beatVMode === "polaroid_outro" && (
                <div className="stack" style={{ gap: 6, padding: 10, borderRadius: 10, background: "var(--bg-well)", border: "1px solid var(--border-subtle)" }}>
                  <label className="hw-label">Polaroid Outro Question</label>
                  <input
                    className="hw-input"
                    placeholder="What would you have done?"
                    value={activeBeatObj.polaroidData?.question || ""}
                    onChange={(e) =>
                      patchBeat(safeIdx, {
                        polaroidData: {
                          caption: activeBeatObj.polaroidData?.caption || draftTitle,
                          question: e.target.value,
                          dateLabel: activeBeatObj.polaroidData?.dateLabel || "COMMENT BELOW",
                        },
                      })
                    }
                  />
                </div>
              )}

              {/* Story-Moulded Scene Directive + Cast Toggle Chips + Camera Motion */}
              {!isLegacy2D && (
                <>
                  {Object.keys(cast).length > 0 && (
                    <div>
                      <label className="hw-label">Characters in Shot</label>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                        {Object.entries(cast).map(([cid, ch]) => {
                          const isSelected = (activeBeatObj.presentCastIds || []).includes(cid);
                          return (
                            <button
                              key={cid}
                              type="button"
                              onClick={() => {
                                const cur = new Set(activeBeatObj.presentCastIds || []);
                                if (cur.has(cid)) cur.delete(cid);
                                else cur.add(cid);
                                patchBeat(safeIdx, { presentCastIds: Array.from(cur) });
                              }}
                              style={{
                                fontSize: 11,
                                fontWeight: 600,
                                padding: "3px 9px",
                                borderRadius: 999,
                                border: isSelected
                                  ? "1px solid var(--accent-brand, #38bdf8)"
                                  : "1px solid var(--border-subtle)",
                                background: isSelected ? "rgba(56,189,248,0.16)" : "var(--bg-well)",
                                color: isSelected ? "var(--text-primary)" : "var(--text-muted)",
                                cursor: "pointer",
                              }}
                            >
                              {isSelected ? "✓ " : ""}{ch.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <div>
                    <label className="hw-label">Scene Directive</label>
                    <textarea
                      className="hw-textarea"
                      style={{ minHeight: 62, fontSize: 12 }}
                      value={activeBeatObj.sceneDirective || activeBeatObj.scenePrompt || ""}
                      onChange={(e) => patchBeat(safeIdx, { sceneDirective: e.target.value, scenePrompt: e.target.value })}
                      placeholder="Describe action, framing, lighting & props for this shot..."
                    />
                    <details style={{ marginTop: 4, fontSize: 10.5, color: "var(--text-muted)" }}>
                      <summary style={{ cursor: "pointer", userSelect: "none" }}>View Exact Image Prompt</summary>
                      <div
                        className="mono"
                        style={{
                          marginTop: 4,
                          padding: "6px 8px",
                          borderRadius: 6,
                          background: "var(--bg-well)",
                          border: "1px solid var(--border-subtle)",
                          lineHeight: 1.4,
                          wordBreak: "break-word",
                        }}
                      >
                        {activeBeatObj.scenePromptUsed ||
                          [
                            (worldStyleBible?.artDirection || "Cinematic stylized illustration").split(/[.;—]/)[0].trim().slice(0, 72) + ".",
                            `${(activeBeatObj.shotScale || "medium_action").replace(/_/g, " ")} shot: ${(activeBeatObj.sceneDirective || activeBeatObj.scenePrompt || activeBeatObj.narration || "").trim().slice(0, 140)}.`,
                            (activeBeatObj.presentCastIds || []).length
                              ? `Characters visible: ${(activeBeatObj.presentCastIds || []).map((id) => cast[id]?.name).filter(Boolean).join("; ")}.`
                              : "",
                            "Dramatic cinematic lighting, vertical 9:16 composition, no text, no watermark.",
                          ]
                            .filter(Boolean)
                            .join(" ")
                            .slice(0, 420)}
                      </div>
                    </details>
                  </div>
                  <div className="grid-2" style={{ gap: 8 }}>
                    <div>
                      <label className="hw-label">Camera Motion</label>
                      <select
                        className="hw-select"
                        value={activeBeatObj.cameraMotion || "slow_push"}
                        onChange={(e) => patchBeat(safeIdx, { cameraMotion: e.target.value as CameraMotion })}
                      >
                        <option value="slow_push">Slow Push</option>
                        <option value="crash_zoom">Crash Zoom</option>
                        <option value="pan_left">Pan Left</option>
                        <option value="pan_right">Pan Right</option>
                        <option value="handheld_shake">Handheld Shake</option>
                        <option value="static">Static</option>
                      </select>
                    </div>
                    <div>
                      <label className="hw-label">HUD Header (Optional)</label>
                      <input
                        className="hw-input"
                        style={{ fontSize: 11.5 }}
                        placeholder="EPISODE 1 — DILEMMA"
                        value={activeBeatObj.hudHeader || ""}
                        onChange={(e) => patchBeat(safeIdx, { hudHeader: e.target.value })}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Legacy 2D Set Dropdown (ONLY revealed if user selects Legacy 2D Set) */}
              {isLegacy2D && (
                <div className="grid-2" style={{ gap: 8, padding: 10, borderRadius: 10, background: "var(--bg-well)", border: "1px solid var(--border-subtle)" }}>
                  <div>
                    <label className="hw-label">Legacy 2D Set</label>
                    <select className="hw-select" value={activeBeatObj.set} onChange={(e) => updateSetKind(safeIdx, e.target.value as FernSetKind)}>
                      {SERIES_SETS.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="hw-label">Expression</label>
                    <select className="hw-select" value={activeBeatObj.expression || "suspicious"} onChange={(e) => patchBeat(safeIdx, { expression: e.target.value as FernExpression })}>
                      {EXPRESSION_OPTIONS.map((ex) => (
                        <option key={ex} value={ex}>{ex}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="hw-label">2D Visual Type</label>
                    <select className="hw-select" value={activeBeatObj.visualType || "scene_2d"} onChange={(e) => patchBeat(safeIdx, buildVisualTypePatch(activeBeatObj, e.target.value as FernVisualType, castList.map((c) => c.id)))}>
                      {VISUAL_TYPE_OPTIONS.map((v) => (
                        <option key={v.value} value={v.value}>{v.short}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="hw-label">Speaker</label>
                    <select
                      className="hw-select"
                      value={activeBeatObj.speakerCastId || castList[0]?.id || ""}
                      onChange={(e) => {
                        const cid = e.target.value;
                        const ch = castList.find((c) => c.id === cid);
                        patchBeat(safeIdx, { speakerCastId: cid, voice: ch?.voice || activeBeatObj.voice });
                      }}
                    >
                      {castList.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* HUD Mutations Editor */}
              <div>
                <label className="hw-label">HUD Mutations</label>
                <div className="row" style={{ flexWrap: "wrap", gap: 4, marginBottom: 6 }}>
                  {Object.entries(activeHudMuts).map(([k, v]) => (
                    <span
                      key={k}
                      className="mono"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                        padding: "3px 8px",
                        borderRadius: 6,
                        fontSize: 10.5,
                        background: "var(--bg-input)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      {k}: {String(v)}
                      <button
                        type="button"
                        onClick={() => {
                          const next = { ...activeHudMuts };
                          delete next[k];
                          patchBeat(safeIdx, { hudMutations: next, hudUpdates: next });
                        }}
                        style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", padding: 0, display: "flex" }}
                      >
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="row" style={{ gap: 5 }}>
                  <input
                    className="hw-input"
                    style={{ fontSize: 11, flex: 1 }}
                    placeholder="Stat (e.g. TIME)"
                    value={hudKeyInput}
                    onChange={(e) => setHudKeyInput(e.target.value)}
                  />
                  <input
                    className="hw-input"
                    style={{ fontSize: 11, flex: 1 }}
                    placeholder="Value (e.g. DAWN)"
                    value={hudValInput}
                    onChange={(e) => setHudValInput(e.target.value)}
                  />
                  <button
                    type="button"
                    className="hw-btn sm"
                    onClick={() => {
                      if (!hudKeyInput.trim()) return;
                      const next = { ...activeHudMuts, [hudKeyInput.trim().toUpperCase()]: hudValInput.trim() || "ACTIVE" };
                      patchBeat(safeIdx, { hudMutations: next, hudUpdates: next });
                      setHudKeyInput("");
                      setHudValInput("");
                    }}
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Spoken Narration + Highlight Chips */}
              <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <label className="hw-label" style={{ margin: 0 }}>Narration</label>
                  <button
                    type="button"
                    className={`hw-btn sm ${auditioningId === activeBeatObj.id ? "brand" : ""}`}
                    onClick={() => void handleAuditionBeat(activeBeatObj)}
                  >
                    {auditioningId === activeBeatObj.id ? <Square size={11} /> : <Volume2 size={11} />}
                    {auditioningId === activeBeatObj.id ? "Stop" : "Hear"}
                  </button>
                </div>
                <textarea
                  className="hw-textarea"
                  style={{ minHeight: 68, fontSize: 12.5 }}
                  value={activeBeatObj.narration}
                  onChange={(e) => patchBeat(safeIdx, { narration: e.target.value }, true)}
                  placeholder="Spoken line for this beat..."
                />
                <div className="word-chips-wrap">
                  {activeWords.slice(0, 12).map((tok, ti) => {
                    const clean = tok.replace(/[^\w:-]/g, "").toUpperCase();
                    const lit = clean.length > 0 && hlSet.has(clean);
                    return (
                      <button key={`${ti}_${tok}`} type="button" className={`word-chip ${lit ? "lit" : ""}`} onClick={() => toggleHighlightWord(safeIdx, tok)}>
                        {tok}
                      </button>
                    );
                  })}
                </div>

                {/* Compact Action Row */}
                <div className="row" style={{ flexWrap: "wrap", gap: 6, marginTop: 2 }}>
                  <button
                    type="button"
                    className="hw-btn sm"
                    style={{ flex: 1 }}
                    disabled={activeWords.length < 6}
                    onClick={() => splitBeat(safeIdx)}
                  >
                    <Scissors size={11} /> Split Beat
                  </button>
                  <button
                    type="button"
                    className="hw-btn sm"
                    style={{ flex: 1 }}
                    disabled={beatAiBusyId === activeBeatObj.id}
                    onClick={() => void handlePunchUpBeat(safeIdx)}
                  >
                    <Wand2 size={11} /> AI Punch-Up
                  </button>
                  <button
                    type="button"
                    className="hw-btn sm"
                    style={{ flex: 1 }}
                    disabled={beatAiBusyId === activeBeatObj.id}
                    onClick={() => void handleExtendAfterBeat(safeIdx)}
                  >
                    <Sparkles size={11} /> Extend (+2)
                  </button>
                </div>

                {punchVariantsById[activeBeatObj.id]?.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 5, padding: 8, borderRadius: 8, background: "var(--bg-well)", border: "1px solid var(--border-subtle)" }}>
                    <span className="mono" style={{ fontSize: 10, color: "var(--accent-brand)" }}>PICK PUNCH-UP</span>
                    {punchVariantsById[activeBeatObj.id].map((pv, pi) => (
                      <button
                        key={pi}
                        type="button"
                        className="hw-btn sm"
                        style={{ justifyContent: "flex-start", textAlign: "left", whiteSpace: "normal", height: "auto", padding: "5px 8px" }}
                        onClick={() => {
                          patchBeat(safeIdx, { narration: pv.narration }, true);
                          setPunchVariantsById((prev) => {
                            const next = { ...prev };
                            delete next[activeBeatObj.id];
                            return next;
                          });
                        }}
                      >
                        <strong style={{ marginRight: 5 }}>{pv.style}:</strong> {pv.narration}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // ADVANCED TIMELINE MODE (PRESERVED FULL 3D NLE STUDIO)
  // ============================================================================
  const gridClass = [
    "director-top",
    focusMode ? "focus-mode" : "",
    !focusMode && hideLeft ? "hide-left" : "",
    !focusMode && hideRight ? "hide-right" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const activeShot = manifest.shots[safeIdx];
  const beatDurSec = activeShot ? ((activeShot.endFrame - activeShot.startFrame) / fps).toFixed(1) : "3.5";

  return (
    <div className="director-layout">
      <div className={gridClass}>
        {/* LEFT PANE: SCRIPT CUES + WORD CHIPS */}
        <div className="dir-pane">
          <div className="section-head" style={{ padding: "8px 12px" }}>
            <span className="section-title">Script Cues ({draftBeats.length})</span>
            <div className="row" style={{ gap: 4 }}>
              <button className="hw-btn sm" onClick={addBeat}><Plus size={12} /> Beat</button>
              <button className="hw-btn sm" onClick={() => setHideLeft(true)}><ChevronLeft size={13} /></button>
            </div>
          </div>

          <div style={{ padding: "8px 12px", borderBottom: "1px solid var(--line)" }}>
            <input className="hw-input" value={draftTitle} onChange={(e) => onChangeTitle(e.target.value)} placeholder="Episode title" style={{ fontWeight: 700 }} />
          </div>

          <div className="scroll-pane">
            {draftBeats.map((b, idx) => {
              const sel = idx === safeIdx;
              const sh = manifest.shots[idx];
              const dur = sh ? ((sh.endFrame - sh.startFrame) / fps).toFixed(1) : "3.5";
              const hlSet = new Set((b.highlightWords || []).map((w) => w.toUpperCase()));
              const tokens = b.narration.split(/\s+/).filter(Boolean);
              const auditioning = auditioningId === b.id;

              return (
                <div key={b.id} className={`script-cue ${sel ? "selected" : ""}`} onClick={() => seekToBeat(idx)}>
                  <div className="row" style={{ justifyContent: "space-between", marginBottom: 4 }}>
                    <span className="mono" style={{ fontSize: 10.5, fontWeight: 700, color: sel ? "var(--signal)" : "var(--ink-dim)" }}>
                      B{String(idx + 1).padStart(2, "0")} · {dur}s · {SERIES_SETS.find((s) => s.value === b.set)?.short || b.set}
                    </span>
                    <button
                      className={`hw-btn sm ${auditioning ? "signal" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAuditionBeat(b);
                      }}
                    >
                      {auditioning ? <Square size={11} /> : <Volume2 size={11} />}
                    </button>
                  </div>
                  <div style={{ fontSize: 12.5, color: "var(--text-primary)", lineHeight: 1.4 }}>{b.narration}</div>
                  {sel && (
                    <div className="word-chips-wrap">
                      {tokens.map((tok, ti) => {
                        const clean = tok.replace(/[^\w:-]/g, "").toUpperCase();
                        const lit = clean.length > 0 && hlSet.has(clean);
                        return (
                          <button key={`${ti}_${tok}`} className={`word-chip ${lit ? "lit" : ""}`} onClick={(e) => { e.stopPropagation(); toggleHighlightWord(idx, tok); }}>
                            {tok}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* CENTER MONITOR */}
        <div className="dir-stage-center">
          <div className="row" style={{ width: "100%", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
            <div className="row" style={{ gap: 5, flexWrap: "wrap" }}>
              {(hideLeft || focusMode) && (
                <button className="hw-btn sm" onClick={() => { setHideLeft(false); setFocusMode(false); }}>
                  <ChevronRight size={13} /> Cues
                </button>
              )}
              <button className={`hw-btn sm ${renderQuality === "draft" ? "mint" : "signal"}`} onClick={() => setRenderQuality((q) => (q === "draft" ? "cinema" : "draft"))}>
                {renderQuality === "draft" ? "Draft" : "Cinema"}
              </button>
              <button className={`hw-btn sm ${platformMask !== "none" ? "signal" : ""}`} onClick={() => setPlatformMask((m) => (m === "none" ? "ig" : m === "ig" ? "yt" : "none"))}>
                Mask: {platformMask === "none" ? "Off" : platformMask.toUpperCase()}
              </button>
            </div>

            <div className="row" style={{ gap: 5, flexWrap: "wrap" }}>
              <button className={`hw-btn sm ${focusMode ? "signal" : ""}`} onClick={() => setFocusMode((f) => !f)}>
                <Maximize2 size={12} /> {focusMode ? "Exit" : "Focus"}
              </button>
              <button className="hw-btn sm signal" onClick={() => setAdvancedTimeline(false)}>
                Storyboard
              </button>
              {(hideRight || focusMode) && (
                <button className="hw-btn sm" onClick={() => { setHideRight(false); setFocusMode(false); }}>
                  Inspector <ChevronLeft size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="viewport-box">
            <Player
              ref={playerRef}
              component={FernMasterScene}
              inputProps={{ manifest: stageManifest }}
              durationInFrames={totalFrames}
              compositionWidth={1080}
              compositionHeight={1920}
              fps={fps}
              style={{ width: "100%", height: "100%" }}
              controls={false}
              loop
            />
            <PlatformMobileMask mode={platformMask} />
          </div>
        </div>

        {/* RIGHT PANE: FULL 3-TAB NLE INSPECTOR */}
        <div className="dir-pane">
          {activeBeat ? (
            <>
              <div className="section-head" style={{ padding: "8px 12px" }}>
                <span className="section-title">Beat {String(safeIdx + 1).padStart(2, "0")} · {beatDurSec}s</span>
                <div className="row" style={{ gap: 4 }}>
                  <button className="hw-btn sm" disabled={safeIdx === 0} onClick={() => moveBeat(safeIdx, safeIdx - 1)}><ArrowUp size={12} /></button>
                  <button className="hw-btn sm" disabled={safeIdx === draftBeats.length - 1} onClick={() => moveBeat(safeIdx, safeIdx + 1)}><ArrowDown size={12} /></button>
                  <button className="hw-btn sm" onClick={() => duplicateBeat(safeIdx)}><Copy size={12} /></button>
                  <button className="hw-btn sm danger" disabled={draftBeats.length <= 1} onClick={() => deleteBeat(safeIdx)}><Trash2 size={12} /></button>
                  <button className="hw-btn sm" onClick={() => setHideRight(true)}><ChevronRight size={13} /></button>
                </div>
              </div>

              <div style={{ padding: "8px 12px", borderBottom: "1px solid var(--line)" }}>
                <textarea className="hw-textarea" style={{ minHeight: 52 }} value={activeBeat.narration} onChange={(e) => patchBeat(safeIdx, { narration: e.target.value }, true)} />
              </div>

              <div className="insp-tabs">
                <button className={`insp-tab ${inspectorTab === "stage" ? "active" : ""}`} onClick={() => setInspectorTab("stage")}>Stage</button>
                <button className={`insp-tab ${inspectorTab === "cast" ? "active" : ""}`} onClick={() => setInspectorTab("cast")}>Cast &amp; Audio</button>
                <button className={`insp-tab ${inspectorTab === "overlays" ? "active" : ""}`} onClick={() => setInspectorTab("overlays")}>Overlays</button>
              </div>

              <div className="scroll-pane" style={{ padding: 12, display: "flex", flexDirection: "column", gap: 14 }}>
                {inspectorTab === "stage" && (
                  <>
                    <div>
                      <label className="hw-label">Visual Beat Stage</label>
                      <div className="row" style={{ flexWrap: "wrap", gap: 5 }}>
                        {VISUAL_TYPE_OPTIONS.map((v) => (
                          <button
                            key={v.value}
                            className={`hw-btn sm ${(activeBeat.visualType || "scene_2d") === v.value ? "signal" : ""}`}
                            onClick={() => patchBeat(safeIdx, buildVisualTypePatch(activeBeat, v.value, castList.map((c) => c.id)))}
                          >
                            {v.short}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="hw-label">Framing &amp; Shot Size</label>
                      <div className="row" style={{ flexWrap: "wrap", gap: 5 }}>
                        {FRAMING_OPTIONS.map((fr) => (
                          <button
                            key={fr.value}
                            className={`hw-btn sm ${(activeBeat.framing || "medium") === fr.value ? "signal" : ""}`}
                            onClick={() => patchBeat(safeIdx, { framing: fr.value })}
                          >
                            {fr.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="hw-label">2D Backdrop Set</label>
                      <div className="set-grid">
                        {SERIES_SETS.map((s) => (
                          <button
                            key={s.value}
                            className={`set-tile ${activeBeat.set === s.value ? "active" : ""}`}
                            onClick={() => updateSetKind(safeIdx, s.value)}
                            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d={SET_GLYPH[s.value]} /></svg>
                            <span>{s.short}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="hw-label">Lighting Grade</label>
                      <div className="mood-swatches">
                        {MOOD_SWATCHES.map((m) => (
                          <button key={m.value} className={`mood-swatch ${activeBeat.mood === m.value ? "active" : ""}`} onClick={() => patchBeat(safeIdx, { mood: m.value })}>
                            <span className="swatch-dot" style={{ background: m.color }} />
                            <span>{m.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="hw-label">Camera Preset</label>
                      <div className="row" style={{ flexWrap: "wrap", gap: 5 }}>
                        {CAMERA_PRESETS.map((cp) => (
                          <button key={cp.value} className={`hw-btn sm ${activeBeat.cameraPreset === cp.value ? "signal" : ""}`} onClick={() => patchBeat(safeIdx, { cameraPreset: cp.value })}>
                            {cp.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid-2">
                      <div>
                        <label className="hw-label">Lead SFX</label>
                        <select className="hw-select" value={activeBeat.sfxTrigger || "shutter"} onChange={(e) => patchBeat(safeIdx, { sfxTrigger: e.target.value as BeatSpec["sfxTrigger"] })}>
                          {SFX_OPTIONS.map((o) => <option key={o} value={o}>{o.replace("_", " ")}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="hw-label">Room Tone</label>
                        <select className="hw-select" value={activeBeat.roomTone || "subway_hum"} onChange={(e) => patchBeat(safeIdx, { roomTone: e.target.value as BeatSpec["roomTone"] })}>
                          {TONE_OPTIONS.map((o) => <option key={o} value={o}>{o.replace("_", " ")}</option>)}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="hw-label">Post-Beat Pause ({activeBeat.pauseAfterMs ?? 240} ms)</label>
                      <input type="range" min={120} max={800} step={20} style={{ width: "100%", accentColor: "var(--signal)" }} value={activeBeat.pauseAfterMs ?? 240} onChange={(e) => patchBeat(safeIdx, { pauseAfterMs: Number(e.target.value) })} />
                    </div>
                  </>
                )}

                {inspectorTab === "cast" && (
                  <>
                    <div className="grid-2">
                      <div>
                        <label className="hw-label">Speaker Voice</label>
                        <select className="hw-select" value={activeBeat.voice || cast[activeBeat.speakerCastId]?.voice || "andrew"} onChange={(e) => patchBeat(safeIdx, { voice: e.target.value }, true)}>
                          {VOICE_OPTIONS.map((v) => <option key={v} value={v}>{v}</option>)}
                        </select>
                      </div>
                      <div style={{ display: "flex", alignItems: "flex-end" }}>
                        <button className="hw-btn sm signal" style={{ width: "100%" }} onClick={() => handleAuditionBeat(activeBeat)}>
                          <Volume2 size={13} /> {auditioningId === activeBeat.id ? "Stop" : "Audition"}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="hw-label">Lead Character Expression</label>
                      <div className="row" style={{ flexWrap: "wrap", gap: 4 }}>
                        {EXPRESSION_OPTIONS.map((ex) => (
                          <button
                            key={ex}
                            className={`hw-btn sm ${(activeBeat.expression || activeBeat.actors[0]?.expression || "suspicious") === ex ? "signal" : ""}`}
                            style={{ textTransform: "capitalize" }}
                            onClick={() => {
                              const nextActors = activeBeat.actors.map((a, ai) => (ai === 0 ? { ...a, expression: ex } : a));
                              patchBeat(safeIdx, { expression: ex, actors: nextActors });
                            }}
                          >
                            {ex}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
                        <span className="hw-label" style={{ marginBottom: 0 }}>Stage Blocking Roster ({activeBeat.actors.length}/3)</span>
                        {activeBeat.actors.length < 3 && (
                          <button
                            className="hw-btn sm"
                            onClick={() => {
                              const nextSlot = ANCHOR_SLOTS[activeBeat.actors.length % ANCHOR_SLOTS.length];
                              const used = new Set(activeBeat.actors.map((a) => a.castId));
                              const nextCid = castList.find((c) => !used.has(c.id))?.id || castList[0]?.id || "subject_01";
                              const anc = resolveAnchorSlot(activeBeat.set, nextSlot);
                              patchBeat(safeIdx, {
                                actors: [
                                  ...activeBeat.actors,
                                  { castId: nextCid, startPos: anc.pos, facingDeg: anc.facingDeg, mode: "stand", anchorSlot: nextSlot, lookAt: activeBeat.actors[0]?.castId || "camera" },
                                ],
                              });
                            }}
                          >
                            <Plus size={12} /> Add Actor
                          </button>
                        )}
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {activeBeat.actors.map((ap, aIdx) => {
                          const patchActor = (aPatch: Partial<FernActorPlacement>) =>
                            patchBeat(safeIdx, { actors: activeBeat.actors.map((x, j) => (j === aIdx ? { ...x, ...aPatch } : x)) });
                          return (
                            <div key={aIdx} className="toggle-card">
                              <div className="row" style={{ justifyContent: "space-between" }}>
                                <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: "var(--signal)" }}>ACTOR #{aIdx + 1}</span>
                                {activeBeat.actors.length > 1 && (
                                  <button className="hw-btn sm danger" onClick={() => patchBeat(safeIdx, { actors: activeBeat.actors.filter((_, j) => j !== aIdx) })}>Remove</button>
                                )}
                              </div>
                              <div className="grid-2">
                                <div>
                                  <label className="hw-label">Character</label>
                                  <select
                                    className="hw-select"
                                    value={ap.castId}
                                    onChange={(e) => {
                                      const cid = e.target.value;
                                      const nextActors = activeBeat.actors.map((x, j) => (j === aIdx ? { ...x, castId: cid } : x));
                                      patchBeat(safeIdx, aIdx === 0 ? { actors: nextActors, speakerCastId: cid } : { actors: nextActors }, aIdx === 0);
                                    }}
                                  >
                                    {castList.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                  </select>
                                </div>
                                <div>
                                  <label className="hw-label">Pose</label>
                                  <select className="hw-select" value={ap.mode} onChange={(e) => patchActor({ mode: e.target.value as FernActorPlacement["mode"] })}>
                                    {ACTOR_MODE_OPTIONS.map((m) => <option key={m} value={m}>{m.replace("_", " ")}</option>)}
                                  </select>
                                </div>
                              </div>
                              <div className="grid-2">
                                <div>
                                  <label className="hw-label">Anchor Slot</label>
                                  <select
                                    className="hw-select"
                                    value={ap.anchorSlot || "Primary"}
                                    onChange={(e) => {
                                      const slotName = e.target.value as AnchorSlotName;
                                      const anc = resolveAnchorSlot(activeBeat.set, slotName);
                                      patchActor({ anchorSlot: slotName, startPos: anc.pos, facingDeg: anc.facingDeg });
                                    }}
                                  >
                                    {ANCHOR_SLOTS.map((sl) => <option key={sl} value={sl}>{sl}</option>)}
                                  </select>
                                </div>
                                <div>
                                  <label className="hw-label">Look At</label>
                                  <select className="hw-select" value={ap.lookAt || ""} onChange={(e) => patchActor({ lookAt: e.target.value || undefined })}>
                                    <option value="">Default Angle</option>
                                    <option value="camera">Camera</option>
                                    {activeBeat.actors.filter((other) => other.castId !== ap.castId).map((other) => (
                                      <option key={other.castId} value={other.castId}>Face {cast[other.castId]?.name || other.castId}</option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                              <div className="grid-2">
                                <div>
                                  <label className="hw-label">Prop Override</label>
                                  <select className="hw-select" value={ap.accessoryOverride || cast[ap.castId]?.accessory || "none"} onChange={(e) => patchActor({ accessoryOverride: e.target.value as FernActorPlacement["accessoryOverride"] })}>
                                    {ACCESSORY_OPTIONS.map((ac) => <option key={ac} value={ac}>{ac.replace("_", " ")}</option>)}
                                  </select>
                                </div>
                                <div>
                                  <label className="hw-label">Expression</label>
                                  <select className="hw-select" value={ap.expression || activeBeat.expression || "suspicious"} onChange={(e) => patchActor({ expression: e.target.value as FernExpression })}>
                                    {EXPRESSION_OPTIONS.map((ex) => <option key={ex} value={ex}>{ex}</option>)}
                                  </select>
                                </div>
                              </div>
                              <div>
                                <label className="hw-label">Pose Gesture</label>
                                <select className="hw-select" value={ap.poseGesture || "relaxed"} onChange={(e) => patchActor({ poseGesture: e.target.value as FernPoseGesture })}>
                                  {POSE_GESTURE_OPTIONS.map((pg) => <option key={pg.value} value={pg.value}>{pg.label}</option>)}
                                </select>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {inspectorTab === "overlays" && (
                  <>
                    <div className="grid-2">
                      <div>
                        <label className="hw-label">HUD Left</label>
                        <input className="hw-input" value={activeBeat.hudLeft || ""} onChange={(e) => patchBeat(safeIdx, { hudLeft: e.target.value })} />
                      </div>
                      <div>
                        <label className="hw-label">HUD Right</label>
                        <input className="hw-input" value={activeBeat.hudRight || ""} onChange={(e) => patchBeat(safeIdx, { hudRight: e.target.value })} />
                      </div>
                    </div>
                    <div className="toggle-card">
                      <div className="row" style={{ justifyContent: "space-between" }}>
                        <span className="hw-label" style={{ marginBottom: 0 }}>Story Proof Insert</span>
                        <select
                          className="hw-select"
                          style={{ width: "auto" }}
                          value={activeBeat.storyInsert?.kind || "none"}
                          onChange={(e) => patchBeat(safeIdx, { storyInsert: buildDefaultInsert(e.target.value as FernStoryInsertKind, castList.map((c) => c.id)) })}
                        >
                          {INSERT_KIND_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="toggle-card">
                      <div className="row" style={{ justifyContent: "space-between" }}>
                        <span className="hw-label" style={{ marginBottom: 0 }}>Cream Editorial Card</span>
                        <input
                          type="checkbox"
                          checked={Boolean(activeBeat.editorialCard)}
                          onChange={(e) =>
                            patchBeat(safeIdx, {
                              editorialCard: e.target.checked
                                ? { eyebrow: "EXHIBIT", headline: "THE LOGS DON'T MATCH", highlightSpan: "DON'T MATCH", stampText: "FLAGGED", stampColor: "#dc2626" }
                                : null,
                            })
                          }
                        />
                      </div>
                      {activeBeat.editorialCard && (
                        <>
                          <input className="hw-input" placeholder="Headline" value={activeBeat.editorialCard.headline} onChange={(e) => patchBeat(safeIdx, { editorialCard: { ...activeBeat.editorialCard!, headline: e.target.value } })} />
                          <div className="grid-2">
                            <input className="hw-input" placeholder="Highlight span" value={activeBeat.editorialCard.highlightSpan || ""} onChange={(e) => patchBeat(safeIdx, { editorialCard: { ...activeBeat.editorialCard!, highlightSpan: e.target.value } })} />
                            <input className="hw-input" placeholder="Stamp" value={activeBeat.editorialCard.stampText || ""} onChange={(e) => patchBeat(safeIdx, { editorialCard: { ...activeBeat.editorialCard!, stampText: e.target.value } })} />
                          </div>
                        </>
                      )}
                    </div>
                    <div className="toggle-card">
                      <div className="row" style={{ justifyContent: "space-between" }}>
                        <span className="hw-label" style={{ marginBottom: 0 }}>Actor / Object Callout</span>
                        <input
                          type="checkbox"
                          checked={Boolean(activeBeat.telemetryPin)}
                          onChange={(e) =>
                            patchBeat(safeIdx, {
                              telemetryPin: e.target.checked
                                ? { targetType: "actor", castId: activeBeat.actors[0]?.castId || "subject_01", label: "SUBJECT 01", subLabel: "TRACKED", appearFrameOffset: 8 }
                                : null,
                            })
                          }
                        />
                      </div>
                      {activeBeat.telemetryPin && (
                        <div className="grid-2">
                          <input className="hw-input" placeholder="Label" value={activeBeat.telemetryPin.label} onChange={(e) => patchBeat(safeIdx, { telemetryPin: { ...activeBeat.telemetryPin!, label: e.target.value } })} />
                          <input className="hw-input" placeholder="Sub label" value={activeBeat.telemetryPin.subLabel || ""} onChange={(e) => patchBeat(safeIdx, { telemetryPin: { ...activeBeat.telemetryPin!, subLabel: e.target.value } })} />
                        </div>
                      )}
                    </div>
                    <div className="toggle-card">
                      <div className="row" style={{ justifyContent: "space-between" }}>
                        <span className="hw-label" style={{ marginBottom: 0 }}>Cliffhanger Poll</span>
                        <input
                          type="checkbox"
                          checked={Boolean(activeBeat.cliffhangerPoll)}
                          onChange={(e) =>
                            patchBeat(safeIdx, {
                              cliffhangerPoll: e.target.checked ? { prompt: "WHO TRIPPED CAM 04?", optionA: "INSIDE JOB", optionB: "SYSTEM GLITCH" } : null,
                            })
                          }
                        />
                      </div>
                      {activeBeat.cliffhangerPoll && (
                        <>
                          <input className="hw-input" value={activeBeat.cliffhangerPoll.prompt} onChange={(e) => patchBeat(safeIdx, { cliffhangerPoll: { ...activeBeat.cliffhangerPoll!, prompt: e.target.value } })} />
                          <div className="grid-2">
                            <input className="hw-input" value={activeBeat.cliffhangerPoll.optionA} onChange={(e) => patchBeat(safeIdx, { cliffhangerPoll: { ...activeBeat.cliffhangerPoll!, optionA: e.target.value } })} />
                            <input className="hw-input" value={activeBeat.cliffhangerPoll.optionB} onChange={(e) => patchBeat(safeIdx, { cliffhangerPoll: { ...activeBeat.cliffhangerPoll!, optionB: e.target.value } })} />
                          </div>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>

      {/* RESIZABLE 4-TRACK NLE TIMELINE */}
      <div className={`nle-splitter ${splitting ? "dragging" : ""}`} onPointerDown={startSplitterDrag} />
      <div className="nle-timeline" style={{ height: nleHeight }}>
        <div className="nle-toolbar">
          <div className="row" style={{ gap: 8 }}>
            <button className="hw-btn sm signal" onClick={() => playerRef.current?.toggle()}>
              {isPlaying ? <Pause size={12} /> : <Play size={12} />} {isPlaying ? "Pause" : "Play"}
            </button>
            <button className="hw-btn sm" onClick={() => seekToBeat(safeIdx - 1)}>Prev</button>
            <button className="hw-btn sm" onClick={() => seekToBeat(safeIdx + 1)}>Next</button>
            <span ref={timecodeRef} className="mono" style={{ color: "var(--ink)", fontWeight: 700 }}>
              00:00.00 / {fmtSec(totalFrames / fps)}
            </span>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <select className="hw-select" style={{ width: "auto", padding: "3px 7px" }} value={voiceEngine} onChange={(e) => setVoiceEngine(e.target.value as "edge" | "gemini")}>
              <option value="edge">Voice: Edge (Free)</option>
              <option value="gemini">Voice: Gemini Pro</option>
            </select>
            <button className={`hw-btn sm ${audioStale || !manifest.audioMixFile ? "signal" : "mint"}`} disabled={buildingAudio} onClick={triggerBuildAudio}>
              {audioStale || !manifest.audioMixFile ? "Sync Audio Mix" : "Audio Synced"}
            </button>
          </div>
        </div>
        <div className="nle-tracks-wrap">
          <div style={{ position: "relative", minWidth: 832, flex: 1, display: "flex", flexDirection: "column" }}>
            <div className="nle-track-row ruler">
              <div className="nle-track-header">TIMELINE</div>
              <div
                ref={timelineLaneRef}
                className="nle-lane"
                onClick={(e) => scrubTimelineAt(e.clientX)}
                onPointerDown={(e) => {
                  scrubTimelineAt(e.clientX);
                  const onMv = (ev: PointerEvent) => scrubTimelineAt(ev.clientX);
                  const onUp = () => {
                    window.removeEventListener("pointermove", onMv);
                    window.removeEventListener("pointerup", onUp);
                  };
                  window.addEventListener("pointermove", onMv);
                  window.addEventListener("pointerup", onUp);
                }}
              />
            </div>
            <div className="nle-track-row" style={{ flex: 1, minHeight: 38 }}>
              <div className="nle-track-header">V1 // 2D STAGE</div>
              <div className="nle-lane">
                {manifest.shots.map((sh, i) => {
                  const leftPct = (sh.startFrame / totalFrames) * 100;
                  const widthPct = Math.max(2, ((sh.endFrame - sh.startFrame) / totalFrames) * 100);
                  const dur = ((sh.endFrame - sh.startFrame) / fps).toFixed(1);
                  return (
                    <div key={sh.id} className={`nle-clip ${i === safeIdx ? "selected" : ""}`} style={{ left: `${leftPct}%`, width: `${widthPct}%` }} onClick={() => seekToBeat(i)}>
                      <div className="mono" style={{ fontSize: 10, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden" }}>
                        B{i + 1} · {SERIES_SETS.find((s) => s.value === sh.set)?.short || sh.set} ({dur}s)
                      </div>
                      <div className="clip-resize-handle" onPointerDown={(e) => startPauseTrim(e, i)} />
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="nle-track-row" style={{ height: 34 }}>
              <div className="nle-track-header">A1 // VOICE DSP</div>
              <div className="nle-lane" onClick={(e) => scrubTimelineAt(e.clientX)}>
                <WaveformCanvas peaks={manifest.waveformPeaks} audioStale={audioStale} hasMix={Boolean(manifest.audioMixFile)} />
              </div>
            </div>
            <div ref={playheadRef} className="nle-playhead" style={{ left: "112px" }} />
          </div>
        </div>
      </div>
    </div>
  );
};
