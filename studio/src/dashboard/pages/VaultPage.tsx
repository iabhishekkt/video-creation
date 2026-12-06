import React, { useRef, useState } from "react";
import { api } from "../api";
import { BackgroundTaskItem, BackupEntry, VaultSeries, VaultState } from "../types";

export type VaultPageProps = {
  accountId: string;
  series: VaultSeries;
  onUpdateMemory: (updates: Record<string, unknown>, message: string) => Promise<void>;
  onVaultReplaced: (vault: VaultState, message: string) => void;
  onTaskStarted: (job: BackgroundTaskItem) => void;
};

export const VaultPage: React.FC<VaultPageProps> = ({
  accountId,
  series,
  onUpdateMemory,
  onVaultReplaced,
  onTaskStarted,
}) => {
  const [premise, setPremise] = useState(series.premise);
  const [genreTone, setGenreTone] = useState(series.genreTone);
  const [newFact, setNewFact] = useState("");
  const [newThread, setNewThread] = useState("");
  const [pronTerm, setPronTerm] = useState("");
  const [pronPhonetic, setPronPhonetic] = useState("");

  const [backups, setBackups] = useState<BackupEntry[]>([]);
  const [backupsLoaded, setBackupsLoaded] = useState(false);

  const [videoPath, setVideoPath] = useState("");
  const [scriptText, setScriptText] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const mp4FileRef = useRef<HTMLInputElement>(null);
  const jsonImportRef = useRef<HTMLInputElement>(null);

  const loadBackups = async () => {
    const r = await api.listBackups();
    setBackups(r.backups || []);
    setBackupsLoaded(true);
  };

  React.useEffect(() => {
    setPremise(series.premise);
    setGenreTone(series.genreTone);
  }, [series.id]);

  React.useEffect(() => {
    loadBackups().catch(() => {});
  }, []);

  const addPronunciation = async () => {
    const k = pronTerm.trim();
    const v = pronPhonetic.trim();
    if (!k || !v) return;
    const next = { ...(series.pronunciationMap || {}), [k]: v };
    await onUpdateMemory({ pronunciationMap: next }, `Added TTS phonetic rule: ${k} -> ${v}`);
    setPronTerm("");
    setPronPhonetic("");
  };

  const removePronunciation = async (k: string) => {
    const next = { ...(series.pronunciationMap || {}) };
    delete next[k];
    await onUpdateMemory({ pronunciationMap: next }, `Removed phonetic rule "${k}"`);
  };

  const handleUploadMp4 = async (f: File) => {
    const job = await api.startRecoverUploadTask(accountId, series.id, f);
    onTaskStarted(job);
  };

  const handleLocalRecover = async () => {
    if (!videoPath.trim() && !scriptText.trim()) return;
    const job = await api.startRecoverLocalTask(accountId, series.id, {
      videoPath: videoPath.trim(),
      scriptText: scriptText.trim(),
      autoMerge: true,
    });
    onTaskStarted(job);
  };

  const handleImportJson = async (f: File) => {
    const txt = await f.text();
    const parsed = JSON.parse(txt);
    const v = await api.importVault(parsed, "replace");
    onVaultReplaced(v, `Imported vault from ${f.name}`);
  };

  const pronEntries = Object.entries(series.pronunciationMap || {});

  return (
    <div className="split-page">
      {/* LEFT PANE: CANON LORE MATRIX + PRONUNCIATION DICTIONARY */}
      <div className="dir-pane">
        <div className="section-head">
          <span className="section-title">Canon Lore &amp; Speech Dictionary</span>
          <button
            className="hw-btn sm signal"
            onClick={() => onUpdateMemory({ premise, genreTone }, "Updated Series premise & tone")}
          >
            Save Premise
          </button>
        </div>

        <div className="scroll-pane" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="grid-2">
            <div>
              <label className="hw-label">Series Premise</label>
              <textarea
                className="hw-textarea"
                style={{ minHeight: 58 }}
                value={premise}
                onChange={(e) => setPremise(e.target.value)}
              />
            </div>
            <div>
              <label className="hw-label">Genre &amp; Visual Tone</label>
              <textarea
                className="hw-textarea"
                style={{ minHeight: 58 }}
                value={genreTone}
                onChange={(e) => setGenreTone(e.target.value)}
              />
            </div>
          </div>

          {/* Series Pronunciation Dictionary */}
          <div style={{ border: "1px solid var(--line)", background: "var(--bg-well)", padding: 12, borderRadius: 3 }}>
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
              <span className="hw-label" style={{ marginBottom: 0 }}>
                Pronunciation Dictionary (TTS Only · Keeps Captions Accurate)
              </span>
              <span className="mono" style={{ fontSize: 10, color: "var(--ink-dim)" }}>
                {pronEntries.length} rules
              </span>
            </div>
            <div className="row" style={{ gap: 6, marginBottom: 8 }}>
              <input
                className="hw-input"
                placeholder="Written word (e.g. Kira)"
                value={pronTerm}
                onChange={(e) => setPronTerm(e.target.value)}
              />
              <input
                className="hw-input"
                placeholder="Spoken phonetic (e.g. Kee-rah)"
                value={pronPhonetic}
                onChange={(e) => setPronPhonetic(e.target.value)}
              />
              <button className="hw-btn sm signal" onClick={addPronunciation}>
                + Add
              </button>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {pronEntries.map(([k, v]) => (
                <span
                  key={k}
                  className="ch-tab"
                  style={{ padding: "3px 8px", fontSize: 11 }}
                >
                  <strong>{k}</strong> → <span style={{ color: "var(--mint)" }}>{v}</span>
                  <button
                    style={{ border: "none", background: "transparent", color: "var(--danger)", cursor: "pointer", padding: "0 2px" }}
                    onClick={() => removePronunciation(k)}
                    title="Delete rule"
                  >
                    ×
                  </button>
                </span>
              ))}
              {pronEntries.length === 0 && (
                <span className="mono" style={{ fontSize: 10.5, color: "var(--ink-mute)" }}>
                  Add custom pronunciation fixes for names, acronyms, or codes without altering screen captions.
                </span>
              )}
            </div>
          </div>

          {/* Canon Lore Facts */}
          <div>
            <div className="hw-label">Immutable Canon Facts ({series.loreFacts.length})</div>
            <div className="row" style={{ marginBottom: 8 }}>
              <input
                className="hw-input"
                value={newFact}
                onChange={(e) => setNewFact(e.target.value)}
                placeholder="Add established story fact..."
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newFact.trim()) {
                    onUpdateMemory({ loreFacts: [...series.loreFacts, newFact.trim()] }, "Added canon fact");
                    setNewFact("");
                  }
                }}
              />
              <button
                className="hw-btn sm"
                onClick={() => {
                  if (!newFact.trim()) return;
                  onUpdateMemory({ loreFacts: [...series.loreFacts, newFact.trim()] }, "Added canon fact");
                  setNewFact("");
                }}
              >
                + Fact
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {series.loreFacts.map((lf, i) => (
                <div
                  key={i}
                  className="row"
                  style={{
                    justifyContent: "space-between",
                    border: "1px solid var(--line)",
                    background: "var(--bg-well)",
                    padding: "6px 10px",
                    fontSize: 12,
                  }}
                >
                  <span>{lf}</span>
                  <button
                    className="hw-btn sm danger"
                    onClick={() =>
                      onUpdateMemory(
                        { loreFacts: series.loreFacts.filter((_, j) => j !== i) },
                        "Removed lore fact"
                      )
                    }
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Open Cliffhangers */}
          <div>
            <div className="hw-label">Unresolved Threads ({series.unresolvedThreads.length})</div>
            <div className="row" style={{ marginBottom: 8 }}>
              <input
                className="hw-input"
                value={newThread}
                onChange={(e) => setNewThread(e.target.value)}
                placeholder="Add open mystery thread..."
              />
              <button
                className="hw-btn sm"
                onClick={() => {
                  if (!newThread.trim()) return;
                  onUpdateMemory(
                    { unresolvedThreads: [...series.unresolvedThreads, newThread.trim()] },
                    "Added cliffhanger thread"
                  );
                  setNewThread("");
                }}
              >
                + Thread
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {series.unresolvedThreads.map((th, i) => (
                <div
                  key={i}
                  className="row"
                  style={{
                    justifyContent: "space-between",
                    border: "1px solid var(--line)",
                    background: "var(--bg-well)",
                    padding: "6px 10px",
                    fontSize: 12,
                  }}
                >
                  <span style={{ color: "var(--status-warn-text)", fontWeight: 500 }}>{th}</span>
                  <button
                    className="hw-btn sm"
                    onClick={() =>
                      onUpdateMemory(
                        { unresolvedThreads: series.unresolvedThreads.filter((_, j) => j !== i) },
                        "Marked thread resolved"
                      )
                    }
                  >
                    Resolve
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANE: VIDEO-TO-MEMORY RECOVERY + VAULT TIME MACHINE */}
      <div className="dir-pane">
        <div className="section-head">
          <span className="section-title">02 // Video-to-Memory Recovery &amp; Backups</span>
          <div className="row" style={{ gap: 6 }}>
            <a className="hw-btn sm" href="/api/vault/export" download="fern_studio_vault_backup.json">
              Export JSON
            </a>
            <button className="hw-btn sm" onClick={() => jsonImportRef.current?.click()}>
              Import JSON
            </button>
            <input
              ref={jsonImportRef}
              type="file"
              accept=".json"
              style={{ display: "none" }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportJson(f);
              }}
            />
          </div>
        </div>

        <div className="scroll-pane" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 16 }}>
          {/* MP4 Recovery */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const f = e.dataTransfer.files?.[0];
              if (f) handleUploadMp4(f);
            }}
            onClick={() => mp4FileRef.current?.click()}
            style={{
              border: `2px dashed ${dragOver ? "var(--signal)" : "var(--line-strong)"}`,
              background: dragOver ? "rgba(255,77,0,0.08)" : "var(--bg-well)",
              padding: 18,
              borderRadius: 4,
              textAlign: "center",
              cursor: "pointer",
            }}
          >
            <div className="mono" style={{ fontSize: 12, fontWeight: 700, color: "var(--signal)" }}>
              DROP EXPORTED .MP4 HERE TO REBUILD MEMORY
            </div>
            <div style={{ fontSize: 12, color: "var(--ink-dim)", marginTop: 4 }}>
              Runs Groq Whisper v3 Turbo + ffmpeg + Gemini Vision to restore cast, lore facts &amp; cliffhangers.
            </div>
            <input
              ref={mp4FileRef}
              type="file"
              accept="video/mp4,.mp4"
              style={{ display: "none" }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUploadMp4(f);
              }}
            />
          </div>

          <div style={{ border: "1px solid var(--line)", background: "var(--bg-well)", padding: 12, borderRadius: 3 }}>
            <div className="hw-label">Or Recover From Local MP4 Path / Raw Transcript</div>
            <input
              className="hw-input"
              style={{ marginBottom: 8 }}
              placeholder="Local file path (e.g. e:\Reels\fern_studio\exports\episode.mp4)"
              value={videoPath}
              onChange={(e) => setVideoPath(e.target.value)}
            />
            <textarea
              className="hw-textarea"
              style={{ minHeight: 54, marginBottom: 8 }}
              placeholder="Or paste raw episode transcript text..."
              value={scriptText}
              onChange={(e) => setScriptText(e.target.value)}
            />
            <button className="hw-btn sm signal" onClick={handleLocalRecover}>
              Analyze &amp; Merge Into Series Bible
            </button>
          </div>

          {/* Rolling Time Machine Snapshots */}
          <div>
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
              <span className="hw-label" style={{ marginBottom: 0 }}>
                Rolling Snapshots (Max 30)
              </span>
              <button
                className="hw-btn sm"
                onClick={async () => {
                  const r = await api.createBackup("manual_vault_room");
                  setBackups(r.backups || []);
                }}
              >
                + Take Snapshot Now
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {backupsLoaded &&
                backups.map((b) => (
                  <div
                    key={b.filename}
                    className="row"
                    style={{
                      justifyContent: "space-between",
                      border: "1px solid var(--line)",
                      background: "var(--bg-graphite)",
                      padding: "7px 10px",
                      fontSize: 11.5,
                    }}
                  >
                    <div>
                      <div className="mono" style={{ fontSize: 11 }}>{b.filename}</div>
                      <div className="mono" style={{ fontSize: 10, color: "var(--ink-mute)" }}>
                        {(b.sizeBytes / 1024).toFixed(1)} KB · {b.modifiedAt.slice(0, 19).replace("T", " ")}
                      </div>
                    </div>
                    <button
                      className="hw-btn sm"
                      onClick={async () => {
                        const r = await api.restoreBackup(b.filename);
                        onVaultReplaced(r.vault, `Restored snapshot ${b.filename}`);
                      }}
                    >
                      Restore
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
