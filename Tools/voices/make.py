"""Records everything that is said aloud in the game: python Tools/voices/make.py <models folder> <out folder> [en us de] [--only TEXT ...]

The voices are Kokoro-82M (Apache 2.0); docs/voices.md says where to get them. The Germans and the French speak English with an accent (accent(), french()).
Needs: pip install kokoro-onnx numpy scipy, node, and ffmpeg.
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
from pathlib import Path

import numpy as np
from scipy.signal import butter, resample_poly, sosfilt

HERE = Path(__file__).parent
RATE = 24000
# who: voice, pace, how much higher or lower he speaks. In the air they call out (SHOUT); on the ground they talk
CAST: dict[str, dict[str, tuple[str, float, float]]] = {
    "en": {"mechanic": ("bm_lewis", 0.95, 0.97), "mate1": ("bm_george", 1.0, 1.0), "mate2": ("bm_daniel", 1.0, 1.03), "you": ("bm_fable", 1.0, 1.0)},
    "us": {"mechanic": ("am_michael", 0.95, 0.96), "mate1": ("am_fenrir", 0.86, 1.0), "mate2": ("am_puck", 0.86, 1.0), "you": ("am_eric", 0.92, 1.0)},
    "de": {"mechanic": ("bm_lewis", 0.92, 0.95), "mate1": ("bm_george", 0.95, 1.0), "mate2": ("bm_daniel", 0.95, 1.02), "you": ("bm_fable", 0.95, 1.0)},
    "fr": {"mechanic": ("bm_lewis", 0.92, 0.95), "mate1": ("bm_george", 0.95, 1.0), "mate2": ("bm_daniel", 0.95, 1.02), "you": ("bm_fable", 0.95, 1.0)},
}
SHOUT = (1.1, 1.07)  # quicker, and higher, as anybody does who raises his voice


def accent(sounds: str) -> str:
    """English sounds as a German says them: v for w, z in the word the, a rolled r. Mild on purpose: it is no joke, and a call must be understood."""
    sounds = re.sub(r"(?<=, )s[ˌˈ]?ɜː(?=[\s.,!?]|$)", "hˈɛr lˈɔɪtnant", sounds)  # sir: Herr Leutnant
    sounds = re.sub(r"w(?=[ˈˌ]?[ʌɒ]n)", "W", sounds)  # one, not von
    for a, b in {"w": "v", "W": "w", "æ": "ɛ", "ɒ": "ɔ", "eɪ": "eː", "ɹ": "r"}.items():
        sounds = sounds.replace(a, b)
    sounds = re.sub(r"ðə(?=\s?[^v\s])", "zə", sounds)  # only "the", and not before a v: with every th changed, a whole sentence is hard to follow
    return re.sub(r"v(?=[\s.,!?]|$)", "f", sounds)


def french(sounds: str) -> str:
    """English sounds as a Frenchman says them: z in the word the, ee for the short i, sh and zh for ch and j, a flat e. As mild as the German."""
    sounds = re.sub(r"(?<=, )s[ˌˈ]?ɜː(?=[\s.,!?]|$)", "mɔn amˈi", sounds)  # sir: mon ami
    for a, b in {"tʃ": "ʃ", "dʒ": "ʒ", "ɪə": "iə", "aɪ": "AI", "eɪ": "eː", "ɔɪ": "OI", "ɪ": "i", "AI": "aɪ", "OI": "ɔɪ", "əʊ": "OU", "aʊ": "AU", "æ": "a", "ɒ": "ɔ", "ʊ": "u", "OU": "oʊ", "AU": "aʊ", "ɹ": "r"}.items():
        sounds = sounds.replace(a, b)
    return sounds.replace("ðə", "zə")


ACCENTS = {"de": accent, "fr": french}


class Speakers:
    """The model, loaded when first wanted."""

    def __init__(self, models: Path) -> None:
        from kokoro_onnx import Kokoro

        packed = models / "voices.npz"
        np.savez(packed, **{f.stem: np.fromfile(f, np.float32).reshape(-1, 1, 256) for f in (models / "voices").glob("*.bin")})
        self.kokoro = Kokoro(str(models / "model.onnx"), str(packed))

    def say(self, lang: str, text: str, voice: str, pace: float) -> np.ndarray:
        if lang in ACCENTS:
            return self.kokoro.create(ACCENTS[lang](self.kokoro.tokenizer.phonemize(text, "en-gb")), voice=voice, speed=pace, is_phonemes=True)[0]
        return self.kokoro.create(text, voice=voice, speed=pace, lang="en-gb" if lang == "en" else "en-us")[0]


def shape(x: np.ndarray, higher: float, shout: bool) -> np.ndarray:
    """Pitch, silence cut off both ends, and for a shout a harder and thinner sound."""
    if higher != 1:
        x = resample_poly(x, 200, round(200 * higher))
    loud = np.flatnonzero(np.abs(x) > 0.006 * np.abs(x).max())
    x = x[max(0, loud[0] - 960) : loud[-1] + 2400]
    x = sosfilt(butter(2, 80, "high", fs=RATE, output="sos"), x)
    if shout:
        x = x + 0.8 * sosfilt(butter(1, [1200, 3800], "band", fs=RATE, output="sos"), x)
        x = np.tanh(2.2 * x / np.abs(x).max())
    n = 240
    x[:n] *= np.linspace(0, 1, n)
    x[-1200:] *= np.linspace(1, 0, 1200)
    level = np.sqrt(np.mean(x[np.abs(x) > 0.05 * np.abs(x).max()] ** 2))
    x = x * (0.17 / level)
    return x * min(1.0, 0.9 / np.abs(x).max())


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("models", type=Path)
    p.add_argument("out", type=Path)
    p.add_argument("langs", nargs="*", default=["en", "us", "de", "fr"])
    p.add_argument("--only", nargs="*", help="record only the lines with these words in them")
    a = p.parse_args()
    lines = json.loads(subprocess.check_output(["node", str(HERE / "lines.mjs")]))
    speakers, old = Speakers(a.models), a.out / "list.json"
    index = json.loads(old.read_text("utf-8")) if old.exists() else {}
    a.out.mkdir(parents=True, exist_ok=True)
    for lang in a.langs:
        index[lang] = {}
        for line in lines:
            who, key, text = line["who"], line["key"], line["text"]
            if a.only and text not in a.only:
                continue
            shout = who != "mechanic" and key != text or key == "contact"
            voice, pace, higher = CAST[lang][who]
            if shout:
                pace, higher = pace * SHOUT[0], higher * SHOUT[1]
            x = shape(speakers.say(lang, text, voice, pace), higher, shout)
            name = f"{lang}-{who}-{re.sub('[^a-z]+', '-', text.lower()).strip('-')[:60]}.mp3"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-b:a", "48k", str(a.out / name)], input=x.astype(np.float32).tobytes(), check=True)
            index.setdefault(lang, {}).setdefault(who, {}).setdefault(key, []).append(name)
    (a.out / "list.json").write_text(json.dumps(index, indent=1), "utf-8")
    print(sum(f.stat().st_size for f in a.out.glob("*.mp3")) // 1024, "KB")


if __name__ == "__main__":
    main()
