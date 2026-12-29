# Voices

Your orders, your wingmen's calls and the mechanic are spoken. The words stay on the screen as before, and Settings has a switch (Voices: on or off).

## What is true and what is not
- **Made up.** Nobody could be heard in the air: there was no radio, and the engine drowned a shout. Men signalled with hands, wings and lights (`docs/signals.md`). The voices stand for what those signals said, so that you need not read in the middle of a fight.
- Every line is written for the game. No line is a quotation, and no voice is meant to be a real airman.
- The Escadrille Lafayette's mechanics were French soldiers; here they speak English like the captions.

## Where the voices come from
| Side | Model | Licence |
|---|---|---|
| All | [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) | Apache 2.0. Its page says it was trained only on permissive or non-copyrighted sound and on computer-made speech |

The same model speaks for every side. The Germans speak English with a German accent, so that the player understands them (Marc-Andre's choice, 2026-12-29). The accent is made by changing the sounds, not the voices: v for w, z in the word "the", a rolled r (`accent()` in `make.py`). "Sir" is spoken as "Herr Leutnant". With every th changed, whole sentences could not be followed.

French squadrons (`french: true` in the campaign, except the Americans of the Escadrille Lafayette) speak English with a French accent, made the same way (`french()`): z in the word "the", ee for the short i, a flat e. "Sir" becomes "mon ami". Claude picked it; Marc-Andre has not chosen it.

## How it works
- `game/voicelines.js`: every call, who says it, how pressing it is and how often it may be said. `aloud()` turns the words on the screen into the line that is spoken, without names, numbers or ranks, so each is recorded once.
- `game/voice.js`: plays them, one at a time. Danger cuts in on small talk. In the menu, films, replays and lessons nobody speaks, and with a friend online no wingman does. The warning of an enemy behind you comes from `duel.js`; if no man of yours is near enough to give it, two cracks sound instead. A line without a recording is silent. Engines and guns go down to 55 % while somebody calls.
- `Tools/voices/recorded/`: the recordings, one file a line, and `list.json`, which says which file is which line.
- `game/voices/`: the same recordings as one file for each language, and where each line lies in it. Made by `node Tools/voices/pack.mjs`; the game fetches only the language it needs.

## Recording them again
A changed or new line needs a new recording; `test/voice.test.mjs` fails if a call has none.

1. Put in one folder `model.onnx` (`onnx/model.onnx` of onnx-community/Kokoro-82M-v1.0-ONNX), a folder `voices` with the `.bin` voices named in `CAST` in `make.py`.
2. `pip install kokoro-onnx numpy scipy`
3. `python Tools/voices/make.py <models folder> Tools/voices/recorded`, then `node Tools/voices/pack.mjs` (add `en`, `us`, `de` or `fr` for one side only)

Measured (rendered by the real mixing, full throttle, guns firing): between 1 and 4 kHz a call lies 2 to 8 dB above the engines and guns, 5.7 dB on average, and nothing clips.

Untested: nobody has judged them by ear in a flight. A speech recogniser read back 280 of the 290 British and American lines word for word, which shows that the words are clear, not that they sound natural.
