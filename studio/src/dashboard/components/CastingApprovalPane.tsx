import React, { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronRight, Lock, RefreshCw, Sparkles, Trash2, Unlock, UserPlus, X } from "lucide-react";
import { FernCharacterDef, WorldStyleBible } from "../../fern/types";
import { CastAvatar } from "../CastAvatar";

type Props = {
  episodeId?: string;
  cast: Record<string, FernCharacterDef>;
  worldStyleBible?: WorldStyleBible;
  cachedMediaUrls?: Record<string, string>;
  highlightedCastIds?: string[];
  busyCastId?: string | null;
  generatingScenes?: boolean;
  sceneProgressText?: string;
  onAddCharacter: () => Promise<void>;
  onDeleteCharacter?: (castId: string) => Promise<void>;
  onGenerateCast: (castId: string, customPrompt?: string) => Promise<void>;
  onRefineCast: (castId: string, instruction: string, patch?: Partial<FernCharacterDef>) => Promise<void>;
  onApproveCast: (castId: string, approved: boolean) => Promise<void>;
  onUpdateCastLocal: (castId: string, patch: Partial<FernCharacterDef>) => void;
  onSaveWorldBible: (bible: WorldStyleBible) => Promise<void>;
  onGenerateAllScenes: () => Promise<void>;
};

export const CastingApprovalPane: React.FC<Props> = ({
  cast,
  episodeId,
  worldStyleBible,
  cachedMediaUrls = {},
  highlightedCastIds = [],
  busyCastId = null,
  generatingScenes = false,
  sceneProgressText = "",
  onAddCharacter,
  onDeleteCharacter,
  onGenerateCast,
  onRefineCast,
  onApproveCast,
  onUpdateCastLocal,
  onSaveWorldBible,
  onGenerateAllScenes,
}) => {
  const castList = Object.values(cast || {});
  const [bibleOpen, setBibleOpen] = useState(false);
  const [promptDrafts, setPromptDrafts] = useState<Record<string, string>>({});
  const [markerInputs, setMarkerInputs] = useState<Record<string, string>>({});
  const [artDirDraft, setArtDirDraft] = useState(worldStyleBible?.artDirection || "");
  const [envDraft, setEnvDraft] = useState(worldStyleBible?.environmentArchetype || "");
  const [mouldDraft, setMouldDraft] = useState(worldStyleBible?.mouldToStory ?? true);

  React.useEffect(() => {
    setArtDirDraft(worldStyleBible?.artDirection || "");
    setEnvDraft(worldStyleBible?.environmentArchetype || "");
    setMouldDraft(worldStyleBible?.mouldToStory ?? true);
  }, [worldStyleBible?.artDirection, worldStyleBible?.environmentArchetype, worldStyleBible?.mouldToStory]);

  const highlightSet = new Set(highlightedCastIds);
  const pendingCount = castList.filter((c) => c.approvalStatus !== "approved" && !c.lockedReference).length;

  return (
    <div className="studio-pane-col">
      <div className="section-head" style={{ padding: "10px 14px", borderBottom: "1px solid var(--border-subtle)" }}>
        <div style={{ minWidth: 0 }}>
          <div className="section-title" style={{ fontSize: 11.5 }}>Visual Casting &amp; Approval</div>
          <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
            Approve Characters Before Casting
          </div>
        </div>
        <button className="hw-btn sm" type="button" onClick={() => void onAddCharacter()} title="Add character to this story">
          <UserPlus size={12} /> Add
        </button>
      </div>

      <div className="scroll-pane" style={{ padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
        {pendingCount > 0 && highlightedCastIds.length > 0 && (
          <div
            style={{
              padding: "8px 10px",
              borderRadius: 8,
              background: "rgba(255, 149, 0, 0.14)",
              border: "1px solid rgba(255, 149, 0, 0.45)",
              color: "var(--status-warn-text)",
              fontSize: 11.5,
              lineHeight: 1.4,
            }}
          >
            Approve {highlightedCastIds.length} highlighted character(s) before generating story scenes.
          </div>
        )}

        {castList.map((ch, ci) => {
          const isApproved = ch.approvalStatus === "approved" || Boolean(ch.lockedReference);
          const isBusy = busyCastId === ch.id;
          const imgSrc = ch.referenceImageUrl ? cachedMediaUrls[ch.referenceImageUrl] || ch.referenceImageUrl : "";
          const promptVal = promptDrafts[ch.id] ?? (ch.customPrompt || ch.customPromptNotes || ch.physicalTraits || "");
          const markers = ch.iconicMarkers || [];

          return (
            <div
              key={ch.id}
              className={`cast-approval-card ${highlightSet.has(ch.id) && !isApproved ? "needs-approval" : ""}`}
            >
              <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                {/* Square Portrait Sheet / Skeleton */}
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 10,
                    overflow: "hidden",
                    flexShrink: 0,
                    border: "1px solid var(--border-subtle)",
                    background: "var(--bg-well)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                  }}
                >
                  {isBusy ? (
                    <span className="mono" style={{ fontSize: 10, color: "var(--accent)" }}>GEN...</span>
                  ) : (
                    <CastAvatar character={{ ...ch, referenceImageUrl: "", mugshotUrl: "" }}
                      size={64} worldStyleBible={worldStyleBible} episodeId={episodeId} />
                  )}
                </div>
                {imgSrc && !/\.svg($|\?)|^data:image\/svg/i.test(ch.referenceImageUrl || "") && (
                  <img key={imgSrc} src={imgSrc} title="AI plate reference" alt={ch.name + " reference"}
                    style={{ width: 36, height: 48, borderRadius: 6, objectFit: "cover" }} />
                )}

                <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
                    <strong style={{ fontSize: 13, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {ch.name}
                    </strong>
                    <div className="row" style={{ gap: 4, flexShrink: 0 }}>
                      <span
                        className="ep-pill"
                        style={{
                          fontSize: 9.5,
                          padding: "2px 6px",
                          background: isApproved ? "rgba(40, 205, 65, 0.16)" : "rgba(255, 149, 0, 0.15)",
                          color: isApproved ? "var(--status-ok-text)" : "var(--status-warn-text)",
                          flexShrink: 0,
                        }}
                      >
                        {isApproved ? "✓ APPROVED" : "PENDING"}
                      </span>
                      {castList.length > 1 && onDeleteCharacter && (
                        <button
                          type="button"
                          className="hw-btn sm icon"
                          style={{ width: 22, height: 22, padding: 0, color: "var(--text-muted)" }}
                          onClick={() => void onDeleteCharacter(ch.id)}
                          title={`Remove ${ch.name}`}
                          aria-label={`Remove ${ch.name}`}
                        >
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                    {ch.role || "Story Character"}
                  </div>
                  {ch.physicalTraits && (
                    <div style={{ fontSize: 11, color: "var(--text-secondary)", lineHeight: 1.35 }}>
                      {ch.physicalTraits}
                    </div>
                  )}
                </div>
              </div>

              {/* Editable Iconic Marker Chips */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {markers.map((m, mi) => (
                  <span
                    key={`${m}_${mi}`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      fontSize: 10.5,
                      padding: "2px 7px",
                      borderRadius: 99,
                      background: "var(--bg-input)",
                      border: "1px solid var(--border-subtle)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {m}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateCastLocal(ch.id, {
                          iconicMarkers: markers.filter((_, i) => i !== mi),
                        })
                      }
                      style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", padding: 0, display: "flex" }}
                    >
                      <X size={10} />
                    </button>
                  </span>
                ))}
                <input
                  className="hw-input"
                  style={{ height: 22, padding: "2px 7px", fontSize: 10.5, width: 108, borderRadius: 99 }}
                  placeholder="+ trait chip..."
                  value={markerInputs[ch.id] || ""}
                  onChange={(e) => setMarkerInputs((prev) => ({ ...prev, [ch.id]: e.target.value }))}
                  onKeyDown={(e) => {
                    const val = (markerInputs[ch.id] || "").trim();
                    if (e.key === "Enter" && val) {
                      e.preventDefault();
                      onUpdateCastLocal(ch.id, { iconicMarkers: [...markers, val] });
                      setMarkerInputs((prev) => ({ ...prev, [ch.id]: "" }));
                    }
                  }}
                />
              </div>

              {/* Custom Natural-Language Prompt Textarea */}
              <textarea
                className="hw-textarea"
                style={{ minHeight: 46, fontSize: 11.5, padding: "6px 8px" }}
                placeholder="Adjust look (e.g., deeper cloud-blue skin, peacock crown & flute)..."
                value={promptVal}
                onChange={(e) => setPromptDrafts((prev) => ({ ...prev, [ch.id]: e.target.value }))}
              />

              <button className="hw-btn sm" type="button" disabled={isBusy || isApproved}
                title={isApproved ? "Unlock this actor to change the design" : "Create another animated design without an image service"}
                onClick={() => onUpdateCastLocal(ch.id, {
                  regenCount: Number(ch.regenCount || 0) + 1,
                  customPrompt: promptVal, customPromptNotes: promptVal, iconicMarkers: markers,
                  approvalStatus: "pending", lockedReference: false,
                })}>
                <RefreshCw size={12} /> New animated look
              </button>

              {/* Action Row: Refine Prompt / Regenerate / Approve Toggle */}
              <div className="row" style={{ gap: 5 }}>
                <button
                  type="button"
                  className="hw-btn sm"
                  style={{ flex: 1, fontSize: 11 }}
                  disabled={isBusy}
                  onClick={() => void onRefineCast(ch.id, promptVal, { iconicMarkers: markers, customPrompt: promptVal })}
                >
                  <Sparkles size={11} /> Refine
                </button>
                <button
                  type="button"
                  className="hw-btn sm"
                  style={{ flex: 1, fontSize: 11 }}
                  disabled={isBusy}
                  onClick={() => void onGenerateCast(ch.id, promptVal)}
                >
                  <RefreshCw size={11} /> AI portrait
                </button>
                <button
                  type="button"
                  className={`hw-btn sm ${isApproved ? "mint" : "primary"}`}
                  style={{ flex: 1.1, fontSize: 11 }}
                  disabled={isBusy}
                  onClick={() => void onApproveCast(ch.id, !isApproved)}
                >
                  {isApproved ? <Lock size={11} /> : <CheckCircle2 size={11} />}
                  {isApproved ? "Unlock" : "Approve"}
                </button>
              </div>
            </div>
          );
        })}

        {/* Collapsible Art Direction & Environment Bible */}
        <div className="cast-approval-card" style={{ gap: 8 }}>
          <button
            type="button"
            onClick={() => setBibleOpen((o) => !o)}
            style={{
              background: "none",
              border: "none",
              padding: 0,
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              cursor: "pointer",
              color: "var(--text-primary)",
              fontSize: 11.5,
              fontWeight: 600,
            }}
          >
            <span className="row" style={{ gap: 5 }}>
              {bibleOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              Art Direction &amp; World Bible
            </span>
            <span className="mono" style={{ fontSize: 10, color: mouldDraft ? "var(--status-ok-text)" : "var(--text-muted)" }}>
              {mouldDraft ? "MOULD ON" : "MANUAL"}
            </span>
          </button>

          {!bibleOpen && (artDirDraft || envDraft) && (
            <div style={{ fontSize: 11, color: "var(--text-secondary)", lineHeight: 1.35 }}>
              {artDirDraft || envDraft}
            </div>
          )}

          {bibleOpen && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, paddingTop: 4 }}>
              <label className="row" style={{ justifyContent: "space-between", fontSize: 11.5, cursor: "pointer" }}>
                <span>Mould visuals to story world</span>
                <input
                  type="checkbox"
                  className="ui-switch"
                  checked={mouldDraft}
                  onChange={(e) => setMouldDraft(e.target.checked)}
                />
              </label>
              <div>
                <label className="hw-label">Art Direction</label>
                <textarea
                  className="hw-textarea"
                  style={{ minHeight: 46, fontSize: 11.5 }}
                  value={artDirDraft}
                  onChange={(e) => setArtDirDraft(e.target.value)}
                />
              </div>
              <div>
                <label className="hw-label">Environment Archetype</label>
                <textarea
                  className="hw-textarea"
                  style={{ minHeight: 46, fontSize: 11.5 }}
                  value={envDraft}
                  onChange={(e) => setEnvDraft(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="hw-btn sm"
                onClick={() =>
                  void onSaveWorldBible({
                    ...(worldStyleBible || {}),
                    artDirection: artDirDraft,
                    environmentArchetype: envDraft,
                    mouldToStory: mouldDraft,
                  })
                }
              >
                <Unlock size={11} /> Save Style Bible
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sticky CTA: Optional AI Plates (Animated Cast works free immediately) */}
      <div style={{ padding: "10px 12px", borderTop: "1px solid var(--border-subtle)", background: "var(--bg-surface)" }}>
        <div style={{ fontSize: 10, color: "var(--text-muted)", textAlign: "center", marginBottom: 6 }}>
          Your animated cast is ready. AI plates replace the animation with still images.
        </div>
        <button
          type="button"
          className="hw-btn"
          style={{ width: "100%", fontSize: 11.5, padding: "8px 12px", justifyContent: "center" }}
          disabled={generatingScenes}
          onClick={() => void onGenerateAllScenes()}
          title="Optional: generate static AI plates if you configured CF_API_TOKEN, HF_TOKEN, or GEMINI_API_KEY"
        >
          <Sparkles size={13} />
          {sceneProgressText || (generatingScenes ? "Generating AI Plates..." : "Optional: Generate AI Plates")}
        </button>
      </div>
    </div>
  );
};
