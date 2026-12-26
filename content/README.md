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
| `@w` title | starts a word group (four per lesson, more only with `@section`); each line: German, forms, Persian, example, translation |
| `@g` | starts a grammar topic: German title, Persian title, then blocks and exercises |
| `@d` | dialogue: title, scene; lines `f` or `m` (the speaker) with name, German, Persian; questions `q\|question\|answer\|wrong;wrong` |
| `@a` | everyday phrases: German, Persian, when to use it |
| `@s` | pronunciation: German title, tip; each line: word, IPA, Persian |
| `@f` | form to fill in: German title, Persian title; `l` field: German, Persian, `text`/`number`/`tel`/`email`; `p` a person introducing themselves: German, Persian; `v` that person's values in field order. The first person is the filled-in sample, the others are practice |
| `@section` | groups the parts of a lesson into one stop: key, kind (`words`, `alltag`, `dialog`, `grammar`, `form`), title, goal, parts |

A lesson with `@section` lines shows those sections and the exam; without them every part is its own stop. Parts are
`w0`… (word groups), `g0`… (grammar topics), `d`, `a`, `s` and `f`, and each one belongs to exactly one section.
Every lesson has four (lesson 1 a fifth for the numbers): everyday phrases, the conversation, all of its grammar, and a form from real life. In grammar
tables the German comes first and a Persian label or translation goes in the last column.

Exercises are `x` lines under `@g`: `gap`, `type`, `order`, `pick`, and `hear` for a spoken number
(`x hear|German|digits|wrong;wrong;wrong|why`).

`scripts/build-content.mjs` names the file and line of anything that doesn't fit, such as a missing field, an
option equal to the answer, or an Arabic ي or ك.

## Vocabulary lists

`vocab/01.txt` to `vocab/08.txt` hold the words of the «لغت» tab (A1). `@w` title starts a group. A line is one of:

| Line | When |
| --- | --- |
| `der Apfel` | the word is already taught in a course lesson; everything else is taken from there |
| `German\|forms\|Persian` | a new word; `forms` is the full plural (`die Äpfel`), `(nur Singular)` or `(nur Plural)`, or the verb forms |
| `German\|forms\|Persian\|example\|translation` | a new word with an example sentence |

Which rule explains an article (`-ung`, `-chen`, compounds, …) is worked out in `src/lib/learn/nouns.ts`, not written here.

## Voice

The whole app speaks with one German male voice: speaker "M1" of
[Supertonic 3](https://huggingface.co/Supertone/supertonic-3), run through
[sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx). `scripts/build-audio.py MODELS_DIR SHARD SHARDS` reads
`audio.json` and writes `public/audio/<id>.mp3`. It transcribes every take with Whisper and retakes the lines
that aren't heard as written. An id is the hash of voice name and text, so only new or changed sentences are
generated.
