#!/usr/bin/env python3
"""
sound_master.py — Broadcast-Grade Procedural Music + Action-Locked Foley SFX + Speech-Ducked Mastering.
Produces 48kHz 24-bit stereo `mix.wav` hitting -15.0 LUFS integrated and <= -1.2 dBTP true peak.
Zero raw sine-clash harshness: all melodic/harmonic beds use warm low-passed physical models from `instruments.py`
with studio reverb impulse (`dsp.make_ir`), speech-keyed gain automation from `words.json`, and 4x oversampled limiting.
"""
import math
import os
import sys
import numpy as np
from scipy import ndimage, signal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dsp
import instruments as I

SR = dsp.SR
VOICE_TARGET_LUFS = -15.0
CEIL_DBTP = -1.2


def _ns(t: float) -> int:
    return int(round(max(0.0, t) * SR))


def _r(seed: int):
    return dsp.rng(seed)


def _resample_if_needed(x: np.ndarray, src_sr: int) -> np.ndarray:
    if src_sr == SR:
        return x
    g = math.gcd(int(src_sr), SR)
    up, down = SR // g, int(src_sr) // g
    return signal.resample_poly(x, up, down, axis=-1)


def load_and_prep_voice(wav_path: str, total_samples: int) -> np.ndarray:
    v, sr = dsp.read_wav(wav_path)
    v = _resample_if_needed(v, sr)
    v = dsp.st(v)
    # Clean voice strip: remove sub-90Hz rumble, mild 220Hz box cut, crisp 3.5kHz presence + air shelf
    v = dsp.hp(v, 92, 2)
    v = dsp.peq(v, 220, -1.5, 1.0)
    v = dsp.peq(v, 3500, 2.2, 0.9)
    v = dsp.shelf(v, 8200, 1.4, kind="high")
    v = dsp.norm_to(v, VOICE_TARGET_LUFS, mode="integrated")

    out = np.zeros((2, total_samples))
    m = min(total_samples, v.shape[1])
    out[:, :m] = v[:, :m]
    return out


def infer_score_style(manifest: dict) -> str:
    explicit = manifest.get("scoreStyle")
    if explicit in ("dark_thriller_pulse", "thriller_heist", "mystery_noir", "comedy_quirky", "epic_dramatic"):
        return explicit
    moods = [s.get("mood", "night_neon") for s in manifest.get("shots", [])]
    if moods.count("night_neon") >= max(1, len(moods) // 2) or "crimson_alert" in moods:
        return "dark_thriller_pulse"
    if "golden" in moods:
        return "epic_dramatic"
    if "day" in moods:
        return "comedy_quirky"
    return "dark_thriller_pulse"


def build_music_bed(manifest: dict, total_dur: float, total_samples: int, style: str) -> np.ndarray:
    """Renders warm stereo underscore matching shot pacing and mood (zero harsh leads)."""
    music = np.zeros((2, total_samples))
    verdict = manifest.get("verdict") or {}
    fps = float(manifest.get("fps", 30))
    verdict_sec = verdict["startFrame"] / fps if verdict.get("enabled") else total_dur + 10.0

    if style == "dark_thriller_pulse":
        bpm = 116.0
        q = 60.0 / bpm
        eighth = q * 0.5
        bar_dur = 4 * q
        n_bars = int(math.ceil(total_dur / bar_dur)) + 1
        chords = [
            [48, 55, 60, 63],  # Cm
            [44, 51, 56, 63],  # Ab
            [41, 48, 53, 60],  # Fm
            [43, 50, 55, 62],  # G
        ]
        sub_freqs = [38.9, 41.2, 43.0, 36.7]  # 36-43 Hz dark sub-bass heartbeat

        pad_buf = np.zeros((2, total_samples))
        for bar_idx in range(0, n_bars, 2):
            t0 = bar_idx * bar_dur
            if t0 >= total_dur:
                break
            dur = min(2 * bar_dur - 0.08, total_dur - t0)
            if dur < 0.35:
                continue
            chord = chords[(bar_idx // 2) % len(chords)]
            freqs = [I.m2f(m) for m in chord]
            progress = min(1.0, t0 / max(1.0, total_dur))
            intensity = 0.72 + (0.58 * max(0.0, (progress - 0.55) / 0.45))
            p = I.pad(freqs, dur, vel=0.38 * intensity, r=_r(200 + bar_idx), att=0.45, rel=0.65, warm=480.0)
            dsp.place(pad_buf, p, t0, 1.0)
        pad_buf = dsp.lp(pad_buf, 480.0, 1)

        sub_buf = np.zeros((2, total_samples))
        tick_buf = np.zeros((2, total_samples))
        tick_seed = 4400
        for bar_idx in range(n_bars):
            f_sub = sub_freqs[(bar_idx // 2) % len(sub_freqs)]
            for step in range(8):
                t = bar_idx * bar_dur + step * eighth
                if t >= total_dur - 0.12:
                    break
                in_final_third = t >= total_dur * 0.65
                # Quarter-note deep 36-43 Hz sine/triangle heartbeat with soft sidechain breathe
                if step % 2 == 0:
                    beat_idx = step // 2
                    sub_dur = 0.36
                    n_s = _ns(sub_dur)
                    ts = np.arange(n_s) / SR
                    sine_part = np.sin(2.0 * np.pi * f_sub * ts)
                    tri_part = (2.0 / np.pi) * np.arcsin(np.sin(2.0 * np.pi * f_sub * ts))
                    env_sub = (1.0 - np.exp(-ts / 0.008)) * np.exp(-ts / 0.17)
                    pulse_wave = dsp.lp((sine_part * 0.74 + tri_part * 0.26) * env_sub, 96.0, 2)
                    vel_sub = 0.85 if beat_idx == 0 else (0.72 if beat_idx == 2 else 0.40)
                    if in_final_third:
                        vel_sub *= 1.15
                    dsp.place(sub_buf, dsp.pan(pulse_wave * vel_sub, 0.0), t, 0.85)

                # Ultra-subtle filtered 1/8 suspense micro-tick (~ -30 dB relative to bed)
                tick_dur = 0.016
                nt = _ns(tick_dur)
                tt_tick = np.arange(nt) / SR
                nz = dsp.bp(_r(tick_seed).standard_normal(nt), 3200.0, 7400.0, 1)
                tick_env = (1.0 - np.exp(-tt_tick / 0.0006)) * np.exp(-tt_tick / 0.0032)
                accent_tick = 1.0 if (step % 2 == 0) else 0.55
                tick_gain = dsp.dbg(-30.0) * (1.25 if in_final_third else 1.0) * accent_tick * 1.8
                pan_pos = -0.14 if (step % 2 == 0) else 0.14
                dsp.place(tick_buf, dsp.pan(nz * tick_env, pan_pos), t, tick_gain)
                tick_seed += 1

        ir = dsp.make_ir(0.62, seed=907, hf=1.2, density_lp=2400)
        wet = dsp.convolve_st(pad_buf * 0.42, ir) * 0.22
        bed = pad_buf * 0.62 + sub_buf * 0.85 + tick_buf + wet
        return dsp.fades(bed, 0.06, 0.45)

    # Style harmonic & tempo specs
    specs = {
        "thriller_heist": {
            "bpm": 112.0,
            "chords": [[48, 55, 60, 63], [44, 51, 56, 63], [46, 53, 58, 62], [43, 50, 55, 62]],  # Cm - Ab - Bb - G
            "bass": [36, 36, 39, 43],
            "warm": 720.0,
            "use_vibes": True,
        },
        "mystery_noir": {
            "bpm": 92.0,
            "chords": [[50, 57, 62, 65], [46, 53, 58, 65], [45, 52, 57, 64], [48, 55, 60, 64]],  # Dm - Bb - A - C
            "bass": [38, 38, 34, 41],
            "warm": 650.0,
            "use_vibes": True,
        },
        "comedy_quirky": {
            "bpm": 116.0,
            "chords": [[46, 53, 58, 62], [48, 55, 60, 63], [53, 57, 60, 65], [46, 53, 58, 62]],  # Bb - Cm - F - Bb
            "bass": [34, 36, 41, 34],
            "warm": 880.0,
            "use_vibes": False,
        },
        "epic_dramatic": {
            "bpm": 104.0,
            "chords": [[52, 59, 64, 67], [48, 55, 60, 67], [50, 57, 62, 66], [47, 54, 59, 66]],  # Em - C - D - Bm
            "bass": [40, 36, 38, 35],
            "warm": 760.0,
            "use_vibes": True,
        },
    }[style]

    q = 60.0 / specs["bpm"]
    bar_dur = 4 * q
    n_bars = int(math.ceil(total_dur / bar_dur)) + 1

    # 1. Smooth warm pad per 2-bar chord change
    pad_buf = np.zeros((2, total_samples))
    for bar_idx in range(0, n_bars, 2):
        t0 = bar_idx * bar_dur
        if t0 >= total_dur:
            break
        dur = min(2 * bar_dur - 0.1, total_dur - t0)
        if dur < 0.4:
            continue
        chord = specs["chords"][(bar_idx // 2) % len(specs["chords"])]
        freqs = [I.m2f(m) for m in chord]
        p = I.pad(freqs, dur, vel=0.38, r=_r(100 + bar_idx), att=0.45, rel=0.6, warm=specs["warm"])
        dsp.place(pad_buf, p, t0, 1.0)

    # 2. Rhythmic low pizzicato pluck pulse + light brush percussion
    perc_buf = np.zeros((2, total_samples))
    rng_seed = 777
    for bar_idx in range(n_bars):
        chord = specs["chords"][bar_idx % len(specs["chords"])]
        b_root = specs["bass"][bar_idx % len(specs["bass"])]
        for beat in range(4):
            t = bar_idx * bar_dur + beat * q
            if t >= total_dur - 0.15:
                break
            in_verdict = t >= verdict_sec
            # Bass pluck on beats 0 & 2 (plus syncopated eighth on thriller/quirky)
            if beat in (0, 2) or (style == "thriller_heist" and beat == 3 and not in_verdict):
                f_bass = I.m2f(b_root + (12 if beat == 3 else 0))
                vel = 0.48 if beat == 0 else 0.36
                if in_verdict:
                    vel *= 0.65
                dsp.place(perc_buf, dsp.pan(I.pluck(f_bass, vel=vel, r=_r(rng_seed), dur=0.55, bright=0.35), -0.15), t, 0.7)
                rng_seed += 1

            # Sparse upper mallet shimmer (vibraphone / music box) on offbeats
            if not in_verdict and ((beat == 1 and bar_idx % 2 == 0) or (beat == 3 and bar_idx % 2 == 1)):
                m_top = chord[-1] + 12
                if specs["use_vibes"]:
                    mal = I.vibes(I.m2f(m_top), vel=0.28, r=_r(rng_seed + 10), dur=1.1, damp=0.75)
                else:
                    mal = I.musicbox(I.m2f(m_top), vel=0.30, r=_r(rng_seed + 10), dur=0.9)
                dsp.place(music, dsp.pan(mal, 0.32 if beat == 1 else -0.32), t, 0.35)
                rng_seed += 1

            # Soft brushed shaker groove on 2 & 4
            if beat in (1, 3) and t > 1.0:
                br = I.brush(vel=0.22, r=_r(rng_seed + 20), dur=0.14)
                dsp.place(perc_buf, dsp.pan(br, 0.18 if beat == 1 else -0.18), t, 0.5)
                rng_seed += 1

    # Add gentle stereo studio reverb to melodic bed
    ir = dsp.make_ir(0.75, seed=901, hf=1.4, density_lp=4800)
    wet = dsp.convolve_st(music + pad_buf * 0.45, ir) * 0.25
    bed = dsp.lp(pad_buf, 1800, 1) * 0.55 + music + perc_buf + wet

    # Clean fade-in / fade-out
    bed = dsp.fades(bed, 0.08, 0.6)
    return bed


def _whoosh_sfx(dur: float = 0.45, brightness: float = 1800.0, seed: int = 11) -> np.ndarray:
    r = _r(seed)
    n = _ns(dur)
    t = np.arange(n) / SR
    nz = dsp.bp(r.standard_normal(n), 220, brightness, 2)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.8
    return dsp.pan(nz * env * 0.65, r.uniform(-0.25, 0.25))


def _footstep_sfx(seed: int = 21) -> np.ndarray:
    r = _r(seed)
    dur = 0.14
    t = dsp.tt(dur)
    thump = np.exp(-t / 0.025) * np.sin(dsp.phase(92 * (1 + 0.15 * np.exp(-t / 0.01)))) * 0.5
    tap = dsp.bp(r.standard_normal(len(t)), 450, 2200, 1) * np.exp(-t / 0.008) * 0.35
    return thump + tap


def _ping_sfx(freq: float = 920.0, dur: float = 0.5, seed: int = 31) -> np.ndarray:
    r = _r(seed)
    return I.glock(freq, vel=0.55, r=r, dur=dur) * 0.45


def _money_flutter_sfx(seed: int = 41) -> np.ndarray:
    r = _r(seed)
    dur = 0.48
    n = _ns(dur)
    nz = dsp.bp(r.standard_normal(n), 1800, 7500, 2)
    env = np.zeros(n)
    for k in range(6):
        st_k = _ns(k * 0.055)
        l_k = min(n - st_k, _ns(0.05))
        if l_k > 0:
            env[st_k: st_k + l_k] += np.hanning(l_k) * (0.9 - k * 0.1)
    return nz * env * 0.45


def build_sfx_stem(manifest: dict, total_samples: int) -> tuple[np.ndarray, int]:
    """Generates action-locked foley & UI SFX aligned directly to ShotSpec keyframes & FX cues."""
    sfx = np.zeros((2, total_samples))
    fps = float(manifest.get("fps", 30))
    events = 0
    seed = 5000

    for s_idx, shot in enumerate(manifest.get("shots", [])):
        t_enter = shot["startFrame"] / fps
        if s_idx > 0 or shot.get("flashOnEnter"):
            # Whoosh + soft sub impact on visual scene cuts
            dsp.place(sfx, _whoosh_sfx(0.38, 2200, seed), max(0.0, t_enter - 0.12), 0.72)
            if shot.get("flashOnEnter"):
                dsp.place(sfx, dsp.st(I.timpani(58, vel=0.45, r=_r(seed + 1), dur=0.65) * 0.55), t_enter, 0.75)
            events += 1
            seed += 3

        # Camera glides
        for ck in shot.get("camKeys", []):
            if ck.get("dur", 0) >= 14:
                tc = ck["frame"] / fps
                dsp.place(sfx, _whoosh_sfx(ck["dur"] / fps * 0.85, 1300, seed), tc, 0.34)
                events += 1
                seed += 1

        # Actor footsteps during walk spans
        for act in shot.get("actors", []):
            kfs = sorted(act.get("keyframes", []), key=lambda k: k["frame"])
            for k_idx, kf in enumerate(kfs):
                if kf.get("mode") in ("stroll", "march"):
                    f0 = kf["frame"]
                    f1 = kfs[k_idx + 1]["frame"] if k_idx + 1 < len(kfs) else shot["endFrame"]
                    t0, t1 = f0 / fps, min(shot["endFrame"], f1) / fps
                    t_step = t0 + 0.08
                    step_pan = -0.2 if kf.get("x", 0) < 0 else 0.2
                    while t_step < t1 - 0.1:
                        dsp.place(sfx, dsp.pan(_footstep_sfx(seed), step_pan), t_step, 0.42)
                        t_step += 0.42
                        seed += 1
                        events += 1

        # FX Cues (shock, burst, money, radar, sweat, note)
        for fx in shot.get("fx", []):
            tf = fx["startFrame"] / fps
            kind = fx.get("kind", "burst")
            pan_x = float(np.clip(fx.get("x", 0.0) * 0.18, -0.5, 0.5))
            if kind == "shock":
                dsp.place(sfx, dsp.st(I.timpani(66, vel=0.55, r=_r(seed), dur=0.55) * 0.5), tf, 0.8)
                dsp.place(sfx, dsp.pan(_ping_sfx(1180, 0.35, seed + 1), pan_x), tf, 0.55)
            elif kind == "burst":
                dsp.place(sfx, _whoosh_sfx(0.22, 3200, seed), tf, 0.55)
            elif kind == "money":
                dsp.place(sfx, dsp.pan(_money_flutter_sfx(seed), pan_x), tf, 0.7)
            elif kind == "radar":
                dsp.place(sfx, dsp.pan(_ping_sfx(840, 0.6, seed), pan_x), tf, 0.65)
            elif kind == "sweat":
                dsp.place(sfx, dsp.pan(I.pluck(I.m2f(72), vel=0.45, r=_r(seed), dur=0.25), pan_x), tf, 0.5)
            elif kind == "note":
                dsp.place(sfx, dsp.pan(I.vibes(I.m2f(79), vel=0.4, r=_r(seed), dur=0.7), pan_x), tf, 0.5)
            events += 1
            seed += 4

        # Special props appearing
        for pr in shot.get("props", []):
            af = pr.get("appearFrame")
            if af is not None:
                tp = af / fps
                if pr["kind"] == "safe":
                    dsp.place(sfx, dsp.st(I.timpani(52, vel=0.65, r=_r(seed), dur=0.8) * 0.6), tp, 0.8)
                elif pr["kind"] in ("phone_giant", "screen"):
                    dsp.place(sfx, dsp.pan(_ping_sfx(1050, 0.3, seed), 0.15), tp, 0.5)
                events += 1
                seed += 2

    verdict = manifest.get("verdict") or {}
    if verdict.get("enabled"):
        for opt_key, freq in [("optionA", 784.0), ("optionB", 988.0)]:
            opt = verdict.get(opt_key) or {}
            af = opt.get("appearFrame")
            if af is not None:
                dsp.place(sfx, dsp.st(_ping_sfx(freq, 0.45, seed)), af / fps, 0.55)
                events += 1
                seed += 1

    # Gentle warm reverb on SFX
    sfx_ir = dsp.make_ir(0.42, seed=992, hf=1.6, density_lp=5200)
    sfx = sfx * 0.85 + dsp.convolve_st(sfx, sfx_ir) * 0.15
    return sfx, events


def compute_duck_envelope(words: list, total_samples: int) -> np.ndarray:
    """Returns linear gain envelope in [~0.58, 1.0] driven by active speech spans."""
    mask = np.zeros(total_samples, dtype=np.float64)
    for w in words:
        s = float(w.get("startSec", w.get("s", 0.0))) - 0.08
        e = float(w.get("endSec", w.get("e", 0.0))) + 0.24
        i0, i1 = max(0, _ns(s)), min(total_samples, _ns(e))
        if i1 > i0:
            mask[i0:i1] = 1.0
    # Smooth lookahead / release envelope (~120ms blur window)
    smooth = ndimage.gaussian_filter1d(mask, sigma=_ns(0.065), mode="nearest")
    smooth = np.clip(smooth * 1.25, 0.0, 1.0)
    # Duck -5.0 dB under voice (linear 0.562), recover to 0 dB (1.0) in gaps
    duck_lin = 1.0 - (1.0 - dsp.dbg(-5.0)) * smooth
    return duck_lin


def limiter_4x(x: np.ndarray, ceil_db: float = CEIL_DBTP, look: float = 0.003, rel: float = 0.08) -> np.ndarray:
    c = dsp.dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    la = max(1, _ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * la + 1, mode="nearest")
    g2 = g1.copy()
    idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        kr = 1.0 - np.exp(-1.0 / (rel * SR))
        gap = _ns(rel * 8)
        brk = np.flatnonzero(np.diff(idx) > gap)
        starts = np.concatenate([[idx[0]], idx[brk + 1]])
        ends = np.concatenate([idx[brk], [idx[-1]]])
        for a, b_ in zip(starts, ends):
            e = min(n, b_ + gap)
            seg = g1[a:e]
            out = np.empty(len(seg))
            g = 1.0
            for k in range(len(seg)):
                g = min(seg[k], g + (1.0 - g) * kr)
                out[k] = g
            g2[a:e] = out
    g3 = ndimage.uniform_filter1d(g2, 2 * la + 1, mode="nearest")
    g3 = np.minimum(g3, 1.0)
    return x * g3[None, :]


def master_episode_audio(manifest: dict, voice_wav: str, words_data: dict, out_mix_wav: str) -> dict:
    os.makedirs(os.path.dirname(out_mix_wav), exist_ok=True)
    total_dur = max(float(manifest["totalDurationSec"]), float(words_data["totalFrames"]) / float(manifest.get("fps", 30)))
    total_samples = _ns(total_dur)

    voice = load_and_prep_voice(voice_wav, total_samples)
    style = infer_score_style(manifest)
    music = build_music_bed(manifest, total_dur, total_samples, style)
    # Set baseline music bed at -23.0 LUFS in gaps so -5dB ducking places underscore around -28 LUFS
    music = dsp.norm_to(music, -23.0, mode="integrated")

    sfx, sfx_events = build_sfx_stem(manifest, total_samples)
    if dsp.momentary_max(sfx) > -40.0:
        sfx = dsp.norm_to(sfx, -19.0, mode="momentary")

    duck_env = compute_duck_envelope(words_data.get("words", []), total_samples)
    music_ducked = music * duck_env[None, :]
    # Lighter -2.5dB duck on SFX under active speech
    sfx_duck = 1.0 - (1.0 - dsp.dbg(-2.5)) * ((1.0 - duck_env) / max(1e-6, 1.0 - dsp.dbg(-5.0)))
    sfx_ducked = sfx * sfx_duck[None, :]

    mix = voice + music_ducked + sfx_ducked
    mix = limiter_4x(mix, ceil_db=CEIL_DBTP)

    # Fine-tune integrated LUFS to hit [-15.3, -14.7]
    cur_lufs = dsp.integrated(mix)
    if np.isfinite(cur_lufs) and abs(cur_lufs - VOICE_TARGET_LUFS) > 0.4:
        gain = dsp.dbg(np.clip(VOICE_TARGET_LUFS - cur_lufs, -3.0, 3.0))
        mix = limiter_4x(mix * gain, ceil_db=CEIL_DBTP)

    dsp.write_wav(out_mix_wav, mix, bits=24)
    final_lufs = round(float(dsp.integrated(mix)), 2)
    final_tp = round(float(dsp.true_peak(mix)), 2)
    print(f"[SoundMaster] style={style} | sfx={sfx_events} | master={final_lufs} LUFS | TP={final_tp} dBTP -> {out_mix_wav}")
    return {
        "scoreStyle": style,
        "sfxEvents": sfx_events,
        "mixLufs": final_lufs,
        "truePeakDbtp": final_tp,
        "outWav": out_mix_wav,
    }
