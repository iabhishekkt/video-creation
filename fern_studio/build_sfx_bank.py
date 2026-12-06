"""Build upgraded 48kHz 24-bit layered Foley WAV fallbacks into fern_studio/sfx_bank/."""
from __future__ import annotations

import os
import sys
import numpy as np

REELS_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SFX_DIR = os.path.join(REELS_ROOT, "fern_studio", "sfx_bank")
DIR_PATH = os.path.join(REELS_ROOT, "director")
if DIR_PATH not in sys.path:
    sys.path.insert(0, DIR_PATH)

import dsp  # type: ignore
import instruments as I  # type: ignore

SR = dsp.SR


def _room_fx(sig: np.ndarray, seed: int, wet: float = 0.14) -> np.ndarray:
    st = dsp.st(sig) if sig.ndim == 1 else sig
    ir = dsp.make_ir(0.36, seed=seed, hf=1.4, density_lp=4800)
    conv = dsp.convolve_st(st, ir)
    return st * (1.0 - wet) + conv[:, : st.shape[1]] * wet


def write_bank() -> None:
    os.makedirs(SFX_DIR, exist_ok=True)
    r = dsp.rng(777)

    # 1. shutter.wav — crisp mechanical leaf shutter + mirror slap + brass transient
    t = dsp.tt(0.20)
    nz1 = dsp.bp(r.standard_normal(len(t)), 1600, 7800, 2) * np.exp(-t / 0.0045)
    nz2 = dsp.bp(r.standard_normal(len(t)), 2200, 8800, 2) * np.exp(-np.maximum(0.0, t - 0.036) / 0.0065) * (t >= 0.036)
    slap = np.sin(2 * np.pi * (210 * np.exp(-t / 0.012) + 85) * t) * np.exp(-t / 0.018) * 0.55
    spring = np.sin(2 * np.pi * 2450 * t) * np.exp(-t / 0.014) * 0.14
    shutter = _room_fx(dsp.pan(nz1 * 0.85 + nz2 * 0.78 + slap + spring, 0.04), seed=101, wet=0.12)
    dsp.write_wav(os.path.join(SFX_DIR, "shutter.wav"), dsp.norm_to(shutter, -12.0, "momentary"), bits=24)

    # 2. sub_drop.wav — textured cinema LFE dive + wood transient thump + room bloom
    t = dsp.tt(1.05)
    freq = 98.0 * np.exp(-t / 0.22) + 31.0
    ph = 2 * np.pi * np.cumsum(freq) / SR
    sub = (np.sin(ph) * 0.85 + 0.18 * np.sin(2 * ph)) * np.exp(-t / 0.36)
    punch = dsp.lp(r.standard_normal(len(t)), 1200, 2) * np.exp(-t / 0.009) * 0.52
    air = dsp.bp(r.standard_normal(len(t)), 180, 900, 2) * np.exp(-t / 0.22) * 0.18
    sub_drop = _room_fx(dsp.st(sub + punch + air), seed=102, wet=0.16)
    dsp.write_wav(os.path.join(SFX_DIR, "sub_drop.wav"), dsp.norm_to(sub_drop, -11.5, "momentary"), bits=24)

    # 3. radar_ping.wav — warm resonant glock partial + filtered metallic decay tail
    ping = I.glock(940.0, vel=0.62, r=r, dur=0.68)
    click = dsp.bp(r.standard_normal(len(dsp.tt(0.06))), 1800, 5200, 1) * np.exp(-dsp.tt(0.06) / 0.008) * 0.25
    combined = dsp.pan(ping, -0.06)
    combined[:, : click.shape[0]] += dsp.pan(click, -0.06)
    dsp.write_wav(os.path.join(SFX_DIR, "radar_ping.wav"), dsp.norm_to(_room_fx(combined, 103, 0.22), -14.0, "momentary"), bits=24)

    # 4. alert_chime.wav — brushed console double chime (warm harmonics, soft transient)
    t = dsp.tt(0.48)
    f1, f2 = 740.0, 987.77
    tone1 = (np.sin(2 * np.pi * f1 * t) + 0.25 * np.sin(4 * np.pi * f1 * t)) * (1 - np.exp(-t / 0.005)) * np.exp(-t / 0.11)
    dt2 = np.maximum(0.0, t - 0.09)
    tone2 = (np.sin(2 * np.pi * f2 * dt2) + 0.22 * np.sin(4 * np.pi * f2 * dt2)) * (1 - np.exp(-dt2 / 0.005)) * np.exp(-dt2 / 0.15) * (t >= 0.09)
    chime = _room_fx(dsp.pan(dsp.lp(tone1 * 0.5 + tone2 * 0.65, 3600, 2), -0.04), seed=104, wet=0.18)
    dsp.write_wav(os.path.join(SFX_DIR, "alert_chime.wav"), dsp.norm_to(chime, -13.5, "momentary"), bits=24)

    # 5. paper_flip.wav — multi-transient manila folder brush + page snap
    t = dsp.tt(0.36)
    nz_a = dsp.bp(r.standard_normal(len(t)), 1400, 6800, 2)
    nz_b = dsp.bp(r.standard_normal(len(t)), 2400, 8600, 2)
    env = np.exp(-t / 0.032) * 0.6 + np.exp(-np.maximum(0.0, t - 0.075) / 0.048) * (t >= 0.075) * 0.95
    paper = _room_fx(dsp.pan(nz_a * env * 0.7 + nz_b * env * 0.45, 0.12), seed=105, wet=0.14)
    dsp.write_wav(os.path.join(SFX_DIR, "paper_flip.wav"), dsp.norm_to(paper, -14.0, "momentary"), bits=24)

    # 6. footstep.wav — leather heel impact + concrete floor grit resonance
    t = dsp.tt(0.20)
    heel = np.sin(2 * np.pi * (105 * np.exp(-t / 0.015) + 52) * t) * np.exp(-t / 0.028) * 0.85
    tap = dsp.bp(r.standard_normal(len(t)), 360, 2400, 2) * np.exp(-t / 0.011) * 0.48
    step = _room_fx(dsp.pan(heel + tap, 0.08), seed=106, wet=0.20)
    dsp.write_wav(os.path.join(SFX_DIR, "footstep.wav"), dsp.norm_to(step, -14.0, "momentary"), bits=24)

    # 7. imessage_pop.wav — muted wood-marimba tactile chat bubble pop
    t = dsp.tt(0.24)
    f_pop = 490.0 + 360.0 * (1.0 - np.exp(-t / 0.015))
    p1 = np.sin(2 * np.pi * np.cumsum(f_pop) / SR) * (1 - np.exp(-t / 0.002)) * np.exp(-t / 0.028) * 0.7
    dt2 = np.maximum(0.0, t - 0.048)
    f2 = 720.0 + 340.0 * (1.0 - np.exp(-dt2 / 0.012))
    p2 = np.sin(2 * np.pi * np.cumsum(f2) / SR) * np.exp(-dt2 / 0.026) * (t >= 0.048) * 0.55
    pop = _room_fx(dsp.lp(dsp.st(p1 + p2), 3400, 2), seed=107, wet=0.12)
    dsp.write_wav(os.path.join(SFX_DIR, "imessage_pop.wav"), dsp.norm_to(pop, -13.0, "momentary"), bits=24)

    # 8. stamp_thud.wav — heavy desk wood slam + ink pad thump + tail
    t = dsp.tt(0.35)
    wood = np.sin(2 * np.pi * (140 * np.exp(-t / 0.018) + 68) * t) * np.exp(-t / 0.036) * 0.9
    slam = dsp.bp(r.standard_normal(len(t)), 180, 1400, 2) * np.exp(-t / 0.019) * 0.8
    thud = _room_fx(dsp.st(wood + slam), seed=108, wet=0.18)
    dsp.write_wav(os.path.join(SFX_DIR, "stamp_thud.wav"), dsp.norm_to(thud, -11.5, "momentary"), bits=24)

    # 9. whoosh_cut.wav — pitch-swept air whip transition
    t = dsp.tt(0.36)
    nz_low = dsp.bp(r.standard_normal(len(t)), 160, 1100, 2)
    nz_hi = dsp.bp(r.standard_normal(len(t)), 900, 3200, 2)
    env_l = np.sin(np.pi * np.clip(t / 0.36, 0, 1)) ** 1.5
    env_h = np.sin(np.pi * np.clip(t / 0.28, 0, 1)) ** 2.2
    whoosh = _room_fx(dsp.pan(nz_low * env_l * 0.7 + nz_hi * env_h * 0.45, -0.05), seed=109, wet=0.14)
    dsp.write_wav(os.path.join(SFX_DIR, "whoosh_cut.wav"), dsp.norm_to(whoosh, -14.0, "momentary"), bits=24)

    # 10. cctv_static.wav — surveillance relay switch clack + magnetic tape burst
    t = dsp.tt(0.30)
    relay = dsp.bp(r.standard_normal(len(t)), 1700, 6200, 2) * np.exp(-t / 0.014) * 0.72
    clack = np.sin(2 * np.pi * 165 * t) * np.exp(-t / 0.014) * 0.4
    crackle = dsp.hp(r.standard_normal(len(t)), 3200, 2) * np.exp(-t / 0.09) * 0.32
    static = _room_fx(dsp.st(relay + clack + crackle), seed=110, wet=0.15)
    dsp.write_wav(os.path.join(SFX_DIR, "cctv_static.wav"), dsp.norm_to(static, -13.5, "momentary"), bits=24)

    print("SFX_BANK_BUILT:", sorted(os.listdir(SFX_DIR)))


if __name__ == "__main__":
    write_bank()
