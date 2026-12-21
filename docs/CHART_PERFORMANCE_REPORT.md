# Chart upgrade (Task O): speed report

Measured 2026-12-21 with `node tests/chart-engine/bench.mjs` (new engine, this folder) and `node tests/chart-engine/bench.mjs <folder>` (old
engine: `lib/` of commit `1b543f3`, taken out with `git archive`). Same page, same invented candles, same drawings, one run each, one after the other.

**Limits of these numbers.** INVENTED PRICES. Headless Chrome on the owner's PC, which was also running the pilot site (3010) and the market
server (3020). Headless Chrome draws at most 100 frames a second here (10 ms a frame), so "100 fps" means "never late", not a limit of the
chart. One run per case: small differences are noise. Not measured on a phone. "60 fps on a phone" is NOT claimed.

Each case: 120 pointer moves over the chart (move), dragging the chart (pan), dragging one drawing (drag), 120 price changes of the running
candle (ticks). **busy** = script and painting time of the page per frame (lower is better). **p95 / worst** = frame time in ms. No long tasks
(over 50 ms of script) were seen in any case, old or new.

## Results

| Bars, drawings | Move: old → new | Pan: old → new | Drag a drawing: old → new | Ticks: old → new |
|---|---|---|---|---|
| 1,000, 50 | 100 → 100 fps; busy 2.35 → 1.69 | 100 → 100; 3.64 → 2.73 | 100 → 100; 2.74 → 1.34 | 100 → 100; 3.27 → 1.82 |
| 5,000, 0 | 98 → 100; 1.19 → 0.98 (worst 29.9 → 10.4) | 100 → 100; 2.77 → 1.58 | – | 100 → 100; 4.60 → 3.68 |
| 5,000, 50 | 100 → 100; 2.19 → 1.38 | 100 → 100; 3.84 → 2.22 | 100 → 100; 2.84 → 1.30 | 100 → 100; 5.10 → 3.26 |
| 5,000, 100 | 100 → 100; 2.97 → 1.65 | 100 → 99; 3.87 → 3.20 | 100 → 100; 3.60 → 1.80 | 100 → 98; 5.77 → 3.83 |
| 5,000, 250 | **73 → 100**; 5.02 → 1.60 | 49 → 51; 5.97 → 5.02 | **64 → 94**; 5.49 → 1.73 | **66 → 94**; 7.29 → 3.47 |
| 10,000, 50 | 100 → 100; 2.22 → 1.49 | 100 → 100; 3.06 → 2.46 | 100 → 100; 2.67 → 1.26 | 100 → 100; 7.59 → 5.36 |
| 10,000, 250 | **67 → 100**; 5.10 → 1.46 | 43 → 45; 5.78 → 5.14 | **50 → 96**; 5.37 → 1.86 | **51 → 91**; 9.22 → 5.53 |

Memory (JavaScript heap after the case, after a garbage collection): old 4.1 / 8.1 / 12.8 / 8.2 / 8.5 / 8.7 / 13.3 MB, new 4.5 / 8.4 / 13.2 /
8.5 / 8.9 / 9.3 / 13.9 MB, in the order of the table rows' measurement (1,000/50, 5,000/50, 10,000/50, 5,000/0, 5,000/100, 5,000/250, 10,000/250).
The new engine keeps 0.3–0.6 MB more (the 45 tools and their cache). No page errors in either run.

## What it means
- Moving the pointer, dragging a drawing and new prices cost less with the new engine in every case, and with 250 drawings they stay at the
  full frame rate where the old engine fell to 50–73 fps. Reason: still drawings are painted with the candles, so a pointer move repaints only
  the crosshair and the drawing being changed.
- **Panning with 250 drawings is not better (about 45–51 fps, old and new).** When the view moves, every drawing has to be painted again.
  Up to 100 drawings panning stays at the full frame rate. This is the next thing to make faster.
- **Ticks with 250 drawings: single slow frames** (worst 80 ms at 5,000 bars, 120 ms at 10,000), although the frame rate is 91–94 fps and
  there was no long task. The old engine's worst frame was 30 ms. Cause NOT PROVEN (a garbage collection, or a repaint of all drawings when the price
  scale changes, are the likely ones). To look into: measure several runs and record what the slow frame does.

## How to run it again
`node tests/chart-engine/bench.mjs` (new) and, for the old engine, `git archive 1b543f3 lib | tar -x -C <empty folder>` then
`node tests/chart-engine/bench.mjs <that folder>`. It runs its own small page on a free port; it does not touch `.next`, 3010 or 3020.
