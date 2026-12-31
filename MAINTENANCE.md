# Looking after the game

After every wave of the plan, a scheduled task tidies up: code nobody uses, the size of the game, its packages, and how it loads.
This is the list it works from. It runs by itself, apart from the threads that build the game. [AGENTS.md](AGENTS.md) holds for this work too.

## When it is due

A wave in `POL.json` is due when it has `finished` and no `maintenance`. Waves marked `record` never count. This lists them:

```sh
node -e "for (const w of require('./POL.json').plan.waves) if (w.finished && !w.maintenance && !w.record) console.log(w.id, w.title, w.finished)"
```

Nothing listed means nothing to do. If several are due, one round covers them all.

## Not in each other's way

- Start from the newest `main`. Look at the open pull requests first, and leave alone any file they change.
- If an open pull request changes `package.json` or `package-lock.json`, leave the packages for the next run.
- Titles begin with `Maintenance:`. Open the pull request as a draft before a long piece of work, so that others can see it.
- An unfinished `Maintenance:` pull request comes before anything new.

## The round

Each step is a small pull request of its own, checked and merged before the next. Skip a step that has nothing worth doing.
The game must look and play the same afterwards: no kept picture may change.

1. **Measure.** Run `npm ci`, `npm run build` and `npm run check -- load`, which prints the compressed size of the scripts of a first visit
   and fails above its limit. Note the size of `dist/` too. For time, load the built game with the processor slowed four times and see when
   `body` gets the class `ready`. Times differ between machines, so measure the last round's commit on the same one.
   Compare with the last round in `plan.decisions`. What grew, and was it worth it?
2. **Code nobody uses.** `npx --yes knip@6 --no-progress` gives hints, not answers. `knip.json` says where the pages and checks begin; add new ones there. Search for each name before taking it out: checks and
   pages are started by name, which the tool cannot see. An export used only in its own file needs only the word `export` removed.
3. **Packages.** `npm outdated` and `npm audit`. Small updates go together. Each new major version is a pull request of its own,
   after reading what changed. If one does not pass, leave it, and write down why.
4. **Size.** Split off what a page does not need at the start, and shrink pictures and sounds that are larger than they need to be.
   Nothing that is only for the catalogue may be loaded by the game.
5. **Loading.** Open the built game in a browser with an empty cache, and list what is fetched and when. Only what the first view needs may
   come before it; the rest comes when it is about to be needed, in small helpings and without a stutter. Addresses must be relative
   (`base: './'`), because GitHub Pages serves the game from a folder.
6. **Look back.** If a step here was slow, wrong or missing, mend this file.

## What stays

- `legacy/`, `maps/`, `references/` and `archive/`: they wait for their stories, or are records. The hints will name them; pass over them.
- Playwright stays at its exact version. The kept pictures of the art style were made with it.
- TypeScript stays below 6.1 until typescript-eslint takes a newer one: `npm view typescript-eslint peerDependencies`.
- `--bypass-lock` in `check/browser.cjs`: the checks run several servers side by side, which Vite 8 otherwise refuses.
- `public/sw.js`: browsers that have it need it to be there. Its first lines say how to give it up.
- Anything new that a story in progress is about to use. Look in `POL.json` and the last week of commits.

## When it is done

In the last pull request, give each wave it covered
`"maintenance": {"date": "YYYY-MM-DD", "summary": "…", "pull_requests": [1, 2]}`, and add one entry to `plan.decisions` with the sizes
before and after, what was removed, and what was left and why. Work too large for a round becomes a story.
Then see that the site was published.

## Where it stood

| | 30 December 2026, before | after the first round |
|---|---|---|
| Scripts of a first visit | 301 KB | 300 KB, of which 191 KB seldom change |
| Sounds fetched at the first touch | 2.5 MB | 1.5 MB, one at a time; the rest where they are heard |
| Ready, on a cloud machine | 5.8 to 6.3 s | 3.9 to 4.3 s |
| Ready, slowed four times | 18.8 s | 9.0 s |
| Scripts fetched by a second visit | all, once ten minutes had passed | none |

On 31 December 2026 the scripts had grown to 338 KB. The page and its makers now share their files (`sharedMakers` in
`vite.config.ts`), which brought them to 289 KB, and `check/load.cjs` allows 320 KB instead of 340.
