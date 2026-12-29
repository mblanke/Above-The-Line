"""Writes the game's music and renders it: python Tools/music/compose.py [piece ...]

The tunes are original, written for this game. The instruments are the MuseScore General SoundFont (MIT licence, see LICENCE.txt).
Needs fluidsynth, ffmpeg, `pip install mido`, and on Ubuntu `apt install fluidsynth musescore-general-soundfont`.
"""

import json
import os
import random
import re
import subprocess
import sys
import tempfile
from dataclasses import dataclass, field
from pathlib import Path

import mido

OUT = Path(__file__).resolve().parents[2] / "Prototype" / "game" / "music"
FONT = os.environ.get("SOUNDFONT", "/usr/share/sounds/sf3/MuseScore_General_Full.sf3")
TPB = 480
STEP = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
SHAPE = {"": (0, 4, 7), "m": (0, 3, 7), "7": (0, 4, 7, 10), "m7": (0, 3, 7, 10), "maj7": (0, 4, 7, 11), "sus4": (0, 5, 7), "dim": (0, 3, 6)}
# name: (General MIDI programme, pan 0-127, reverb 0-127, seconds the sound takes to speak)
PLAYERS = {
    "violins": (48, 44, 70, 0.05), "violas": (48, 74, 70, 0.05), "celli": (48, 84, 66, 0.05), "basses": (43, 92, 60, 0.03), "tremolo": (44, 56, 70, 0.03),
    "pizz": (45, 76, 60, 0.0), "violin": (40, 54, 84, 0.04), "cello": (42, 76, 84, 0.04), "trumpet": (56, 72, 84, 0.01), "horns": (60, 46, 92, 0.03),
    "trombones": (57, 82, 80, 0.02), "tuba": (58, 86, 70, 0.02), "clarinet": (71, 58, 80, 0.02), "oboe": (68, 66, 80, 0.02), "flute": (73, 52, 84, 0.02),
    "bassoon": (70, 72, 74, 0.02), "harp": (46, 38, 84, 0.0), "timpani": (47, 60, 76, 0.0), "drums": (48, 64, 60, 0.0),
}  # fmt: skip


def pitch(name: str) -> int:
    m = re.fullmatch(r"([A-G])([#b]?)(-?\d)", name)
    if not m:
        raise ValueError(name)
    return 12 * (int(m[3]) + 1) + STEP[m[1]] + {"#": 1, "b": -1, "": 0}[m[2]]


def chord(name: str) -> tuple[list[int], int]:
    """Pitch classes of a chord and its bass. "Dm/F" has F in the bass."""
    top, _, low = name.partition("/")
    m = re.fullmatch(r"([A-G][#b]?)(.*)", top)
    if not m:
        raise ValueError(name)
    root = pitch(m[1] + "0") % 12
    return [(root + k) % 12 for k in SHAPE[m[2]]], pitch((low or m[1]) + "0") % 12


@dataclass
class Score:
    bpm: float
    beats: int = 4  # in a bar
    notes: list[tuple[str, float, float, int, int]] = field(default_factory=list)  # who, start beat, beats, pitch, loudness
    swells: list[tuple[str, float, int]] = field(default_factory=list)  # who, beat, expression 0-127
    harmony: dict[int, str] = field(default_factory=dict)  # chord on each half bar, kept so the tune can be checked against it
    tunes: list[tuple[float, float, int]] = field(default_factory=list)

    def add(self, who: str, at: float, long: float, note: int, loud: int) -> None:
        self.notes.append((who, at, long, note, max(1, min(127, loud))))

    def tune(self, who: str, bar: int, text: str, loud: int, up: int = 0, legato: float = 0.98, lead: bool = True) -> None:
        """A tune as "D4:1.5 E4:.5 r:1". Leans on the first beat of a bar, and swells through each long note."""
        at = bar * self.beats
        for word in text.replace("|", " ").split():
            name, _, long = word.partition(":")
            n = float(long or 1)
            if name != "r":
                lean = 5 if at % self.beats == 0 else 0
                self.add(who, at, n * legato, pitch(name) + up, loud + lean)
                if lead:
                    self.tunes.append((at, n, pitch(name) + up))
                if n >= 2:
                    self.swells += [(who, at, 96), (who, at + n * 0.55, 122), (who, at + n * 0.95, 92)]
                else:
                    self.swells.append((who, at, 108))
            at += n

    def pads(self, who: list[str], bar: int, chords: str, loud: int, around: int = 57, bass: str | None = "basses", low: int = 38, art: float = 0.99) -> None:
        """Held chords, each part moving to the nearest note of the next chord. One word is a bar; "Dm,A7" shares it."""
        last: list[int] | None = None
        for i, word in enumerate(chords.replace("|", " ").split()):
            parts = word.split(",")
            long = self.beats / len(parts)
            for j, name in enumerate(parts):
                at = (bar + i) * self.beats + j * long
                tones, root = chord(name)
                for h in range(int(long * 2)):
                    self.harmony[int(at * 2) + h] = name
                if last is None:
                    here = [min((t + 12 * o for o in range(11)), key=lambda p, k=k: abs(p - (around - 5 + 5 * k))) for k, t in enumerate(tones[:3])]
                else:
                    here = lead_voices(last, tones, around)
                last = here
                for k, p in enumerate(here):
                    self.add(who[k % len(who)], at, long * art, p, loud)
                if bass:
                    b = min((root + 12 * o for o in range(11)), key=lambda p: abs(p - low))
                    self.add(bass, at, long * art, b, loud + 4)

    def hits(self, who: str, bar: int, bars: int, pattern: str, note: int, loud: int, grow: int = 0) -> None:
        """A drum pattern over each bar: X loud, x plain, . a ghost, - nothing."""
        step = self.beats / len(pattern)
        for b in range(bars):
            for k, c in enumerate(pattern):
                v = {"X": 14, "x": 0, ".": -26}.get(c)
                if v is not None:
                    self.add(who, (bar + b) * self.beats + k * step, step * 0.9, note, loud + v + round(grow * (b + k / len(pattern)) / bars))

    def rolls(self, who: str, at: float, beats: float, note: int, low: int, high: int) -> None:
        n = int(beats * 60 / self.bpm * 15)
        for i in range(n):
            self.add(who, at + i * beats / n, beats / n, note, round(low + (high - low) * (i / n) ** 1.4) - (4 if i % 2 else 0))

    def check(self) -> list[str]:
        """Long tune notes on a strong beat that are neither in the chord nor a held-over note: worth a look."""
        bad = []
        for at, long, p in self.tunes:
            name = self.harmony.get(int(at * 2))
            if name and long >= 1 and at % 2 == 0 and p % 12 not in chord(name)[0]:
                bad.append(f"beat {at:g} (bar {int(at // self.beats) + 1}): {p} over {name}")
        return bad

    def midi(self, path: Path, seed: int = 5) -> None:
        rand = random.Random(seed)
        song = mido.MidiFile(ticks_per_beat=TPB)
        head = mido.MidiTrack([mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(self.bpm))])
        song.tracks.append(head)
        free = [c for c in range(16) if c != 9]
        for who in dict.fromkeys(n[0] for n in self.notes):
            prog, pan, wet, slow = PLAYERS[who]
            ch = 9 if who == "drums" else free.pop(0)
            ev: list[tuple[int, int, mido.Message]] = [(0, 0, mido.Message("program_change", channel=ch, program=prog))]
            ev += [(0, 0, mido.Message("control_change", channel=ch, control=c, value=v)) for c, v in ((10, pan), (91, wet), (11, 108))]
            for _, at, x in (s for s in self.swells if s[0] == who):
                ev.append((self.ticks(at), 1, mido.Message("control_change", channel=ch, control=11, value=x)))
            for _, at, long, note, loud in (n for n in self.notes if n[0] == who):
                off = rand.gauss(0, 0.007 if who not in ("drums", "timpani") else 0.003) - slow
                a = max(0, self.ticks(at + off * self.bpm / 60))
                ev.append((a, 3, mido.Message("note_on", channel=ch, note=note, velocity=max(1, min(127, loud + rand.randint(-4, 4))))))
                ev.append((max(a + 20, self.ticks(at + long)), 2, mido.Message("note_off", channel=ch, note=note)))
            track, now = mido.MidiTrack(), 0
            for t, _, m in sorted(ev, key=lambda e: (e[0], e[1])):
                track.append(m.copy(time=t - now))
                now = t
            song.tracks.append(track)
        song.save(path)

    def ticks(self, beat: float) -> int:
        return round(beat * TPB) + round(0.12 * self.bpm / 60 * TPB)  # a short lead-in, so early notes are not cut


def lead_voices(last: list[int], tones: list[int], around: int) -> list[int]:
    """The three upper parts of the next chord that move least from the last, covering its third."""
    best, least = last, 1e9
    options = [[p for p in range(v - 7, v + 8) if p % 12 in tones] for v in last]
    for a in options[0]:
        for b in options[1]:
            for c in options[2]:
                if not a < b < c or b - a > 12 or c - b > 12:
                    continue
                have = {a % 12, b % 12, c % 12}
                cost = abs(a - last[0]) + abs(b - last[1]) + abs(c - last[2]) + 0.25 * abs((a + b + c) / 3 - around) + (0 if tones[1] in have else 20) + (0 if len(have) == 3 else 5)
                if cost < least:
                    best, least = [a, b, c], cost
    return best


STR = ["celli", "violas", "violins"]
BRASS = ["trombones", "trombones", "horns"]
SNARE, BASS_DRUM, CYMBAL = 38, 36, 49

# The main tune, in D minor: a rising call that keeps falling back until the last line, which ends in the major
A1 = "D4:1.5 E4:.5 F4 A4 | D5:3 C5 | A4:2 F4 A4 | G4:3 E4 | D4:1.5 E4:.5 F4 A4 | D5:2 F5:2 | D5:1.5 Bb4:.5 G4 Bb4 | A4:4"
A2 = "D4:1.5 E4:.5 F4 A4 | D5:3 C5 | A4:2 F4 A4 | G4:3 E4 | D4:1.5 E4:.5 F4 A4 | D5:2 F5:2 | E5:1.5 D5:.5 C#5 E5 | D5:4"
B1 = "C5:1.5 Bb4:.5 A4 C5 | G4:3 C5 | F5:1.5 E5:.5 D5 C5 | D5:3 Bb4 | Bb4:1.5 C5:.5 D5 F5 | C5:3 A4 | G4 Bb4 Eb5 D5 | C#5:2 E5:2"
A3 = "D4:1.5 E4:.5 F4 A4 | D5:3 C5 | A4:2 F4 A4 | G4:3 E4 | D4:1.5 E4:.5 F4 A4 | D5:2 F5:2 | E5:1.5 D5:.5 C#5 E5 | F#5:4"
CA1 = "Dm Bb F/A C Dm Bb Gm A"
CA2 = "Dm Bb F/A C Dm Bb A7 Dm"
CB = "F C/E Dm Bb Gm F/A Eb A7"
CA3 = "Dm Bb F/A C Dm Bb A7 D"


def theme() -> tuple[Score, int]:
    s = Score(76)
    s.pads(["celli"], 0, "Dm Dm Gm/D Dm", 50, 50, "basses", 38)
    s.tune("horns", 0, "r:4 | r:2 A3 D4 | G4:3 F4 | D4:4", 66, lead=False)
    s.rolls("timpani", 14, 2, 38, 24, 46)
    s.hits("drums", 2, 2, "----x..x", SNARE, 34)
    s.pads(STR, 4, CA1, 52)
    s.tune("horns", 4, A1, 82)
    s.pads(STR, 12, CA2, 60)
    s.tune("trumpet", 12, A2, 76)
    s.tune("violins", 12, A2, 66, lead=False)
    s.tune("celli", 12, "r:4 | D3 F3 Bb3:2 | r:4 | C3 E3 G3:2 | r:4 | Bb2 D3 F3:2 | A3:2 G3:2 | F3:4", 62, lead=False)
    s.hits("drums", 12, 8, "x-.xx-..", SNARE, 38, 8)
    s.pads(STR, 20, CB, 56, 58)
    s.tune("violins", 20, B1, 84, 12, lead=False)
    s.tune("clarinet", 20, B1, 72)
    s.tune("horns", 20, "A3:4 | G3:4 | A3:2 F3:2 | F3:4 | D4:4 | C4:4 | Bb3:4 | A3:4", 58, lead=False)
    for b, name in enumerate(CB.split()):
        tones = chord(name)[0]
        for k in range(8):
            s.add("harp", (20 + b) * 4 + k / 2, 1, 48 + [t + 12 * o for o in range(3) for t in sorted(tones[:3])][min(k, 7 - (k > 4) * 2 * (k - 4))], 52)
    s.rolls("timpani", 110, 2, 45, 30, 84)
    s.rolls("drums", 110, 2, SNARE, 24, 78)
    s.pads(STR, 28, CA3, 80, 60)
    s.pads(BRASS, 28, CA3, 72, 53, "tuba", 34)
    s.tune("trumpet", 28, A3, 96)
    s.tune("violins", 28, A3, 92, 12, lead=False)
    s.tune("horns", 28, A3, 86, lead=False)
    s.hits("drums", 28, 8, "X-.xx-xx", SNARE, 56, 14)
    s.hits("timpani", 28, 1, "X-------", 38, 88)
    s.hits("drums", 28, 1, "X-------", CYMBAL, 66)
    for b, p in ((30, 41), (32, 38), (34, 45), (35, 38)):
        s.hits("timpani", b, 1, "x---x---", p, 78)
    s.hits("drums", 35, 1, "X-------", CYMBAL, 72)
    s.pads(["celli", "violas", "violas"], 36, "Gm/D D Gm/D D", 46, 57, "basses", 38)
    s.tune("horns", 36, "r:2 D4 G4 | F#4:3 D4 | Bb3:2 G3 Bb3 | A3:4", 60, lead=False)
    return s, 40


def sixty() -> tuple[Score, int]:
    """60 Squadron before a flight: a plain, hopeful tune for clarinet, then cornet, over plucked strings."""
    s = Score(84)
    a = "F#4:1.5 G4:.5 A4 D5 | B4:3 A4 | G4:1.5 A4:.5 B4 E5 | C#5:2 A4:2 | D5:1.5 C#5:.5 B4 F#4 | G4:2 B4:2 | A4 F#4 G4 E4 | D4:4"
    b = "A4:1.5 B4:.5 C#5 E5 | D5:3 B4 | G4:1.5 A4:.5 B4 D5 | A4:4 | B4:1.5 C#5:.5 D5 F#5 | E5:2 D5 B4 | A4:2 B4 C#5 | D5:4"
    ca, cb = "D G Em A Bm G D/A,A7 D", "A Bm G D Bm Em A7 D"
    s.hits("drums", 0, 2, "x-..x-xx", SNARE, 34)
    s.pads(["celli", "violas", "violas"], 0, "D D", 44)
    for at, c in ((2, ca), (10, ca), (18, cb), (26, ca)):
        s.pads(STR, at, c, 48 if at < 18 else 58)
        for i, w in enumerate(c.split()):
            tones, root = chord(w.split(",")[0])
            for k, p in enumerate((36 + root, 55 + (tones[1] - 7) % 12, 36 + root + (7 if root < 5 else -5), 55 + (tones[2] - 7) % 12)):
                s.add("pizz", (at + i) * 4 + k, 0.5, p, 66)
    s.tune("clarinet", 2, a, 78)
    s.tune("trumpet", 10, a, 66)
    s.tune("flute", 10, "r:4 | D5 G5 F#5:2 | r:4 | E5 C#5 A5:2 | r:4 | B4 D5 G5:2 | F#5:2 E5:2 | D5:4", 58, lead=False)
    s.tune("violins", 18, b, 84, 12)
    s.tune("horns", 18, "C#4:4 | D4:4 | B3:4 | A3:4 | D4:4 | E4:2 G4:2 | G4:4 | F#4:4", 60, lead=False)
    s.tune("clarinet", 26, a, 74)
    s.tune("violins", 26, a, 62, lead=False)
    s.hits("drums", 10, 24, "x-..x-.x", SNARE, 30)
    s.rolls("timpani", 100, 4, 45, 24, 62)
    return s, 34


def jasta() -> tuple[Score, int]:
    """Jasta 11 before a flight: low brass over a slow drum, proud and cold."""
    s = Score(72)
    a = "C4:1.5 D4:.5 Eb4 G4 | Ab4:3 G4 | F4:1.5 G4:.5 Ab4 C5 | G4:4 | C5:1.5 Bb4:.5 Ab4 F4 | Eb4:2 G4:2 | F4 Eb4 D4 B3 | C4:4"
    b = "Eb4:1.5 F4:.5 G4 Bb4 | C5:3 Ab4 | Bb4:1.5 Ab4:.5 G4 Eb4 | F4:4 | Ab4:1.5 G4:.5 F4 C5 | Bb4:2 G4:2 | F4:2 G4 B4 | C5:4"
    ca, cb = "Cm Ab Fm Cm Fm Cm/Eb G7 Cm", "Eb Ab Eb/G Bb Fm Eb G7 Cm"
    s.hits("timpani", 0, 2, "X--xx---", 36, 58)
    s.hits("drums", 0, 34, "x---x.x-", SNARE, 36, 16)
    s.pads(["celli", "celli", "violas"], 0, "Cm Cm", 48, 50, "basses", 36)
    s.pads(["celli", "celli", "violas"], 2, ca, 54, 51, "basses", 36)
    s.tune("horns", 2, a, 82, -12)
    s.tune("bassoon", 2, a, 62, -12, lead=False)
    s.pads(STR, 10, ca, 58, 56, "basses", 36)
    s.tune("horns", 10, a, 88)
    s.pads(STR, 18, cb, 62, 60, "basses", 36)
    s.tune("violins", 18, b, 84, 12)
    s.tune("horns", 18, b, 74, lead=False)
    s.pads(BRASS, 26, ca, 76, 53, "tuba", 36)
    s.pads(["tremolo"], 26, ca, 58, 65, None)
    s.tune("trombones", 26, a, 94, -12)
    s.tune("trumpet", 26, a, 84)
    for bar in range(2, 34):
        s.hits("timpani", bar, 1, "x------x" if bar < 26 else "X--xx---", 36 if bar % 8 not in (0,) else 43, 50 if bar < 26 else 74)
    s.rolls("drums", 100, 4, SNARE, 20, 70)
    return s, 34


def fight() -> tuple[Score, int]:
    """In the air with the enemy close: driving low strings, broken pieces of the main tune, no real rest."""
    s = Score(138)
    beats = "Dm Dm Bb Bb Gm Gm A A Dm Dm F F Eb Eb A A Dm C Bb A Dm C Eb A Gm Gm Dm/F Dm/F Bb Bb A A"
    plan = beats.split()
    for b, name in enumerate(plan):
        tones, root = chord(name)
        low = 36 + root if root >= 2 else 48 + root
        third = low + (tones[1] - root) % 12
        fifth = low + (tones[2] - root) % 12
        hot = 0 if b < 8 else 8 if b < 24 else 14
        for k, p in enumerate((low, low, low + 12, low, fifth, low, third + 12 if third - low < 5 else third, low)):
            s.add("celli", b * 4 + k / 2, 0.36, p, (82 if k in (0, 3, 6) else 62) + hot)
        for k in (0, 1.5, 3):
            s.add("basses", b * 4 + k, 0.6, low if low < 46 else low - 12, 80 + hot)
        s.harmony.update({b * 8 + h: name for h in range(8)})
    s.pads(["tremolo"], 8, " ".join(plan[8:]), 60, 65, None)
    s.pads(BRASS, 16, " ".join(plan[16:24]), 82, 55, "tuba", 34, 0.45)
    s.pads(BRASS, 24, " ".join(plan[24:]), 78, 55, "tuba", 34, 0.9)
    s.tune("horns", 8, "D4:3 E4 | F4:2 A4:2 | A4:6 F4:2 | G4:6 Bb4:2 | A4:8", 90)
    s.tune("trumpet", 16, "D5:2 A4:2 | G4:2 C5:2 | D5:3 C5 | A4:4 | F5:2 D5:2 | E5:2 G5:2 | G5:3 F5 | E5:4", 92)
    s.tune("violins", 24, "Bb4:3 C5 | D5:2 G5:2 | F5:6 A5:2 | F5:4 D5:4 | E5:4 C#5:4", 96, 12)
    s.tune("horns", 24, "Bb3:3 C4 | D4:2 G4:2 | F4:6 A4:2 | F4:4 D4:4 | E4:4 C#4:4", 90, lead=False)
    s.hits("drums", 0, 8, "x..x..x.", SNARE, 46, 14)
    s.hits("drums", 8, 24, "X..xx.x.X.xx.xxx", SNARE, 56, 12)
    s.hits("drums", 0, 32, "X-----x-", BASS_DRUM, 74)
    for b in (0, 8, 16, 24):
        s.hits("drums", b, 1, "X-------", CYMBAL, 62)
    for b in range(0, 32, 2):
        s.hits("timpani", b, 1, "X--x--x-", 38 if chord(plan[b])[1] in (2, 5, 10) else 45 if chord(plan[b])[1] == 9 else 43, 80)
    s.rolls("timpani", 30 * 4, 8, 45, 40, 92)
    return s, 32


def lafayette() -> tuple[Score, int]:
    """The Escadrille Lafayette before a flight: a quick march in six-eight with a singing middle part. A beat here is an eighth note."""
    s = Score(324, 6)
    a = "D5:2 B4 G4:2 B4 | D5:3 G5:3 | E5:2 D5 C5:2 E5 | D5:6 | C5:2 B4 A4:2 C5 | B4:2 D5 G4:3 | A4:2 B4 A4:2 E4 | D4:6"
    z = "D5:2 B4 G4:2 B4 | D5:3 G5:3 | E5:2 F#5 G5:2 E5 | D5:6 | C5:2 B4 A4:2 C5 | B4:2 C5 D5:2 B4 | A4:2 B4 C5:2 F#4 | G4:6"
    m = "E4:2 F#4 G4:2 A4 | B4:3 E5:3 | D5:2 C5 B4:2 A4 | B4:6 | C5:2 D5 E5:2 C5 | B4:3 G4:3 | A4:2 G4 F#4:2 E4 | D4:3 F#4:3"
    t = "G4:3 E5:3 | D5:4 C5:2 | A4:3 F5:3 | E5:6 | D5:2 E5 F5:3 | E5:3 C5:3 | D5:2 C5 B4:2 A4 | G4:6"
    u = "G4:3 E5:3 | D5:4 C5:2 | A4:3 F5:3 | A5:6 | G5:2 F5 E5:3 | D5:3 E5:3 | F5:2 D5 B4:3 | C5:6"
    ca, cz, cm = "G G C G Am G A7 D", "G G C G Am G/D D7 G", "Em Em G Em C G/B A7 D7"
    ct, cu = "C C F C G7 C D7 G", "C C F F C G G7 C"

    def march(bar: int, chords: str, loud: int) -> None:
        for i, w in enumerate(chords.split()):
            tones, root = chord(w)
            for k in (0, 3):
                s.add("basses", (bar + i) * 6 + k, 1.4, 36 + (root if k == 0 or w[-1] == "7" else (root + 7) % 12), loud)
            for k in (2, 5):
                for p in tones[:3]:
                    s.add("pizz", (bar + i) * 6 + k, 0.6, 55 + (p - 7) % 12, loud - 12)

    s.hits("drums", 0, 4, "x.xx.xx.xxxx", SNARE, 44, 14)
    s.tune("trumpet", 2, "D4:2 D4 G4:2 G4 | B4:3 D5:3", 74, lead=False)
    for bar, tune, chords, loud in ((4, a, ca, 70), (12, z, cz, 72), (20, m, cm, 70), (28, z, cz, 78)):
        march(bar, chords, loud)
        s.pads(["violas", "violas", "celli"], bar, chords, 42, 58, None)
        s.tune("clarinet" if bar == 20 else "trumpet", bar, tune, loud + 8)
        s.hits("drums", bar, 8, "x..x.xx..x.x", SNARE, 38)
    s.tune("flute", 12, z, 66, 12, lead=False)
    s.tune("violins", 20, m, 66, lead=False)
    s.tune("flute", 28, z, 72, 12, lead=False)
    s.hits("drums", 35, 1, "X-----------", CYMBAL, 46)
    for bar, tune, chords in ((36, t, ct), (44, u, cu)):
        s.pads(STR, bar, chords, 54, 57)
        s.tune("violins", bar, tune, 84)
        s.tune("horns", bar, tune, 56, -12, lead=False)
    s.rolls("drums", 51 * 6, 6, SNARE, 20, 76)
    for bar, tune, chords in ((52, a, ca), (60, z, cz)):
        march(bar, chords, 86)
        s.pads(BRASS, bar, chords, 66, 55, "tuba", 34, 0.6)
        s.tune("trumpet", bar, tune, 94)
        s.tune("violins", bar, tune, 88, 12, lead=False)
        s.tune("flute", bar, tune, 80, 12, lead=False)
        s.hits("drums", bar, 8, "X..x.xX..xxx", SNARE, 54, 8)
        s.hits("drums", bar, 8, "X-----x-----", BASS_DRUM, 70)
        s.hits("drums", bar, 1, "X-----------", CYMBAL, 62)
    s.hits("drums", 68, 4, "x.xx.xx.xxxx", SNARE, 50, -20)
    s.tune("horns", 68, "D4:2 D4 G4:2 G4 | B4:3 G4:3 | D4:6", 58, lead=False)
    return s, 72


def fa62() -> tuple[Score, int]:
    """Douai, the winter of 1915, one monoplane at a time: a lonely horn over a harp."""
    s = Score(72)
    a = "A3 C4 E4:2 | D4:1.5 C4:.5 B3:2 | C4 E4 A4:2 | G4:3 E4 | F4:1.5 E4:.5 D4 F4 | E4:2 C4:2 | D4 C4 B3 D4 | E4:4"
    z = "A3 C4 E4:2 | D4:1.5 C4:.5 B3:2 | C4 E4 A4:2 | G4:3 E4 | F4:1.5 G4:.5 A4 C5 | B4:2 G4:2 | A4 B4 G#4 E4 | A4:4"
    b = "C5:1.5 D5:.5 E5 C5 | D5:3 B4 | C5:1.5 B4:.5 A4 C5 | E5:4 | F5:1.5 E5:.5 D5 A4 | C5:2 B4:2 | A4 B4 C5 D5 | B4:2 E5:2"
    ca, cz, cb = "Am G Am C Dm Am/C Dm,E7 E", "Am G Am C F G Am/E,E7 Am", "F G Am C Dm F,G F E"
    plan = f"Am Am {ca} {cz} {cb} {cz} Am Dm/A Am Am"
    for i, w in enumerate(plan.split()):
        for j, name in enumerate(w.split(",")):
            n = 8 // len(w.split(","))
            tones, root = chord(name)
            low = 45 + (root - 9) % 12
            up = sorted(57 + (p - 9) % 12 for p in tones[:3])
            for k, p in enumerate(((low, up[0], up[1], up[2], up[0] + 12, up[2], up[1], up[0]) if n == 8 else (low, up[0], up[1], up[2]))[:n]):
                s.add("harp", i * 4 + (j * n + k) / 2, 1.5, p, 50 if k else 60)
    s.pads(["celli", "violas", "violas"], 2, ca, 36, 55, "basses", 38)
    s.tune("horns", 2, a, 78)
    s.pads(["celli", "violas", "violas"], 10, cz, 44, 56, "basses", 38)
    s.tune("clarinet", 10, z, 70)
    s.tune("cello", 10, z, 66, -12, lead=False)
    s.pads(STR, 18, cb, 52, 59)
    s.tune("violin", 18, b, 84)
    s.tune("horns", 18, "A3:4 | B3:4 | C4:4 | G4:4 | F4:4 | A3:2 B3:2 | C4:4 | B3:4", 54, lead=False)
    s.rolls("timpani", 100, 4, 40, 20, 62)
    s.pads(STR, 26, cz, 70, 59)
    s.tune("violins", 26, z, 88, 12)
    s.tune("horns", 26, z, 82, lead=False)
    s.hits("timpani", 26, 7, "x-----x-", 45, 48)
    s.pads(["celli", "violas", "violas"], 34, "Am Dm/A Am Am", 40, 55, "basses", 38)
    s.tune("horns", 34, "A3 C4 E4:2 | D4:4 | C4:2 B3:2 | A3:4", 58, lead=False)
    return s, 38


def sq24() -> tuple[Score, int]:
    """24 Squadron on the Somme, 1916: a tune like a hymn, begun by a few and taken up by all."""
    s = Score(76)
    a = "Eb4:1.5 F4:.5 G4 Bb4 | C5:2 Bb4:2 | Ab4:1.5 G4:.5 F4 Ab4 | G4:4 | C5:1.5 Bb4:.5 Ab4 C5 | Bb4:2 G4 Eb4 | F4:1.5 G4:.5 A4 F4 | Bb4:4"
    z = "Eb4:1.5 F4:.5 G4 Bb4 | Eb5:3 D5 | C5:1.5 Bb4:.5 Ab4 C5 | Bb4:4 | Ab4:1.5 Bb4:.5 C5 Eb5 | D5:2 Bb4:2 | C5 Ab4 F4 D4 | Eb4:4"
    b = "G4:1.5 Ab4:.5 G4 C5 | Eb5:3 D5 | C5:1.5 Bb4:.5 Ab4 C5 | G4:4 | F4:1.5 G4:.5 Ab4 F4 | Eb4:2 Bb4:2 | C5 Bb4 A4 C5 | D5:4"
    ca, cz, cb = "Eb Ab,Eb Fm Eb Ab Eb/G F7 Bb", "Eb Cm Ab Eb/G Ab Bb/D Fm,Bb7 Eb", "Cm Cm Ab Eb Fm Eb F7 Bb7"
    s.hits("drums", 0, 2, "x--.x.x.", SNARE, 30)
    s.pads(["celli", "violas", "violas"], 0, "Eb Eb", 38, 56, "basses", 39)
    s.pads(["celli", "violas", "violas"], 2, ca, 46, 56, "basses", 39)
    s.tune("horns", 2, a, 76)
    s.pads(["trombones", "horns", "horns"], 10, cz, 50, 56, "tuba", 39)
    s.tune("trumpet", 10, z, 72)
    s.tune("oboe", 10, z, 56, lead=False)
    s.hits("drums", 10, 8, "x--.x.x.", SNARE, 32)
    s.pads(STR, 18, cb, 56, 58, "basses", 39)
    s.tune("violins", 18, b, 84)
    s.tune("clarinet", 18, "Eb4:4 | G4:4 | Eb4:4 | Eb4:4 | C4:4 | G4:2 Eb4:2 | Eb4:4 | F4:4", 54, lead=False)
    s.rolls("drums", 100, 4, SNARE, 20, 72)
    s.rolls("timpani", 100, 4, 46, 24, 78)
    s.pads(STR, 26, cz, 78, 60, "basses", 39)
    s.pads(BRASS, 26, cz, 70, 55, "tuba", 39)
    s.tune("trumpet", 26, z, 92)
    s.tune("violins", 26, z, 90, 12, lead=False)
    s.hits("drums", 26, 1, "X-------", CYMBAL, 58)
    s.hits("drums", 26, 8, "X-.xx-xx", SNARE, 46, -10)
    for k, p in enumerate((39, 36, 44, 43, 44, 38, 46, 39)):
        s.hits("timpani", 26 + k, 1, "X---x---", p, 68)
    s.pads(["celli", "violas", "violas"], 34, "Ab Eb", 46, 56, "basses", 39)
    s.tune("horns", 34, "C4:2 Eb4:2 | Bb3:4", 58, lead=False)
    return s, 36


def n23() -> tuple[Score, int]:
    """Verdun, 1916: lorries on one road, all day and all night. A tread that never stops, and a tune over it that will not be put down."""
    s = Score(84)
    a = "D4:3 F4 | A4:3 G4 | F4:1.5 E4:.5 D4 F4 | E4:4 | D4:2 G4 Bb4 | A4:3 F4 | G4:1.5 F4:.5 E4 C#4 | D4:4"
    b = "F4:1.5 G4:.5 A4 C5 | D5:3 C5 | Bb4:1.5 A4:.5 G4 Bb4 | A4:4 | G4:1.5 A4:.5 Bb4 D5 | C5:2 A4 F4 | E4:2 G4 Bb4 | A4:4"
    z = "D5:3 F5 | E5:2 C#5 A4 | B4:1.5 C#5:.5 D5 F#5 | E5:4 | G5:3 E5 | F#5:2 D5 A4 | B4:2 E5 C#5 | D5:4"
    ca, cb, cz = "Dm Dm Bb A Gm Dm/F A7 Dm", "F Bb Gm F Gm F C7 A", "Dm A Bm A G D/F# Em,A7 D"
    for bar in range(26):
        for k in range(8):
            s.add("pizz", bar * 4 + k / 2, 0.3, 45 if k % 2 else 38, (62 if k % 4 == 0 else 46) + (8 if bar >= 18 else 0))
    s.hits("timpani", 0, 26, "X---x---", 38, 40)
    s.hits("drums", 0, 26, "x--.x.xx", SNARE, 28, 8)
    s.pads(["celli", "violas", "violas"], 2, ca, 42, 54, "basses", 38)
    s.tune("clarinet", 2, a, 72)
    s.pads(["celli", "violas", "violas"], 10, ca, 52, 56, "basses", 38)
    s.tune("horns", 10, a, 82)
    s.tune("bassoon", 10, a, 58, -12, lead=False)
    s.pads(STR, 18, cb, 58, 58, "basses", 38)
    s.tune("violins", 18, b, 84, 12)
    s.tune("oboe", 18, b, 62, lead=False)
    s.rolls("drums", 100, 4, SNARE, 20, 74)
    s.rolls("timpani", 100, 4, 45, 26, 80)
    s.pads(STR, 26, cz, 78, 60, "basses", 38)
    s.pads(BRASS, 26, cz, 72, 55, "tuba", 38)
    s.tune("trumpet", 26, z, 92)
    s.tune("violins", 26, z, 88, 12, lead=False)
    s.hits("drums", 26, 1, "X-------", CYMBAL, 56)
    s.hits("drums", 26, 8, "X-.xx.xx", SNARE, 46, -8)
    s.hits("timpani", 26, 8, "X---x---", 45, 62)
    s.pads(["celli", "violas", "violas"], 34, "D Bb Gm A", 44, 56, "basses", 38)
    s.tune("horns", 34, "F#4:4 | F4:4 | D4:2 G4:2 | E4:4", 58, lead=False)
    s.hits("drums", 34, 4, "x--.x.xx", SNARE, 30, -6)
    return s, 38


def circus() -> tuple[Score, int]:
    """The Flying Circus, 1918: a dark waltz, turning and turning."""
    s = Score(150, 3)
    a = "C5:3 | G4:3 | Ab4:2 G4 | F4:3 | D5:3 | G4:3 | Ab4:2 F4 | Eb4:3 | C5:3 | Eb5:3 | C5:2 Ab4 | F4:2 Ab4 | G4:2 Eb4 | D4:2 B3 | C4:3 | r:3"
    b = "Bb4:2 Eb5 | G5:3 | F5:2 Eb5 | D5:3 | C5:2 D5 | Eb5:2 C5 | Bb4:3 | G4:3 | Ab4:2 C5 | F5:3 | Eb5:2 D5 | C5:3 | D5:2 Eb5 | D5:2 C5 | B4:3 | G4:3"
    ca, cb = "Cm Cm Fm Fm G7 G7 Fm Cm Cm Cm Ab Fm Cm/G G7 Cm Cm", "Eb Eb Bb Bb Ab Ab Eb Eb Fm Fm Cm Cm G7 G7 G G7"

    def turn(bar: int, chords: str, loud: int, low: str = "basses") -> None:
        for i, w in enumerate(chords.split()):
            tones, root = chord(w)
            s.add(low, (bar + i) * 3, 0.8, 36 + root if i % 2 == 0 or root > 7 else 43 + root if root < 5 else 31 + root, loud)
            for k in (1, 2):
                for p in tones[:3]:
                    s.add("pizz", (bar + i) * 3 + k, 0.5, 55 + (p - 7) % 12, loud - 14)
            for h in range(6):
                s.harmony[(bar + i) * 6 + h] = w

    turn(0, "Cm Cm Cm Cm", 62)
    turn(4, ca, 66)
    s.tune("clarinet", 4, a, 78)
    turn(20, ca, 72)
    s.pads(["celli", "violas", "violas"], 20, ca, 40, 56, None)
    s.tune("horns", 20, a, 82)
    s.tune("oboe", 20, a, 60, lead=False)
    turn(36, cb, 74)
    s.pads(["celli", "violas", "violas"], 36, cb, 48, 58, None)
    s.tune("violins", 36, b, 86)
    s.rolls("drums", 51 * 3, 3, SNARE, 24, 84)
    s.rolls("timpani", 50 * 3, 6, 43, 30, 88)
    for bar, tune, chords in ((52, a, ca), (68, b, cb)):
        turn(bar, chords, 92, "tuba")
        s.pads(BRASS, bar, chords, 70, 54, "basses", 36, 0.5)
        s.tune("trumpet", bar, tune, 94)
        s.tune("violins", bar, tune, 90, 12, lead=False)
        s.hits("drums", bar, 16, "X-x.x.", SNARE, 40)
        s.hits("drums", bar, 16, "X-----", BASS_DRUM, 74)
        s.hits("drums", bar, 1, "X-----", CYMBAL, 66)
        s.hits("timpani", bar, 14, "X-----", 36 if bar == 52 else 39, 62)
    turn(84, ca, 58)
    s.tune("violin", 84, a, 76)
    turn(100, "Cm Cm Cm Cm", 48)
    return s, 104


# The fight comes in three layers of the same 32 bars, played on top of one another: stalk before it, fight in it, blaze when it is desperate
FIGHT = "Dm Dm Bb Bb Gm Gm A A Dm Dm F F Eb Eb A A Dm C Bb A Dm C Eb A Gm Gm Dm/F Dm/F Bb Bb A A"


def stalk() -> tuple[Score, int]:
    """They are near, and nobody has fired yet: a heartbeat, plucked basses and held breath."""
    s = Score(138)
    s.pads(["tremolo"], 0, FIGHT, 44, 62, None)
    s.hits("timpani", 0, 32, "x.------", 38, 50)
    for b, name in enumerate(FIGHT.split()):
        tones, root = chord(name)
        low = 36 + root if root >= 2 else 48 + root
        for k, p in ((0, low), (1.5, low), (3, low + (tones[2] - root) % 12)):
            s.add("pizz", b * 4 + k, 0.5, p + 12, 66)
            s.add("basses", b * 4 + k, 0.4, low, 62)
    s.tune("clarinet", 4, "r:2 D4 G4 | Bb4:4 | A4:4 | r:4", 58)
    s.tune("horns", 12, "r:2 G4:2 | Bb4:4 | A4:4 | r:4", 54)
    s.tune("clarinet", 20, "r:2 A4 D5 | C5:4 | Bb4:4 | A4:4", 60)
    s.tune("horns", 28, "r:2 D4 F4 | Bb4:4 | A4:4 | C#4:4", 56)
    return s, 32


def blaze() -> tuple[Score, int]:
    """Laid over the fight when it is a matter of life and death: racing violins, brass on the off beats, drums under all of it."""
    s = Score(138)
    for b, name in enumerate(FIGHT.split()):
        tones, _ = chord(name)
        up = sorted(74 + (p - 2) % 12 for p in tones[:3])
        run = (up[0], up[1], up[2], up[1], up[0] + 12, up[2], up[1], up[2])
        for k in range(16):
            s.add("violins", b * 4 + k / 4, 0.24, run[k % 8], 84 if k % 4 == 0 else 66)
        for k in (0.5, 1.5, 2.5, 3.5) if b % 4 == 3 else (0, 1.5, 3):
            for p in tones[:3]:
                s.add("horns", b * 4 + k, 0.3, 57 + (p - 9) % 12, 92)
                s.add("trombones", b * 4 + k, 0.3, 45 + (p - 9) % 12, 84)
    s.hits("timpani", 0, 32, "X-xx--X-", 38, 72)
    s.hits("drums", 0, 32, "X.x.X.x.X.xxXxxx", 41, 62)
    for b in range(0, 32, 4):
        s.hits("drums", b, 1, "X-------", CYMBAL, 64)
    return s, 32


def down() -> tuple[Score, int]:
    """You have brought one down: four notes on open fifths, which fit over any bar of the fight. Played once."""
    s = Score(138)
    s.tune("trumpet", 0, "D4:.5 A4:.5 D5:3", 96, lead=False)
    s.tune("horns", 0, "D4:.5 D4:.5 A4:3", 92, lead=False)
    s.tune("trombones", 0, "D3:.5 A3:.5 D3:3", 84, lead=False)
    s.hits("timpani", 0, 1, "xxX-----", 38, 84)
    s.add("drums", 1, 1, CYMBAL, 72)
    return s, 1


def clear() -> tuple[Score, int]:
    """The sky is yours: the fight lets go into the major. Played once."""
    s = Score(76)
    s.pads(STR, 0, "D G/D D D", 58, 60)
    s.tune("horns", 0, "D4:1.5 E4:.5 F#4 A4 | D5:3 B4 | A4:4 | A4:4", 80, lead=False)
    s.pads(["trombones", "trombones", "horns"], 1, "G/D D D", 46, 54, "tuba", 38)
    s.rolls("timpani", 0, 3, 38, 58, 26)
    return s, 4


def home() -> tuple[Score, int]:
    """Back on the grass: the main tune in the major, unhurried."""
    s = Score(72)
    a = "F4:1.5 G4:.5 A4 C5 | F5:3 E5 | D5:2 Bb4 D5 | C5:4 | F4:1.5 G4:.5 A4 C5 | D5:2 F5:2 | E5:1.5 D5:.5 C5 G4 | A4:4"
    e = "F4:1.5 G4:.5 A4 C5 | F5:3 E5 | D5:2 Bb4 D5 | C5:4 | D5:1.5 E5:.5 F5 D5 | C5:2 A4:2 | G4:1.5 A4:.5 Bb4 E4 | F4:4"
    ca, ce = "F F/A Bb F/C F Bb C F", "F F/A Bb F/C Bb F/C C7 F"
    s.pads(["celli", "violas", "violas"], 0, "F Bb/F", 44, 57, "basses", 41)
    s.pads(STR, 2, ca, 52)
    s.tune("oboe", 2, a, 74)
    s.pads(STR, 10, ce, 60, 58)
    s.tune("violins", 10, e, 86, 12)
    s.tune("horns", 10, "A3:4 | C4:4 | D4:4 | A3:4 | Bb3:4 | A3:2 C4:2 | Bb3:4 | A3:4", 64, lead=False)
    s.pads(STR, 18, "Bb/F F Bb/F F", 46)
    s.tune("horns", 18, "r:2 F4 Bb4 | A4:3 F4 | D4:2 Bb3 D4 | C4:4", 62, lead=False)
    for i, w in enumerate((ca + " " + ce + " Bb/F F Bb/F F").split()):
        tones = sorted(48 + t for t in chord(w)[0][:3])
        for k, p in enumerate((tones[0], tones[1], tones[2], tones[0] + 12, tones[1] + 12, tones[0] + 12, tones[2], tones[1])):
            s.add("harp", (2 + i) * 4 + k / 2, 1, p, 46)
    return s, 22


def lost() -> tuple[Score, int]:
    """Someone did not come back. Solo cello, then violin, with the rising call turned downward. Played once."""
    s = Score(56)
    a = "A3:1.5 G3:.5 F3 D3 | Bb3:3 A3 | G3:2 Bb3 D4 | C#4:4 | D4:1.5 C4:.5 A3 F3 | G3:2 Bb3:2 | A3:2 G3 E3 | D3:4"
    b = "A4:1.5 G4:.5 F4 D4 | Bb4:3 A4 | G4:2 Bb4 D5 | C#5:4 | D5:1.5 C5:.5 A4 F4 | G4:2 Bb4:2 | A4:2 G4 E4 | D4:4"
    ca, cb = "Dm Gm Gm A Dm/F Gm A7 Dm", "Dm Gm Gm A Dm/F Gm A7 Bb"
    s.pads(["violas", "violas", "violins"], 0, ca, 40, 62, "basses", 38)
    s.tune("cello", 0, a, 80)
    s.pads(STR, 8, cb, 48, 58)
    s.tune("violin", 8, b, 78)
    s.pads(STR, 16, "Gm Dm/A A7,A7 D", 44, 57)
    s.tune("horns", 16, "D4:2 Bb3:2 | A3:3 F3 | E3:2 G3:2 | F#3:4", 52, lead=False)
    s.hits("timpani", 0, 19, "x---.---", 38, 34)
    return s, 20


def honour() -> tuple[Score, int]:
    """For a medal or a promotion: a fanfare, then the last line of the main tune in full. Played once."""
    s = Score(84)
    s.rolls("drums", 0, 4, SNARE, 26, 72)
    s.tune("trumpet", 1, "A4:.75 A4:.25 A4 D5 F#5 | E5:3 A4 | G4:.75 A4:.25 B4 D5 G5 | A5:4", 94)
    s.tune("trumpet", 1, "F#4:.75 F#4:.25 F#4 A4 D5 | C#5:3 E4 | D4:.75 D4:.25 G4 B4 D5 | C#5:4", 82, lead=False)
    s.pads(BRASS, 1, "D A G A", 74, 55, "tuba", 38)
    s.pads(STR, 5, "Bm G D/A A7 D D", 80, 60)
    s.pads(BRASS, 5, "Bm G D/A A7 D D", 74, 55, "tuba", 38)
    s.tune("trumpet", 5, "D5:1.5 C#5:.5 B4 F#5 | G5:3 D5 | F#5:2 E5 D5 | E5:2 C#5:2 | D5:8", 96)
    s.tune("violins", 5, "D5:1.5 C#5:.5 B4 F#5 | G5:3 D5 | F#5:2 E5 D5 | E5:2 C#5:2 | D5:8", 90, 12, lead=False)
    s.hits("drums", 1, 8, "X-.xx-xx", SNARE, 48, 14)
    for b, p in ((1, 38), (2, 45), (4, 45), (5, 47), (7, 45), (9, 38)):
        s.hits("timpani", b, 1, "X---x---", p, 82)
    s.rolls("timpani", 40, 3, 38, 50, 84)
    for b in (1, 5, 9):
        s.hits("drums", b, 1, "X-------", CYMBAL, 70)
    return s, 11


def film_dawn() -> tuple[Score, int]:
    """The opening film, first light at La Brayelle: 22 seconds. The propeller is swung in bar 3, the wheels leave the grass in bar 6."""
    s = Score(76)
    s.pads(["celli", "violas", "violas"], 0, "Dm Dm Bb Gm", 42, 55, "basses", 38)
    s.pads(["tremolo"], 0, "Dm Dm Bb Gm", 26, 69, None)
    s.tune("horns", 0, "r:2 A3 D4 | F4:3 E4 | D4:1.5 E4:.5 F4 A4 | G4:4", 68, lead=False)
    s.hits("timpani", 2, 2, "x---x---", 38, 40, 12)
    s.hits("drums", 3, 1, "--x.xxxx", SNARE, 34, 16)
    s.pads(STR, 4, "Dm Bb A", 74, 60)
    s.pads(BRASS, 4, "Dm Bb A", 64, 53, "tuba", 34)
    s.tune("horns", 4, "D4:1.5 E4:.5 F4 A4 | D5:2 F5:2 | E5:3 r:1", 90)
    s.tune("violins", 4, "D4:1.5 E4:.5 F4 A4 | D5:2 F5:2 | E5:3 r:1", 80, 12, lead=False)
    s.hits("drums", 4, 2, "X-.xx-xx", SNARE, 52, 14)
    s.hits("drums", 4, 1, "X-------", CYMBAL, 56)
    s.rolls("timpani", 24, 3, 45, 88, 30)
    return s, 7


def film_lines() -> tuple[Score, int]:
    """The opening film over the front, 56 seconds at two seconds a bar: the camera machines, five in the sun (bar 9), the dive (14), the fight (16), the fall (24)."""
    s = Score(120)
    plan = ["Dm", "Dm", "Bb", "Bb", "Gm", "Gm", "A", "A", "Cm", "Cm", "Ab", "Fm", "G7", "G7", "G7", "Dm", "Dm", "Bb", "C", "Dm", "Bb", "Gm", "A"]
    # the ground: a slow pulse, far guns, one clarinet
    s.pads(["celli", "violas"], 0, " ".join(plan[:8]), 44, 53, "basses", 36)
    s.hits("timpani", 0, 8, "x-----.-", 38, 44, 8)
    s.tune("clarinet", 1, "r:2 A4 F4 | D4:3 E4 | F4:4 | G4:2 Bb4:2 | A4:2 G4:2 | E4:4 | C#4:4", 66)
    # five in the sun: the tune of Jasta 11, low and cold
    s.pads(["celli", "celli", "violas"], 8, "Cm Cm Ab Fm G7", 56, 51, "basses", 36)
    s.pads(["tremolo"], 8, "Cm Cm Ab Fm G7", 40, 67, None)
    s.tune("horns", 8, "C4:1.5 D4:.5 Eb4 G4 | Ab4:3 G4 | F4:1.5 G4:.5 Ab4 C5 | C5:4 | B4:4", 86, -12, lead=False)
    s.hits("drums", 8, 5, "x---x.x-", SNARE, 38, 18)
    s.hits("timpani", 8, 5, "X--xx---", 36, 56, 10)
    # over the wing and down
    s.pads(["tremolo", "tremolo", "violins"], 13, "G7 G7", 74, 70, None)
    for k in range(16):
        s.add("violins", 52 + k / 2, 0.5, 79 - k, 80 + k)
        s.add("celli", 52 + k / 2, 0.5, 67 - k, 80 + k)
    s.rolls("drums", 52, 8, SNARE, 26, 96)
    s.rolls("timpani", 52, 8, 43, 36, 96)
    # the fight
    for b in range(15, 23):
        tones, root = chord(plan[b])
        low = 36 + root if root >= 2 else 48 + root
        third, fifth = low + (tones[1] - root) % 12, low + (tones[2] - root) % 12
        for k, p in enumerate((low, low, low + 12, low, fifth, low, third + 12 if third - low < 5 else third, low)):
            s.add("celli", b * 4 + k / 2, 0.36, p, 96 if k in (0, 3, 6) else 76)
        for k in (0, 1.5, 3):
            s.add("basses", b * 4 + k, 0.6, low if low < 46 else low - 12, 92)
    s.pads(BRASS, 15, " ".join(plan[15:23]), 86, 55, "tuba", 34, 0.6)
    s.tune("trumpet", 15, "D5:1.5 E5:.5 F5 A5 | A5:2 F5:2 | D5:1.5 C5:.5 Bb4 D5 | E5:2 G5:2 | F5:3 E5 | D5:2 F5:2 | G5:2 Bb5:2 | A5:4", 94)
    s.tune("violins", 15, "D5:1.5 E5:.5 F5 A5 | A5:2 F5:2 | D5:1.5 C5:.5 Bb4 D5 | E5:2 G5:2 | F5:3 E5 | D5:2 F5:2 | G5:2 Bb5:2 | A5:4", 90, lead=False)
    s.hits("drums", 15, 8, "X..xx.x.X.xx.xxx", SNARE, 62, 10)
    s.hits("drums", 15, 8, "X-----x-", BASS_DRUM, 80)
    for b in (15, 19):
        s.hits("drums", b, 1, "X-------", CYMBAL, 74)
    s.hits("timpani", 15, 8, "X--x--x-", 38, 84)
    # one of them falls: everything stops but a solo violin
    s.hits("drums", 23, 1, "X-------", CYMBAL, 70)
    s.hits("timpani", 23, 1, "X-------", 38, 96)
    s.pads(["violas", "violas", "celli"], 23, "Gm Gm Dm A7 Dm", 46, 58, "basses", 38)
    s.tune("violin", 23, "D5:3 Bb4 | G4:2 A4 Bb4 | A4:2 F4:2 | E4:2 C#4:2 | D4:4", 84)
    s.rolls("timpani", 96, 16, 38, 34, 12)
    return s, 28


def film_evening() -> tuple[Score, int]:
    """The end of the opening film: evening at Filescamp, 21 seconds. The title stands on the major chord of bar 5."""
    s = Score(76)
    s.pads(["celli", "violas", "violas"], 0, "Dm Bb", 44, 57, "basses", 38)
    s.pads(STR, 2, "A7 A7", 58, 58)
    s.tune("horns", 0, "D4:1.5 E4:.5 F4 A4 | D5:2 F5:2", 70)
    s.tune("violins", 2, "E5:1.5 D5:.5 C#5 E5 | G5:2 E5 C#5", 82)
    s.tune("clarinet", 2, "A4:4 | Bb4:2 A4:2", 56, lead=False)
    s.rolls("timpani", 14, 2, 45, 28, 78)
    s.rolls("drums", 14, 2, SNARE, 20, 62)
    s.pads(STR, 4, "D Gm/D D", 80, 62)
    s.pads(BRASS, 4, "D Gm/D D", 70, 54, "tuba", 38)
    s.tune("trumpet", 4, "F#5:4 | G5:2 D5:2 | F#5:4", 92)
    s.tune("violins", 4, "F#5:4 | G5:2 D5:2 | F#5:4", 86, 12, lead=False)
    s.tune("horns", 4, "D4 A4 D5:2 | Bb4:2 G4:2 | A4:4", 84, lead=False)
    s.hits("drums", 4, 1, "X-------", CYMBAL, 70)
    s.hits("timpani", 4, 1, "X-------", 38, 88)
    return s, 7


PIECES = {"theme": (theme, True), "sixty": (sixty, True), "jasta": (jasta, True), "lafayette": (lafayette, True), "fa62": (fa62, True), "sq24": (sq24, True), "n23": (n23, True), "circus": (circus, True), "stalk": (stalk, True), "fight": (fight, True), "blaze": (blaze, True), "down": (down, False), "clear": (clear, False), "home": (home, True), "lost": (lost, False), "honour": (honour, False), "film_dawn": (film_dawn, False), "film_lines": (film_lines, False), "film_evening": (film_evening, False)}

LOUD = {"stalk": -23, "blaze": -20}  # LUFS; all others are at -18


def render(name: str) -> dict:
    make, loop = PIECES[name]
    s, bars = make()
    for w in s.check():
        print(f"  {name}: {w}")
    length = bars * s.beats * 60 / s.bpm
    with tempfile.TemporaryDirectory() as d:
        mid, wav, out = Path(d) / "a.mid", Path(d) / "a.wav", OUT / f"{name}.mp3"
        s.midi(mid)
        subprocess.run(["fluidsynth", "-ni", "-q", "-r", "44100", "-g", "0.45", "-o", "synth.reverb.room-size=0.78", "-o", "synth.reverb.damp=0.35", "-o", "synth.reverb.width=0.9", "-o", "synth.reverb.level=0.75", "-F", str(wav), FONT, str(mid)], check=True)  # fmt: skip
        # one gain for the whole piece, so soft stays soft; then a limiter for the loudest moment
        probe = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(wav), "-af", "loudnorm=I=-18:TP=-1.5:print_format=json", "-f", "null", "-"], capture_output=True, text=True, check=True).stderr  # fmt: skip
        gain = LOUD.get(name, -18) - float(json.loads(probe[probe.rindex("{") :])["input_i"])
        end = length + (4.0 if loop else 5.0)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-af", f"volume={gain:.2f}dB,alimiter=limit=0.89:level=false,apad,atrim=0:{end:.3f},afade=t=out:st={end - 3:.3f}:d=3", "-c:a", "libmp3lame", "-b:a", "160k", "-map_metadata", "-1", str(out)], check=True)  # fmt: skip
    print(f"{name}: {length:.1f} s, {out.stat().st_size / 1e6:.2f} MB, {gain:+.1f} dB")
    return {"file": out.name, "length": round(length, 4), "loop": loop}


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    book = OUT / "tracks.json"
    tracks = json.loads(book.read_text(encoding="utf-8")) if book.exists() else {}
    for piece in sys.argv[1:] or PIECES:
        tracks[piece] = render(piece)
        book.write_text(json.dumps({k: tracks[k] for k in PIECES if k in tracks}, indent=1) + "\n", encoding="utf-8")
