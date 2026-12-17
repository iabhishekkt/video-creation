import React, { useEffect, useMemo, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { STORY_FORMAT_OPTIONS, VISUAL_STYLE_OPTIONS, VisualStylePreset } from "../fern/types";
import { api } from "./api";
import { VaultAccount, VaultState } from "./types";

type PremiseChip = {
  title: string;
  premise: string;
  angle?: string;
};

type Props = {
  mode: "account" | "series" | "project" | null;
  accountId: string;
  accounts?: VaultAccount[];
  defaultPlatform?: "IG" | "YT";
  previewMode?: boolean;
  currentVault?: VaultState | null;
  onClose: () => void;
  onCreated: (v: VaultState, msg: string, openAccountId?: string, openSeriesId?: string) => void;
};

export const CreateEntityModal: React.FC<Props> = ({
  mode,
  accountId,
  accounts = [],
  defaultPlatform = "IG",
  previewMode = false,
  currentVault = null,
  onClose,
  onCreated,
}) => {
  const [handle, setHandle] = useState("@");
  const [platform, setPlatform] = useState<"YT" | "IG">("IG");
  const [targetAccountId, setTargetAccountId] = useState(accountId);
  const [displayName, setDisplayName] = useState("");
  const [niche, setNiche] = useState("Visual Storytelling & Explainers");
  const [defaultVoice, setDefaultVoice] = useState("andrew");
  const [seriesTitle, setSeriesTitle] = useState("");
  const [premise, setPremise] = useState("");
  const [visualStyle, setVisualStyle] = useState<VisualStylePreset>("auto");
  const [plannedParts, setPlannedParts] = useState<number | null>(3);
  const [storyFormat, setStoryFormat] = useState<string>("story_explainer");
  const [customFormatNote, setCustomFormatNote] = useState("");
  const [premiseChips, setPremiseChips] = useState<PremiseChip[]>([]);
  const [previousSuggestions, setPreviousSuggestions] = useState<string[]>([]);
  const [suggesting, setSuggesting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const matchingAccounts = useMemo(
    () => accounts.filter((a) => a.platform === platform),
    [accounts, platform]
  );

  useEffect(() => {
    if (!mode) return;
    setErr("");
    setSeriesTitle("");
    setPremise("");
    setCustomFormatNote("");
    setPremiseChips([]);
    setPreviousSuggestions([]);
    if (mode === "series") {
      const acc = accounts.find((a) => a.id === accountId);
      if (acc) setPlatform(acc.platform);
      setTargetAccountId(accountId);
    } else if (mode === "project") {
      setPlatform(defaultPlatform);
      const firstMatch = accounts.find((a) => a.platform === defaultPlatform);
      setTargetAccountId(firstMatch?.id || "__new__");
    }
  }, [mode, accountId, defaultPlatform]);

  useEffect(() => {
    if (mode !== "project") return;
    if (targetAccountId === "__new__") return;
    const exists = matchingAccounts.some((a) => a.id === targetAccountId);
    if (!exists) {
      setTargetAccountId(matchingAccounts[0]?.id || "__new__");
    }
  }, [platform, mode, matchingAccounts]);

  if (!mode) return null;

  const isCreatingChannel = mode === "account" || (mode === "project" && targetAccountId === "__new__");
  const selectedFormatObj = STORY_FORMAT_OPTIONS.find((f) => f.value === storyFormat);
  const derivedGenreTone =
    storyFormat === "custom" && customFormatNote.trim()
      ? customFormatNote.trim()
      : selectedFormatObj
        ? `${selectedFormatObj.label} — ${selectedFormatObj.desc}`
        : "Engaging visual storytelling";

  const handleSuggestPremise = async () => {
    setSuggesting(true);
    setErr("");
    try {
      const res = await api.suggestPremise({
        projectName: seriesTitle.trim(),
        storyFormat: storyFormat === "custom" && customFormatNote.trim() ? customFormatNote.trim() : storyFormat,
        visualStyle,
        previousSuggestions,
      });
      const chips = Array.isArray(res?.suggestions) ? res.suggestions.slice(0, 3) : [];
      if (chips.length > 0) {
        setPremiseChips(chips);
        setPreviousSuggestions((prev) => [...prev, ...chips.map((c) => c.premise)].slice(-24));
        if (!premise.trim()) {
          setPremise(chips[0].premise);
          if (!seriesTitle.trim() && chips[0].title) setSeriesTitle(chips[0].title);
        }
      }
    } catch (e) {
      const msg = (e as Error).message || "Could not suggest premises right now.";
      setErr(msg);
    } finally {
      setSuggesting(false);
    }
  };

  const createInLocalVault = (cleanTitle: string, cleanHandle: string): { vault: VaultState; accId: string; serId: string } => {
    const base: VaultState = currentVault
      ? JSON.parse(JSON.stringify(currentVault))
      : { version: 1, vaultRevision: 1, undoDepth: 0, redoDepth: 0, accounts: [] };
    const ts = Date.now().toString(36);
    const serId = `ser_${ts}`;
    const epId = `ep_${serId}_ep1`;
    const newSeries = {
      id: serId,
      title: cleanTitle,
      premise: premise.trim() || `${cleanTitle} story arc.`,
      genreTone: derivedGenreTone,
      defaultSet: "auto" as any,
      defaultMood: "auto" as any,
      targetDurationSec: 45,
      plannedParts,
      storyFormat: storyFormat as any,
      visualStyle,
      customFormatNote: storyFormat === "custom" ? customFormatNote.trim() : undefined,
      storyStatus: "ongoing" as const,
      cast: {},
      worldStyleBible: undefined,
      loreFacts: [],
      unresolvedThreads: [],
      viewerTopComment: "",
      locationsSeen: [],
      episodes: [],
      activeDraft: {
        episodeId: epId,
        episodeNumber: 1,
        title: `${cleanTitle} · Part 1`,
        logline: premise.trim(),
        coverHeadline: cleanTitle.toUpperCase().slice(0, 24),
        endingMode: "cliffhanger" as const,
        hooks: [],
        beats: [
          {
            id: "b1",
            narration: premise.trim() || `${cleanTitle} begins here.`,
            speakerCastId: "narrator",
            voice: defaultVoice,
            camera: "wide_establish" as const,
            cameraPreset: "wide_establish" as any,
            actors: [],
            pose: "relaxed" as const,
            prop: "none" as const,
            set: "auto" as any,
            mood: "auto" as any,
            highlightWords: [],
          },
        ],
        manifest: {
          episodeId: epId,
          title: `${cleanTitle} · Part 1`,
          fps: 30,
          totalFrames: 150,
          totalDurationSec: 5,
          audioMixFile: "",
          words: [],
          captionPages: [],
          cast: {},
          shots: [],
        },
      },
    };

    if (isCreatingChannel) {
      const accId = `acc_${platform.toLowerCase()}_${ts}`;
      base.accounts.push({
        id: accId,
        handle: cleanHandle,
        platform,
        displayName: displayName.trim() || cleanHandle,
        niche: niche.trim(),
        defaultVoice,
        createdAt: new Date().toISOString(),
        series: [newSeries],
      });
      base.vaultRevision = (base.vaultRevision || 1) + 1;
      return { vault: base, accId, serId };
    }

    const useAccId = mode === "project" ? targetAccountId : accountId;
    const acc = base.accounts.find((a) => a.id === useAccId) || base.accounts[0];
    if (!acc) {
      const accId = `acc_${platform.toLowerCase()}_${ts}`;
      base.accounts.push({
        id: accId,
        handle: cleanHandle,
        platform,
        displayName: cleanHandle,
        niche: niche.trim(),
        defaultVoice,
        createdAt: new Date().toISOString(),
        series: [newSeries],
      });
      base.vaultRevision = (base.vaultRevision || 1) + 1;
      return { vault: base, accId, serId };
    }
    acc.series.push(newSeries);
    base.vaultRevision = (base.vaultRevision || 1) + 1;
    return { vault: base, accId: acc.id, serId };
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const cleanTitle = seriesTitle.trim() || "Untitled Project";
      const cleanHandle = handle.trim() && handle.trim() !== "@" ? handle.trim() : `@${platform}_Studio`;

      if (previewMode) {
        const local = createInLocalVault(cleanTitle, cleanHandle);
        onCreated(
          local.vault,
          `Created "${cleanTitle}" (saved locally in browser)`,
          local.accId,
          local.serId
        );
        onClose();
        return;
      }

      if (isCreatingChannel) {
        const v = await api.addAccount({
          handle: cleanHandle,
          platform,
          displayName: displayName.trim() || cleanHandle,
          niche: niche.trim(),
          defaultVoice,
          initialSeriesTitle: cleanTitle,
          initialSeriesPremise: premise.trim(),
          storyFormat,
          visualStyle,
          customFormatNote: storyFormat === "custom" ? customFormatNote.trim() : undefined,
        });
        const newAcc = v.accounts[v.accounts.length - 1];
        const newSer = newAcc?.series[newAcc.series.length - 1];
        onCreated(
          v,
          mode === "account" ? `Created channel ${cleanHandle}` : `Created ${platform} project "${cleanTitle}"`,
          newAcc?.id,
          newSer?.id
        );
      } else {
        const useAccId = mode === "project" ? targetAccountId : accountId;
        const v = await api.addSeries(useAccId, {
          title: cleanTitle,
          premise: premise.trim(),
          genreTone: derivedGenreTone,
          defaultSet: "auto",
          defaultMood: "auto",
          targetDurationSec: 45,
          plannedParts,
          storyFormat,
          visualStyle,
          customFormatNote: storyFormat === "custom" ? customFormatNote.trim() : undefined,
        });
        const acc = v.accounts.find((a) => a.id === useAccId);
        const newSer = acc?.series[acc.series.length - 1];
        onCreated(v, `Created project "${cleanTitle}"`, acc?.id, newSer?.id);
      }
      onClose();
    } catch (error) {
      const msg = (error as Error).message || "";
      if (msg.includes("Backend API not connected") || msg.includes("NOT_FOUND") || msg.includes("404")) {
        const cleanTitle = seriesTitle.trim() || "Untitled Project";
        const cleanHandle = handle.trim() && handle.trim() !== "@" ? handle.trim() : `@${platform}_Studio`;
        const local = createInLocalVault(cleanTitle, cleanHandle);
        onCreated(
          local.vault,
          `Created "${cleanTitle}" (saved locally in browser)`,
          local.accId,
          local.serId
        );
        onClose();
        return;
      }
      setErr(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="section-title">
            {mode === "account" ? "Create Channel" : mode === "project" ? "Create New Project" : "New Project"}
          </span>
          <button type="button" className="hw-btn sm" onClick={onClose}>Close</button>
        </div>

        <form className="modal-body" onSubmit={submit}>
          {(mode === "project" || mode === "account") && (
            <div className="grid-2">
              <div>
                <label className="hw-label">Platform Type</label>
                <div className="seg-tabs" style={{ width: "100%", display: "grid", gridTemplateColumns: "1fr 1fr" }}>
                  <button
                    type="button"
                    className={`seg-tab ${platform === "IG" ? "active" : ""}`}
                    onClick={() => setPlatform("IG")}
                  >
                    Instagram Reels
                  </button>
                  <button
                    type="button"
                    className={`seg-tab ${platform === "YT" ? "active" : ""}`}
                    onClick={() => setPlatform("YT")}
                  >
                    YouTube Shorts
                  </button>
                </div>
              </div>

              {mode === "project" ? (
                <div>
                  <div className="row" style={{ justifyContent: "space-between", marginBottom: 5 }}>
                    <label className="hw-label" style={{ marginBottom: 0 }}>
                      {platform} Channel
                    </label>
                    {matchingAccounts.length > 0 && (
                      <button
                        type="button"
                        className="claude-text-link"
                        style={{ padding: 0, fontSize: 11.5 }}
                        onClick={() =>
                          setTargetAccountId((cur) =>
                            cur === "__new__" ? matchingAccounts[0]?.id || "__new__" : "__new__"
                          )
                        }
                      >
                        {targetAccountId === "__new__" ? "Use existing" : "+ New channel"}
                      </button>
                    )}
                  </div>
                  {matchingAccounts.length > 0 && targetAccountId !== "__new__" ? (
                    <select
                      className="hw-select"
                      value={targetAccountId}
                      onChange={(e) => setTargetAccountId(e.target.value)}
                    >
                      {matchingAccounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.handle} ({acc.platform})
                        </option>
                      ))}
                      <option value="__new__">+ New {platform} Channel...</option>
                    </select>
                  ) : (
                    <input
                      className="hw-input mono"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      placeholder={`@My${platform}Channel`}
                      required
                    />
                  )}
                </div>
              ) : (
                <div>
                  <label className="hw-label">Handle</label>
                  <input
                    className="hw-input mono"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="@ChannelHandle"
                    required
                  />
                </div>
              )}
            </div>
          )}

          {mode === "project" && targetAccountId === "__new__" && (
            <div className="grid-2">
              <div>
                <label className="hw-label">Channel Display Name</label>
                <input
                  className="hw-input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Optional display name"
                />
              </div>
              <div>
                <label className="hw-label">Default Voice</label>
                <select className="hw-select" value={defaultVoice} onChange={(e) => setDefaultVoice(e.target.value)}>
                  <option value="andrew">Andrew</option>
                  <option value="christopher">Christopher</option>
                  <option value="ava">Ava</option>
                  <option value="brian">Brian</option>
                </select>
              </div>
            </div>
          )}

          {mode === "account" && (
            <div className="grid-2">
              <div>
                <label className="hw-label">Display Name</label>
                <input className="hw-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              </div>
              <div>
                <label className="hw-label">Default Voice</label>
                <select className="hw-select" value={defaultVoice} onChange={(e) => setDefaultVoice(e.target.value)}>
                  <option value="andrew">Andrew</option>
                  <option value="christopher">Christopher</option>
                  <option value="ava">Ava</option>
                  <option value="brian">Brian</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="hw-label">Project Name</label>
            <input
              className="hw-input"
              value={seriesTitle}
              onChange={(e) => setSeriesTitle(e.target.value)}
              placeholder="e.g. Project Hail Mary, Summertime Sadness, Bhagavad Gita..."
              required
            />
          </div>

          <div>
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 5 }}>
              <label className="hw-label" style={{ marginBottom: 0 }}>Story / Premise</label>
              <button
                type="button"
                className="claude-text-link"
                style={{ padding: 0, fontSize: 11.5, display: "inline-flex", alignItems: "center", gap: 4 }}
                disabled={suggesting}
                onClick={() => void handleSuggestPremise()}
              >
                {suggesting ? <Loader2 size={12} className="spin" /> : <Sparkles size={12} />}
                {suggesting ? "Thinking..." : "Suggest Premise"}
              </button>
            </div>
            <textarea
              className="hw-textarea"
              rows={2}
              style={{ minHeight: 48 }}
              value={premise}
              onChange={(e) => setPremise(e.target.value)}
              placeholder="Describe the story, book, song, or concept—or click Suggest Premise..."
            />
            {premiseChips.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 5, marginTop: 6 }}>
                {premiseChips.map((chip, ci) => (
                  <button
                    type="button"
                    key={`${ci}_${chip.title}`}
                    className={`hw-btn sm format-choice-btn ${premise === chip.premise ? "primary" : ""}`}
                    style={{ textAlign: "left", padding: "6px 9px" }}
                    onClick={() => {
                      setPremise(chip.premise);
                      if (!seriesTitle.trim() && chip.title) setSeriesTitle(chip.title);
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: 11.5 }}>{chip.title}</span>
                    <span style={{ fontSize: 11, opacity: 0.85, lineHeight: 1.32 }}>{chip.premise}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="hw-label">Video Format</label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6 }}>
              {STORY_FORMAT_OPTIONS.map((fmt) => (
                <button
                  type="button"
                  key={fmt.value}
                  className={`hw-btn sm format-choice-btn ${storyFormat === fmt.value ? "primary" : ""}`}
                  style={{ padding: "6px 8px" }}
                  onClick={() => setStoryFormat(fmt.value)}
                >
                  <span style={{ fontWeight: 600, fontSize: 11.5 }}>{fmt.label}</span>
                  <span style={{ fontSize: 10.2, opacity: 0.78, lineHeight: 1.28 }}>{fmt.desc}</span>
                </button>
              ))}
            </div>
            {storyFormat === "custom" && (
              <input
                className="hw-input"
                style={{ marginTop: 7, fontSize: 12 }}
                value={customFormatNote}
                onChange={(e) => setCustomFormatNote(e.target.value)}
                placeholder="Describe your custom format (e.g. Philosophical dialogue, anime roast, sci-fi lore breakdown)..."
              />
            )}
          </div>

          <div className="grid-2">
            <div>
              <label className="hw-label">Number of Videos</label>
              <div className="row" style={{ gap: 5, flexWrap: "wrap" }}>
                {[1, 2, 3, 5, 7, 10].map((num) => (
                  <button
                    type="button"
                    key={num}
                    className={`hw-btn sm ${plannedParts === num ? "primary" : ""}`}
                    style={{ minWidth: 32, padding: "4px 8px" }}
                    onClick={() => setPlannedParts(num)}
                  >
                    {num}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={50}
                  className="hw-input mono"
                  style={{ width: 58, padding: "4px 7px", fontSize: 12 }}
                  value={plannedParts ?? ""}
                  placeholder="∞"
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    if (!raw) {
                      setPlannedParts(null);
                      return;
                    }
                    const n = Math.max(1, Math.min(50, Number(raw) || 1));
                    setPlannedParts(n);
                  }}
                  title="Custom number of videos"
                />
              </div>
            </div>

            <div>
              <label className="hw-label">Visual Aesthetic Style</label>
              <select
                className="hw-select"
                value={visualStyle}
                onChange={(e) => setVisualStyle(e.target.value as VisualStylePreset)}
              >
                {VISUAL_STYLE_OPTIONS.map((vs) => (
                  <option key={vs.value} value={vs.value}>
                    {vs.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {err && <div style={{ color: "var(--status-bad)", fontSize: 12 }}>{err}</div>}
          <div className="row" style={{ justifyContent: "flex-end" }}>
            <button type="button" className="hw-btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? "Creating..." : mode === "account" ? "Create Channel" : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
