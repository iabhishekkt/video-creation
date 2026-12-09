import React, { useEffect, useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import { STORY_FORMAT_OPTIONS } from "../fern/types";
import { api } from "./api";
import { VaultAccount, VaultState } from "./types";

const PREMISE_SUGGESTIONS: Record<string, Array<{ title: string; premise: string }>> = {
  mystery_case: [
    {
      title: "Floor 13 Telemetry",
      premise: "An elevator logs a 19-second stop on a decommissioned floor at 2:14 AM—and the security badge used belongs to an engineer who resigned two years ago.",
    },
    {
      title: "The Redacted Receipt",
      premise: "A late-night auditor finds a $0.01 wire transfer repeated 400 times to an offline server rack inside a sealed subway vault.",
    },
    {
      title: "Camera 07 Blindspot",
      premise: "Every Tuesday at 03:00, Platform B2's cameras freeze for 14 seconds—until one night a reflection in the glass shows someone standing behind the operator.",
    },
  ],
  pov_thriller: [
    {
      title: "You Woke Up Early",
      premise: "You wake up inside a locked cryo-pod 40 minutes before arrival—and the ship's intercom announces your own voice requesting manual airlock release.",
    },
    {
      title: "The Second Keycard",
      premise: "You swipe into your apartment at midnight, only to get a phone alert that your keycard just unlocked the rooftop door three floors above you.",
    },
    {
      title: "Don't Answer at 3 AM",
      premise: "Your phone rings from your own contact card with a 6-second voice memo recorded inside the room you're currently sitting in.",
    },
  ],
  comment_challenge: [
    {
      title: "The Locked Safe",
      premise: "Viewer comments decide which of the three evidence lockers the detective opens first before the 24-hour warrant expires.",
    },
    {
      title: "Alibi Check",
      premise: "Three suspects gave identical 2:15 AM alibis—one timestamp doesn't match the rain radar, and viewers vote on who to confront next.",
    },
    {
      title: "Signal 99",
      premise: "An encrypted dispatch lands in our inbox every night; top comment chooses which coordinate we investigate in the next part.",
    },
  ],
  tactical_scenario: [
    {
      title: "90 Seconds to Blackout",
      premise: "A city grid operator has 90 seconds and two circuit breakers to isolate a rogue substation before cascading failure hits the hospital sector.",
    },
    {
      title: "The $100M Courier Rule",
      premise: "A midnight courier accepts an armored briefcase with one strict rule: keep the GPS beacon green, or the lock permanently seals in 60 seconds.",
    },
    {
      title: "Protocol Zero",
      premise: "Submarine sonar detects an unlisted hull 300 meters below; the crew has one ping left to identify friend or decoy before diving.",
    },
  ],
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
  const [niche, setNiche] = useState("2D Noir & Editorial Mystery");
  const [defaultVoice, setDefaultVoice] = useState("andrew");
  const [seriesTitle, setSeriesTitle] = useState("");
  const [premise, setPremise] = useState("");
  const [defaultSet, setDefaultSet] = useState("subway_corridor");
  const [defaultMood, setDefaultMood] = useState("cold_cyan");
  const [plannedParts, setPlannedParts] = useState<number | null>(3);
  const [storyFormat, setStoryFormat] = useState<string>("mystery_case");
  const [suggestIdx, setSuggestIdx] = useState(0);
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
      premise: premise.trim() || "Serialized mystery story.",
      genreTone: "Tense investigative 2D noir documentary",
      defaultSet: defaultSet as any,
      defaultMood: defaultMood as any,
      targetDurationSec: 35,
      plannedParts,
      storyFormat: storyFormat as any,
      storyStatus: "ongoing" as const,
      cast: {},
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
            set: defaultSet as any,
            mood: defaultMood as any,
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
          genreTone: "Tense investigative 2D noir documentary",
          defaultSet,
          defaultMood,
          targetDurationSec: 35,
          plannedParts,
          storyFormat,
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
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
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
              placeholder="e.g. Floor 13 Telemetry"
              required
            />
          </div>

          <div>
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 5 }}>
              <label className="hw-label" style={{ marginBottom: 0 }}>Story / Premise</label>
              <button
                type="button"
                className="claude-text-link"
                style={{ padding: 0, fontSize: 11.5 }}
                onClick={() => {
                  const pool = PREMISE_SUGGESTIONS[storyFormat] || PREMISE_SUGGESTIONS.mystery_case;
                  const pick = pool[suggestIdx % pool.length];
                  setSuggestIdx((i) => i + 1);
                  setPremise(pick.premise);
                  if (!seriesTitle.trim()) setSeriesTitle(pick.title);
                }}
              >
                <Sparkles size={12} /> Suggest Premise
              </button>
            </div>
            <textarea
              className="hw-textarea"
              rows={2}
              style={{ minHeight: 46 }}
              value={premise}
              onChange={(e) => setPremise(e.target.value)}
              placeholder="Core story mystery or click Suggest Premise..."
            />
          </div>

          {!isCreatingChannel && (
            <>
              <div>
                <label className="hw-label">Video Format</label>
                <div className="grid-2" style={{ gap: 8 }}>
                  {STORY_FORMAT_OPTIONS.map((fmt) => (
                    <button
                      type="button"
                      key={fmt.value}
                      className={`hw-btn sm format-choice-btn ${storyFormat === fmt.value ? "primary" : ""}`}
                      onClick={() => setStoryFormat(fmt.value)}
                    >
                      <span style={{ fontWeight: 600, fontSize: 12 }}>{fmt.label}</span>
                      <span style={{ fontSize: 11, opacity: 0.78, lineHeight: 1.3 }}>{fmt.desc}</span>
                    </button>
                  ))}
                </div>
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

                <div className="grid-2" style={{ gap: 8 }}>
                  <div>
                    <label className="hw-label">Primary Set</label>
                    <select className="hw-select" value={defaultSet} onChange={(e) => setDefaultSet(e.target.value)}>
                      <option value="subway_corridor">Subway Corridor</option>
                      <option value="office_control">Office Control</option>
                      <option value="alley_street">Alley Street</option>
                      <option value="isometric_cutaway">Isometric Cutaway</option>
                      <option value="interrogation_dossier">Interrogation Table</option>
                      <option value="city_block_map">City Block Map</option>
                      <option value="apartment_night">Apartment Night</option>
                      <option value="car_interior_rain">Car Interior Rain</option>
                      <option value="evidence_room">Evidence Room</option>
                      <option value="rooftop_night">Rooftop Overlook</option>
                      <option value="parking_garage">Parking Garage</option>
                    </select>
                  </div>
                  <div>
                    <label className="hw-label">Color Grade</label>
                    <select className="hw-select" value={defaultMood} onChange={(e) => setDefaultMood(e.target.value)}>
                      <option value="cold_cyan">Cold Cyan</option>
                      <option value="amber_street">Amber Street</option>
                      <option value="crimson_alert">Crimson Alert</option>
                      <option value="noir_void">Noir Void</option>
                    </select>
                  </div>
                </div>
              </div>
            </>
          )}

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
