"""Original configurable-duration storybook cue, synthesized locally with NumPy/SciPy.

No sampled music, sound effects, external audio model, paid service, or API call.
The score and instrument recipe are editable below. Output: 48kHz stereo PCM WAV.
"""
import argparse
import json
import hashlib
import math
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.io import wavfile

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description='Original locally synthesized storybook score')
parser.add_argument('--duration', type=float, default=30.0)
parser.add_argument('--output', type=Path, default=ROOT/'opening'/'audio'/'Opening_Music.wav')
parser.add_argument('--section', choices=['opening','ending'], default='opening')
ARGS = parser.parse_args()
OUT = ARGS.output.parent
OUT.mkdir(parents=True, exist_ok=True)
RATE = 48000
SECONDS = ARGS.duration
assert 10 <= SECONDS <= 180
BPM = 68.0
BEAT = 60.0 / BPM
TOTAL = int(RATE * SECONDS)
RNG = np.random.default_rng(6201202)
MIX = np.zeros((TOTAL, 2), dtype=np.float64)
SCORE = []


def hz(midi):
    return 440.0 * 2.0 ** ((midi - 69.0) / 12.0)


def smooth_envelope(t, attack, decay):
    return (1.0 - np.exp(-t / attack)) ** 2 * np.exp(-t / decay)


def place(mono, at, gain, pan, instrument, notes):
    start = int(at * RATE)
    if start >= TOTAL:
        return
    n = min(len(mono), TOTAL - start)
    angle = (np.clip(pan, -1, 1) + 1) * np.pi / 4
    MIX[start:start+n, 0] += mono[:n] * gain * np.cos(angle)
    MIX[start:start+n, 1] += mono[:n] * gain * np.sin(angle)
    SCORE.append({'at_seconds': round(at, 4), 'instrument': instrument,
                  'midi_notes': notes, 'gain': gain, 'pan': pan})


def felt_piano(midi, duration=5.8, softness=.85):
    """Soft struck-string partials; higher harmonics decay faster, no FM/beep tone."""
    t = np.arange(int(duration * RATE), dtype=np.float64) / RATE
    fundamental = hz(midi)
    tone = np.zeros_like(t)
    # Small physical inharmonicity and beating suggest paired felt-damped strings.
    for partial in range(1, 17):
        frequency = fundamental * partial * math.sqrt(1 + .000026 * partial * partial)
        if frequency > RATE * .43:
            break
        weight = partial ** -1.48 * math.exp(-(partial / 5.3) ** 1.5)
        weight *= math.exp(-frequency / (2300.0 * softness))
        decay = 3.5 / (1 + .18 * partial ** 1.18) * (220 / fundamental) ** .12
        envelope = smooth_envelope(t, .012 + partial * .0004, decay)
        phase = RNG.uniform(-.06, .06)
        pair = .72 * np.cos(2*np.pi*frequency*t + phase)
        pair += .28 * np.cos(2*np.pi*frequency*1.00065*t - phase)
        tone += weight * envelope * pair
    # A 30ms release avoids a hard sample end if a long note reaches its tail.
    release = min(int(.12 * RATE), len(tone))
    tone[-release:] *= np.linspace(1, 0, release) ** 2
    return tone


def music_box(midi, duration=4.5):
    """Very quiet rounded overtone accent, without a sharp click or harsh FM."""
    t = np.arange(int(duration * RATE), dtype=np.float64) / RATE
    f = hz(midi)
    tone = np.zeros_like(t)
    for ratio, amplitude, decay in [(1, .85, 1.9), (2.002, .12, 1.1), (3.997, .035, .62)]:
        tone += amplitude * smooth_envelope(t, .026, decay) * np.sin(2*np.pi*f*ratio*t)
    tone[-2400:] *= np.linspace(1, 0, 2400) ** 2
    return tone


def warm_strings(notes, duration=5.0):
    """Slow, quiet, gently chorused harmonic pad with no breath/noise effects."""
    t = np.arange(int(duration * RATE), dtype=np.float64) / RATE
    result = np.zeros_like(t)
    attack = np.sin(np.minimum(t / 1.25, 1) * np.pi / 2) ** 2
    release = np.sin(np.clip((duration-t) / 1.8, 0, 1) * np.pi / 2) ** 2
    for midi in notes:
        f = hz(midi)
        for cents in [-2.6, 2.1]:
            detuned = f * 2 ** (cents / 1200)
            vibrato_phase = .045 * np.sin(2*np.pi*.27*t + midi)
            for partial in range(1, 7):
                amplitude = partial ** -2.05 * math.exp(-f*partial/2100)
                result += amplitude * np.sin(2*np.pi*detuned*partial*t + vibrato_phase*partial)
    result /= len(notes) * 2.0
    result *= attack * release * (.98 + .02*np.sin(2*np.pi*.37*t))
    return result


# Eight original, gently voiced C-major-family bars. No source recording or tune.
CHORDS = [
    (48, [60, 64, 67, 74]),      # C add9
    (45, [57, 60, 64, 67]),      # A minor7
    (41, [57, 60, 64, 65]),      # F major7
    (43, [55, 60, 62, 67]),      # G suspended
    (48, [60, 64, 67, 72]),      # C
    (40, [55, 59, 64, 67]),      # E minor
    (41, [57, 60, 64, 65]),      # F major7
    (48, [55, 60, 64, 74]),      # C add9, open ending
]
BAR_COUNT = 8 if SECONDS <= 30 else (16 if SECONDS >= 58 else 12)
PROGRESSION = [CHORDS[i % 8] for i in range(BAR_COUNT)]
# The extended ending resolves its final two bars gently to tonic.
if ARGS.section == 'ending':
    PROGRESSION[-2:] = [(43,[55,60,62,67]), (48,[55,60,64,72])]
for bar, (bass, notes) in enumerate(PROGRESSION):
    at = bar * 4 * BEAT
    place(felt_piano(bass, softness=.94), at+.018, .20, -.12, 'felt piano bass', [bass])
    # A spacious four-note accompaniment, not a constant driving ostinato.
    for beat, index, velocity in [(0, 0, .15), (1.1, 2, .11), (2.35, 1, .10), (3.1, 3, .075)]:
        note = notes[index]
        place(felt_piano(note), at+beat*BEAT+.025, velocity, -.20+.08*index,
              'felt piano accompaniment', [note])
    place(warm_strings(notes[:3], 5.4), at, .10, .20 if bar % 2 else -.20,
          'very quiet warm string pad', notes[:3])

# A restrained original melody: short calls, space, and a soft descent to C.
MELODY = [
    (0, .75, 64), (0, 2.45, 67),
    (1, 1.15, 69), (1, 3.0, 64),
    (2, .55, 65), (2, 2.0, 69), (2, 3.25, 67),
    (3, .65, 62), (3, 2.4, 67),
    (4, .85, 64), (4, 2.6, 62),
    (5, .7, 67), (5, 2.3, 71),
    (6, .65, 69), (6, 2.2, 67), (6, 3.25, 65),
    (7, .35, 64), (7, 1.8, 62), (7, 2.9, 60),
]
EXTENDED_MELODY = []
for cycle in range((BAR_COUNT + 7)//8):
    for bar, beat, note in MELODY:
        actual_bar = bar + cycle*8
        if actual_bar >= BAR_COUNT:
            continue
        # A quieter answer changes the repeated phrase without quoting any tune.
        if cycle and bar in {0, 2, 4}:
            note = {64:67,67:64,65:69,69:65,62:60}.get(note,note)
        if ARGS.section == 'ending' and actual_bar >= BAR_COUNT-2:
            continue
        EXTENDED_MELODY.append((actual_bar,beat,note))
if ARGS.section == 'ending':
    EXTENDED_MELODY += [(BAR_COUNT-2,.7,67),(BAR_COUNT-2,2.5,62),
                        (BAR_COUNT-1,.4,64),(BAR_COUNT-1,1.9,62),(BAR_COUNT-1,2.9,60)]
for index, (bar, beat, note) in enumerate(EXTENDED_MELODY):
    at = (bar*4 + beat) * BEAT
    place(felt_piano(note, softness=.72), at, .17 if index < 16 else .145,
          .16, 'felt piano melody', [note])
    if index in {1, 4, 8, 12, 17}:
        place(music_box(note+12), at+.045, .018, .28, 'restrained music-box accent', [note+12])

# Short diffuse stereo room: subtle early reflections and a warm soft tail.
IR_LEN = int(1.35 * RATE)
time_ir = np.arange(IR_LEN) / RATE
for channel in range(2):
    ir = np.zeros(IR_LEN)
    for delay, amplitude in [(.031, .095), (.057, .065), (.083, .047), (.127, .032), (.181, .019)]:
        ir[int((delay + channel*.0037)*RATE)] = amplitude
    diffuse = RNG.standard_normal(IR_LEN) * np.exp(-time_ir*4.4) * .00065
    diffuse[:int(.02*RATE)] = 0
    diffuse = signal.sosfilt(signal.butter(2, 2800, fs=RATE, output='sos'), diffuse)
    ir += diffuse
    other = MIX[:, 1-channel].copy()
    wet = signal.fftconvolve(.75*MIX[:, channel]+.25*other, ir)[:TOTAL]
    MIX[:, channel] += .35*wet

# Conservative tone shaping, fades, and sample/true-peak headroom.
MIX = signal.sosfilt(signal.butter(2, 42, btype='highpass', fs=RATE, output='sos'), MIX, axis=0)
MIX = signal.sosfilt(signal.butter(2, 4800, btype='lowpass', fs=RATE, output='sos'), MIX, axis=0)
fade_in = int(1.2*RATE)
fade_out = int(2.2*RATE)
MIX[:fade_in] *= (np.sin(np.linspace(0, np.pi/2, fade_in))**2)[:, None]
MIX[-fade_out:] *= (np.sin(np.linspace(np.pi/2, 0, fade_out))**2)[:, None]
MIX *= 10**(-1.2/20) / max(1e-12, np.max(np.abs(MIX)))
true_peak = float(np.max(np.abs(signal.resample_poly(MIX, 4, 1, axis=0))))
limit = 10**(-.8/20)
if true_peak > limit:
    MIX *= limit/true_peak
PCM = np.round(MIX * 32767).astype(np.int16)
wav_path = ARGS.output
wavfile.write(wav_path, RATE, PCM)

# Inspect the actual written PCM, not merely the pre-encode array.
actual_rate, actual_pcm = wavfile.read(wav_path)
actual = actual_pcm.astype(np.float64)/32768
peak = float(np.max(np.abs(actual)))
rms = float(np.sqrt(np.mean(actual*actual)))
true_peak = float(np.max(np.abs(signal.resample_poly(actual, 4, 1, axis=0))))
qc = {
    'duration_seconds':len(actual)/actual_rate,
    'sample_rate':actual_rate,
    'channels':actual.shape[1],
    'pcm_bits':16,
    'finite':bool(np.isfinite(actual).all()),
    'peak_linear':peak,
    'peak_dbfs':20*math.log10(max(peak,1e-12)),
    'true_peak_dbfs_4x':20*math.log10(max(true_peak,1e-12)),
    'rms_linear':rms,
    'rms_dbfs':20*math.log10(max(rms,1e-12)),
    'clipped_samples':int(np.count_nonzero(np.abs(actual_pcm.astype(np.int32))>=32767)),
}
assert qc['duration_seconds']==SECONDS and qc['channels']==2 and qc['finite']
assert qc['clipped_samples']==0 and qc['true_peak_dbfs_4x']<=-.6
manifest={
    'title':'A Light Kept Warm',
    'project':'The Fifth Season '+ARGS.section,
    'composition':f'Original editable C-major-family {BAR_COUNT}-bar score and original melody at 68 BPM',
    'synthesis':'Local Python NumPy/SciPy harmonic felt-piano, restrained music-box accents, very quiet warm string pad',
    'audio_model_used':False,
    'external_music_or_samples_used':False,
    'paid_service_or_api_used':False,
    'authoring':'OpenAI Codex assisted original score and DSP source code; audio rendered deterministically by local code, not an audio-generation model',
    'effects':'Subtle synthesized room reverb and audio-only fades; no drums or sound effects',
    'mastering':'At least 0.6dB true-peak headroom; root may reduce music under narration to approximately 0.12 amplitude',
    'source_script':'work/scripts/compose_opening_music.py',
    'output':str(wav_path),
    'sha256':hashlib.sha256(wav_path.read_bytes()).hexdigest(),
    'qc':qc,
    'score_events':SCORE,
}
(OUT/(wav_path.stem+'_Manifest.json')).write_text(json.dumps(manifest,indent=2),encoding='utf-8')
print(json.dumps({'wav':str(wav_path),'sha256':manifest['sha256'],'qc':qc},indent=2))