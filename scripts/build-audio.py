"""Speaks every line of content/audio.json into public/audio/<id>.mp3.

    python scripts/build-audio.py <voices-dir> [shard] [shards]

Needs: pip install piper-tts imageio-ffmpeg numpy
Voices (both CC0): de_DE-thorsten-high (m) and de_DE-kerstin-low (f), from github.com/rhasspy/piper.
Existing files are kept, so only new or changed lines are synthesised.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "audio"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

# What a German says when reading the digits aloud.
SPOKEN = [
    ("Et hätt noch immer jot jejange", "Et hätt noch immer jott jejange"),
    ("1,99 Euro", "ein Euro neunundneunzig"),
    ("am 12. Mai", "am zwölften Mai"),
    ("116 116", "eins eins sechs, eins eins sechs"),
    ("20.000", "zwanzigtausend"),
    ("1810", "achtzehnhundertzehn"),
    ("1890", "achtzehnhundertneunzig"),
    ("1932", "neunzehnhundertzweiunddreißig"),
    ("8.15 Uhr", "acht Uhr fünfzehn"),
    ("dem 18. Jahrhundert", "dem achtzehnten Jahrhundert"),
    ("ist 030", "ist null drei null"),
    ("von 1970", "von neunzehnhundertsiebzig"),
    ("USB", "Uh Es Beh"),
    ("USA", "Uh Es Ah"),
    ("MP3", "Em Peh drei"),
    ("TV-", "Teh Vau "),
    ("B1", "Beh eins"),
    ("WG", "Weh Geh"),
    ("O’zapft", "Ohzapft"),
]


def spoken(text: str) -> str:
    for written, said in SPOKEN:
        text = text.replace(written, said)
    text = re.sub(r"[„“”]", "", text)
    return text if text[-1] in ".!?" else text + "."


def synth(voice: PiperVoice, text: str, speed: float) -> np.ndarray:
    config = SynthesisConfig(length_scale=speed)
    parts = []
    gap = np.zeros(int(voice.config.sample_rate * 0.22), dtype=np.float32)
    # The voices were trained on espeak's decomposed ç, so its phonemes go in untouched:
    # composing them first makes "ich" and "Küche" unintelligible (checked with Whisper).
    for phonemes in voice.phonemize(text):
        audio = voice.phoneme_ids_to_audio(voice.phonemes_to_ids(phonemes), config)
        parts += [np.asarray(audio, dtype=np.float32).reshape(-1), gap]
    return np.concatenate(parts[:-1])


def polish(audio: np.ndarray, rate: int) -> np.ndarray:
    """Trims silence and evens out the loudness of the two voices."""
    loud = np.where(np.abs(audio) > 0.012 * max(np.abs(audio).max(), 1e-6) + 0.004)[0]
    if len(loud):
        audio = audio[max(0, loud[0] - int(rate * 0.04)) : loud[-1] + int(rate * 0.12)]
    active = audio[np.abs(audio) > 0.02]
    rms = float(np.sqrt(np.mean(active**2))) if len(active) else 0.1
    audio = audio * min(0.13 / rms, 0.95 / max(np.abs(audio).max(), 1e-6))
    fade = int(rate * 0.02)
    audio[-fade:] *= np.linspace(1, 0, fade)
    return np.concatenate([np.zeros(int(rate * 0.03), dtype=np.float32), audio])


def main() -> None:
    voices_dir = Path(sys.argv[1])
    shard, shards = (int(x) for x in (sys.argv[2:4] or ["0", "1"]))
    load = lambda name: PiperVoice.load(str(next(voices_dir.glob(f"**/{name}.onnx", recurse_symlinks=True))))
    voices = {"m": load("de_DE-thorsten-high"), "f": load("de_DE-kerstin-low")}
    OUT.mkdir(parents=True, exist_ok=True)
    clips = json.loads((ROOT / "content" / "audio.json").read_text())
    for clip in clips[shard::shards]:
        target = OUT / f"{clip['id']}.mp3"
        if target.exists():
            continue
        voice = voices[clip["voice"]]
        rate = voice.config.sample_rate
        audio = polish(synth(voice, spoken(clip["text"]), 1.08), rate)
        partial = target.with_suffix(".part")
        subprocess.run(
            [FFMPEG, "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-",
             "-codec:a", "libmp3lame", "-b:a", "40k", "-f", "mp3", str(partial)],
            input=audio.astype("<f4").tobytes(), check=True)
        partial.rename(target)
    if shard == 0:
        wanted = {f"{c['id']}.mp3" for c in clips}
        for old in OUT.glob("*.mp3"):
            if old.name not in wanted:
                old.unlink()


if __name__ == "__main__":
    main()
