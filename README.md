# How computers learn

An animated, interactive lecture for a 10-year-old about functions, optimization and neural networks.
It uses only +, −, × and ÷.

Open `index.html` in a browser. No build step and no libraries. Fonts come from Google Fonts, and without internet the page falls back to system fonts.

Use **Next / Back** or the **← →** keys.

**Languages:** English, Bosanski/Hrvatski/Srpski, Deutsch, Español, Français, Italiano, Shqip and Türkçe. Pick one on the first slide or from the menu at the top right. The choice is remembered in the browser. You can jump to a slide with its anchor, e.g. `index.html#hiker`.

| # | Slide | What happens |
|---|-------|--------------|
| 1 | `#start` | A ball hops down into a valley (the hero of the lecture) |
| 2 | `#machine` | A function is a number machine: feed it numbers |
| 3 | `#guess` | Guess the secret rule from in/out examples (= what “learning” means) |
| 4 | `#picture` | Dots become a picture: a line, then a valley |
| 5 | `#kick` | Kick a ball at a goal; the misses form a V (optimization) |
| 6 | `#hiker` | Foggy valley: feel with both feet, step downhill (gradient descent) |
| 7 | `#steps` | Tiny / good / giant steps, and getting stuck in a small valley |
| 8 | `#neuron` | Scouts' raft: a neuron adds up what logs and bottles carry. Does it float with a 40 kg scout? |
| 9 | `#learn` | The neuron learns how much one log carries from stone tests by walking down the wrongness valley |
| 10 | `#network` | Many neurons form a network; every line is a knob |
| 11 | `#demo` | A real 2-8-8-1 neural network trains live in the browser |
| 12 | `#recap` | What we learned, and questions to talk about |

Every slide has a folded **“Notes for the grown-up”** section with talking points.

Files: `index.html` (slides and the English text), `style.css`, `lecture.js` (all animations, plus the tiny neural network with its own gradient descent), `i18n/` (one file per language).

## Translations

Every text in `index.html` has a key (`data-i18n="…"`); texts drawn by the JavaScript live in `i18n/en.js`. Each other language has `i18n/<code>.js` with all keys. After changing any text, run

```sh
node dev/check-i18n.mjs
```

It reports missing keys, and placeholders (`{n}`) or HTML tags (`<b>`) that differ from English. `node dev/check-i18n.mjs --english` prints all English texts, which is handy for translating.

## Releasing

Push a tag starting with `v`, e.g.:

```sh
git tag v1.0.0
git push origin v1.0.0
```

The [release workflow](.github/workflows/release.yml) checks the JavaScript, attaches a zip of the lecture to the GitHub Release of that tag, and deploys the lecture to GitHub Pages. You can also deploy to Pages without a release by running the workflow by hand (Actions → Release → Run workflow).

GitHub Pages must be set to deploy from GitHub Actions (Settings → Pages → Source: GitHub Actions).
