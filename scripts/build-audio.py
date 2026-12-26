"""Speaks every line of content/audio.json into public/audio/<id>.mp3, in one German male voice.

    python scripts/build-audio.py <models-dir> [shard] [shards]

Needs: pip install sherpa-onnx imageio-ffmpeg numpy
<models-dir> holds two unpacked archives from github.com/k2-fsa/sherpa-onnx/releases:
  tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11   the voice
  asr-models/sherpa-onnx-whisper-turbo                      listens to every take
Every take is transcribed again. A line that isn't heard as written is spoken anew and the closest take is
kept; lines that never matched are listed in <models-dir>/unheard-<shard>.tsv for a human to listen to.
Existing files are kept, so only new or changed lines are synthesised.
"""
import json
import re
import subprocess
import sys
from difflib import SequenceMatcher
from pathlib import Path

import imageio_ffmpeg
import numpy as np
import sherpa_onnx

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "audio"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

SPEAKER = 5  # "M1", the first male voice
SPEEDS = [0.9, 0.9, 0.9, 0.86, 0.86, 0.94, 0.82, 0.9]  # one per attempt

# What a German says when reading these aloud; other numbers are spelled out by `number`.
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
    ("Theater", "Teahter"),  # the voice says "Titer" otherwise
]

ONES = ("null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn "
        "sechzehn siebzehn achtzehn neunzehn").split()
TENS = "_ _ zwanzig dreißig vierzig fünfzig sechzig siebzig achtzig neunzig".split()


def number(n: int) -> str:
    if n < 20:
        return ONES[n]
    if n < 100:
        one = "ein" if n % 10 == 1 else ONES[n % 10]
        return (f"{one}und" if n % 10 else "") + TENS[n // 10]
    for size, name in ((1000, "tausend"), (100, "hundert")):
        if n >= size:
            head, rest = divmod(n, size)
            lead = "" if head == 1 else number(head)
            return lead + name + (number(rest) if rest else "")
    return str(n)


def spoken(text: str) -> str:
    for written, said in SPOKEN:
        text = text.replace(written, said)
    text = re.sub(r"\d+", lambda m: number(int(m[0])), text)
    text = re.sub(r"[„“”]", "", text)
    return text if text[-1] in ".!?" else text + "."


def plain(text: str) -> str:
    """Letters only, numbers as words, so a transcript can be compared with the script."""
    text = re.sub(r"(?<=\d)\.(?=\d{3})", "", text)  # Whisper writes 40.000
    text = re.sub(r"\d+", lambda m: number(int(m[0])), text)
    return "".join(c for c in text.lower().replace("ß", "ss") if c.isalpha())


class Studio:
    def __init__(self, models: Path):
        tts = models / "sherpa-onnx-supertonic-3-tts-int8-2026-05-11"
        asr = models / "sherpa-onnx-whisper-turbo"
        self.tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
            supertonic=sherpa_onnx.OfflineTtsSupertonicModelConfig(
                duration_predictor=str(tts / "duration_predictor.int8.onnx"),
                text_encoder=str(tts / "text_encoder.int8.onnx"),
                vector_estimator=str(tts / "vector_estimator.int8.onnx"),
                vocoder=str(tts / "vocoder.int8.onnx"),
                tts_json=str(tts / "tts.json"),
                unicode_indexer=str(tts / "unicode_indexer.bin"),
                voice_style=str(tts / "voice.bin")),
            num_threads=1)))
        self.asr = sherpa_onnx.OfflineRecognizer.from_whisper(
            encoder=str(asr / "turbo-encoder.int8.onnx"), decoder=str(asr / "turbo-decoder.int8.onnx"),
            tokens=str(asr / "turbo-tokens.txt"), language="de", num_threads=1)

    def speak(self, text: str, speed: float) -> tuple[np.ndarray, int]:
        config = sherpa_onnx.GenerationConfig()
        config.sid, config.speed, config.num_steps, config.extra = SPEAKER, speed, 12, {"lang": "de"}
        take = self.tts.generate(text, config)
        return np.array(take.samples, dtype=np.float32), take.sample_rate

    def hear(self, audio: np.ndarray, rate: int) -> str:
        length = int(len(audio) * 16000 / rate)
        low = np.interp(np.linspace(0, len(audio) - 1, length), np.arange(len(audio)), audio).astype(np.float32)
        pad = np.zeros(4800, dtype=np.float32)
        stream = self.asr.create_stream()
        stream.set_option("max_tokens_per_second", "20")
        stream.accept_waveform(16000, np.concatenate([pad, low, pad]))
        self.asr.decode_stream(stream)
        # On very short clips Whisper likes to repeat itself; one copy is enough.
        return re.sub(r"^\s*(.+?[.!?,])(\s*\1)+.*$", r"\1", stream.result.text).strip()

    def best_take(self, text: str) -> tuple[np.ndarray, int, float, str]:
        best = None
        for speed in SPEEDS:
            audio, rate = self.speak(spoken(text), speed)
            heard = self.hear(audio, rate)
            score = SequenceMatcher(None, plain(spoken(text)), plain(heard)).ratio()
            if plain(heard) == plain(text):
                score = 1.0
            if best is None or score > best[2]:
                best = (audio, rate, score, heard)
            if score == 1.0:
                break
        return best


def polish(audio: np.ndarray, rate: int) -> np.ndarray:
    """Trims silence, evens out the loudness and leaves a short lead-in so no first sound gets clipped."""
    loud = np.where(np.abs(audio) > 0.012 * max(np.abs(audio).max(), 1e-6) + 0.002)[0]
    if len(loud):
        audio = audio[max(0, loud[0] - int(rate * 0.05)) : loud[-1] + int(rate * 0.15)]
    active = audio[np.abs(audio) > 0.02]
    rms = float(np.sqrt(np.mean(active**2))) if len(active) else 0.1
    audio = audio * min(0.13 / rms, 0.95 / max(np.abs(audio).max(), 1e-6))
    fade = int(rate * 0.02)
    audio[-fade:] *= np.linspace(1, 0, fade)
    return np.concatenate([np.zeros(int(rate * 0.1), dtype=np.float32), audio])


def main() -> None:
    models = Path(sys.argv[1])
    shard, shards = (int(x) for x in (sys.argv[2:4] or ["0", "1"]))
    studio = Studio(models)
    OUT.mkdir(parents=True, exist_ok=True)
    clips = json.loads((ROOT / "content" / "audio.json").read_text())
    unheard = models / f"unheard-{shard}.tsv"
    for count, clip in enumerate(clips[shard::shards]):
        target = OUT / f"{clip['id']}.mp3"
        if target.exists():
            continue
        audio, rate, score, heard = studio.best_take(clip["text"])
        partial = target.with_suffix(".part")
        subprocess.run(
            [FFMPEG, "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-",
             "-codec:a", "libmp3lame", "-b:a", "56k", "-f", "mp3", str(partial)],
            input=polish(audio, rate).astype("<f4").tobytes(), check=True)
        partial.rename(target)
        if score < 1.0:
            with unheard.open("a") as log:
                log.write(f"{score:.2f}\t{clip['id']}\t{clip['text']}\t{heard}\n")
        if count % 50 == 0:
            print(f"shard {shard}: {count}/{len(clips[shard::shards])}", flush=True)
    if shard == 0:
        wanted = {f"{c['id']}.mp3" for c in clips}
        for old in OUT.glob("*.mp3"):
            if old.name not in wanted:
                old.unlink()


if __name__ == "__main__":
    main()
