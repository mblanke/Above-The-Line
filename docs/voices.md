# Voices

Your orders, your wingmen's calls and the mechanic are spoken. The words stay on the screen as before, and Settings has a switch (Voices: on or off).

## What is true and what is not
- **Made up.** Nobody could be heard in the air: there was no radio, and the engine drowned a shout. Men signalled with hands, wings and lights (`docs/signals.md`). The voices stand for what those signals said, so that you need not read in the middle of a fight.
- Every line is written for the game. No line is a quotation, and no voice is meant to be a real airman.
- The Escadrille Lafayette's mechanics were French soldiers; here they speak English like the captions.

## Where the voices come from
| Side | Model | Licence |
|---|---|---|
| British, American | [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) | Apache 2.0. Its page says it was trained only on permissive or non-copyrighted sound and on computer-made speech |
| German | [Piper, thorsten_emotional medium](https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten_emotional/medium) | CC0. Thorsten Müller recorded his own voice and [gave it to everybody](https://github.com/thorstenMueller/Thorsten-Voice). Don't use the "high" version: it is built on a voice for research only |

## How it works
- `game/voicelines.js`: every call, who says it, how pressing it is and how often it may be said. `aloud()` turns the words on the screen into the line that is spoken, without names, numbers or ranks, so each is recorded once.
- `game/voice.js`: plays them, one at a time. Danger cuts in on small talk. A line without a recording is silent. Engines and guns go down to 55 % while somebody calls.
- `game/voices/`: the recordings, and `list.json`, which says which file is which line.

## Recording them again
A changed or new line needs a new recording; `test/voice.test.mjs` fails if a call has none.

1. Put in one folder `model.onnx` (`onnx/model.onnx` of onnx-community/Kokoro-82M-v1.0-ONNX), a folder `voices` with the `.bin` voices named in `CAST` in `make.py`, and for German the thorsten_emotional medium `.onnx` and `.onnx.json`.
2. `pip install kokoro-onnx piper-tts numpy scipy`
3. `python Tools/voices/make.py <models folder> Prototype/game/voices en us`

Untested: nobody has judged them by ear in a flight. A speech recogniser read back 280 of the 290 English lines word for word, which shows that the words are clear, not that they sound natural. The other ten were single misheard words in short shouts, such as "Right!".
