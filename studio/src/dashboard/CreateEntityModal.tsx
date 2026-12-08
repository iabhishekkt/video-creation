import React, { useEffect, useMemo, useState } from "react";
import { STORY_FORMAT_OPTIONS } from "../fern/types";
import { api } from "./api";
import { VaultAccount, VaultState } from "./types";

type Props = {
  mode: "account" | "series" | "project" | null;
  accountId: string;
  accounts?: VaultAccount[];
  defaultPlatform?: "IG" | "YT";
  onClose: () => void;
  onCreated: (v: VaultState, msg: string, openAccountId?: string, openSeriesId?: string) => void;
};

export const CreateEntityModal: React.FC<Props> = ({
  mode,
  accountId,
  accounts = [],
  defaultPlatform = "IG",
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
  const [plannedParts, setPlannedParts] = useState<number | null>(null);
  const [storyFormat, setStoryFormat] = useState<string>("mystery_case");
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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const cleanTitle = seriesTitle.trim() || "Untitled Project";
      if (isCreatingChannel) {
        const cleanHandle = handle.trim() && handle.trim() !== "@" ? handle.trim() : `@${platform}_Studio`;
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
      setErr((error as Error).message);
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
            <label className="hw-label">Story / Premise</label>
            <textarea
              className="hw-textarea"
              rows={2}
              style={{ minHeight: 46 }}
              value={premise}
              onChange={(e) => setPremise(e.target.value)}
              placeholder="Core story mystery or series concept..."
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
                  <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
                    {([
                      { val: null, label: "Ongoing" },
                      { val: 3, label: "3 Videos" },
                      { val: 5, label: "5 Videos" },
                    ] as const).map((opt) => (
                      <button
                        type="button"
                        key={String(opt.val)}
                        className={`hw-btn sm ${plannedParts === opt.val ? "primary" : ""}`}
                        onClick={() => setPlannedParts(opt.val)}
                      >
                        {opt.label}
                      </button>
                    ))}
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
