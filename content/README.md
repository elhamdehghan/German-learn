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
| `@d` | dialogue: title, scene; lines `f` or `m` (voice) with name, German, Persian; questions `q\|question\|answer\|wrong;wrong` |
| `@a` | everyday phrases: German, Persian, when to use it |
| `@s` | pronunciation: German title, tip; each line: word, IPA, Persian |
| `@f` | form to fill in: German title, Persian title; `l` field: German, Persian, `text`/`number`/`tel`/`email`; `p` a person introducing themselves: German, Persian; `v` that person's values in field order. The first person is the filled-in sample, the others are practice |
| `@section` | groups the parts of a lesson into one stop: key, kind (`words`, `alltag`, `dialog`, `grammar`, `form`), title, goal, parts |

A lesson with `@section` lines shows those sections and the exam; without them every part is its own stop. Parts are
`w0`… (word groups), `g0`… (grammar topics), `d`, `a`, `s` and `f`, and each one belongs to exactly one section.
Only lesson 1 has sections so far.

Exercises are `x` lines under `@g`: `gap`, `type`, `order`, `pick`, and `hear` for a spoken number
(`x hear|German|digits|wrong;wrong;wrong|why`).

`scripts/build-content.mjs` names the file and line of anything that doesn't fit, such as a missing field, an
option equal to the answer, or an Arabic ي or ك.

## Voices

`scripts/build-audio.py VOICES_DIR SHARD SHARDS` reads `audio.json` with [Piper](https://github.com/OHF-Voice/piper1-gpl)
and writes `public/audio/<id>.mp3`. An id is the hash of voice and text, so only new or changed sentences are
generated. Voices: Thorsten (`de_DE-thorsten-high`) and Kerstin (`de_DE-kerstin-low`), both CC0.
Numbers said on their own always use Thorsten; Kerstin is hard to understand without a sentence around them.
