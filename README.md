# How computers learn

An animated, interactive lecture for a 10-year-old about functions, optimization and neural networks.
It uses only +, −, × and ÷.

Open `index.html` in a browser. No build step and no libraries. Fonts come from Google Fonts, and without internet the page falls back to system fonts.

Use **Next / Back** or the **← →** keys. You can jump to a slide with its anchor, e.g. `index.html#hiker`.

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

Files: `index.html` (slides and text), `style.css`, `lecture.js` (all animations, plus the tiny neural network with its own gradient descent).
