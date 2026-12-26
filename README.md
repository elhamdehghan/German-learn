# Einstieg

آموزش آلمانی از صفر تا A2 برای فارسی‌زبان‌ها. A Persian web app for learning German, drawn as a metro map: 18
lessons on two lines (U1 = A1, U2 = A2), each with vocabulary, grammar, a dialogue, everyday phrases,
pronunciation and a test.

- **Next.js 16** (App Router, everything prerendered), React 19, Tailwind 4, the Dig design system.
- **Local first**: progress lives in the browser and works without an account. With one, it is merged with a copy in Supabase.
- **Installable** and usable offline for lessons that were opened before (`public/sw.js`).

## Run it

```bash
npm install
npm run dev
```

Accounts need two variables in `.env.local`; without them the app hides the account card:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

`npm test`, `npm run typecheck` and `npm run lint` check the code; `npm run content` rebuilds the lessons
(see [content/README.md](content/README.md)).

## Where things are

| Path | What |
| --- | --- |
| `content/` | the lessons as text; `content/vocab/` holds the word lists of the «لغت» tab |
| `src/lib/learn/course.ts` | order of the stops |
| `src/lib/learn/session.ts` | turns a lesson into questions |
| `src/lib/learn/answers.ts` | what counts as right |
| `src/lib/learn/progress.ts` | skipping exams, spaced repetition, streak, merging devices |
| `src/components/learn/session/` | the lesson player |
| `supabase/` | table, access rules and the `account` function |
