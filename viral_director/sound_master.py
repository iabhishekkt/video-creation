#!/usr/bin/env python3
r"""
viral_director/sound_master.py — Clean Storytelling Underscore + Tactile UI Foley Mastering (-14.5 LUFS).
Reuses `dsp` & `instruments` from `e:\Reels\director` for warm physical-modeling music & lookahead limiting.
"""
import math
import os
import sys
import numpy as np
from scipy import ndimage, signal

VDIR = os.path.dirname(os.path.abspath(__file__))
REELS_ROOT = os.path.dirname(VDIR)
sys.path.insert(0, os.path.join(REELS_ROOT, "director"))
import dsp
import instruments as I

SR = dsp.SR
VOICE_TARGET_LUFS = -14.5
CEIL_DBTP = -1.2


def _ns(t: float) -> int:
    return int(round(max(0.0, t) * SR))


def _r(seed: int):
    return dsp.rng(seed)


def _resample_if_needed(x: np.ndarray, src_sr: int) -> np.ndarray:
    if src_sr == SR:
        return x
    g = math.gcd(int(src_sr), SR)
    return signal.resample_poly(x, SR // g, int(src_sr) // g, axis=-1)


def _phone_buzz_sfx(seed: int = 10) -> np.ndarray:
    r = _r(seed)
    dur = 0.55
    n = _ns(dur)
    t = np.arange(n) / SR
    hum = np.sin(dsp.phase(148.0 * np.ones(n))) * 0.65 + dsp.bp(r.standard_normal(n), 180, 950, 2) * 0.35
    env = np.where(((t >= 0.02) & (t <= 0.16)) | ((t >= 0.24) & (t <= 0.42)), 1.0, 0.0)
    env = ndimage.gaussian_filter1d(env, sigma=_ns(0.008))
    return dsp.pan(hum * env * 0.7, 0.05)


def _pop_sfx(seed: int = 20) -> np.ndarray:
    t = dsp.tt(0.14)
    f = 420.0 * (1.0 + 1.4 * np.exp(-t / 0.022))
    y = np.exp(-t / 0.035) * np.sin(dsp.phase(f))
    return dsp.pan(dsp.fades(y, 0.001, 0.02) * 0.6, 0.0)


def _stamp_sfx(seed: int = 30) -> np.ndarray:
    r = _r(seed)
    t = dsp.tt(0.32)
    thud = I.timpani(72, vel=0.6, r=r, dur=0.32) * 0.6
    slap = dsp.bp(r.standard_normal(len(t)), 600, 4200, 1) * np.exp(-t / 0.015) * 0.5
    return dsp.pan(thud + slap, 0.0)


def _knock_sfx(seed: int = 40) -> np.ndarray:
    r = _r(seed)
    dur = 0.72
    buf = np.zeros((2, _ns(dur)))
    for k, dt in enumerate([0.02, 0.21, 0.40]):
        kt = dsp.tt(0.14)
        wood = dsp.modal(0.14, [(210, 0.8, 0.03), (440, 0.5, 0.02)], r) + np.exp(-kt / 0.012) * np.sin(dsp.phase(115 * np.ones(len(kt)))) * 0.5
        dsp.place(buf, dsp.pan(wood * 0.75, -0.08 + k * 0.04), dt, 1.0)
    return buf


def _whoosh_sfx(seed: int = 50) -> np.ndarray:
    r = _r(seed)
    dur = 0.30
    t = dsp.tt(dur)
    nz = dsp.bp(r.standard_normal(len(t)), 300, 2600, 2)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return dsp.pan(nz * env * 0.55, r.uniform(-0.15, 0.15))


def _cash_ding_sfx(seed: int = 60) -> np.ndarray:
    r = _r(seed)
    return dsp.pan(I.glock(1318.5, vel=0.55, r=r, dur=0.45) * 0.55, 0.1)


def _sting_sfx(seed: int = 70) -> np.ndarray:
    r = _r(seed)
    dur = 1.0
    sub = I.timpani(56, vel=0.65, r=r, dur=dur) * 0.55
    bell = I.vibes(I.m2f(72), vel=0.4, r=r, dur=dur) * 0.45
    return dsp.widen(sub + bell, r, 10, 0.4)


def _replay_scratch_sfx(seed: int = 80) -> np.ndarray:
    r = _r(seed)
    dur = 0.34
    t = dsp.tt(dur)
    f = 780.0 * np.exp(-t / 0.11) + 95.0
    sweep = np.sin(dsp.phase(f)) * np.exp(-t / 0.14) * 0.45
    click = dsp.bp(r.standard_normal(len(t)), 1400, 5200, 1) * np.exp(-t / 0.015) * 0.55
    return dsp.pan(dsp.fades(sweep + click, 0.002, 0.04), -0.08)


def _camera_flash_sfx(seed: int = 90) -> np.ndarray:
    r = _r(seed)
    dur = 0.28
    t = dsp.tt(dur)
    snap = dsp.bp(r.standard_normal(len(t)), 1800, 6800, 1) * np.exp(-t / 0.012) * 0.7
    shimmer = np.sin(dsp.phase(3200.0 * np.ones(len(t)))) * np.exp(-t / 0.09) * 0.25
    return dsp.pan(dsp.fades(snap + shimmer, 0.001, 0.04), 0.05)


def _heartbeat_sfx(seed: int = 100) -> np.ndarray:
    r = _r(seed)
    dur = 0.62
    buf = np.zeros((2, _ns(dur)))
    for i, (dt, freq) in enumerate([(0.02, 54), (0.21, 46)]):
        hb = I.timpani(freq, vel=0.62 - i * 0.1, r=r, dur=0.22) * 0.72
        dsp.place(buf, dsp.pan(hb, 0.0), dt, 1.0)
    return buf


def build_music_bed(total_dur: float, total_samples: int, style: str = "story_pulse") -> np.ndarray:
    music = np.zeros((2, total_samples))
    specs = {
        "story_pulse": {
            "bpm": 102.0,
            "chords": [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]],  # C - Am - F - G warm minimal lo-fi
            "bass": [36, 33, 29, 31],
            "warm": 750.0,
        },
        "thriller_mallets": {
            "bpm": 108.0,
            "chords": [[48, 55, 60, 63], [44, 51, 56, 63], [46, 53, 58, 62], [43, 50, 55, 62]],
            "bass": [36, 32, 34, 31],
            "warm": 680.0,
        },
        "quirky_marimba": {
            "bpm": 116.0,
            "chords": [[46, 53, 58, 62], [48, 55, 60, 63], [53, 57, 60, 65], [46, 53, 58, 62]],
            "bass": [34, 36, 41, 34],
            "warm": 860.0,
        },
    }.get(style, {
        "bpm": 102.0,
        "chords": [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]],
        "bass": [36, 33, 29, 31],
        "warm": 750.0,
    })

    q = 60.0 / specs["bpm"]
    bar_dur = 4 * q
    n_bars = int(math.ceil(total_dur / bar_dur)) + 1

    pad_buf = np.zeros((2, total_samples))
    for bar_idx in range(0, n_bars, 2):
        t0 = bar_idx * bar_dur
        if t0 >= total_dur:
            break
        dur = min(2 * bar_dur - 0.1, total_dur - t0)
        if dur < 0.4:
            continue
        freqs = [I.m2f(m) for m in specs["chords"][(bar_idx // 2) % len(specs["chords"])]]
        dsp.place(pad_buf, I.pad(freqs, dur, vel=0.35, r=_r(200 + bar_idx), att=0.45, rel=0.5, warm=specs["warm"]), t0, 1.0)

    seed = 900
    for bar_idx in range(n_bars):
        chord = specs["chords"][bar_idx % len(specs["chords"])]
        b_root = specs["bass"][bar_idx % len(specs["bass"])]
        for beat in range(4):
            t = bar_idx * bar_dur + beat * q
            if t >= total_dur - 0.15:
                break
            if beat in (0, 2):
                dsp.place(music, dsp.pan(I.pluck(I.m2f(b_root + 12), vel=0.4, r=_r(seed), dur=0.55, bright=0.35), -0.1), t, 0.7)
            if beat in (1, 3):
                mal = I.musicbox(I.m2f(chord[-1] + 12), vel=0.28, r=_r(seed + 1), dur=0.85) if style == "quirky_marimba" else I.vibes(I.m2f(chord[-1] + 12), vel=0.26, r=_r(seed + 1), dur=1.0, damp=0.7)
                dsp.place(music, dsp.pan(mal, 0.28 if beat == 1 else -0.28), t, 0.35)
            if beat in (1, 3) and t > 0.8:
                dsp.place(music, dsp.pan(I.brush(vel=0.18, r=_r(seed + 2), dur=0.12), 0.14 if beat == 1 else -0.14), t, 0.45)
            seed += 5

    ir = dsp.make_ir(0.68, seed=888, hf=1.4, density_lp=4600)
    wet = dsp.convolve_st(music + pad_buf * 0.4, ir) * 0.24
    bed = dsp.lp(pad_buf, 1750, 1) * 0.55 + music + wet
    return dsp.fades(bed, 0.08, 0.5)


def build_sfx_stem(manifest: dict, total_samples: int) -> tuple[np.ndarray, int]:
    sfx = np.zeros((2, total_samples))
    fps = float(manifest.get("fps", 30))
    events = 0
    seed = 4000

    for idx, shot in enumerate(manifest.get("shots", [])):
        # 2-frame (~66ms) anticipatory SFX lead so ear cues land tightly on cuts
        t_s = max(0.0, (shot["startFrame"] / fps) - 0.066)
        trig = shot.get("sfxTrigger", "none")

        if trig == "phone_buzz":
            dsp.place(sfx, _phone_buzz_sfx(seed), t_s, 0.78)
        elif trig == "pop":
            dsp.place(sfx, _pop_sfx(seed), t_s, 0.75)
        elif trig == "stamp":
            card_sf = (shot.get("emailCard") or shot.get("evidenceBoard") or {}).get("stampFrame")
            t_stamp = max(0.0, ((card_sf if card_sf is not None else shot["startFrame"] + 24) / fps) - 0.05)
            dsp.place(sfx, _stamp_sfx(seed), t_stamp, 0.85)
        elif trig == "knock":
            dsp.place(sfx, _knock_sfx(seed), t_s, 0.82)
        elif trig == "cash_ding":
            dsp.place(sfx, _cash_ding_sfx(seed), t_s, 0.65)
        elif trig == "sting":
            dsp.place(sfx, _sting_sfx(seed), t_s, 0.85)
        elif trig == "replay_scratch":
            dsp.place(sfx, _replay_scratch_sfx(seed), t_s, 0.80)
        elif trig == "camera_flash":
            dsp.place(sfx, _camera_flash_sfx(seed), max(0.0, shot["startFrame"] / fps), 0.78)
        elif trig == "heartbeat":
            dsp.place(sfx, _heartbeat_sfx(seed), t_s, 0.85)
        elif trig == "whoosh" or idx > 0:
            dsp.place(sfx, _whoosh_sfx(seed), t_s, 0.48)

        if shot.get("template") in ("climax_fork", "split_compare"):
            dur_s = (shot["endFrame"] - shot["startFrame"]) / fps
            for tk in range(max(1, int(dur_s * 2))):
                dsp.place(sfx, _pop_sfx(seed + 7 + tk), (shot["startFrame"] / fps) + tk * 0.5, 0.36)

        if shot.get("zoomBubble"):
            zb_t = shot["zoomBubble"].get("appearFrame", shot["startFrame"] + 8) / fps
            dsp.place(sfx, _pop_sfx(seed + 11), zb_t, 0.68)
            events += 1
        if shot.get("speechBubble"):
            sb_t = shot["speechBubble"].get("appearFrame", shot["startFrame"] + 6) / fps
            dsp.place(sfx, _pop_sfx(seed + 22), sb_t, 0.62)
            events += 1
        if trig != "none" or idx > 0:
            events += 1
        seed += 13

    return sfx, events


def master_viral_audio(manifest: dict, voice_wav: str, words_data: dict, out_mix_wav: str) -> dict:
    os.makedirs(os.path.dirname(out_mix_wav), exist_ok=True)
    total_dur = max(float(manifest["totalDurationSec"]), float(words_data["totalFrames"]) / float(manifest.get("fps", 30)))
    total_samples = _ns(total_dur)

    v, sr = dsp.read_wav(voice_wav)
    v = _resample_if_needed(v, sr)
    v = dsp.st(v)
    v = dsp.hp(v, 90, 2)
    v = dsp.peq(v, 230, -1.2, 1.0)
    v = dsp.peq(v, 3600, 2.1, 0.9)
    v = dsp.norm_to(v, VOICE_TARGET_LUFS, mode="integrated")
    voice = np.zeros((2, total_samples))
    m = min(total_samples, v.shape[1])
    voice[:, :m] = v[:, :m]

    style = manifest.get("scoreStyle", "story_pulse")
    music = build_music_bed(total_dur, total_samples, style)
    music = dsp.norm_to(music, -23.5, mode="integrated")

    sfx, sfx_events = build_sfx_stem(manifest, total_samples)
    if dsp.momentary_max(sfx) > -42.0:
        sfx = dsp.norm_to(sfx, -19.5, mode="momentary")

    # Speech-driven ducking mask
    mask = np.zeros(total_samples, dtype=np.float64)
    for w in words_data.get("words", []):
        s = float(w.get("startSec", 0.0)) - 0.08
        e = float(w.get("endSec", 0.0)) + 0.22
        i0, i1 = max(0, _ns(s)), min(total_samples, _ns(e))
        if i1 > i0:
            mask[i0:i1] = 1.0
    smooth = np.clip(ndimage.gaussian_filter1d(mask, sigma=_ns(0.065), mode="nearest") * 1.2, 0.0, 1.0)
    duck_lin = 1.0 - (1.0 - dsp.dbg(-5.5)) * smooth

    mix = voice + music * duck_lin[None, :] + sfx * (1.0 - 0.25 * smooth[None, :])
    # Lookahead limiter directly from director/sound_master without colliding module name
    import importlib.util
    _spec = importlib.util.spec_from_file_location("_dir_sm", os.path.join(REELS_ROOT, "director", "sound_master.py"))
    base_sm = importlib.util.module_from_spec(_spec)
    _spec.loader.exec_module(base_sm)
    mix = base_sm.limiter_4x(mix, ceil_db=CEIL_DBTP)
    cur_lufs = dsp.integrated(mix)
    if np.isfinite(cur_lufs) and abs(cur_lufs - VOICE_TARGET_LUFS) > 0.45:
        mix = base_sm.limiter_4x(mix * dsp.dbg(np.clip(VOICE_TARGET_LUFS - cur_lufs, -3.0, 3.0)), ceil_db=CEIL_DBTP)

    dsp.write_wav(out_mix_wav, mix, bits=24)
    final_lufs = round(float(dsp.integrated(mix)), 2)
    final_tp = round(float(dsp.true_peak(mix)), 2)
    print(f"[ViralAudioMaster] style={style} | sfx={sfx_events} | master={final_lufs} LUFS | TP={final_tp} dBTP")
    return {"scoreStyle": style, "sfxEvents": sfx_events, "mixLufs": final_lufs, "truePeakDbtp": final_tp}
