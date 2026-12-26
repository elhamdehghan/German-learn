# Course content

One text file per lesson, `01.txt` to `18.txt`. `npm run content` checks them and writes the JSON the app
loads (`src/content/generated`) plus `audio.json`, the list of every clip that has to exist.

Topics, word fields and grammar order follow *DaF kompakt* (A1: lessons 1 to 8, A2: lessons 9 to 18). Example
sentences, dialogues, explanations and exercises are written for this app; nothing is copied from the book, and
scans or the PDF must never be committed.

## Format

Fields are separated by `|`. In Persian text `{…}` stresses German and `**…**` stresses Persian.

| Line | Fields |
| --- | --- |
| `@lesson 3` | `level`, German title, Persian title, goal |
| `@w` title | starts a word group (four per lesson); each line: German, forms, Persian, example, translation |
| `@g` | starts a grammar topic: German title, Persian title, then blocks and exercises |
| `@d` | dialogue: title, scene; lines `f` or `m` (the speaker) with name, German, Persian; questions `q\|question\|answer\|wrong;wrong` |
| `@a` | everyday phrases: German, Persian, when to use it |
| `@s` | pronunciation: German title, tip; each line: word, IPA, Persian |

`scripts/build-content.mjs` names the file and line of anything that doesn't fit, such as a missing field, an
option equal to the answer, or an Arabic ي or ك.

## Voice

The whole app speaks with one German male voice: speaker "M1" of
[Supertonic 3](https://huggingface.co/Supertone/supertonic-3), run through
[sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx). `scripts/build-audio.py MODELS_DIR SHARD SHARDS` reads
`audio.json` and writes `public/audio/<id>.mp3`. It transcribes every take with Whisper and retakes the lines
that aren't heard as written. An id is the hash of voice name and text, so only new or changed sentences are
generated.
