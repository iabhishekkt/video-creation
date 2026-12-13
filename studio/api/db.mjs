import crypto from "node:crypto";

let _sql = null;
let _schemaReady = false;

export function getDatabaseUrl() {
  return String(process.env.DATABASE_URL || process.env.NEON_DATABASE_URL || "").trim();
}

export function hasDatabase() {
  return Boolean(getDatabaseUrl());
}

async function getSql() {
  if (_sql) return _sql;
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) throw new Error("DATABASE_URL not configured");
  const { neon } = await import("@neondatabase/serverless");
  _sql = neon(dbUrl);
  return _sql;
}

export async function ensureSchema() {
  if (_schemaReady || !hasDatabase()) return;
  const sql = await getSql();
  const ddl = [
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'collaborator',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      platform TEXT NOT NULL,
      handle TEXT NOT NULL,
      display_name TEXT NOT NULL DEFAULT '',
      niche TEXT NOT NULL DEFAULT '',
      default_voice TEXT NOT NULL DEFAULT 'andrew',
      style_dna_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS series (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      premise TEXT NOT NULL DEFAULT '',
      genre_tone TEXT NOT NULL DEFAULT '',
      archetype TEXT NOT NULL DEFAULT 'mystery_case',
      story_status TEXT NOT NULL DEFAULT 'ongoing',
      project_status TEXT NOT NULL DEFAULT 'in_progress',
      planned_parts INT,
      target_duration_sec INT NOT NULL DEFAULT 35,
      default_set TEXT NOT NULL DEFAULT 'subway_corridor',
      default_mood TEXT NOT NULL DEFAULT 'cold_cyan',
      memory_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      cast_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      style_anchor_url TEXT NOT NULL DEFAULT '',
      active_episode_id TEXT NOT NULL DEFAULT '',
      version INT NOT NULL DEFAULT 1,
      updated_by TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS episodes (
      id TEXT PRIMARY KEY,
      series_id TEXT NOT NULL REFERENCES series(id) ON DELETE CASCADE,
      part_number INT NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      ending_mode TEXT NOT NULL DEFAULT 'cliffhanger',
      draft_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      manifest_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      audio_url TEXT NOT NULL DEFAULT '',
      waveform_peaks_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      mp4_url TEXT NOT NULL DEFAULT '',
      version INT NOT NULL DEFAULT 1,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS series_history (
      id SERIAL PRIMARY KEY,
      series_id TEXT NOT NULL REFERENCES series(id) ON DELETE CASCADE,
      stack_type TEXT NOT NULL,
      snapshot_json JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS render_jobs (
      id TEXT PRIMARY KEY,
      episode_id TEXT NOT NULL,
      series_id TEXT NOT NULL DEFAULT '',
      account_id TEXT NOT NULL DEFAULT '',
      job_type TEXT NOT NULL DEFAULT 'full_mp4',
      status TEXT NOT NULL DEFAULT 'queued',
      progress INT NOT NULL DEFAULT 0,
      progress_text TEXT NOT NULL DEFAULT 'Queued',
      error_code TEXT NOT NULL DEFAULT '',
      output_url TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
  ];
  for (const stmt of ddl) {
    await sql.query(stmt);
  }
  _schemaReady = true;
}

function scrubDataUris(obj) {
  return JSON.parse(
    JSON.stringify(obj, (_k, v) => (typeof v === "string" && v.startsWith("data:") && v.length > 8192 ? "" : v))
  );
}

export async function dbPersistFullVault(vault) {
  await ensureSchema();
  const sql = await getSql();
  const cleanVault = scrubDataUris(vault);

  const accIds = [];
  for (const acc of cleanVault.accounts || []) {
    accIds.push(acc.id);
    await sql.query(
      `INSERT INTO accounts (id, platform, handle, display_name, niche, default_voice, style_dna_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
       ON CONFLICT (id) DO UPDATE SET
         platform = EXCLUDED.platform,
         handle = EXCLUDED.handle,
         display_name = EXCLUDED.display_name,
         niche = EXCLUDED.niche,
         default_voice = EXCLUDED.default_voice,
         style_dna_json = EXCLUDED.style_dna_json`,
      [
        acc.id,
        acc.platform === "YT" ? "YT" : "IG",
        acc.handle || "@Studio",
        acc.displayName || acc.handle || "",
        acc.niche || "",
        acc.defaultVoice || "andrew",
        JSON.stringify(acc.styleDna || {}),
      ]
    );

    const serIds = [];
    for (const ser of acc.series || []) {
      serIds.push(ser.id);
      const mem = {
        loreFacts: ser.loreFacts || [],
        unresolvedThreads: ser.unresolvedThreads || [],
        viewerTopComment: ser.viewerTopComment || "",
        locationsSeen: ser.locationsSeen || [],
        locationStates: ser.locationStates || {},
        pronunciationMap: ser.pronunciationMap || {},
        styleProfile: ser.styleProfile || {},
        hudWidgets: ser.hudWidgets || [],
      };
      const ad = ser.activeDraft || {};
      await sql.query(
        `INSERT INTO series (
          id, account_id, title, premise, genre_tone, archetype, story_status, project_status,
          planned_parts, target_duration_sec, default_set, default_mood, memory_json, cast_json,
          style_anchor_url, active_episode_id, version, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14::jsonb,$15,$16,$17,NOW())
        ON CONFLICT (id) DO UPDATE SET
          account_id = EXCLUDED.account_id,
          title = EXCLUDED.title,
          premise = EXCLUDED.premise,
          genre_tone = EXCLUDED.genre_tone,
          archetype = EXCLUDED.archetype,
          story_status = EXCLUDED.story_status,
          project_status = EXCLUDED.project_status,
          planned_parts = EXCLUDED.planned_parts,
          target_duration_sec = EXCLUDED.target_duration_sec,
          default_set = EXCLUDED.default_set,
          default_mood = EXCLUDED.default_mood,
          memory_json = EXCLUDED.memory_json,
          cast_json = EXCLUDED.cast_json,
          style_anchor_url = EXCLUDED.style_anchor_url,
          active_episode_id = EXCLUDED.active_episode_id,
          version = EXCLUDED.version,
          updated_at = NOW()`,
        [
          ser.id,
          acc.id,
          ser.title || "Untitled",
          ser.premise || "",
          ser.genreTone || "",
          ser.storyFormat || "mystery_case",
          ser.storyStatus || "ongoing",
          ser.projectStatus || "in_progress",
          ser.plannedParts ?? null,
          Number(ser.targetDurationSec || 35),
          ser.defaultSet || "subway_corridor",
          ser.defaultMood || "cold_cyan",
          JSON.stringify(mem),
          JSON.stringify(ser.cast || {}),
          ser.styleAnchorUrl || "",
          ad.episodeId || "",
          Number(cleanVault.vaultRevision || 1),
        ]
      );

      // Persist archived episodes + activeDraft
      const epMap = new Map();
      for (const ep of ser.episodes || []) epMap.set(ep.id, { ...ep, isActive: ad.episodeId === ep.id });
      if (ad.episodeId) {
        const existing = epMap.get(ad.episodeId) || {};
        epMap.set(ad.episodeId, {
          ...existing,
          id: ad.episodeId,
          episodeNumber: ad.episodeNumber || existing.episodeNumber || 1,
          title: ad.title || existing.title || ser.title,
          status: existing.status || (ad.lastExportMp4 ? "rendered" : "draft"),
          endingMode: ad.endingMode || existing.endingMode || "cliffhanger",
          summary: ad.logline || existing.summary || "",
          beats: ad.beats || [],
          manifest: ad.manifest || {},
          draftSnapshot: ad,
        });
      }

      for (const ep of epMap.values()) {
        const man = ep.manifest || {};
        await sql.query(
          `INSERT INTO episodes (
            id, series_id, part_number, title, status, ending_mode, draft_json, manifest_json,
            audio_url, waveform_peaks_json, mp4_url, version, updated_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10::jsonb,$11,$12,NOW())
          ON CONFLICT (id) DO UPDATE SET
            part_number = EXCLUDED.part_number,
            title = EXCLUDED.title,
            status = EXCLUDED.status,
            ending_mode = EXCLUDED.ending_mode,
            draft_json = EXCLUDED.draft_json,
            manifest_json = EXCLUDED.manifest_json,
            audio_url = EXCLUDED.audio_url,
            waveform_peaks_json = EXCLUDED.waveform_peaks_json,
            mp4_url = EXCLUDED.mp4_url,
            version = EXCLUDED.version,
            updated_at = NOW()`,
          [
            ep.id,
            ser.id,
            Number(ep.episodeNumber || 1),
            ep.title || `${ser.title} · Part 1`,
            ep.status || "draft",
            ep.endingMode || "cliffhanger",
            JSON.stringify(ep.draftSnapshot || { episodeId: ep.id, episodeNumber: ep.episodeNumber || 1, title: ep.title, beats: ep.beats || [], logline: ep.summary || "" }),
            JSON.stringify(man),
            String(man.audioMixFile || ep.audioMixFile || ""),
            JSON.stringify(man.waveformPeaks || []),
            String(ep.lastExportMp4 || ""),
            Number(ep.draftSnapshot?.version || 1),
          ]
        );
      }
    }
  }
}

export async function dbLoadVault(seriesId = "", seedFn = null) {
  await ensureSchema();
  const sql = await getSql();
  let accRows = await sql.query(`SELECT * FROM accounts ORDER BY created_at ASC`);
  if (accRows.length === 0 && seedFn) {
    const seed = seedFn();
    await dbPersistFullVault(seed);
    accRows = await sql.query(`SELECT * FROM accounts ORDER BY created_at ASC`);
  }
  const serRows = await sql.query(`SELECT * FROM series ORDER BY updated_at ASC`);
  const epRows = await sql.query(`SELECT * FROM episodes ORDER BY part_number ASC, updated_at ASC`);

  const epsBySer = new Map();
  for (const e of epRows) {
    const list = epsBySer.get(e.series_id) || [];
    list.push(e);
    epsBySer.set(e.series_id, list);
  }

  let maxRev = 1;
  const accounts = accRows.map((a) => {
    const mySeries = serRows
      .filter((s) => s.account_id === a.id)
      .map((s) => {
        maxRev = Math.max(maxRev, Number(s.version || 1));
        const mem = s.memory_json || {};
        const eps = epsBySer.get(s.id) || [];
        let activeDraft = null;
        const archivedEpisodes = [];

        for (const row of eps) {
          const dJson = row.draft_json || {};
          const man = { ...(row.manifest_json || {}) };
          if (row.audio_url) man.audioMixFile = row.audio_url;
          if (Array.isArray(row.waveform_peaks_json) && row.waveform_peaks_json.length > 0) {
            man.waveformPeaks = row.waveform_peaks_json;
          }
          if (row.id === s.active_episode_id) {
            activeDraft = {
              ...dJson,
              episodeId: row.id,
              episodeNumber: row.part_number,
              title: row.title,
              endingMode: row.ending_mode || "cliffhanger",
              version: row.version || 1,
              lastExportMp4: row.mp4_url || dJson.lastExportMp4 || "",
              manifest: man,
            };
          } else {
            archivedEpisodes.push({
              id: row.id,
              episodeNumber: row.part_number,
              title: row.title,
              status: row.status,
              endingMode: row.ending_mode,
              summary: dJson.logline || "",
              beats: dJson.beats || [],
              audioMixFile: row.audio_url || "",
              lastExportMp4: row.mp4_url || "",
              manifest: man,
              createdAt: row.updated_at,
            });
          }
        }
        if (!activeDraft && eps.length > 0) {
          const last = eps[eps.length - 1];
          activeDraft = {
            ...(last.draft_json || {}),
            episodeId: last.id,
            episodeNumber: last.part_number,
            title: last.title,
            version: last.version || 1,
            manifest: last.manifest_json || {},
          };
        }

        return {
          id: s.id,
          title: s.title,
          premise: s.premise,
          genreTone: s.genre_tone,
          storyFormat: s.archetype,
          storyStatus: s.story_status,
          projectStatus: s.project_status,
          plannedParts: s.planned_parts,
          targetDurationSec: s.target_duration_sec,
          defaultSet: s.default_set,
          defaultMood: s.default_mood,
          styleAnchorUrl: s.style_anchor_url || "",
          cast: s.cast_json || {},
          loreFacts: mem.loreFacts || [],
          unresolvedThreads: mem.unresolvedThreads || [],
          viewerTopComment: mem.viewerTopComment || "",
          locationsSeen: mem.locationsSeen || [],
          locationStates: mem.locationStates || {},
          pronunciationMap: mem.pronunciationMap || {},
          styleProfile: mem.styleProfile || {},
          hudWidgets: mem.hudWidgets || [],
          episodes: archivedEpisodes,
          activeDraft,
        };
      });

    return {
      id: a.id,
      platform: a.platform,
      handle: a.handle,
      displayName: a.display_name,
      niche: a.niche,
      defaultVoice: a.default_voice,
      styleDna: a.style_dna_json || {},
      createdAt: a.created_at,
      series: mySeries,
    };
  });

  const targetSid = seriesId || accounts[0]?.series?.[0]?.id || "";
  let undoDepth = 0;
  let redoDepth = 0;
  if (targetSid) {
    const counts = await sql.query(
      `SELECT stack_type, COUNT(*)::int AS cnt FROM series_history WHERE series_id = $1 GROUP BY stack_type`,
      [targetSid]
    );
    for (const c of counts) {
      if (c.stack_type === "undo") undoDepth = c.cnt;
      if (c.stack_type === "redo") redoDepth = c.cnt;
    }
  }

  return {
    version: 1,
    vaultRevision: maxRev,
    undoDepth,
    redoDepth,
    persistence: "postgres",
    mode: "serverless",
    accounts,
  };
}

export async function dbGetWorkspace() {
  await ensureSchema();
  const sql = await getSql();
  const accounts = await sql.query(`SELECT id, platform, handle, display_name, niche, created_at FROM accounts ORDER BY created_at ASC`);
  const series = await sql.query(
    `SELECT s.id, s.account_id, s.title, s.premise, s.archetype, s.story_status, s.project_status, s.planned_parts, s.version,
            (SELECT COUNT(*)::int FROM episodes e WHERE e.series_id = s.id) AS part_count,
            (SELECT COALESCE(BOOL_OR(e.mp4_url <> ''), false) FROM episodes e WHERE e.series_id = s.id) AS has_mp4
     FROM series s ORDER BY s.updated_at DESC`
  );
  return { accounts, series, persistence: "postgres" };
}

export async function dbGetEpisodeMedia(episodeId) {
  await ensureSchema();
  const sql = await getSql();
  const rows = await sql.query(
    `SELECT id, series_id, part_number, title, status, audio_url, waveform_peaks_json, mp4_url, manifest_json, version
     FROM episodes WHERE id = $1`,
    [episodeId]
  );
  return rows[0] || null;
}

export async function dbEnqueueRenderJob({ accountId, seriesId, episodeId, jobType }) {
  await ensureSchema();
  const sql = await getSql();
  const id = `job_${crypto.randomBytes(5).toString("hex")}`;
  await sql.query(
    `INSERT INTO render_jobs (id, episode_id, series_id, account_id, job_type, status, progress, progress_text)
     VALUES ($1, $2, $3, $4, $5, 'queued', 5, 'Queued for Cloud/Local Render Worker')`,
    [id, episodeId, seriesId, accountId, jobType || "full_mp4"]
  );
  return {
    jobId: id,
    episodeId,
    seriesId,
    accountId,
    mode: jobType || "full_mp4",
    status: "queued",
    progressPct: 5,
    progressText: "Queued in Neon render_jobs for render worker",
    createdAt: new Date().toISOString(),
  };
}

export async function dbGetRenderJob(jobId) {
  await ensureSchema();
  const sql = await getSql();
  const rows = await sql.query(`SELECT * FROM render_jobs WHERE id = $1`, [jobId]);
  const r = rows[0];
  if (!r) return null;
  return {
    jobId: r.id,
    episodeId: r.episode_id,
    seriesId: r.series_id,
    accountId: r.account_id,
    mode: r.job_type,
    status: r.status,
    progressPct: r.progress,
    progressText: r.progress_text,
    mp4Url: r.output_url || "",
    error: r.error_code || "",
    createdAt: r.created_at,
  };
}

export async function dbPushHistory(seriesId, stackType, snapshot) {
  if (!seriesId) return;
  await ensureSchema();
  const sql = await getSql();
  await sql.query(
    `INSERT INTO series_history (series_id, stack_type, snapshot_json) VALUES ($1, $2, $3::jsonb)`,
    [seriesId, stackType, JSON.stringify(scrubDataUris(snapshot))]
  );
  if (stackType === "undo") {
    await sql.query(`DELETE FROM series_history WHERE series_id = $1 AND stack_type = 'redo'`, [seriesId]);
  }
  await sql.query(
    `DELETE FROM series_history WHERE id IN (
      SELECT id FROM series_history WHERE series_id = $1 AND stack_type = $2
      ORDER BY id DESC OFFSET 30
    )`,
    [seriesId, stackType]
  );
}

export async function dbPopHistory(seriesId, stackType) {
  if (!seriesId) return null;
  await ensureSchema();
  const sql = await getSql();
  const rows = await sql.query(
    `DELETE FROM series_history WHERE id = (
      SELECT id FROM series_history WHERE series_id = $1 AND stack_type = $2 ORDER BY id DESC LIMIT 1
    ) RETURNING snapshot_json`,
    [seriesId, stackType]
  );
  return rows[0]?.snapshot_json || null;
}
