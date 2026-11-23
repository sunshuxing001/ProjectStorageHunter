#!/usr/bin/env python3
"""Studio-quality physical-modeling & multi-layer DSP audio asset generator.

Synthesizes and encodes all 9 music & foley SFX assets as 44.1 kHz stereo AAC
(.m4a) files in ``client/assets/resources/audio/`` using only the Python 3
standard library and macOS ``/usr/bin/afconvert``.

Run:
    python3 client/tools/generate_audio_assets.py
"""
from __future__ import annotations

import math
import random
import struct
import subprocess
import tempfile
import wave
from pathlib import Path

SR = 44100
TWO_PI = 2.0 * math.pi
MAX_PEAK_TARGET = 0.85
TOTAL_SIZE_LIMIT_BYTES = 1650 * 1024

ROOT = Path(__file__).resolve().parents[1]
AUDIO_DIR = ROOT / "assets" / "resources" / "audio"


# ---------------------------------------------------------------------------
# Low-level DSP utilities
# ---------------------------------------------------------------------------


def clamp(x: float, lo: float = -1.0, hi: float = 1.0) -> float:
    return lo if x < lo else (hi if x > hi else x)


def soft_sat(x: float, drive: float = 1.0) -> float:
    """Smooth odd-order soft saturation (zero harsh clipping)."""
    y = x * drive
    if y > 2.5:
        return 1.0
    if y < -2.5:
        return -1.0
    # Fast Pade-like rational approximation of tanh(y)
    y2 = y * y
    return y * (27.0 + y2) / (27.0 + 9.0 * y2)


def midi_to_hz(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def make_pink_noise(n: int, rng: random.Random) -> list[float]:
    """Generate normalized pink noise (-3 dB/oct) using Paul Kellet's filter."""
    b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0
    out = [0.0] * n
    rand = rng.uniform
    for i in range(n):
        w = rand(-1.0, 1.0)
        b0 = 0.99886 * b0 + w * 0.0555179
        b1 = 0.99332 * b1 + w * 0.0750759
        b2 = 0.96900 * b2 + w * 0.1538520
        b3 = 0.86650 * b3 + w * 0.3104856
        b4 = 0.55000 * b4 + w * 0.5329522
        b5 = -0.7616 * b5 - w * 0.0168980
        pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362
        b6 = w * 0.115926
        out[i] = pink * 0.14
    return out


def make_brown_noise(n: int, rng: random.Random) -> list[float]:
    """Generate warm DC-stabilized brown noise (-6 dB/oct)."""
    out = [0.0] * n
    acc = 0.0
    rand = rng.uniform
    for i in range(n):
        acc = acc * 0.988 + rand(-1.0, 1.0) * 0.11
        out[i] = acc
    return out


def biquad_coeffs(
    kind: str, fc: float, q: float = 0.707, gain_db: float = 0.0
) -> tuple[float, float, float, float, float]:
    """Compute normalized RBJ biquad coefficients (b0, b1, b2, a1, a2)."""
    fc = clamp(fc, 20.0, SR * 0.45)
    q = max(0.2, q)
    w0 = TWO_PI * fc / SR
    cosw = math.cos(w0)
    sinw = math.sin(w0)
    alpha = sinw / (2.0 * q)

    if kind == "lowpass":
        b0 = (1.0 - cosw) * 0.5
        b1 = 1.0 - cosw
        b2 = b0
        a0 = 1.0 + alpha
        a1 = -2.0 * cosw
        a2 = 1.0 - alpha
    elif kind == "highpass":
        b0 = (1.0 + cosw) * 0.5
        b1 = -(1.0 + cosw)
        b2 = b0
        a0 = 1.0 + alpha
        a1 = -2.0 * cosw
        a2 = 1.0 - alpha
    elif kind == "bandpass":
        b0 = alpha
        b1 = 0.0
        b2 = -alpha
        a0 = 1.0 + alpha
        a1 = -2.0 * cosw
        a2 = 1.0 - alpha
    elif kind == "peaking":
        amp = 10.0 ** (gain_db / 40.0)
        b0 = 1.0 + alpha * amp
        b1 = -2.0 * cosw
        b2 = 1.0 - alpha * amp
        a0 = 1.0 + alpha / amp
        a1 = -2.0 * cosw
        a2 = 1.0 - alpha / amp
    else:
        raise ValueError(f"Unsupported biquad kind: {kind}")

    inv_a0 = 1.0 / a0
    return (b0 * inv_a0, b1 * inv_a0, b2 * inv_a0, a1 * inv_a0, a2 * inv_a0)


def apply_biquad(
    buf: list[float], kind: str, fc: float, q: float = 0.707, gain_db: float = 0.0
) -> list[float]:
    b0, b1, b2, a1, a2 = biquad_coeffs(kind, fc, q, gain_db)
    out = [0.0] * len(buf)
    x1 = x2 = y1 = y2 = 0.0
    for i, x in enumerate(buf):
        y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        x2 = x1
        x1 = x
        y2 = y1
        y1 = y
        out[i] = y
    return out


def apply_swept_bandpass(
    buf: list[float],
    fc_start: float,
    fc_end: float,
    q: float = 1.8,
    curve: float = 1.0,
) -> list[float]:
    """Time-varying bandpass filter using per-block coefficient updates."""
    n = len(buf)
    out = [0.0] * n
    x1 = x2 = y1 = y2 = 0.0
    block = 64
    for start in range(0, n, block):
        end = min(n, start + block)
        t = ((start + end) * 0.5) / max(1, n)
        u = t ** curve
        fc = fc_start * ((fc_end / max(20.0, fc_start)) ** u)
        b0, b1, b2, a1, a2 = biquad_coeffs("bandpass", fc, q)
        for i in range(start, end):
            x = buf[i]
            y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
            x2 = x1
            x1 = x
            y2 = y1
            y1 = y
            out[i] = y
    return out


def mix_mono_to_stereo(
    left: list[float],
    right: list[float],
    mono: list[float],
    offset: int,
    gain: float = 1.0,
    pan: float = 0.0,
) -> None:
    """Equal-power pan mix of a mono source into stereo target buffers."""
    pan_c = clamp(pan, -1.0, 1.0)
    theta = (pan_c + 1.0) * 0.25 * math.pi
    gl = gain * math.cos(theta)
    gr = gain * math.sin(theta)
    n_dst = len(left)
    n_src = len(mono)
    start_dst = max(0, offset)
    end_dst = min(n_dst, offset + n_src)
    if start_dst >= end_dst:
        return
    src_shift = -offset
    for i in range(start_dst, end_dst):
        s = mono[i + src_shift]
        left[i] += s * gl
        right[i] += s * gr


def mix_stereo(
    dst_l: list[float],
    dst_r: list[float],
    src_l: list[float],
    src_r: list[float],
    offset: int,
    gain: float = 1.0,
) -> None:
    n_dst = len(dst_l)
    n_src = min(len(src_l), len(src_r))
    start_dst = max(0, offset)
    end_dst = min(n_dst, offset + n_src)
    if start_dst >= end_dst:
        return
    shift = -offset
    for i in range(start_dst, end_dst):
        j = i + shift
        dst_l[i] += src_l[j] * gain
        dst_r[i] += src_r[j] * gain


def apply_stereo_chorus(
    left: list[float],
    right: list[float],
    depth_ms: float = 2.6,
    base_ms: float = 13.5,
    rate_hz: float = 0.36,
    wet: float = 0.28,
) -> tuple[list[float], list[float]]:
    """Warm stereo chorus with quadrature LFOs and linear delay interpolation."""
    n = len(left)
    max_delay = int((base_ms + depth_ms + 4.0) * SR / 1000.0) + 4
    dl = [0.0] * max_delay
    dr = [0.0] * max_delay
    out_l = [0.0] * n
    out_r = [0.0] * n
    base_samp = base_ms * SR / 1000.0
    depth_samp = depth_ms * SR / 1000.0
    w = TWO_PI * rate_hz / SR
    dry = 1.0 - wet * 0.35
    sin = math.sin
    cos = math.cos
    wi = 0

    for i in range(n):
        xl = left[i]
        xr = right[i]
        dl[wi] = xl
        dr[wi] = xr

        ph = i * w
        d_l = base_samp + depth_samp * sin(ph)
        d_r = base_samp + depth_samp * cos(ph)

        il = int(d_l)
        fl = d_l - il
        idx0 = (wi - il) % max_delay
        idx1 = (idx0 - 1) % max_delay
        cl = dl[idx0] * (1.0 - fl) + dl[idx1] * fl

        ir = int(d_r)
        fr = d_r - ir
        jdx0 = (wi - ir) % max_delay
        jdx1 = (jdx0 - 1) % max_delay
        cr = dr[jdx0] * (1.0 - fr) + dr[jdx1] * fr

        # Slight cross-feed widens the Rhodes image softly
        out_l[i] = xl * dry + (cl * 0.8 + cr * 0.2) * wet
        out_r[i] = xr * dry + (cr * 0.8 + cl * 0.2) * wet
        wi = (wi + 1) % max_delay

    return out_l, out_r


def apply_room_reverb(
    left: list[float],
    right: list[float],
    wet: float = 0.22,
    rt_fb: float = 0.78,
    damp: float = 0.42,
    pre_delay_ms: float = 12.0,
) -> tuple[list[float], list[float]]:
    """Warm stereo early-reflections + damped Schroeder/Moorer room reverb."""
    n = len(left)
    pre_len = max(1, int(pre_delay_ms * SR / 1000.0))
    pre_buf = [0.0] * pre_len

    # 8 stereo Haas early-reflection taps (wood/plaster studio walls)
    er_specs = (
        (5.3, 0.24, -0.55),
        (8.7, 0.21, 0.50),
        (13.1, 0.18, -0.35),
        (17.9, 0.16, 0.38),
        (23.4, 0.13, -0.25),
        (29.8, 0.11, 0.28),
        (35.6, 0.09, -0.18),
        (41.2, 0.07, 0.16),
    )
    er_taps = []
    for ms, g, pan in er_specs:
        d_s = max(1, int(ms * SR / 1000.0))
        th = (pan + 1.0) * 0.25 * math.pi
        er_taps.append((d_s, g * math.cos(th), g * math.sin(th)))
    mono_hist = [0.0] * n

    # Prime comb delay lengths (L/R slightly offset for natural stereo decorrelation)
    c1_len, c2_len, c3_len, c4_len = 1307, 1511, 1723, 1949
    d1_len, d2_len, d3_len, d4_len = 1361, 1559, 1783, 2003
    c1 = [0.0] * c1_len
    c2 = [0.0] * c2_len
    c3 = [0.0] * c3_len
    c4 = [0.0] * c4_len
    d1 = [0.0] * d1_len
    d2 = [0.0] * d2_len
    d3 = [0.0] * d3_len
    d4 = [0.0] * d4_len

    # Two series allpass diffusers per channel
    ap_l1_len, ap_l2_len = 223, 557
    ap_r1_len, ap_r2_len = 241, 587
    apl1 = [0.0] * ap_l1_len
    apl2 = [0.0] * ap_l2_len
    apr1 = [0.0] * ap_r1_len
    apr2 = [0.0] * ap_r2_len

    ic1 = ic2 = ic3 = ic4 = 0
    id1 = id2 = id3 = id4 = 0
    ial1 = ial2 = iar1 = iar2 = 0
    ipre = 0

    lc1 = lc2 = lc3 = lc4 = 0.0
    ld1 = ld2 = ld3 = ld4 = 0.0
    keep = 1.0 - damp
    ap_g = 0.52

    out_l = [0.0] * n
    out_r = [0.0] * n
    er_lp_l = 0.0
    er_lp_r = 0.0

    for i in range(n):
        xl = left[i]
        xr = right[i]
        mono_in = (xl + xr) * 0.5
        mono_hist[i] = mono_in

        er_l = 0.0
        er_r = 0.0
        for d_s, gl, gr in er_taps:
            if i >= d_s:
                s_er = mono_hist[i - d_s]
                er_l += s_er * gl
                er_r += s_er * gr
        er_lp_l = er_lp_l * 0.45 + er_l * 0.55
        er_lp_r = er_lp_r * 0.45 + er_r * 0.55

        delayed_in = pre_buf[ipre]
        pre_buf[ipre] = mono_in
        ipre = (ipre + 1) % pre_len

        # Comb bank L
        o1 = c1[ic1]
        lc1 = o1 * keep + lc1 * damp
        c1[ic1] = delayed_in + lc1 * rt_fb
        ic1 = (ic1 + 1) % c1_len

        o2 = c2[ic2]
        lc2 = o2 * keep + lc2 * damp
        c2[ic2] = delayed_in + lc2 * rt_fb
        ic2 = (ic2 + 1) % c2_len

        o3 = c3[ic3]
        lc3 = o3 * keep + lc3 * damp
        c3[ic3] = delayed_in + lc3 * rt_fb
        ic3 = (ic3 + 1) % c3_len

        o4 = c4[ic4]
        lc4 = o4 * keep + lc4 * damp
        c4[ic4] = delayed_in + lc4 * rt_fb
        ic4 = (ic4 + 1) % c4_len

        sum_l = (o1 + o2 + o3 + o4) * 0.25

        # Comb bank R
        r1 = d1[id1]
        ld1 = r1 * keep + ld1 * damp
        d1[id1] = delayed_in + ld1 * rt_fb
        id1 = (id1 + 1) % d1_len

        r2 = d2[id2]
        ld2 = r2 * keep + ld2 * damp
        d2[id2] = delayed_in + ld2 * rt_fb
        id2 = (id2 + 1) % d2_len

        r3 = d3[id3]
        ld3 = r3 * keep + ld3 * damp
        d3[id3] = delayed_in + ld3 * rt_fb
        id3 = (id3 + 1) % d3_len

        r4 = d4[id4]
        ld4 = r4 * keep + ld4 * damp
        d4[id4] = delayed_in + ld4 * rt_fb
        id4 = (id4 + 1) % d4_len

        sum_r = (r1 + r2 + r3 + r4) * 0.25

        # Allpass diffusion L
        b1 = apl1[ial1]
        v1 = sum_l + b1 * ap_g
        apl1[ial1] = v1
        ial1 = (ial1 + 1) % ap_l1_len
        y1 = b1 - v1 * ap_g

        b2 = apl2[ial2]
        v2 = y1 + b2 * ap_g
        apl2[ial2] = v2
        ial2 = (ial2 + 1) % ap_l2_len
        wet_l = b2 - v2 * ap_g

        # Allpass diffusion R
        rb1 = apr1[iar1]
        rv1 = sum_r + rb1 * ap_g
        apr1[iar1] = rv1
        iar1 = (iar1 + 1) % ap_r1_len
        ry1 = rb1 - rv1 * ap_g

        rb2 = apr2[iar2]
        rv2 = ry1 + rb2 * ap_g
        apr2[iar2] = rv2
        iar2 = (iar2 + 1) % ap_r2_len
        wet_r = rb2 - rv2 * ap_g

        out_l[i] = xl + (er_lp_l * 0.42 + wet_l * 0.86) * wet
        out_r[i] = xr + (er_lp_r * 0.42 + wet_r * 0.86) * wet

    return out_l, out_r


def add_studio_room_bed(
    left: list[float], right: list[float], rng: random.Random, level: float = 0.0028
) -> None:
    """Blend an ultra-quiet (~-50 dBFS) warm stereo studio air floor across a loop."""
    n = min(len(left), len(right))
    if n < 64:
        return
    ov = min(n // 8, int(0.4 * SR))
    p_l = make_pink_noise(n + ov, rng)
    b_r = make_brown_noise(n + ov, rng)
    p_r = make_pink_noise(n + ov, rng)
    bed_l = [p_l[i] * 0.65 + b_r[i] * 0.35 for i in range(n + ov)]
    bed_r = [p_r[i] * 0.65 + b_r[i] * 0.35 for i in range(n + ov)]
    bed_l = apply_biquad(apply_biquad(bed_l, "highpass", 120.0, 0.7), "lowpass", 3000.0, 0.7)
    bed_r = apply_biquad(apply_biquad(bed_r, "highpass", 120.0, 0.7), "lowpass", 3000.0, 0.7)
    bed_l, bed_r = crossfade_loop_overlap(bed_l, bed_r, n)
    for i in range(n):
        left[i] += bed_l[i] * level
        right[i] += bed_r[i] * level


def fold_loop_tail(
    left: list[float], right: list[float], loop_frames: int
) -> tuple[list[float], list[float]]:
    """Wrap overflow tail [loop_frames:] additively back into [0:] seamlessly."""
    out_l = left[:loop_frames]
    out_r = right[:loop_frames]
    extra = len(left) - loop_frames
    if extra > 0:
        for i in range(extra):
            idx = i % loop_frames
            out_l[idx] += left[loop_frames + i]
            out_r[idx] += right[loop_frames + i]
    return out_l, out_r


def crossfade_loop_overlap(
    left: list[float], right: list[float], loop_frames: int
) -> tuple[list[float], list[float]]:
    """Equal-power wrap-around crossfade for stationary/periodic textures."""
    overlap = len(left) - loop_frames
    assert overlap > 0 and overlap < loop_frames
    out_l = left[:loop_frames]
    out_r = right[:loop_frames]
    cos = math.cos
    sin = math.sin
    half_pi = math.pi * 0.5
    inv_ov = 1.0 / overlap
    for i in range(overlap):
        theta = half_pi * (i * inv_ov)
        w_tail = cos(theta)
        w_head = sin(theta)
        out_l[i] = left[loop_frames + i] * w_tail + left[i] * w_head
        out_r[i] = right[loop_frames + i] * w_tail + right[i] * w_head
    return out_l, out_r


def master_stereo(
    left: list[float],
    right: list[float],
    target_peak: float = MAX_PEAK_TARGET,
    is_loop: bool = False,
    fade_in_ms: float = 3.0,
    fade_out_ms: float = 45.0,
    warm_drive: float = 1.15,
) -> tuple[list[float], list[float]]:
    """DC highpass, subtle tape warmth, lookahead peak limiting, and edge fades."""
    n = len(left)
    # 1. Subsonic DC cleanup (28 Hz HPF)
    if is_loop:
        # Warm up HPF state with last 0.2s so circular boundary stays exact
        warm_n = min(n, int(0.2 * SR))
        l_pad = left[-warm_n:] + left
        r_pad = right[-warm_n:] + right
        l_f = apply_biquad(l_pad, "highpass", 28.0, 0.707)[warm_n:]
        r_f = apply_biquad(r_pad, "highpass", 28.0, 0.707)[warm_n:]
    else:
        l_f = apply_biquad(left, "highpass", 28.0, 0.707)
        r_f = apply_biquad(right, "highpass", 28.0, 0.707)

    # 2. Pre-scale so average level sits cleanly before soft saturation + limiter
    raw_peak = 0.0
    for i in range(n):
        al = abs(l_f[i])
        ar = abs(r_f[i])
        if al > raw_peak:
            raw_peak = al
        if ar > raw_peak:
            raw_peak = ar
    if raw_peak < 1e-9:
        return [0.0] * n, [0.0] * n

    pre_scale = 0.92 / raw_peak
    sat_l = [soft_sat(l_f[i] * pre_scale, warm_drive) for i in range(n)]
    sat_r = [soft_sat(r_f[i] * pre_scale, warm_drive) for i in range(n)]

    # 3. Lookahead smooth peak limiter (zero pumping, zero clipping)
    pad = min(n, int(0.015 * SR)) if is_loop else 0
    work_l = (sat_l[-pad:] + sat_l + sat_l[:pad]) if pad else sat_l
    work_r = (sat_r[-pad:] + sat_r + sat_r[:pad]) if pad else sat_r
    nw = len(work_l)

    ceil_lvl = target_peak * 0.98
    env = 1.0
    rel = math.exp(-1.0 / (0.065 * SR))
    atk = math.exp(-1.0 / (0.0025 * SR))
    gains = [1.0] * nw
    look = int(0.003 * SR)

    for i in range(nw):
        pk = max(abs(work_l[i]), abs(work_r[i]))
        if look > 0 and i + look < nw:
            pk_ahead = max(abs(work_l[i + look]), abs(work_r[i + look]))
            if pk_ahead > pk:
                pk = pk_ahead
        desired = (ceil_lvl / pk) if pk > ceil_lvl else 1.0
        if desired < env:
            env = desired + (env - desired) * atk
        else:
            env = desired + (env - desired) * rel
        gains[i] = env

    lim_l = [work_l[i] * gains[i] for i in range(nw)]
    lim_r = [work_r[i] * gains[i] for i in range(nw)]
    if pad:
        lim_l = lim_l[pad : pad + n]
        lim_r = lim_r[pad : pad + n]

    # 4. Final exact peak guard (guaranteed <= target_peak)
    final_pk = max(max(abs(x) for x in lim_l), max(abs(x) for x in lim_r))
    if final_pk > target_peak:
        g = target_peak / final_pk
        lim_l = [x * g for x in lim_l]
        lim_r = [x * g for x in lim_r]
    elif final_pk < target_peak * 0.85:
        g = (target_peak * 0.94) / final_pk
        lim_l = [x * g for x in lim_l]
        lim_r = [x * g for x in lim_r]

    # 5. Clean fade-in/fade-out on non-looping one-shots
    if not is_loop:
        fi = min(n // 4, int(fade_in_ms * SR / 1000.0))
        fo = min(n // 3, int(fade_out_ms * SR / 1000.0))
        for i in range(fi):
            w = 0.5 * (1.0 - math.cos(math.pi * i / max(1, fi)))
            lim_l[i] *= w
            lim_r[i] *= w
        for i in range(fo):
            w = 0.5 * (1.0 + math.cos(math.pi * (i + 1) / max(1, fo)))
            idx = n - fo + i
            lim_l[idx] *= w
            lim_r[idx] *= w

    return lim_l, lim_r


# ---------------------------------------------------------------------------
# Physical-Modeling Instrument Voices
# ---------------------------------------------------------------------------


def synth_karplus_string(
    freq: float,
    dur_s: float,
    gate_s: float,
    brightness: float = 0.62,
    damp_rho: float = 0.9965,
    mute_rho: float = 0.968,
    pluck_hardness: float = 0.45,
    body_type: str = "bass",
    rng: random.Random | None = None,
) -> list[float]:
    """Karplus-Strong plucked acoustic bass or nylon guitar string with wood body."""
    if rng is None:
        rng = random.Random(101)
    n = max(64, int(dur_s * SR))
    gate_n = int(gate_s * SR)

    a = clamp(brightness, 0.15, 0.92)
    b = 1.0 - a
    w = TWO_PI * freq / SR
    d_lp = math.atan2(b * math.sin(w), max(1e-6, 1.0 - b * math.cos(w))) / max(1e-6, w)
    delay_len = max(4.0, (SR / freq) - d_lp)
    d_int = int(delay_len)
    frac = delay_len - d_int
    buf_len = d_int + 4

    # Shaped warm pluck excitation (combination of soft triangle pluck + warm pink noise)
    raw_exc = make_pink_noise(buf_len, rng)
    exc = apply_biquad(raw_exc, "lowpass", min(4800.0, freq * (4.0 + pluck_hardness * 10.0)), 0.7)
    # Mix gentle symmetric triangular finger displacement
    half = max(2, buf_len // 2)
    for i in range(buf_len):
        tri = (i / half) if i < half else ((buf_len - 1 - i) / max(1, buf_len - half))
        exc[i] = exc[i] * (0.45 + 0.55 * pluck_hardness) + (tri * 2.0 - 1.0) * 0.42
    # Remove DC from initial string loop
    mean_exc = sum(exc) / len(exc)
    ring = [x - mean_exc for x in exc]

    out = [0.0] * n
    lp_prev = 0.0
    wi = 0
    atk_n = max(1, int(0.004 * SR))

    for i in range(n):
        idx0 = (wi - d_int) % buf_len
        idx1 = (idx0 - 1) % buf_len
        sample = ring[idx0] * (1.0 - frac) + ring[idx1] * frac
        lp = a * sample + b * lp_prev
        lp_prev = lp
        rho = damp_rho if i < gate_n else mute_rho
        ring[wi] = lp * rho
        wi = (wi + 1) % buf_len
        out[i] = sample

    # Soft finger attack smoothing
    for i in range(min(atk_n, n)):
        out[i] *= i / atk_n

    # Wood body resonance + pickup warmth
    if body_type == "bass":
        out = apply_biquad(out, "peaking", 96.0, 1.2, 4.5)
        out = apply_biquad(out, "peaking", 215.0, 1.4, 2.5)
        out = apply_biquad(out, "lowpass", 920.0, 0.75)
    elif body_type == "staccato_bass":
        out = apply_biquad(out, "peaking", 108.0, 1.3, 4.0)
        out = apply_biquad(out, "peaking", 280.0, 1.2, 2.0)
        out = apply_biquad(out, "lowpass", 1350.0, 0.8)
    elif body_type == "nylon":
        out = apply_biquad(out, "peaking", 125.0, 1.2, 2.8)
        out = apply_biquad(out, "peaking", 290.0, 1.3, 2.2)
        out = apply_biquad(out, "lowpass", 2900.0, 0.7)

    # Smooth tail fade-out to zero
    tail = min(n // 4, int(0.055 * SR))
    for i in range(tail):
        w_f = 0.5 * (1.0 + math.cos(math.pi * (i + 1) / max(1, tail)))
        out[n - tail + i] *= w_f
    return out


def synth_rhodes_note(
    freq: float,
    dur_s: float,
    gate_s: float,
    vel: float = 0.75,
    mode: str = "lush",
    rng: random.Random | None = None,
) -> list[float]:
    """Warm Fender Rhodes electric piano: tine fundamental, felt hammer knock, tube warmth."""
    if rng is not None:
        freq *= 2.0 ** (rng.uniform(-2.0, 2.0) / 1200.0)
    n = max(64, int(dur_s * SR))
    gate_n = int(gate_s * SR)
    out = [0.0] * n
    sin = math.sin
    exp = math.exp

    w1 = TWO_PI * freq / SR
    w2 = w1 * 2.0
    w3 = w1 * 3.0
    w_tine = w1 * 7.02 if mode == "lush" else w1 * 4.01
    w_thump = TWO_PI * 112.0 / SR

    if mode == "lush":
        tau_body = 1.65
        tau_rel = 0.16
        tau_h2 = 0.72
        tau_tine = 0.085
        tine_amt = 0.16 * vel
        h2_amt = 0.24
        h3_amt = 0.075
    else:  # percussive muted clav/Rhodes stab
        tau_body = 0.28
        tau_rel = 0.055
        tau_h2 = 0.14
        tau_tine = 0.045
        tine_amt = 0.24 * vel
        h2_amt = 0.34
        h3_amt = 0.16

    d_body = exp(-1.0 / (tau_body * SR))
    d_rel = exp(-1.0 / (tau_rel * SR))
    d_h2 = exp(-1.0 / (tau_h2 * SR))
    d_tine = exp(-1.0 / (tau_tine * SR))
    d_thump = exp(-1.0 / (0.018 * SR))

    e_body = 1.0
    e_h2 = 1.0
    e_tine = 1.0
    e_thump = 1.0
    atk_n = max(1, int(0.005 * SR))

    knock_n = min(n, int(0.014 * SR)) if rng is not None else 0
    knock = (
        apply_biquad(make_pink_noise(knock_n, rng), "lowpass", 320.0 + 430.0 * clamp(vel, 0.2, 1.0), 0.8)
        if knock_n > 0
        else []
    )

    for i in range(n):
        e_body *= d_body if i < gate_n else d_rel
        e_h2 *= d_h2
        e_tine *= d_tine
        e_thump *= d_thump

        atk = (i / atk_n) if i < atk_n else 1.0
        bend = 1.0 + 0.003 * exp(-i / (0.015 * SR))
        s = (
            sin(i * w1 * bend) * e_body
            + sin(i * w2) * (h2_amt * e_h2 * e_body)
            + sin(i * w3) * (h3_amt * e_h2 * e_body)
            + sin(i * w_tine) * (tine_amt * e_tine)
            + sin(i * w_thump) * (0.09 * vel * e_thump)
        )
        if i < knock_n:
            s += knock[i] * exp(-(i / SR) / 0.0038) * 0.42
        # Subtle asymmetric even-order tube warmth before saturation
        s_tube = s + 0.055 * (s * s) * vel
        out[i] = soft_sat(s_tube * vel, 0.88) * atk

    if mode != "lush":
        out = apply_swept_bandpass(out, 2100.0, 620.0, q=0.85, curve=0.7)
        out = apply_biquad(out, "peaking", freq * 1.0, 1.0, 5.5)
    else:
        out = apply_biquad(out, "lowpass", 3400.0, 0.7)

    tail = min(n // 4, int(0.04 * SR))
    for i in range(tail):
        w_f = 0.5 * (1.0 + math.cos(math.pi * (i + 1) / max(1, tail)))
        out[n - tail + i] *= w_f
    return out


def synth_marimba_note(
    freq: float, dur_s: float = 0.55, vel: float = 0.7, rng: random.Random | None = None
) -> list[float]:
    """Warm wooden marimba/kalimba mallet tone (tuned 1:3.98 bar partials + mallet thud)."""
    r_local = rng or random.Random(int(freq * 10))
    n = max(64, int(dur_s * SR))
    out = [0.0] * n
    sin = math.sin
    exp = math.exp
    w1 = TWO_PI * freq / SR
    w2 = TWO_PI * (freq * 3.98) / SR
    w3 = TWO_PI * (freq * 9.15) / SR
    d1 = exp(-1.0 / (0.24 * SR))
    d2 = exp(-1.0 / (0.055 * SR))
    d3 = exp(-1.0 / (0.012 * SR))
    e1 = e2 = e3 = 1.0
    atk_n = max(1, int(0.0035 * SR))

    mn = min(n, int(0.010 * SR))
    mallet_n = apply_biquad(make_pink_noise(mn, r_local), "bandpass", clamp(freq * 2.4, 380.0, 4200.0), 1.35)

    for i in range(n):
        e1 *= d1
        e2 *= d2
        e3 *= d3
        atk = (i / atk_n) if i < atk_n else 1.0
        sig = (
            sin(i * w1) * e1
            + sin(i * w2) * (0.22 * e2)
            + sin(i * w3) * (0.06 * e3)
        )
        if i < mn:
            sig += mallet_n[i] * exp(-(i / SR) / 0.0022) * 0.55
        out[i] = sig * vel * atk
    out = apply_biquad(out, "peaking", clamp(freq, 140.0, 1800.0), 1.1, 2.2)
    out = apply_biquad(out, "lowpass", 3600.0, 0.7)
    tail = min(n // 4, int(0.03 * SR))
    for i in range(tail):
        w_f = 0.5 * (1.0 + math.cos(math.pi * (i + 1) / max(1, tail)))
        out[n - tail + i] *= w_f
    return out


def synth_vibraphone_note(
    freq: float,
    dur_s: float = 1.15,
    vel: float = 0.72,
    trem_hz: float = 5.0,
    rng: random.Random | None = None,
) -> list[float]:
    """Warm aluminum vibraphone bar with 4.0x overtone, yarn mallet thump, and motor tremolo."""
    r_local = rng or random.Random(int(freq * 13))
    n = max(64, int(dur_s * SR))
    out = [0.0] * n
    sin = math.sin
    exp = math.exp
    w1 = TWO_PI * freq / SR
    w2 = TWO_PI * (freq * 4.0) / SR
    w3 = TWO_PI * (freq * 9.95) / SR
    w_trem = TWO_PI * trem_hz / SR
    trem_ph = rng.uniform(0.0, TWO_PI) if rng is not None else 0.0
    d1 = exp(-1.0 / (0.68 * SR))
    d2 = exp(-1.0 / (0.14 * SR))
    d3 = exp(-1.0 / (0.025 * SR))
    e1 = e2 = e3 = 1.0
    atk_n = max(1, int(0.004 * SR))

    wn = min(n, int(0.012 * SR))
    wool = apply_biquad(make_pink_noise(wn, r_local), "bandpass", 950.0, 1.2)

    for i in range(n):
        e1 *= d1
        e2 *= d2
        e3 *= d3
        atk = (i / atk_n) if i < atk_n else 1.0
        trem = 0.82 + 0.18 * sin(i * w_trem + trem_ph)
        mallet = wool[i] * exp(-(i / SR) / 0.0032) * 0.42 if i < wn else 0.0
        out[i] = (
            (sin(i * w1) * e1 + sin(i * w2) * (0.24 * e2) + sin(i * w3) * (0.06 * e3)) * trem
            + mallet
        ) * vel * atk
    out = apply_biquad(out, "lowpass", 4800.0, 0.7)
    tail = min(n // 4, int(0.045 * SR))
    for i in range(tail):
        w_f = 0.5 * (1.0 + math.cos(math.pi * (i + 1) / max(1, tail)))
        out[n - tail + i] *= w_f
    return out


def synth_jazz_ride(rng: random.Random, accent: float = 0.75, bell: bool = False) -> list[float]:
    """Metallic jazz ride cymbal: inharmonic bronze partials + crisp pink-noise sizzlewash."""
    dur = 0.36
    n = int(dur * SR)
    modes = [
        (542.0, 0.14, 0.080),
        (814.0, 0.12, 0.075),
        (1185.0, 0.18, 0.070),
        (1692.0, 0.22, 0.065),
        (2430.0, 0.24, 0.055),
        (3580.0, 0.19, 0.045),
        (5120.0, 0.14, 0.032),
    ]
    if bell:
        modes.append((2950.0, 0.34, 0.110))
    shimmer = synth_modal_bank(modes, dur, atk_ms=1.2)
    noise = make_pink_noise(n, rng)
    wash = apply_biquad(noise, "bandpass", 3400.0, 1.2)
    wash = apply_biquad(wash, "lowpass", 9200.0, 0.7)
    out = [0.0] * n
    exp = math.exp
    atk_n = max(1, int(0.002 * SR))
    for i in range(n):
        t = i / SR
        atk = (i / atk_n) if i < atk_n else 1.0
        w_env = exp(-t / 0.085) * atk
        out[i] = (shimmer[i] * 0.42 + wash[i] * w_env * 1.35) * accent
    tail = int(0.03 * SR)
    for i in range(tail):
        out[n - tail + i] *= 0.5 * (1.0 + math.cos(math.pi * (i + 1) / tail))
    return out


def synth_warm_pad_chord(
    freqs: list[float],
    dur_s: float,
    fc_low: float = 420.0,
    fc_high: float = 1280.0,
    rng: random.Random | None = None,
) -> tuple[list[float], list[float]]:
    """Silky warm chamber pad swell with delayed vibrato and breathy air formants."""
    r_local = rng or random.Random(int(sum(freqs)))
    n = max(64, int(dur_s * SR))
    l_buf = [0.0] * n
    r_buf = [0.0] * n
    sin = math.sin
    cos = math.cos
    pi = math.pi
    inv_n = 1.0 / max(1, n - 1)
    voice_scale = 0.55 / max(1, len(freqs))
    w_vib = TWO_PI * 4.8 / SR

    for idx, f in enumerate(freqs):
        w_l = TWO_PI * (f * 0.9985) / SR
        w_r = TWO_PI * (f * 1.0015) / SR
        ph_off = idx * 0.7
        for i in range(n):
            u = i * inv_n
            env = (0.5 * (1.0 - cos(TWO_PI * u))) ** 0.85
            vib_d = 0.28 * max(0.0, (u - 0.22) / 0.78) * sin(i * w_vib + idx * 0.9)
            ph_l = i * w_l + ph_off + vib_d
            ph_r = i * w_r + ph_off + 0.4 + vib_d
            sl = (
                sin(ph_l)
                + 0.42 * sin(2.0 * ph_l)
                + 0.18 * sin(3.0 * ph_l)
                + 0.07 * sin(4.0 * ph_l)
            )
            sr_v = (
                sin(ph_r)
                + 0.42 * sin(2.0 * ph_r)
                + 0.18 * sin(3.0 * ph_r)
                + 0.07 * sin(4.0 * ph_r)
            )
            l_buf[i] += sl * env * voice_scale
            r_buf[i] += sr_v * env * voice_scale

    air = make_pink_noise(n, r_local)
    air_f = [
        a + b
        for a, b in zip(
            apply_biquad(air, "bandpass", 480.0, 1.5),
            apply_biquad(air, "bandpass", 1150.0, 1.6),
        )
    ]
    for i in range(n):
        u = i * inv_n
        env = (0.5 * (1.0 - cos(TWO_PI * u))) ** 0.85
        breath = air_f[i] * env * 0.042
        l_buf[i] += breath
        r_buf[i] += breath

    # Smooth filter opening envelope via dual-band blend
    l_lo = apply_biquad(l_buf, "lowpass", fc_low, 0.75)
    r_lo = apply_biquad(r_buf, "lowpass", fc_low, 0.75)
    l_hi = apply_biquad(l_buf, "lowpass", fc_high, 0.75)
    r_hi = apply_biquad(r_buf, "lowpass", fc_high, 0.75)
    for i in range(n):
        u = math.sin(pi * (i * inv_n))
        l_buf[i] = l_lo[i] * (1.0 - u) + l_hi[i] * u
        r_buf[i] = r_lo[i] * (1.0 - u) + r_hi[i] * u
    return l_buf, r_buf


# ---------------------------------------------------------------------------
# Organic Percussion Voices
# ---------------------------------------------------------------------------


def synth_soft_kick(tight: bool = False, pitch_mult: float = 1.0) -> list[float]:
    dur = 0.19 if tight else 0.24
    n = int(dur * SR)
    out = [0.0] * n
    phase = 0.0
    f0 = (122.0 if tight else 108.0) * pitch_mult
    f1 = (48.0 if tight else 44.0) * pitch_mult
    tau_f = 0.038 if tight else 0.052
    tau_a = 0.085 if tight else 0.125
    exp = math.exp
    sin = math.sin
    atk_n = int(0.002 * SR)
    for i in range(n):
        t = i / SR
        freq = f1 + (f0 - f1) * exp(-t / tau_f)
        phase += TWO_PI * freq / SR
        env = exp(-t / tau_a)
        atk = (i / atk_n) if i < atk_n else 1.0
        click = sin(TWO_PI * 190.0 * t) * exp(-t / 0.008) * 0.22
        out[i] = soft_sat((sin(phase) * env + click) * atk, 1.15)
    tail = int(0.02 * SR)
    for i in range(tail):
        out[n - tail + i] *= 0.5 * (1.0 + math.cos(math.pi * (i + 1) / tail))
    return out


def synth_brushed_snare(rng: random.Random, crisp: bool = False) -> list[float]:
    dur = 0.15 if crisp else 0.18
    n = int(dur * SR)
    noise = make_pink_noise(n, rng)
    bp = apply_biquad(noise, "bandpass", 2800.0 if crisp else 2250.0, 1.05)
    bp = apply_biquad(bp, "lowpass", 6200.0, 0.7)
    out = [0.0] * n
    exp = math.exp
    sin = math.sin
    atk_n = int((0.005 if crisp else 0.014) * SR)
    tau = 0.042 if crisp else 0.062
    for i in range(n):
        t = i / SR
        atk = (i / atk_n) if i < atk_n else 1.0
        env = exp(-t / tau) * atk
        shell = sin(TWO_PI * (198.0 if crisp else 172.0) * t) * exp(-t / 0.032) * 0.28
        out[i] = bp[i] * env * 1.45 + shell
    tail = int(0.02 * SR)
    for i in range(tail):
        out[n - tail + i] *= 0.5 * (1.0 + math.cos(math.pi * (i + 1) / tail))
    return out


def synth_shaker(rng: random.Random, accent: float = 1.0) -> list[float]:
    dur = 0.085
    n = int(dur * SR)
    noise = make_pink_noise(n, rng)
    bp = apply_biquad(noise, "bandpass", 5400.0, 1.45)
    bp = apply_biquad(bp, "lowpass", 8200.0, 0.7)
    out = [0.0] * n
    exp = math.exp
    atk_n = int(0.012 * SR)
    for i in range(n):
        t = i / SR
        atk = (i / atk_n) if i < atk_n else 1.0
        env = exp(-t / 0.022) * atk
        out[i] = bp[i] * env * 1.35 * accent
    tail = int(0.012 * SR)
    for i in range(tail):
        out[n - tail + i] *= 0.5 * (1.0 + math.cos(math.pi * (i + 1) / tail))
    return out


def synth_woodblock(freq: float = 840.0, vel: float = 0.7) -> list[float]:
    dur = 0.075
    n = int(dur * SR)
    out = [0.0] * n
    sin = math.sin
    exp = math.exp
    w1 = TWO_PI * freq / SR
    w2 = TWO_PI * (freq * 1.82) / SR
    atk_n = int(0.0015 * SR)
    for i in range(n):
        t = i / SR
        atk = (i / atk_n) if i < atk_n else 1.0
        e1 = exp(-t / 0.021)
        e2 = exp(-t / 0.010)
        out[i] = (sin(i * w1) * e1 + 0.38 * sin(i * w2) * e2) * vel * atk
    tail = int(0.01 * SR)
    for i in range(tail):
        out[n - tail + i] *= 0.5 * (1.0 + math.cos(math.pi * (i + 1) / tail))
    return out


def synth_modal_bank(
    modes: list[tuple[float, float, float]], dur_s: float, atk_ms: float = 1.5
) -> list[float]:
    """Synthesize a damped modal resonator bank: modes = [(freq_hz, amp, decay_s)]."""
    n = max(32, int(dur_s * SR))
    out = [0.0] * n
    sin = math.sin
    exp = math.exp
    atk_n = max(1, int(atk_ms * SR / 1000.0))

    for freq, amp, decay_s in modes:
        w = TWO_PI * freq / SR
        d = exp(-1.0 / max(1e-4, decay_s * SR))
        env = amp
        # Cutoff when mode drops below -80 dB for speed
        active_n = min(n, int(decay_s * 9.2 * SR) + 1)
        for i in range(active_n):
            out[i] += sin(i * w) * env
            env *= d

    for i in range(min(atk_n, n)):
        out[i] *= i / atk_n
    tail = min(n // 4, int(0.02 * SR))
    for i in range(tail):
        out[n - tail + i] *= 0.5 * (1.0 + math.cos(math.pi * (i + 1) / max(1, tail)))
    return out


# ---------------------------------------------------------------------------
# Track Builders
# ---------------------------------------------------------------------------


def build_bgm_workshop_chill() -> tuple[list[float], list[float]]:
    """1. bgm_workshop_chill.m4a: 48.0s seamless 3-part A-B-C loop at 120 BPM (24 bars)."""
    rng = random.Random(202601)
    loop_s = 48.0
    tail_s = 3.0
    loop_frames = int(round(loop_s * SR))
    total_frames = int(round((loop_s + tail_s) * SR))

    bass_l = [0.0] * total_frames
    bass_r = [0.0] * total_frames
    keys_l = [0.0] * total_frames
    keys_r = [0.0] * total_frames
    mel_l = [0.0] * total_frames
    mel_r = [0.0] * total_frames
    pad_l = [0.0] * total_frames
    pad_r = [0.0] * total_frames
    perc_l = [0.0] * total_frames
    perc_r = [0.0] * total_frames

    beat_s = 0.5  # 120 BPM -> 2.0s per bar -> 48.0s for 24 bars
    swing_s = 0.016

    # Section A (Bars 0-7): Warm F-major jazz-lofi restoration groove
    bars_a = [
        # Bar 1: Gm9
        (
            [(0.0, 43, 1.35, 1.15, 0.85), (1.5, 43, 0.5, 0.42, 0.62), (2.0, 50, 0.9, 0.78, 0.72), (3.5, 48, 0.45, 0.38, 0.65)],
            [(0.0, [53, 57, 58, 62, 69], 2.1, 1.75, 0.56), (2.5, [53, 58, 62, 69], 0.95, 0.75, 0.38)],
            [(0.5, 74, 0.52), (1.5, 77, 0.62), (2.5, 81, 0.58)],
        ),
        # Bar 2: C13
        (
            [(0.0, 48, 1.35, 1.15, 0.86), (1.5, 48, 0.5, 0.42, 0.62), (2.0, 43, 0.9, 0.78, 0.70), (3.5, 45, 0.45, 0.38, 0.66)],
            [(0.0, [52, 57, 58, 62, 67], 2.1, 1.75, 0.56), (2.5, [52, 57, 62, 67], 0.95, 0.75, 0.36)],
            [(0.0, 79, 0.65), (2.0, 76, 0.54), (3.0, 74, 0.58)],
        ),
        # Bar 3: Fmaj9
        (
            [(0.0, 41, 1.35, 1.15, 0.86), (1.5, 48, 0.5, 0.42, 0.62), (2.0, 53, 0.9, 0.78, 0.72), (3.5, 52, 0.45, 0.38, 0.64)],
            [(0.0, [52, 55, 57, 60, 67], 2.1, 1.75, 0.58), (2.5, [53, 57, 60, 67], 0.95, 0.75, 0.38)],
            [(0.5, 72, 0.55), (1.5, 76, 0.60), (3.0, 79, 0.64)],
        ),
        # Bar 4: Dm9
        (
            [(0.0, 50, 1.35, 1.15, 0.85), (1.5, 45, 0.5, 0.42, 0.62), (2.0, 50, 0.9, 0.78, 0.70), (3.5, 48, 0.45, 0.38, 0.65)],
            [(0.0, [53, 57, 60, 64], 2.1, 1.75, 0.56), (2.5, [53, 57, 60, 64], 0.95, 0.75, 0.37)],
            [(0.0, 77, 0.62), (1.5, 76, 0.52), (2.5, 72, 0.56)],
        ),
        # Bar 5: Bbmaj9
        (
            [(0.0, 46, 1.35, 1.15, 0.86), (1.5, 46, 0.5, 0.42, 0.62), (2.0, 53, 0.9, 0.78, 0.72), (3.5, 50, 0.45, 0.38, 0.64)],
            [(0.0, [53, 57, 60, 62, 69], 2.1, 1.75, 0.56), (2.5, [57, 60, 62, 69], 0.95, 0.75, 0.38)],
            [(0.5, 74, 0.55), (2.0, 77, 0.62), (3.0, 81, 0.60)],
        ),
        # Bar 6: Am7 -> D9
        (
            [(0.0, 45, 1.1, 0.95, 0.84), (1.5, 45, 0.45, 0.38, 0.60), (2.0, 38, 1.1, 0.95, 0.85), (3.5, 42, 0.45, 0.38, 0.66)],
            [(0.0, [55, 60, 64, 67], 1.15, 0.95, 0.54), (2.0, [54, 60, 64, 69], 1.25, 1.05, 0.55)],
            [(0.0, 79, 0.60), (2.5, 76, 0.58)],
        ),
        # Bar 7: Gm9
        (
            [(0.0, 43, 1.35, 1.15, 0.86), (1.5, 43, 0.5, 0.42, 0.62), (2.0, 50, 0.9, 0.78, 0.72), (3.5, 46, 0.45, 0.38, 0.64)],
            [(0.0, [53, 57, 58, 62, 69], 2.1, 1.75, 0.56), (2.5, [53, 58, 62, 69], 0.95, 0.75, 0.38)],
            [(0.5, 74, 0.54), (1.5, 77, 0.60), (2.5, 81, 0.58)],
        ),
        # Bar 8: C9sus4 -> C13 turnaround
        (
            [(0.0, 48, 1.1, 0.95, 0.85), (1.5, 48, 0.45, 0.38, 0.60), (2.0, 43, 0.9, 0.75, 0.72), (3.5, 42, 0.45, 0.38, 0.66)],
            [(0.0, [53, 58, 62, 67], 1.15, 0.95, 0.54), (2.0, [52, 58, 62, 69], 1.25, 1.05, 0.56)],
            [(0.0, 79, 0.58), (1.5, 77, 0.52), (3.0, 74, 0.62)],
        ),
    ]

    # Section B (Bars 8-15): Craftsman acoustic nylon interlude
    bars_b = [
        # Bar 9: Am9
        (
            [(0.0, 45, 1.5, 1.3, 0.82), (2.0, 52, 0.9, 0.78, 0.68), (3.5, 48, 0.45, 0.38, 0.62)],
            [(0.0, [55, 59, 60, 64, 67], 2.2, 1.85, 0.50)],
            [(0.5, 76, 0.56), (1.5, 79, 0.62), (2.5, 83, 0.58), (3.5, 79, 0.50)],
        ),
        # Bar 10: D9
        (
            [(0.0, 50, 1.5, 1.3, 0.84), (2.0, 45, 0.9, 0.75, 0.68), (3.5, 48, 0.45, 0.38, 0.60)],
            [(0.0, [54, 57, 60, 64, 69], 2.2, 1.85, 0.52)],
            [(0.0, 78, 0.62), (1.5, 76, 0.54), (2.5, 74, 0.60)],
        ),
        # Bar 11: Gm9
        (
            [(0.0, 43, 1.5, 1.3, 0.84), (2.0, 50, 0.9, 0.78, 0.70), (3.5, 46, 0.45, 0.38, 0.62)],
            [(0.0, [53, 57, 58, 62, 69], 2.2, 1.85, 0.52)],
            [(0.5, 74, 0.58), (1.5, 77, 0.64), (2.5, 81, 0.58), (3.5, 77, 0.52)],
        ),
        # Bar 12: C13
        (
            [(0.0, 48, 1.5, 1.3, 0.85), (2.0, 43, 0.9, 0.75, 0.70), (3.5, 45, 0.45, 0.38, 0.64)],
            [(0.0, [52, 57, 58, 62, 67], 2.2, 1.85, 0.54)],
            [(0.0, 79, 0.64), (1.5, 76, 0.55), (3.0, 72, 0.60)],
        ),
        # Bar 13: Fmaj9
        (
            [(0.0, 41, 1.5, 1.3, 0.84), (2.0, 48, 0.9, 0.78, 0.70), (3.5, 53, 0.45, 0.38, 0.64)],
            [(0.0, [52, 55, 57, 60, 67], 2.2, 1.85, 0.52)],
            [(0.5, 76, 0.58), (1.5, 79, 0.62), (2.5, 84, 0.64)],
        ),
        # Bar 14: Bm7b5 -> E7b9
        (
            [(0.0, 47, 1.1, 0.95, 0.82), (2.0, 40, 1.1, 0.95, 0.84), (3.5, 44, 0.45, 0.38, 0.62)],
            [(0.0, [53, 57, 59, 62], 1.15, 0.95, 0.48), (2.0, [53, 56, 59, 64], 1.25, 1.05, 0.50)],
            [(0.0, 81, 0.60), (2.0, 77, 0.62), (3.0, 76, 0.56)],
        ),
        # Bar 15: Am9 -> D7alt
        (
            [(0.0, 45, 1.1, 0.95, 0.82), (2.0, 38, 1.1, 0.95, 0.84), (3.5, 42, 0.45, 0.38, 0.64)],
            [(0.0, [55, 59, 60, 64], 1.15, 0.95, 0.50), (2.0, [54, 58, 60, 63], 1.25, 1.05, 0.52)],
            [(0.5, 76, 0.56), (2.0, 75, 0.58), (3.0, 72, 0.56)],
        ),
        # Bar 16: Gm9 -> C13 lift back
        (
            [(0.0, 43, 1.1, 0.95, 0.84), (2.0, 48, 1.1, 0.95, 0.85), (3.5, 43, 0.45, 0.38, 0.64)],
            [(0.0, [53, 58, 62, 69], 1.15, 0.95, 0.52), (2.0, [52, 57, 58, 67], 1.25, 1.05, 0.54)],
            [(0.0, 74, 0.60), (1.5, 77, 0.58), (3.0, 79, 0.64)],
        ),
    ]

    # Section C (Bars 16-23): Golden polish shimmer bridge with vibraphone & warm pad
    bars_c = [
        # Bar 17: Bbmaj9
        (
            [(0.0, 46, 1.35, 1.15, 0.86), (1.5, 46, 0.5, 0.42, 0.62), (2.0, 53, 0.9, 0.78, 0.72), (3.5, 50, 0.45, 0.38, 0.64)],
            [(0.0, [53, 57, 60, 62, 69], 2.1, 1.75, 0.54), (2.5, [57, 60, 62, 69], 0.95, 0.75, 0.38)],
            [(0.0, 81, 0.62), (1.5, 84, 0.58), (3.0, 79, 0.60)],
        ),
        # Bar 18: Bbm6 (warm nostalgic shift)
        (
            [(0.0, 46, 1.35, 1.15, 0.85), (1.5, 49, 0.5, 0.42, 0.60), (2.0, 53, 0.9, 0.78, 0.70), (3.5, 48, 0.45, 0.38, 0.62)],
            [(0.0, [53, 55, 61, 65], 2.1, 1.75, 0.54), (2.5, [55, 61, 65], 0.95, 0.75, 0.36)],
            [(0.5, 77, 0.60), (2.0, 79, 0.58), (3.0, 81, 0.62)],
        ),
        # Bar 19: Am7
        (
            [(0.0, 45, 1.35, 1.15, 0.84), (1.5, 45, 0.5, 0.42, 0.60), (2.0, 52, 0.9, 0.78, 0.70), (3.5, 48, 0.45, 0.38, 0.64)],
            [(0.0, [55, 59, 60, 64, 67], 2.1, 1.75, 0.54), (2.5, [55, 60, 64, 67], 0.95, 0.75, 0.38)],
            [(0.0, 84, 0.64), (1.5, 81, 0.56), (3.0, 79, 0.58)],
        ),
        # Bar 20: D9
        (
            [(0.0, 38, 1.35, 1.15, 0.86), (1.5, 45, 0.5, 0.42, 0.62), (2.0, 50, 0.9, 0.78, 0.72), (3.5, 42, 0.45, 0.38, 0.64)],
            [(0.0, [54, 57, 60, 64, 69], 2.1, 1.75, 0.55), (2.5, [54, 60, 64, 69], 0.95, 0.75, 0.38)],
            [(0.5, 78, 0.58), (2.0, 81, 0.62), (3.0, 76, 0.56)],
        ),
        # Bar 21: Gm9
        (
            [(0.0, 43, 1.35, 1.15, 0.86), (1.5, 43, 0.5, 0.42, 0.62), (2.0, 50, 0.9, 0.78, 0.72), (3.5, 48, 0.45, 0.38, 0.65)],
            [(0.0, [53, 57, 58, 62, 69], 2.1, 1.75, 0.56), (2.5, [53, 58, 62, 69], 0.95, 0.75, 0.38)],
            [(0.0, 77, 0.62), (1.5, 81, 0.64), (3.0, 84, 0.60)],
        ),
        # Bar 22: C9sus4
        (
            [(0.0, 48, 1.35, 1.15, 0.86), (1.5, 48, 0.5, 0.42, 0.62), (2.0, 43, 0.9, 0.78, 0.70), (3.5, 45, 0.45, 0.38, 0.64)],
            [(0.0, [53, 58, 62, 67], 2.1, 1.75, 0.55), (2.5, [53, 58, 62, 67], 0.95, 0.75, 0.38)],
            [(0.5, 81, 0.60), (2.0, 79, 0.58), (3.0, 77, 0.58)],
        ),
        # Bar 23: Fmaj9 -> D7b9
        (
            [(0.0, 41, 1.1, 0.95, 0.86), (2.0, 38, 1.1, 0.95, 0.84), (3.5, 42, 0.45, 0.38, 0.64)],
            [(0.0, [52, 57, 60, 67], 1.15, 0.95, 0.56), (2.0, [54, 57, 60, 63], 1.25, 1.05, 0.54)],
            [(0.0, 76, 0.60), (1.5, 79, 0.56), (3.0, 78, 0.60)],
        ),
        # Bar 24: Gm9 -> C13 resolve cleanly to Bar 1 Gm9
        (
            [(0.0, 43, 1.1, 0.95, 0.86), (2.0, 48, 1.1, 0.95, 0.86), (3.5, 42, 0.45, 0.38, 0.66)],
            [(0.0, [53, 58, 62, 69], 1.15, 0.95, 0.54), (2.0, [52, 58, 62, 67], 1.25, 1.05, 0.56)],
            [(0.5, 74, 0.58), (2.0, 77, 0.62), (3.0, 72, 0.62)],
        ),
    ]

    all_bars = bars_a + bars_b + bars_c
    kick_samples = [synth_soft_kick(tight=False, pitch_mult=m) for m in (0.985, 1.0, 1.015)]

    for bar_idx, (bass_events, chord_events, mel_events) in enumerate(all_bars):
        bar_t = bar_idx * 4.0 * beat_s
        section = bar_idx // 8  # 0: A, 1: B, 2: C

        # Upright Karplus-Strong bassline
        for b, midi, dur, gate, vel in bass_events:
            is_off = abs((b % 1.0) - 0.5) < 0.05
            t = max(0.0, bar_t + b * beat_s + (swing_s if is_off else 0.0) + rng.uniform(-0.003, 0.003))
            v_hum = vel * rng.uniform(0.95, 1.05)
            note = synth_karplus_string(
                midi_to_hz(midi), dur, gate, brightness=0.64, damp_rho=0.9965,
                mute_rho=0.960, pluck_hardness=0.44, body_type="staccato_bass", rng=rng
            )
            mix_mono_to_stereo(bass_l, bass_r, note, int(t * SR), gain=0.31 * v_hum, pan=-0.05)

        # Lush Rhodes chord voicings
        chord_gain = 0.19 if section == 1 else 0.22
        for b, midis, dur, gate, vel in chord_events:
            t_base = bar_t + b * beat_s + rng.uniform(-0.002, 0.003)
            for idx, midi in enumerate(midis):
                t = max(0.0, t_base + idx * 0.022 + rng.uniform(-0.002, 0.002))
                voice = synth_rhodes_note(
                    midi_to_hz(midi), dur, gate,
                    vel=vel * (0.94 if idx > 2 else 1.0) * rng.uniform(0.95, 1.05),
                    mode="lush", rng=rng
                )
                pan = -0.24 + (idx / max(1, len(midis) - 1)) * 0.48
                mix_mono_to_stereo(keys_l, keys_r, voice, int(t * SR), gain=chord_gain, pan=pan)

        # Section-differentiated melody voices (A: Marimba+Nylon, B: Nylon guitar lead, C: Vibraphone)
        for idx, (b, midi, vel) in enumerate(mel_events):
            is_off = abs((b % 1.0) - 0.5) < 0.05
            t = max(0.0, bar_t + b * beat_s + (swing_s if is_off else 0.0) + rng.uniform(-0.004, 0.004))
            v_hum = vel * rng.uniform(0.94, 1.06)
            if section == 0:
                mar = synth_marimba_note(midi_to_hz(midi), dur_s=0.68, vel=v_hum, rng=rng)
                mix_mono_to_stereo(mel_l, mel_r, mar, int(t * SR), gain=0.26, pan=0.22 if idx % 2 == 0 else -0.18)
                if idx == 0:
                    nyl = synth_karplus_string(
                        midi_to_hz(midi - 12), 0.72, 0.58, brightness=0.76,
                        damp_rho=0.9955, mute_rho=0.96, pluck_hardness=0.45, body_type="nylon", rng=rng
                    )
                    mix_mono_to_stereo(mel_l, mel_r, nyl, int((t + 0.004) * SR), gain=0.14, pan=-0.24)
            elif section == 1:
                nyl = synth_karplus_string(
                    midi_to_hz(midi - 12), 0.92, 0.76, brightness=0.79,
                    damp_rho=0.9960, mute_rho=0.965, pluck_hardness=0.50, body_type="nylon", rng=rng
                )
                mix_mono_to_stereo(mel_l, mel_r, nyl, int(t * SR), gain=0.31 * v_hum, pan=-0.16 if idx % 2 == 0 else 0.18)
            else:
                vibe = synth_vibraphone_note(midi_to_hz(midi), dur_s=1.05, vel=v_hum, trem_hz=5.0, rng=rng)
                mix_mono_to_stereo(mel_l, mel_r, vibe, int(t * SR), gain=0.25, pan=0.24 if idx % 2 == 0 else -0.22)

        # Lo-fi brushed drum pocket (Section B thins out kick for intimate breathing room)
        kicks = ((0.0, 0.24), (2.5, 0.17)) if section == 1 else ((0.0, 0.28), (1.75, 0.17), (2.5, 0.21))
        for k_idx, (kb, kv) in enumerate(kicks):
            t = max(0.0, bar_t + kb * beat_s + rng.uniform(-0.002, 0.002))
            mix_mono_to_stereo(
                perc_l, perc_r, kick_samples[(bar_idx + k_idx) % 3],
                int(t * SR), gain=kv * rng.uniform(0.94, 1.06), pan=0.0
            )
        for sb in (1.0, 3.0):
            t = bar_t + sb * beat_s + rng.uniform(-0.004, 0.004)
            sn = synth_brushed_snare(rng, crisp=(section == 2))
            mix_mono_to_stereo(
                perc_l, perc_r, sn, int(t * SR),
                gain=(0.20 if section == 1 else 0.22) * rng.uniform(0.94, 1.06), pan=-0.12
            )
        for step in range(8):
            b = step * 0.5
            is_off = step % 2 == 1
            t = max(0.0, bar_t + b * beat_s + (swing_s if is_off else 0.0) + rng.uniform(-0.002, 0.002))
            acc = (0.45 if is_off else 0.78) * rng.uniform(0.93, 1.07)
            if bar_idx % 2 == 1 and step == 7:
                acc = 0.90
            sh = synth_shaker(rng, accent=acc)
            mix_mono_to_stereo(perc_l, perc_r, sh, int(t * SR), gain=0.11 if section == 1 else 0.14, pan=0.26)

    # Warm lush stereo pads swelling in Section C (Bars 16-17 and Bars 20-21)
    pad1_l, pad1_r = synth_warm_pad_chord(
        [midi_to_hz(m) for m in (53, 58, 62, 69)], dur_s=4.0, fc_low=380.0, fc_high=1320.0, rng=rng
    )
    mix_stereo(pad_l, pad_r, pad1_l, pad1_r, int(16.0 * 4.0 * beat_s * SR), gain=0.24)
    pad2_l, pad2_r = synth_warm_pad_chord(
        [midi_to_hz(m) for m in (53, 57, 60, 67)], dur_s=4.0, fc_low=400.0, fc_high=1420.0, rng=rng
    )
    mix_stereo(pad_l, pad_r, pad2_l, pad2_r, int(20.0 * 4.0 * beat_s * SR), gain=0.26)

    # Exact integer-cycle Rhodes tremolo (3.75 Hz = 180 cycles) & chorus (0.375 Hz = 18 cycles) in 48.0s
    w_trem = TWO_PI * 3.75 / SR
    sin = math.sin
    for i in range(total_frames):
        tr = sin(i * w_trem) * 0.14
        keys_l[i] *= 1.0 + tr
        keys_r[i] *= 1.0 - tr

    keys_l, keys_r = apply_stereo_chorus(keys_l, keys_r, depth_ms=2.4, base_ms=13.0, rate_hz=0.375, wet=0.28)
    keys_l, keys_r = apply_room_reverb(keys_l, keys_r, wet=0.26, rt_fb=0.78, damp=0.42, pre_delay_ms=14.0)
    mel_l, mel_r = apply_room_reverb(mel_l, mel_r, wet=0.25, rt_fb=0.76, damp=0.40, pre_delay_ms=10.0)
    pad_l, pad_r = apply_room_reverb(pad_l, pad_r, wet=0.28, rt_fb=0.80, damp=0.44, pre_delay_ms=18.0)
    perc_l, perc_r = apply_room_reverb(perc_l, perc_r, wet=0.10, rt_fb=0.68, damp=0.48, pre_delay_ms=8.0)

    mix_l = [bass_l[i] + keys_l[i] + mel_l[i] + pad_l[i] + perc_l[i] for i in range(total_frames)]
    mix_r = [bass_r[i] + keys_r[i] + mel_r[i] + pad_r[i] + perc_r[i] for i in range(total_frames)]

    mix_l, mix_r = fold_loop_tail(mix_l, mix_r, loop_frames)
    add_studio_room_bed(mix_l, mix_r, rng, level=0.0026)
    warm_n = min(loop_frames, int(0.15 * SR))
    mix_l = apply_biquad(mix_l[-warm_n:] + mix_l, "lowpass", 7800.0, 0.65)[warm_n:]
    mix_r = apply_biquad(mix_r[-warm_n:] + mix_r, "lowpass", 7800.0, 0.65)[warm_n:]
    return master_stereo(mix_l, mix_r, target_peak=0.84, is_loop=True, warm_drive=1.14)


def build_bgm_auction_tension() -> tuple[list[float], list[float]]:
    """2. bgm_auction_tension.m4a: 38.4s seamless 3-part A-B-C loop at 150 BPM (24 bars)."""
    rng = random.Random(202602)
    loop_s = 38.4
    tail_s = 2.6
    loop_frames = int(round(loop_s * SR))
    total_frames = int(round((loop_s + tail_s) * SR))

    bass_l = [0.0] * total_frames
    bass_r = [0.0] * total_frames
    keys_l = [0.0] * total_frames
    keys_r = [0.0] * total_frames
    mel_l = [0.0] * total_frames
    mel_r = [0.0] * total_frames
    pad_l = [0.0] * total_frames
    pad_r = [0.0] * total_frames
    perc_l = [0.0] * total_frames
    perc_r = [0.0] * total_frames

    beat_s = 0.4  # 150 BPM -> 1.6s per bar -> 38.4s for 24 bars
    swing_s = 0.008

    # Section A (Bars 0-7): Stealthy D-Dorian locker scan groove
    bars_a = [
        ([(0.0, 38), (0.5, 38), (1.5, 45), (2.0, 48), (2.5, 45), (3.0, 38), (3.5, 41)], [53, 57, 60, 64], []),
        ([(0.0, 38), (0.5, 45), (1.5, 48), (2.0, 43), (2.5, 50), (3.0, 43), (3.5, 41)], [53, 57, 60, 67], []),
        ([(0.0, 43), (0.5, 43), (1.5, 50), (2.0, 53), (2.5, 50), (3.0, 43), (3.5, 46)], [53, 58, 62, 65], []),
        ([(0.0, 45), (0.5, 45), (1.5, 52), (2.0, 48), (2.5, 45), (3.0, 43), (3.5, 40)], [55, 61, 64, 72], []),
        ([(0.0, 38), (0.5, 38), (1.5, 45), (2.0, 50), (2.5, 48), (3.0, 45), (3.5, 43)], [53, 57, 60, 64], []),
        ([(0.0, 46), (0.5, 46), (1.5, 53), (2.0, 50), (2.5, 46), (3.0, 48), (3.5, 46)], [53, 57, 62, 65], []),
        ([(0.0, 43), (0.5, 43), (1.5, 50), (2.0, 53), (2.5, 50), (3.0, 46), (3.5, 43)], [53, 58, 62, 69], []),
        ([(0.0, 45), (0.5, 45), (1.5, 48), (2.0, 45), (2.5, 43), (3.0, 44), (3.5, 45)], [55, 58, 61, 64], []),
    ]

    # Section B (Bars 8-15): Mystery harmonic climb with nylon pluck hints
    bars_b = [
        ([(0.0, 38), (0.5, 45), (1.5, 50), (2.0, 48), (2.5, 45), (3.0, 43), (3.5, 41)], [53, 57, 60, 64], [(0.5, 69), (1.5, 72), (3.0, 74)]),
        ([(0.0, 43), (0.5, 50), (1.5, 53), (2.0, 50), (2.5, 46), (3.0, 43), (3.5, 45)], [53, 58, 62, 69], [(0.5, 70), (2.0, 74), (3.0, 77)]),
        ([(0.0, 48), (0.5, 48), (1.5, 55), (2.0, 52), (2.5, 48), (3.0, 46), (3.5, 43)], [52, 58, 62, 67], [(0.5, 72), (1.5, 76), (3.0, 79)]),
        ([(0.0, 41), (0.5, 48), (1.5, 53), (2.0, 45), (2.5, 52), (3.0, 49), (3.5, 45)], [53, 57, 60, 64], [(0.5, 76), (2.5, 75), (3.5, 72)]),
        ([(0.0, 46), (0.5, 46), (1.5, 53), (2.0, 50), (2.5, 46), (3.0, 45), (3.5, 43)], [53, 57, 62, 65], [(0.5, 74), (1.5, 77), (3.0, 81)]),
        ([(0.0, 43), (0.5, 43), (1.5, 50), (2.0, 46), (2.5, 43), (3.0, 41), (3.5, 40)], [53, 58, 62, 67], [(0.5, 77), (2.0, 74), (3.0, 70)]),
        ([(0.0, 40), (0.5, 46), (1.5, 50), (2.0, 46), (2.5, 43), (3.0, 45), (3.5, 43)], [55, 58, 62, 64], [(0.5, 74), (2.0, 72), (3.0, 69)]),
        ([(0.0, 45), (0.5, 45), (1.5, 52), (2.0, 49), (2.5, 45), (3.0, 43), (3.5, 45)], [55, 61, 64, 70], [(0.5, 73), (1.5, 76), (3.0, 79)]),
    ]

    # Section C (Bars 16-23): Final Gavel Showdown octave pulse + marimba tension motif
    bars_c = [
        ([(0.0, 38), (0.5, 50), (1.5, 45), (2.0, 38), (2.5, 50), (3.0, 48), (3.5, 45)], [53, 57, 60, 64], [(0.0, 74), (1.5, 77), (2.5, 81), (3.5, 79)]),
        ([(0.0, 46), (0.5, 58), (1.5, 53), (2.0, 46), (2.5, 53), (3.0, 50), (3.5, 46)], [53, 57, 62, 69], [(0.5, 82), (2.0, 81), (3.0, 77)]),
        ([(0.0, 43), (0.5, 55), (1.5, 50), (2.0, 43), (2.5, 50), (3.0, 48), (3.5, 46)], [53, 58, 62, 65], [(0.0, 77), (1.5, 81), (2.5, 82), (3.5, 79)]),
        ([(0.0, 45), (0.5, 57), (1.5, 52), (2.0, 45), (2.5, 52), (3.0, 48), (3.5, 45)], [55, 61, 64, 70], [(0.5, 76), (2.0, 79), (3.0, 81)]),
        ([(0.0, 38), (0.5, 50), (1.5, 48), (2.0, 41), (2.5, 53), (3.0, 48), (3.5, 45)], [53, 57, 60, 69], [(0.0, 81), (1.5, 79), (2.5, 77), (3.5, 74)]),
        ([(0.0, 43), (0.5, 55), (1.5, 50), (2.0, 46), (2.5, 53), (3.0, 50), (3.5, 46)], [53, 58, 62, 67], [(0.5, 79), (2.0, 82), (3.0, 81)]),
        ([(0.0, 40), (0.5, 52), (1.5, 46), (2.0, 43), (2.5, 50), (3.0, 45), (3.5, 43)], [55, 58, 62, 67], [(0.0, 77), (1.5, 76), (2.5, 74), (3.5, 72)]),
        ([(0.0, 45), (0.5, 45), (1.5, 52), (2.0, 48), (2.5, 45), (3.0, 44), (3.5, 45)], [55, 61, 64, 67], [(0.0, 73), (1.5, 76), (2.5, 79), (3.5, 81)]),
    ]

    bar_specs = bars_a + bars_b + bars_c
    kick_samples = [synth_soft_kick(tight=True, pitch_mult=m) for m in (0.985, 1.0, 1.015)]
    wb_lo_rr = [synth_woodblock(780.0 * m, vel=0.68) for m in (0.98, 1.0, 1.02)]
    wb_hi_rr = [synth_woodblock(1080.0 * m, vel=0.74) for m in (0.98, 1.0, 1.02)]

    for bar_idx, (bass_hits, chord_midis, mel_hits) in enumerate(bar_specs):
        bar_t = bar_idx * 4.0 * beat_s
        section = bar_idx // 8

        for b, midi in bass_hits:
            is_off = abs((b % 1.0) - 0.5) < 0.05
            t = max(0.0, bar_t + b * beat_s + (swing_s if is_off else 0.0) + rng.uniform(-0.002, 0.002))
            vel = (0.88 if b in (0.0, 2.0) else 0.72) * rng.uniform(0.95, 1.05)
            note = synth_karplus_string(
                midi_to_hz(midi), 0.34, 0.21, brightness=0.70, damp_rho=0.995,
                mute_rho=0.945, pluck_hardness=0.62, body_type="staccato_bass", rng=rng
            )
            mix_mono_to_stereo(bass_l, bass_r, note, int(t * SR), gain=0.31 * vel, pan=-0.04)

        for b, dur, gate, vel, pan in (
            (0.0, 0.28, 0.14, 0.72, -0.24),
            (1.5, 0.25, 0.12, 0.62, 0.26),
            (2.5, 0.26, 0.13, 0.65, -0.20),
            (3.0, 0.30, 0.15, 0.74, 0.22),
        ):
            t_base = max(0.0, bar_t + b * beat_s + (swing_s if b in (1.5, 2.5) else 0.0) + rng.uniform(-0.002, 0.002))
            for idx, midi in enumerate(chord_midis):
                voice = synth_rhodes_note(
                    midi_to_hz(midi), dur, gate, vel=vel * rng.uniform(0.94, 1.06), mode="clav", rng=rng
                )
                mix_mono_to_stereo(keys_l, keys_r, voice, int((t_base + idx * 0.008) * SR), gain=0.22, pan=pan)

        for idx, (b, midi) in enumerate(mel_hits):
            is_off = abs((b % 1.0) - 0.5) < 0.05
            t = max(0.0, bar_t + b * beat_s + (swing_s if is_off else 0.0) + rng.uniform(-0.003, 0.003))
            if section == 1:
                nyl = synth_karplus_string(
                    midi_to_hz(midi), 0.45, 0.34, brightness=0.80, damp_rho=0.995,
                    mute_rho=0.955, pluck_hardness=0.58, body_type="nylon", rng=rng
                )
                mix_mono_to_stereo(mel_l, mel_r, nyl, int(t * SR), gain=0.22 * rng.uniform(0.95, 1.05), pan=-0.26 if idx % 2 == 0 else 0.28)
            elif section == 2:
                mar = synth_marimba_note(midi_to_hz(midi), dur_s=0.38, vel=0.72 * rng.uniform(0.94, 1.06), rng=rng)
                mix_mono_to_stereo(mel_l, mel_r, mar, int(t * SR), gain=0.21, pan=0.25 if idx % 2 == 0 else -0.25)

        for step in range(8):
            b = step * 0.5
            is_off = step % 2 == 1
            t = max(0.0, bar_t + b * beat_s + (swing_s if is_off else 0.0) + rng.uniform(-0.002, 0.002))
            if step % 2 == 0:
                wb = wb_hi_rr[(bar_idx + step) % 3] if (step in (0, 4)) else wb_lo_rr[(bar_idx + step) % 3]
                mix_mono_to_stereo(perc_l, perc_r, wb, int(t * SR), gain=0.21 * rng.uniform(0.94, 1.06), pan=0.18 if step % 4 == 0 else -0.18)
            sh = synth_shaker(rng, accent=(0.86 if is_off else 0.58) * rng.uniform(0.94, 1.06))
            mix_mono_to_stereo(perc_l, perc_r, sh, int(t * SR), gain=0.14, pan=0.28)

        for k_idx, (kb, kv) in enumerate(((0.0, 0.30), (2.0, 0.28), (2.5, 0.18))):
            t = max(0.0, bar_t + kb * beat_s + (swing_s if kb == 2.5 else 0.0) + rng.uniform(-0.002, 0.002))
            mix_mono_to_stereo(perc_l, perc_r, kick_samples[(bar_idx + k_idx) % 3], int(t * SR), gain=kv * rng.uniform(0.95, 1.05), pan=0.0)
        for sb in (1.0, 3.0):
            t = bar_t + sb * beat_s + rng.uniform(-0.003, 0.003)
            sn = synth_brushed_snare(rng, crisp=True)
            mix_mono_to_stereo(perc_l, perc_r, sn, int(t * SR), gain=0.24 * rng.uniform(0.94, 1.06), pan=-0.10)

    # Atmospheric minor pad swells across all 3 chapters of the loop
    pad_slots = (
        (2, [55, 62, 67, 72], 460.0, 1650.0, 0.26),
        (6, [55, 61, 64, 69], 520.0, 1850.0, 0.29),
        (10, [52, 58, 62, 67], 480.0, 1720.0, 0.26),
        (14, [55, 58, 61, 69], 540.0, 1950.0, 0.30),
        (18, [53, 58, 62, 69], 500.0, 1900.0, 0.28),
        (22, [55, 61, 64, 70], 560.0, 2100.0, 0.32),
    )
    for start_bar, chord_m, fl, fh, gain_v in pad_slots:
        sw_l, sw_r = synth_warm_pad_chord(
            [midi_to_hz(m) for m in chord_m], dur_s=3.2, fc_low=fl, fc_high=fh, rng=rng
        )
        mix_stereo(pad_l, pad_r, sw_l, sw_r, int(start_bar * 4.0 * beat_s * SR), gain=gain_v)

    keys_l, keys_r = apply_room_reverb(keys_l, keys_r, wet=0.20, rt_fb=0.73, damp=0.42, pre_delay_ms=10.0)
    mel_l, mel_r = apply_room_reverb(mel_l, mel_r, wet=0.24, rt_fb=0.75, damp=0.42, pre_delay_ms=12.0)
    pad_l, pad_r = apply_room_reverb(pad_l, pad_r, wet=0.28, rt_fb=0.78, damp=0.45, pre_delay_ms=16.0)
    perc_l, perc_r = apply_room_reverb(perc_l, perc_r, wet=0.10, rt_fb=0.64, damp=0.50, pre_delay_ms=7.0)

    mix_l = [bass_l[i] + keys_l[i] + mel_l[i] + pad_l[i] + perc_l[i] for i in range(total_frames)]
    mix_r = [bass_r[i] + keys_r[i] + mel_r[i] + pad_r[i] + perc_r[i] for i in range(total_frames)]

    mix_l, mix_r = fold_loop_tail(mix_l, mix_r, loop_frames)
    add_studio_room_bed(mix_l, mix_r, rng, level=0.0024)
    warm_n = min(loop_frames, int(0.15 * SR))
    mix_l = apply_biquad(mix_l[-warm_n:] + mix_l, "lowpass", 8400.0, 0.65)[warm_n:]
    mix_r = apply_biquad(mix_r[-warm_n:] + mix_r, "lowpass", 8400.0, 0.65)[warm_n:]
    return master_stereo(mix_l, mix_r, target_peak=0.84, is_loop=True, warm_drive=1.15)


def _synth_single_gavel_hit(rng: random.Random, pitch_scale: float = 1.0, energy: float = 1.0) -> list[float]:
    dur = 0.42
    n = int(dur * SR)
    # 1. Hardwood oak block modal body resonances
    modes = [
        (195.0 * pitch_scale, 0.36, 0.085),
        (332.0 * pitch_scale, 0.32, 0.068),
        (510.0 * pitch_scale, 0.50, 0.064),
        (835.0 * pitch_scale, 0.38, 0.046),
        (1290.0 * pitch_scale, 0.28, 0.030),
        (2150.0 * pitch_scale, 0.18, 0.018),
    ]
    body = synth_modal_bank(modes, dur, atk_ms=1.0)

    # 2. Pitch-dropping oak bench low-end thud (155 Hz -> 62 Hz)
    sin = math.sin
    exp = math.exp
    phase = 0.0
    for i in range(min(n, int(0.18 * SR))):
        t = i / SR
        f = 62.0 + 93.0 * exp(-t / 0.016)
        phase += TWO_PI * f / SR
        atk = min(1.0, i / (0.0018 * SR))
        body[i] += sin(phase) * exp(-t / 0.055) * 0.38 * atk

    # 3. Crisp hardwood crack transient (short bandpass noise burst)
    crk_n = int(0.034 * SR)
    crk_noise = make_pink_noise(crk_n, rng)
    crk_bp = apply_biquad(crk_noise, "bandpass", 2250.0 * pitch_scale, 1.25)
    for i in range(crk_n):
        t = i / SR
        atk = min(1.0, i / (0.0007 * SR))
        body[i] += crk_bp[i] * exp(-t / 0.007) * 1.45 * atk

    for i in range(n):
        body[i] *= energy
    return body


def build_sfx_gavel_strike() -> tuple[list[float], list[float]]:
    """3. sfx_gavel_strike.m4a (~0.75s): Pre-swing air whoosh + hardwood gavel double-tap on oak block."""
    rng = random.Random(3001)
    dur_s = 0.75
    n = int(round(dur_s * SR))
    l_buf = [0.0] * n
    r_buf = [0.0] * n

    # Subtle 25ms wooden swing air whoosh before impact
    whoosh_n = int(0.025 * SR)
    whoosh = apply_swept_bandpass(make_pink_noise(whoosh_n, rng), 240.0, 580.0, q=1.1, curve=0.9)
    for i in range(whoosh_n):
        whoosh[i] *= math.sin(math.pi * (i / max(1, whoosh_n))) * 0.45
    mix_mono_to_stereo(l_buf, r_buf, whoosh, int(0.002 * SR), gain=0.42, pan=-0.10)

    tap1 = _synth_single_gavel_hit(rng, pitch_scale=0.98, energy=1.04)
    tap2 = _synth_single_gavel_hit(rng, pitch_scale=1.055, energy=0.78)

    mix_mono_to_stereo(l_buf, r_buf, tap1, int(0.016 * SR), gain=0.95, pan=-0.05)
    mix_mono_to_stereo(l_buf, r_buf, tap2, int(0.148 * SR), gain=0.88, pan=0.06)

    # Warm auction-hall oak room reflections + tail
    l_buf, r_buf = apply_room_reverb(l_buf, r_buf, wet=0.30, rt_fb=0.76, damp=0.42, pre_delay_ms=9.0)
    l_buf = apply_biquad(l_buf, "lowpass", 6800.0, 0.7)
    r_buf = apply_biquad(r_buf, "lowpass", 6800.0, 0.7)
    return master_stereo(l_buf, r_buf, target_peak=0.85, is_loop=False, fade_in_ms=2.0, fade_out_ms=65.0)


def build_sfx_crate_crack() -> tuple[list[float], list[float]]:
    """4. sfx_crate_crack.m4a (~0.65s): Crowbar creak + dry pine splinter + heavy thud."""
    rng = random.Random(4001)
    dur_s = 0.65
    n = int(round(dur_s * SR))
    l_buf = [0.0] * n
    r_buf = [0.0] * n
    sin = math.sin
    exp = math.exp

    # 1. Crowbar metallic pry creak (0.01s - 0.16s)
    creak_n = int(0.16 * SR)
    creak = [0.0] * creak_n
    ph = 0.0
    for i in range(creak_n):
        t = i / SR
        u = t / 0.16
        # Stick-slip amplitude & pitch tension rise before wood snaps
        slip = 0.55 + 0.45 * sin(TWO_PI * (42.0 + u * 28.0) * t)
        f = 340.0 + 240.0 * (u ** 1.35)
        ph += TWO_PI * f / SR
        env = math.sin(math.pi * u) ** 0.75
        creak[i] = (sin(ph) * 0.45 + sin(ph * 2.13) * 0.28 + sin(ph * 3.41) * 0.16) * slip * env
    creak = apply_biquad(creak, "bandpass", 820.0, 1.15)
    mix_mono_to_stereo(l_buf, r_buf, creak, int(0.01 * SR), gain=0.85, pan=-0.12)

    # 2. Dry pine wood splintering crack (burst of 15 staggered micro-fiber snaps 0.13s-0.34s)
    snap_times = [0.132, 0.145, 0.151, 0.158, 0.166, 0.174, 0.184, 0.197, 0.212, 0.228, 0.246, 0.268, 0.292, 0.318]
    for idx, st in enumerate(snap_times):
        base_f = rng.uniform(460.0, 1080.0)
        energy = 1.0 if 2 <= idx <= 6 else rng.uniform(0.38, 0.74)
        snap = synth_modal_bank(
            [
                (base_f, 0.52, 0.032),
                (base_f * 2.18, 0.42, 0.022),
                (base_f * 3.65, 0.30, 0.014),
            ],
            dur_s=0.09,
            atk_ms=0.7,
        )
        # Dry woody transient noise pop
        wn = apply_biquad(make_pink_noise(int(0.03 * SR), rng), "bandpass", base_f * 2.4, 1.25)
        for j in range(len(wn)):
            snap[j] += wn[j] * exp(-(j / SR) / 0.006) * 1.15
        mix_mono_to_stereo(
            l_buf, r_buf, snap, int(st * SR),
            gain=0.58 * energy, pan=rng.uniform(-0.28, 0.28)
        )

    # 3. Heavy hollow crate thud (supportive weight without drowning wood crack)
    thud_n = int(0.30 * SR)
    thud = [0.0] * thud_n
    ph_t = 0.0
    for i in range(thud_n):
        t = i / SR
        f = 62.0 + 82.0 * exp(-t / 0.022)
        ph_t += TWO_PI * f / SR
        atk = min(1.0, i / (0.003 * SR))
        thud[i] = (sin(ph_t) * exp(-t / 0.090) + 0.42 * sin(TWO_PI * 165.0 * t) * exp(-t / 0.055)) * atk
    mix_mono_to_stereo(l_buf, r_buf, thud, int(0.155 * SR), gain=0.40, pan=0.04)

    l_buf, r_buf = apply_room_reverb(l_buf, r_buf, wet=0.25, rt_fb=0.72, damp=0.45, pre_delay_ms=10.0)
    l_buf = apply_biquad(l_buf, "lowpass", 6800.0, 0.7)
    r_buf = apply_biquad(r_buf, "lowpass", 6800.0, 0.7)
    return master_stereo(l_buf, r_buf, target_peak=0.85, is_loop=False, fade_in_ms=2.0, fade_out_ms=55.0)


def build_sfx_shutter_roll() -> tuple[list[float], list[float]]:
    """5. sfx_shutter_roll.m4a (~0.95s): Corrugated steel shutter slat rattle + chain + latch."""
    rng = random.Random(5001)
    dur_s = 0.95
    n = int(round(dur_s * SR))
    l_buf = [0.0] * n
    r_buf = [0.0] * n
    exp = math.exp
    sin = math.sin

    # 1. Guide-rail corrugated low-mid friction sweep (0.02s - 0.78s)
    sweep_n = int(0.76 * SR)
    sweep_noise = make_pink_noise(sweep_n, rng)
    sweep_bp = apply_swept_bandpass(sweep_noise, 300.0, 1100.0, q=1.35, curve=1.15)
    for i in range(sweep_n):
        u = i / sweep_n
        env = math.sin(math.pi * min(1.0, u * 1.05)) ** 0.55
        sweep_bp[i] *= env * 0.85
    mix_mono_to_stereo(l_buf, r_buf, sweep_bp, int(0.02 * SR), gain=0.95, pan=0.0)

    # 2. Accelerating train of 20 corrugated steel slat clacks (0.03s -> 0.74s)
    num_slats = 20
    for k in range(num_slats):
        u = k / (num_slats - 1)
        t_hit = 0.03 + 0.70 * (u ** 0.86)
        pitch = 0.88 + 0.44 * u + rng.uniform(-0.04, 0.04)
        slat = synth_modal_bank(
            [
                (310.0 * pitch, 0.42, 0.034),
                (640.0 * pitch, 0.36, 0.026),
                (1180.0 * pitch, 0.28, 0.018),
                (2120.0 * pitch, 0.18, 0.012),
            ],
            dur_s=0.09,
            atk_ms=0.9,
        )
        vel = (0.58 + 0.42 * math.sin(math.pi * u)) * rng.uniform(0.85, 1.05)
        mix_mono_to_stereo(l_buf, r_buf, slat, int(t_hit * SR), gain=0.52 * vel, pan=rng.uniform(-0.22, 0.22))

        # Chain hoist metallic clink behind every second slat
        if k % 2 == 0 and k < num_slats - 2:
            cf = rng.uniform(2100.0, 3400.0)
            chain = synth_modal_bank(
                [(cf, 0.30, 0.019), (cf * 1.47, 0.22, 0.012)], dur_s=0.05, atk_ms=0.8
            )
            mix_mono_to_stereo(l_buf, r_buf, chain, int((t_hit + 0.014) * SR), gain=0.28, pan=0.30)

    # 3. Heavy top-stop steel latch clunk at t=0.75s
    latch_n = int(0.20 * SR)
    latch = synth_modal_bank(
        [(118.0, 0.46, 0.070), (295.0, 0.36, 0.045), (920.0, 0.32, 0.035), (1860.0, 0.20, 0.020)],
        dur_s=0.20,
        atk_ms=1.0,
    )
    ph = 0.0
    for i in range(latch_n):
        t = i / SR
        ph += TWO_PI * (55.0 + 75.0 * exp(-t / 0.018)) / SR
        latch[i] += sin(ph) * exp(-t / 0.052) * 0.38
    mix_mono_to_stereo(l_buf, r_buf, latch, int(0.75 * SR), gain=0.62, pan=-0.04)

    l_buf, r_buf = apply_room_reverb(l_buf, r_buf, wet=0.26, rt_fb=0.74, damp=0.43, pre_delay_ms=12.0)
    l_buf = apply_biquad(l_buf, "lowpass", 6800.0, 0.7)
    r_buf = apply_biquad(r_buf, "lowpass", 6800.0, 0.7)
    return master_stereo(l_buf, r_buf, target_peak=0.85, is_loop=False, fade_in_ms=3.0, fade_out_ms=60.0)


def build_sfx_coin_cash() -> tuple[list[float], list[float]]:
    """6. sfx_coin_cash.m4a (~0.80s): Register spring latch + brass bell + gold coins + felt settle."""
    rng = random.Random(6001)
    dur_s = 0.80
    n = int(round(dur_s * SR))
    l_buf = [0.0] * n
    r_buf = [0.0] * n
    exp = math.exp

    # 1. Mechanical antique drawer latch & two-tap spring rattle (0.006s - 0.14s)
    mech = synth_modal_bank(
        [(165.0, 0.40, 0.055), (410.0, 0.28, 0.030), (1120.0, 0.22, 0.018)], dur_s=0.14, atk_ms=1.0
    )
    slide_noise = apply_swept_bandpass(make_pink_noise(int(0.11 * SR), rng), 420.0, 1180.0, q=1.4)
    for i in range(len(slide_noise)):
        mech[i] += slide_noise[i] * exp(-(i / SR) / 0.04) * 0.65
    mix_mono_to_stereo(l_buf, r_buf, mech, int(0.006 * SR), gain=0.65, pan=-0.16)
    rattle = synth_modal_bank([(680.0, 0.26, 0.025), (1440.0, 0.22, 0.015)], dur_s=0.06, atk_ms=0.7)
    mix_mono_to_stereo(l_buf, r_buf, rattle, int(0.032 * SR), gain=0.42, pan=0.10)

    # 2. Warm high antique brass register bell chime at t=0.045s (G6 + shimmer pair)
    bell_f = 1567.98  # G6
    bell = synth_modal_bank(
        [
            (bell_f, 0.52, 0.34),
            (bell_f + 4.2, 0.25, 0.32),
            (bell_f * 2.01, 0.22, 0.14),
            (bell_f * 3.04, 0.08, 0.06),
        ],
        dur_s=0.68,
        atk_ms=1.2,
    )
    mix_mono_to_stereo(l_buf, r_buf, bell, int(0.045 * SR), gain=0.58, pan=0.05)

    # 3. Cascading metallic gold coin clinks (9 staggered coin bounces 0.13s - 0.55s)
    coin_hits = [
        (0.135, 3136.0, 0.68, -0.25),
        (0.172, 3951.0, 0.72, 0.20),
        (0.208, 2793.8, 0.66, -0.15),
        (0.248, 4186.0, 0.76, 0.28),
        (0.295, 3520.0, 0.64, -0.22),
        (0.348, 4698.6, 0.58, 0.18),
        (0.408, 3729.3, 0.48, -0.10),
        (0.476, 4434.9, 0.36, 0.14),
        (0.552, 3951.0, 0.24, -0.05),
    ]
    for t_hit, cf, amp, pan in coin_hits:
        coin = synth_modal_bank(
            [
                (cf, 0.45, 0.13),
                (cf * 1.29, 0.35, 0.095),
                (cf * 1.71, 0.22, 0.060),
            ],
            dur_s=0.26,
            atk_ms=0.7,
        )
        mix_mono_to_stereo(l_buf, r_buf, coin, int(t_hit * SR), gain=0.46 * amp, pan=pan)

    # 4. Soft felt tray settle tail at 0.58s - 0.70s
    felt_n = int(0.12 * SR)
    felt = apply_biquad(make_pink_noise(felt_n, rng), "lowpass", 920.0, 0.8)
    for i in range(felt_n):
        felt[i] *= math.sin(math.pi * (i / max(1, felt_n))) * 0.35
    mix_mono_to_stereo(l_buf, r_buf, felt, int(0.58 * SR), gain=0.35, pan=0.0)

    l_buf, r_buf = apply_room_reverb(l_buf, r_buf, wet=0.28, rt_fb=0.76, damp=0.40, pre_delay_ms=11.0)
    l_buf = apply_biquad(l_buf, "lowpass", 7800.0, 0.7)
    r_buf = apply_biquad(r_buf, "lowpass", 7800.0, 0.7)
    return master_stereo(l_buf, r_buf, target_peak=0.85, is_loop=False, fade_in_ms=2.0, fade_out_ms=65.0)


def build_sfx_scrub_sponge() -> tuple[list[float], list[float]]:
    """7. sfx_scrub_sponge.m4a (2.0s seamless loop): Gentle wet soapy foam sponge wipe."""
    rng = random.Random(7001)
    loop_s = 2.0
    ov_s = 0.45
    loop_frames = int(round(loop_s * SR))
    total_frames = int(round((loop_s + ov_s) * SR))

    pink = make_pink_noise(total_frames, rng)
    brown = make_brown_noise(total_frames, rng)

    # Soft soapy foam bands (warm low-mid sponge squish + clear soapy swipe, zero harsh hiss)
    body = apply_biquad(brown, "bandpass", 390.0, 1.1)
    foam = apply_biquad(pink, "bandpass", 1080.0, 1.25)
    foam = apply_biquad(foam, "lowpass", 3100.0, 0.75)

    # Exact 2.0 Hz cadence -> 4 full back-and-forth wipes in 2.0s!
    w_cad = TWO_PI * 2.0 / SR
    w_pan = TWO_PI * 1.0 / SR  # 2 left-right sweeps per 2.0s
    sin = math.sin
    cos = math.cos

    l_buf = [0.0] * total_frames
    r_buf = [0.0] * total_frames

    for i in range(total_frames):
        stroke = 0.42 + 0.58 * (0.5 - 0.5 * cos(i * w_cad))
        # Subtle forward vs backward stroke timbre difference
        timbre = 0.5 + 0.35 * sin(i * w_cad * 0.5)
        sig = (body[i] * 1.20 * (1.1 - 0.3 * timbre) + foam[i] * 1.65 * (0.7 + 0.5 * timbre)) * stroke
        pan = 0.28 * sin(i * w_pan)
        l_buf[i] = sig * (0.72 - 0.30 * pan)
        r_buf[i] = sig * (0.72 + 0.30 * pan)

    # Subtle wet soapy bubble micro-pops (ASMR liquid blips)
    # Place periodically so wrapped overlap stays natural
    bubble_specs = []
    for k in range(28):
        t_b = (k + rng.uniform(0.15, 0.85)) * (loop_s / 28.0)
        f_b = rng.uniform(280.0, 740.0)
        amp_b = rng.uniform(0.035, 0.085)
        pan_b = rng.uniform(-0.35, 0.35)
        bubble_specs.append((t_b, f_b, amp_b, pan_b))

    for t_b, f_b, amp_b, pan_b in bubble_specs:
        bn = int(0.022 * SR)
        bub = [0.0] * bn
        ph = 0.0
        for j in range(bn):
            u = j / bn
            # Rising pitch bubble pop
            ph += TWO_PI * (f_b * (1.0 + 0.65 * u)) / SR
            bub[j] = sin(ph) * (sin(math.pi * u) ** 1.4)
        for rep_offset in (0.0, loop_s):
            idx = int((t_b + rep_offset) * SR)
            if idx < total_frames:
                mix_mono_to_stereo(l_buf, r_buf, bub, idx, gain=amp_b, pan=pan_b)

    l_buf, r_buf = apply_room_reverb(l_buf, r_buf, wet=0.14, rt_fb=0.62, damp=0.55, pre_delay_ms=7.0)
    l_buf, r_buf = crossfade_loop_overlap(l_buf, r_buf, loop_frames)
    return master_stereo(l_buf, r_buf, target_peak=0.76, is_loop=True, warm_drive=1.08)


def build_sfx_scrub_brush() -> tuple[list[float], list[float]]:
    """8. sfx_scrub_brush.m4a (2.0s seamless loop): Textured brass wire brush scraping rust."""
    rng = random.Random(8001)
    loop_s = 2.0
    ov_s = 0.45
    loop_frames = int(round(loop_s * SR))
    total_frames = int(round((loop_s + ov_s) * SR))

    pink1 = make_pink_noise(total_frames, rng)
    pink2 = make_pink_noise(total_frames, rng)

    # Mid-frequency rust grit + controlled brass bristle sheen (rolled off above 5.0 kHz)
    grit = apply_biquad(pink1, "bandpass", 1380.0, 1.55)
    body = apply_biquad(pink2, "bandpass", 590.0, 1.2)
    sheen = apply_biquad(pink1, "bandpass", 2950.0, 2.0)
    sheen = apply_biquad(sheen, "lowpass", 4800.0, 0.75)

    # Exact 2.5 Hz scrub cadence -> 5 brisk strokes in 2.0s
    w_cad = TWO_PI * 2.5 / SR
    w_pan = TWO_PI * 1.25 / SR
    sin = math.sin
    cos = math.cos

    l_buf = [0.0] * total_frames
    r_buf = [0.0] * total_frames

    for i in range(total_frames):
        stroke = 0.30 + 0.70 * ((0.5 - 0.5 * cos(i * w_cad)) ** 0.85)
        # Fine tactile bristle flutter modulation
        flutter = 0.80 + 0.20 * sin(i * TWO_PI * 42.0 / SR)
        sig = (body[i] * 1.15 + grit[i] * 1.55 * flutter + sheen[i] * 0.52) * stroke
        pan = 0.26 * sin(i * w_pan)
        l_buf[i] = sig * (0.72 - 0.28 * pan)
        r_buf[i] = sig * (0.72 + 0.28 * pan)

    # Micro-bristle metallic pings (subtle tactile texture, zero harsh shrillness)
    for k in range(36):
        t_p = (k + rng.uniform(0.1, 0.9)) * (loop_s / 36.0)
        f_p = rng.uniform(1450.0, 2750.0)
        amp_p = rng.uniform(0.025, 0.06)
        pan_p = rng.uniform(-0.30, 0.30)
        ping = synth_modal_bank([(f_p, 0.5, 0.011), (f_p * 1.52, 0.3, 0.007)], dur_s=0.025, atk_ms=0.8)
        for rep_offset in (0.0, loop_s):
            idx = int((t_p + rep_offset) * SR)
            if idx < total_frames:
                mix_mono_to_stereo(l_buf, r_buf, ping, idx, gain=amp_p, pan=pan_p)

    l_buf, r_buf = apply_room_reverb(l_buf, r_buf, wet=0.14, rt_fb=0.64, damp=0.50, pre_delay_ms=8.0)
    l_buf = apply_biquad(l_buf, "lowpass", 5200.0, 0.7)
    r_buf = apply_biquad(r_buf, "lowpass", 5200.0, 0.7)
    l_buf, r_buf = crossfade_loop_overlap(l_buf, r_buf, loop_frames)
    return master_stereo(l_buf, r_buf, target_peak=0.76, is_loop=True, warm_drive=1.10)


def build_sfx_scrub_polish() -> tuple[list[float], list[float]]:
    """9. sfx_scrub_polish.m4a (2.0s seamless loop): Soft velvet cloth swoosh + shine."""
    rng = random.Random(9001)
    loop_s = 2.0
    ov_s = 0.45
    loop_frames = int(round(loop_s * SR))
    total_frames = int(round((loop_s + ov_s) * SR))

    pink = make_pink_noise(total_frames, rng)
    brown = make_brown_noise(total_frames, rng)

    # Silky velvet cloth warmth + airy sheen (rolled off smoothly above 4.2 kHz)
    velvet = apply_biquad(brown, "bandpass", 460.0, 1.0)
    cloth = apply_biquad(pink, "bandpass", 1320.0, 1.15)
    cloth = apply_biquad(cloth, "lowpass", 3900.0, 0.7)

    # Exact 1.5 Hz circular buffing motion -> 3 circular loops in 2.0s
    w_cad = TWO_PI * 1.5 / SR
    sin = math.sin
    cos = math.cos

    l_buf = [0.0] * total_frames
    r_buf = [0.0] * total_frames

    # Delicate crystal shine harmonics (C6, E6, G6, C7) swelling softly at buff apex
    w_c6 = TWO_PI * 1046.50 / SR
    w_e6 = TWO_PI * 1318.51 / SR
    w_g6 = TWO_PI * 1567.98 / SR

    for i in range(total_frames):
        ph = i * w_cad
        # Continuous smooth circular cloth pressure (never drops to dead silence)
        swirl = 0.48 + 0.52 * (0.5 - 0.5 * cos(2.0 * ph))
        sparkle_env = (0.5 - 0.5 * cos(ph)) ** 2.2
        sparkle = (
            sin(i * w_c6) * 0.42
            + sin(i * w_e6) * 0.34
            + sin(i * w_g6) * 0.24
        ) * sparkle_env * 0.055

        sig = (velvet[i] * 1.25 + cloth[i] * 1.15) * swirl
        # Circular stereo orbit
        pan = 0.36 * sin(ph)
        l_buf[i] = sig * (0.72 - 0.32 * pan) + sparkle * (0.85 - 0.2 * cos(ph))
        r_buf[i] = sig * (0.72 + 0.32 * pan) + sparkle * (0.85 + 0.2 * cos(ph))

    l_buf, r_buf = apply_room_reverb(l_buf, r_buf, wet=0.22, rt_fb=0.72, damp=0.45, pre_delay_ms=10.0)
    l_buf = apply_biquad(l_buf, "lowpass", 4600.0, 0.7)
    r_buf = apply_biquad(r_buf, "lowpass", 4600.0, 0.7)
    l_buf, r_buf = crossfade_loop_overlap(l_buf, r_buf, loop_frames)
    return master_stereo(l_buf, r_buf, target_peak=0.76, is_loop=True, warm_drive=1.06)


def build_bgm_counter_salon() -> tuple[list[float], list[float]]:
    """10. bgm_counter_salon.m4a: 38.4s Cool Jazz antique salon loop at 100 BPM (16 bars)."""
    rng = random.Random(202603)
    loop_s = 38.4
    tail_s = 3.2
    loop_frames = int(round(loop_s * SR))
    total_frames = int(round((loop_s + tail_s) * SR))

    bass_l = [0.0] * total_frames
    bass_r = [0.0] * total_frames
    keys_l = [0.0] * total_frames
    keys_r = [0.0] * total_frames
    mel_l = [0.0] * total_frames
    mel_r = [0.0] * total_frames
    pad_l = [0.0] * total_frames
    pad_r = [0.0] * total_frames
    perc_l = [0.0] * total_frames
    perc_r = [0.0] * total_frames

    beat_s = 0.6  # 100 BPM -> 2.4s per bar -> 16 bars = 38.4s
    swing_s = 0.040

    # Cool Jazz C minor / Eb major progression: 8 bars repeated twice with elevated vibraphone phrasing
    base_8 = [
        # Bar 1: Cm9
        ([(0.0, 36), (1.0, 43), (2.0, 48), (3.0, 46)], [55, 58, 62, 63, 67], [(0.0, 79), (1.66, 75), (3.0, 74)]),
        # Bar 2: Fm9
        ([(0.0, 41), (1.0, 48), (2.0, 44), (3.0, 43)], [56, 60, 63, 67, 70], [(0.5, 72), (2.0, 75), (3.66, 77)]),
        # Bar 3: Bb13
        ([(0.0, 46), (1.0, 41), (2.0, 44), (3.0, 43)], [56, 60, 62, 67], [(0.0, 74), (1.66, 72), (3.0, 70)]),
        # Bar 4: Ebmaj9
        ([(0.0, 39), (1.0, 46), (2.0, 51), (3.0, 44)], [55, 58, 62, 65], [(0.5, 74), (2.0, 75), (3.0, 79)]),
        # Bar 5: Abmaj9
        ([(0.0, 44), (1.0, 51), (2.0, 48), (3.0, 46)], [55, 58, 60, 63, 67], [(0.0, 80), (1.66, 79), (3.0, 75)]),
        # Bar 6: Dm7b5 -> G7b9
        ([(0.0, 38), (1.0, 44), (2.0, 43), (3.0, 41)], [53, 56, 60, 65], [(0.5, 74), (2.0, 72), (3.0, 71)]),
        # Bar 7: Cm9
        ([(0.0, 36), (1.0, 43), (2.0, 48), (3.0, 44)], [55, 58, 62, 63], [(0.0, 75), (1.66, 79), (3.0, 82)]),
        # Bar 8: Abmaj7 -> G7#9 turnaround
        ([(0.0, 44), (1.0, 43), (2.0, 43), (3.0, 47)], [53, 59, 62, 66], [(0.5, 79), (2.0, 78), (3.5, 74)]),
    ]
    bars_16 = base_8 + [
        (walk, chord, [(b, midi + (12 if bar_i in (1, 3, 5) and idx == 1 else 0)) for idx, (b, midi) in enumerate(mel)])
        for bar_i, (walk, chord, mel) in enumerate(base_8)
    ]

    kick_sample = synth_soft_kick(tight=False)
    ride_bell = synth_jazz_ride(rng, accent=0.82, bell=True)
    ride_hit = synth_jazz_ride(rng, accent=0.72, bell=False)
    ride_soft = synth_jazz_ride(rng, accent=0.48, bell=False)

    for bar_idx, (walk, chord_midis, mel_notes) in enumerate(bars_16):
        bar_t = bar_idx * 4.0 * beat_s

        # Walking upright acoustic bass (4 quarter-notes per bar)
        for q_idx, (b, midi) in enumerate(walk):
            t = max(0.0, bar_t + b * beat_s + rng.uniform(-0.004, 0.004))
            vel = (0.86 if q_idx in (0, 2) else 0.74) * rng.uniform(0.94, 1.06)
            note = synth_karplus_string(
                midi_to_hz(midi), 0.72, 0.56, brightness=0.58, damp_rho=0.9968,
                mute_rho=0.955, pluck_hardness=0.40, body_type="bass", rng=rng
            )
            mix_mono_to_stereo(bass_l, bass_r, note, int(t * SR), gain=0.33 * vel, pan=-0.06)

        # Warm Rhodes Jazz comping (beats 0.0, 1.66, 3.0)
        for comp_b, comp_dur, comp_gate, comp_vel in (
            (0.0, 1.35, 1.05, 0.58),
            (1.66, 0.85, 0.65, 0.44),
            (3.0, 0.90, 0.70, 0.48),
        ):
            t_base = max(0.0, bar_t + comp_b * beat_s + rng.uniform(-0.003, 0.004))
            for idx, midi in enumerate(chord_midis):
                t = t_base + idx * 0.018 + rng.uniform(-0.002, 0.002)
                voice = synth_rhodes_note(
                    midi_to_hz(midi), comp_dur, comp_gate,
                    vel=comp_vel * rng.uniform(0.94, 1.06), mode="lush", rng=rng
                )
                pan = -0.22 + (idx / max(1, len(chord_midis) - 1)) * 0.44
                mix_mono_to_stereo(keys_l, keys_r, voice, int(t * SR), gain=0.20, pan=pan)

        # Vibraphone salon theme + gentle octave-down nylon echo on beat 0
        for idx, (b, midi) in enumerate(mel_notes):
            is_swung = abs((b % 1.0) - 0.5) < 0.08
            t = max(0.0, bar_t + b * beat_s + (swing_s if is_swung else 0.0) + rng.uniform(-0.005, 0.005))
            vibe_vel = (0.72 if bar_idx >= 8 else 0.64) * rng.uniform(0.94, 1.06)
            vibe = synth_vibraphone_note(midi_to_hz(midi), dur_s=1.18, vel=vibe_vel, trem_hz=5.0, rng=rng)
            mix_mono_to_stereo(mel_l, mel_r, vibe, int(t * SR), gain=0.28, pan=0.24 if idx % 2 == 0 else -0.20)
            if idx == 0 and bar_idx % 2 == 0:
                nyl = synth_karplus_string(
                    midi_to_hz(midi - 12), 0.78, 0.62, brightness=0.72,
                    damp_rho=0.996, mute_rho=0.96, pluck_hardness=0.42, body_type="nylon", rng=rng
                )
                mix_mono_to_stereo(mel_l, mel_r, nyl, int((t + 0.01) * SR), gain=0.14, pan=-0.26)

        # Swing jazz trio kit: fresh round-robin ride hits + brushed snare backbeat + light feather kick
        for rb, r_kind in ((0.0, "down"), (1.0, "hit"), (1.66, "skip"), (2.0, "hit"), (3.0, "hit"), (3.66, "skip")):
            t = max(0.0, bar_t + rb * beat_s + rng.uniform(-0.003, 0.003))
            if r_kind == "down" and bar_idx in (0, 8):
                mix_mono_to_stereo(perc_l, perc_r, ride_bell, int(t * SR), gain=0.24, pan=0.28)
            elif r_kind == "skip":
                mix_mono_to_stereo(perc_l, perc_r, synth_jazz_ride(rng, accent=0.48, bell=False), int(t * SR), gain=0.18, pan=0.30)
            else:
                mix_mono_to_stereo(perc_l, perc_r, synth_jazz_ride(rng, accent=0.72, bell=False), int(t * SR), gain=0.22, pan=0.28)

        for kb, kv in ((0.0, 0.23), (2.66, 0.14)):
            mix_mono_to_stereo(perc_l, perc_r, kick_sample, int(max(0.0, bar_t + kb * beat_s + rng.uniform(-0.002, 0.002)) * SR), gain=kv * rng.uniform(0.95, 1.05), pan=0.0)
        for sb in (1.0, 3.0):
            sn = synth_brushed_snare(rng, crisp=False)
            mix_mono_to_stereo(perc_l, perc_r, sn, int((bar_t + sb * beat_s + rng.uniform(-0.004, 0.004)) * SR), gain=0.20 * rng.uniform(0.94, 1.06), pan=-0.16)

    # Silky stereo pad swells on Bars 3-4 and 11-12
    for start_bar, chord_m in ((3, [55, 58, 62, 65]), (11, [55, 60, 62, 67])):
        sw_l, sw_r = synth_warm_pad_chord(
            [midi_to_hz(m) for m in chord_m], dur_s=4.4, fc_low=360.0, fc_high=1280.0, rng=rng
        )
        mix_stereo(pad_l, pad_r, sw_l, sw_r, int(start_bar * 4.0 * beat_s * SR), gain=0.24)

    # Integer-cycle Rhodes stereo tremolo (2.5 Hz = 96 cycles) & chorus (0.3125 Hz = 12 cycles in 38.4s)
    w_trem = TWO_PI * 2.5 / SR
    sin = math.sin
    for i in range(total_frames):
        tr = sin(i * w_trem) * 0.12
        keys_l[i] *= 1.0 + tr
        keys_r[i] *= 1.0 - tr

    keys_l, keys_r = apply_stereo_chorus(keys_l, keys_r, depth_ms=2.3, base_ms=13.0, rate_hz=0.3125, wet=0.26)
    keys_l, keys_r = apply_room_reverb(keys_l, keys_r, wet=0.26, rt_fb=0.77, damp=0.42, pre_delay_ms=14.0)
    mel_l, mel_r = apply_room_reverb(mel_l, mel_r, wet=0.28, rt_fb=0.79, damp=0.40, pre_delay_ms=12.0)
    pad_l, pad_r = apply_room_reverb(pad_l, pad_r, wet=0.26, rt_fb=0.78, damp=0.44, pre_delay_ms=16.0)
    perc_l, perc_r = apply_room_reverb(perc_l, perc_r, wet=0.14, rt_fb=0.68, damp=0.48, pre_delay_ms=9.0)

    mix_l = [bass_l[i] + keys_l[i] + mel_l[i] + pad_l[i] + perc_l[i] for i in range(total_frames)]
    mix_r = [bass_r[i] + keys_r[i] + mel_r[i] + pad_r[i] + perc_r[i] for i in range(total_frames)]

    mix_l, mix_r = fold_loop_tail(mix_l, mix_r, loop_frames)
    add_studio_room_bed(mix_l, mix_r, rng, level=0.0026)
    warm_n = min(loop_frames, int(0.15 * SR))
    mix_l = apply_biquad(mix_l[-warm_n:] + mix_l, "lowpass", 8200.0, 0.65)[warm_n:]
    mix_r = apply_biquad(mix_r[-warm_n:] + mix_r, "lowpass", 8200.0, 0.65)[warm_n:]
    return master_stereo(mix_l, mix_r, target_peak=0.84, is_loop=True, warm_drive=1.12)


def build_sfx_stamp_wax() -> tuple[list[float], list[float]]:
    """11. sfx_stamp_wax.m4a (0.85s): Brass signet press into warm sealing wax + suction release."""
    rng = random.Random(11001)
    dur_s = 0.85
    n = int(round(dur_s * SR))
    l_buf = [0.0] * n
    r_buf = [0.0] * n
    sin = math.sin
    exp = math.exp

    # 1. Heavy desk leather thump (132 -> 44 Hz)
    phase = 0.0
    for i in range(min(n, int(0.24 * SR))):
        t = i / SR
        f = 44.0 + 88.0 * exp(-t / 0.018)
        phase += TWO_PI * f / SR
        atk = min(1.0, i / (0.002 * SR))
        s = sin(phase) * exp(-t / 0.075) * 0.62 * atk
        l_buf[i] += s
        r_buf[i] += s

    # 2. Molten wax squeeze sweep (980 -> 320 Hz over 0.18s)
    wax_n = int(0.22 * SR)
    wax_noise = apply_swept_bandpass(make_pink_noise(wax_n, rng), 980.0, 320.0, q=1.35, curve=0.75)
    for i in range(wax_n):
        t = i / SR
        env = min(1.0, t / 0.012) * exp(-t / 0.075)
        wax_noise[i] *= env * 2.1
    mix_mono_to_stereo(l_buf, r_buf, wax_noise, int(0.015 * SR), gain=0.75, pan=0.04)

    # 3. Solid brass signet body ring (640, 1520, 2940 Hz)
    brass = synth_modal_bank([(640.0, 0.36, 0.11), (1520.0, 0.24, 0.065), (2940.0, 0.14, 0.032)], 0.35, atk_ms=1.5)
    mix_mono_to_stereo(l_buf, r_buf, brass, int(0.01 * SR), gain=0.48, pan=-0.06)

    # 4. Crisp wax release lift click at t = 0.34s
    lift = synth_modal_bank([(520.0, 0.28, 0.04), (1180.0, 0.32, 0.025)], 0.14, atk_ms=0.8)
    mix_mono_to_stereo(l_buf, r_buf, lift, int(0.34 * SR), gain=0.52, pan=0.12)

    l_buf, r_buf = apply_room_reverb(l_buf, r_buf, wet=0.18, rt_fb=0.66, damp=0.48, pre_delay_ms=8.0)
    return master_stereo(l_buf, r_buf, target_peak=0.84, is_loop=False, fade_in_ms=2.0, fade_out_ms=65.0)


def build_sfx_loupe_chime() -> tuple[list[float], list[float]]:
    """12. sfx_loupe_chime.m4a (0.95s): Crisp brass hinge mechanical click + optical crystal shimmer."""
    rng = random.Random(12001)
    dur_s = 0.95
    n = int(round(dur_s * SR))
    l_buf = [0.0] * n
    r_buf = [0.0] * n

    hinge_n = int(0.008 * SR)
    hinge = apply_biquad(make_pink_noise(hinge_n, rng), "bandpass", 2400.0, 1.4)
    for i in range(hinge_n):
        hinge[i] *= math.exp(-(i / SR) / 0.0025) * 1.4
    mix_mono_to_stereo(l_buf, r_buf, hinge, int(0.004 * SR), gain=0.72, pan=-0.15)

    click = synth_modal_bank([(1850.0, 0.42, 0.018), (3420.0, 0.28, 0.012)], 0.08, atk_ms=0.6)
    mix_mono_to_stereo(l_buf, r_buf, click, int(0.014 * SR), gain=0.62, pan=-0.10)

    ring1 = synth_modal_bank([(1046.5, 0.45, 0.34), (2093.0, 0.22, 0.18)], 0.80, atk_ms=3.0)
    mix_mono_to_stereo(l_buf, r_buf, ring1, int(0.025 * SR), gain=0.65, pan=-0.20)

    ring2 = synth_modal_bank([(1567.98, 0.42, 0.36), (2637.02, 0.24, 0.22)], 0.80, atk_ms=3.0)
    mix_mono_to_stereo(l_buf, r_buf, ring2, int(0.070 * SR), gain=0.65, pan=0.22)

    l_buf, r_buf = apply_room_reverb(l_buf, r_buf, wet=0.28, rt_fb=0.76, damp=0.38, pre_delay_ms=11.0)
    return master_stereo(l_buf, r_buf, target_peak=0.82, is_loop=False, fade_in_ms=2.0, fade_out_ms=95.0)


def build_sfx_surgery_complete() -> tuple[list[float], list[float]]:
    """13. sfx_surgery_complete.m4a (1.20s): Dual precision latch click -> warm gold restoration bloom."""
    dur_s = 1.20
    n = int(round(dur_s * SR))
    l_buf = [0.0] * n
    r_buf = [0.0] * n

    t1 = synth_woodblock(1120.0, vel=0.65)
    t2 = synth_woodblock(1480.0, vel=0.72)
    mix_mono_to_stereo(l_buf, r_buf, t1, int(0.018 * SR), gain=0.45, pan=-0.16)
    mix_mono_to_stereo(l_buf, r_buf, t2, int(0.110 * SR), gain=0.50, pan=0.16)

    for idx, (freq, pan) in enumerate(
        [(698.46, -0.28), (880.00, -0.10), (1046.50, 0.10), (1318.51, 0.24), (1567.98, 0.34)]
    ):
        vibe = synth_vibraphone_note(freq, dur_s=0.95, vel=0.74, trem_hz=5.5)
        mix_mono_to_stereo(l_buf, r_buf, vibe, int((0.15 + idx * 0.042) * SR), gain=0.42, pan=pan)

    l_buf, r_buf = apply_room_reverb(l_buf, r_buf, wet=0.28, rt_fb=0.78, damp=0.38, pre_delay_ms=12.0)
    return master_stereo(l_buf, r_buf, target_peak=0.84, is_loop=False, fade_in_ms=2.0, fade_out_ms=110.0)


def build_sfx_chip_slide() -> tuple[list[float], list[float]]:
    """14. sfx_chip_slide.m4a (0.48s): Felt table token glide ending in heavy ivory chip click."""
    rng = random.Random(14001)
    dur_s = 0.48
    n = int(round(dur_s * SR))
    l_buf = [0.0] * n
    r_buf = [0.0] * n

    slide_n = int(0.22 * SR)
    felt = apply_swept_bandpass(make_pink_noise(slide_n, rng), 1500.0, 640.0, q=1.15, curve=0.9)
    for i in range(slide_n):
        u = i / max(1, slide_n - 1)
        env = math.sin(math.pi * u) ** 0.7
        sig = felt[i] * env * 2.2
        pan = -0.25 + 0.40 * u
        theta = (pan + 1.0) * 0.25 * math.pi
        l_buf[i] += sig * math.cos(theta)
        r_buf[i] += sig * math.sin(theta)

    clack = synth_modal_bank([(890.0, 0.46, 0.032), (1840.0, 0.36, 0.022), (3280.0, 0.24, 0.014)], 0.16, atk_ms=0.7)
    mix_mono_to_stereo(l_buf, r_buf, clack, int(0.205 * SR), gain=0.78, pan=0.14)

    l_buf, r_buf = apply_room_reverb(l_buf, r_buf, wet=0.18, rt_fb=0.66, damp=0.45, pre_delay_ms=8.0)
    return master_stereo(l_buf, r_buf, target_peak=0.83, is_loop=False, fade_in_ms=4.0, fade_out_ms=45.0)


def build_sfx_fanfare_mythic() -> tuple[list[float], list[float]]:
    """15. sfx_fanfare_mythic.m4a (1.65s): Rising brushed cymbal wash + warm guild triumph swell + vibraphone."""
    rng = random.Random(15001)
    dur_s = 1.65
    n = int(round(dur_s * SR))
    l_buf = [0.0] * n
    r_buf = [0.0] * n

    # Soft rising brushed-cymbal wash crest peaking around t = 0.38s
    wash_n = int(0.85 * SR)
    wash = apply_swept_bandpass(make_pink_noise(wash_n, rng), 1800.0, 5200.0, q=1.15, curve=1.25)
    for i in range(wash_n):
        u = i / max(1, wash_n - 1)
        env = math.sin(math.pi * (u ** 0.78)) ** 1.1
        wash[i] *= env * 1.4
    mix_mono_to_stereo(l_buf, r_buf, wash, int(0.02 * SR), gain=0.22, pan=0.04)

    sw_l, sw_r = synth_warm_pad_chord(
        [midi_to_hz(m) for m in (60, 67, 72, 76, 79)], dur_s=1.45, fc_low=520.0, fc_high=2400.0, rng=rng
    )
    mix_stereo(l_buf, r_buf, sw_l, sw_r, int(0.02 * SR), gain=0.42)

    for idx, midi in enumerate((60, 67, 71, 76)):
        rh = synth_rhodes_note(midi_to_hz(midi), 1.35, 1.05, vel=0.76, mode="lush", rng=rng)
        mix_mono_to_stereo(l_buf, r_buf, rh, int((0.02 + idx * 0.022) * SR), gain=0.30, pan=-0.22 + idx * 0.14)

    for idx, midi in enumerate((72, 76, 79, 83, 86, 91)):
        vibe = synth_vibraphone_note(midi_to_hz(midi), dur_s=1.10, vel=0.80, trem_hz=5.5, rng=rng)
        pan = -0.30 + (idx / 5.0) * 0.60
        mix_mono_to_stereo(l_buf, r_buf, vibe, int((0.04 + idx * 0.065) * SR), gain=0.38, pan=pan)

    l_buf, r_buf = apply_room_reverb(l_buf, r_buf, wet=0.30, rt_fb=0.80, damp=0.38, pre_delay_ms=14.0)
    return master_stereo(l_buf, r_buf, target_peak=0.85, is_loop=False, fade_in_ms=3.0, fade_out_ms=140.0)


# ---------------------------------------------------------------------------
# Encoding & Verification Pipeline
# ---------------------------------------------------------------------------


def write_stereo_wav_16(path: Path, left: list[float], right: list[float]) -> None:
    """Write 44.1 kHz 16-bit signed PCM stereo WAV with TPDF-like light dither."""
    n = min(len(left), len(right))
    rng = random.Random(12345)
    frames = bytearray(n * 4)
    scale = 32767.0
    pack_into = struct.pack_into
    for i in range(n):
        dith = (rng.random() - rng.random()) * 0.5
        sl = int(round(clamp(left[i], -1.0, 1.0) * scale + dith))
        sr_v = int(round(clamp(right[i], -1.0, 1.0) * scale + dith))
        if sl > 32767:
            sl = 32767
        elif sl < -32768:
            sl = -32768
        if sr_v > 32767:
            sr_v = 32767
        elif sr_v < -32768:
            sr_v = -32768
        pack_into("<hh", frames, i * 4, sl, sr_v)

    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(frames)


def encode_aac_m4a(
    wav_path: Path, m4a_path: Path, bitrate: int = 64000, is_loop: bool = False
) -> None:
    """Convert 16-bit PCM WAV to 44.1 kHz stereo AAC .m4a via /usr/bin/afconvert."""
    cmd = [
        "/usr/bin/afconvert",
        "-f", "m4af",
        "-d", f"aac@{SR}",
        "-b", str(bitrate),
        "-q", "127",
    ]
    if is_loop:
        # Feed circular wrap-around audio into AAC MDCT pre/post overlap windows
        cmd.extend(["--gapless-before", str(wav_path), "--gapless-after", str(wav_path)])
    cmd.extend([str(wav_path), str(m4a_path)])
    subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def inspect_afinfo(m4a_path: Path) -> tuple[str, float]:
    res = subprocess.run(
        ["/usr/bin/afinfo", str(m4a_path)],
        check=True,
        capture_output=True,
        text=True,
    )
    info = res.stdout
    assert "44100 Hz" in info and "2 ch" in info and "aac " in info, (
        f"Unexpected afinfo for {m4a_path.name}:\n{info}"
    )
    dur = 0.0
    for line in info.splitlines():
        if line.strip().startswith("estimated duration:"):
            dur = float(line.split(":")[1].strip().split()[0])
            break
    return info, dur


def main() -> None:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    # Remove any stray .wav files if present
    for leftover in AUDIO_DIR.glob("*.wav"):
        leftover.unlink()

    specs = [
        ("bgm_workshop_chill.m4a", build_bgm_workshop_chill, 88000, 48.0, True),
        ("bgm_auction_tension.m4a", build_bgm_auction_tension, 88000, 38.4, True),
        ("bgm_counter_salon.m4a", build_bgm_counter_salon, 88000, 38.4, True),
        ("sfx_gavel_strike.m4a", build_sfx_gavel_strike, 80000, 0.75, False),
        ("sfx_crate_crack.m4a", build_sfx_crate_crack, 80000, 0.65, False),
        ("sfx_shutter_roll.m4a", build_sfx_shutter_roll, 80000, 0.95, False),
        ("sfx_coin_cash.m4a", build_sfx_coin_cash, 80000, 0.80, False),
        ("sfx_scrub_sponge.m4a", build_sfx_scrub_sponge, 80000, 2.00, True),
        ("sfx_scrub_brush.m4a", build_sfx_scrub_brush, 80000, 2.00, True),
        ("sfx_scrub_polish.m4a", build_sfx_scrub_polish, 80000, 2.00, True),
        ("sfx_stamp_wax.m4a", build_sfx_stamp_wax, 80000, 0.85, False),
        ("sfx_loupe_chime.m4a", build_sfx_loupe_chime, 80000, 0.95, False),
        ("sfx_surgery_complete.m4a", build_sfx_surgery_complete, 80000, 1.20, False),
        ("sfx_chip_slide.m4a", build_sfx_chip_slide, 80000, 0.48, False),
        ("sfx_fanfare_mythic.m4a", build_sfx_fanfare_mythic, 80000, 1.65, False),
    ]

    total_bytes = 0
    with tempfile.TemporaryDirectory(prefix="sh_audio_") as tmp_dir:
        tmp = Path(tmp_dir)
        for filename, builder, bitrate, expected_dur, is_loop in specs:
            left, right = builder()
            max_abs = max(max(abs(x) for x in left), max(abs(x) for x in right))
            assert max_abs <= 0.88, f"{filename} synthesis peak {max_abs:.4f} > 0.88"
            rms = math.sqrt(
                sum(x * x + y * y for x, y in zip(left, right)) / (2.0 * len(left))
            )

            wav_path = tmp / filename.replace(".m4a", ".wav")
            m4a_path = AUDIO_DIR / filename
            write_stereo_wav_16(wav_path, left, right)
            encode_aac_m4a(wav_path, m4a_path, bitrate=bitrate, is_loop=is_loop)

            _, actual_dur = inspect_afinfo(m4a_path)
            size_b = m4a_path.stat().st_size
            total_bytes += size_b
            assert abs(actual_dur - expected_dur) < 0.08, (
                f"{filename} duration mismatch: got {actual_dur:.3f}s expected {expected_dur:.3f}s"
            )
            print(
                f"{filename:26s} | {actual_dur:6.3f}s | {size_b:7d} B ({size_b/1024:6.2f} KB)"
                f" | peak={max_abs:.3f} | rms={rms:.3f}"
            )

    leftover_wavs = list(AUDIO_DIR.glob("*.wav"))
    assert not leftover_wavs, f"Leftover WAV files found: {leftover_wavs}"
    print(f"TOTAL AUDIO SIZE: {total_bytes} B ({total_bytes / 1024:.2f} KB)")
    assert total_bytes <= TOTAL_SIZE_LIMIT_BYTES, (
        f"Total audio size {total_bytes} B exceeds {TOTAL_SIZE_LIMIT_BYTES} B limit"
    )


if __name__ == "__main__":
    main()
