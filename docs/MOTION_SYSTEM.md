# Motion system

One set of durations, curves and parts for the whole website. No library: CSS, and about 170 lines in `components/motion.ts`.
Why things are the way they are: `docs/MOTION_AUDIT.md`.

## Tokens (`app/globals.css`)

| Token | Value | For |
|---|---|---|
| `--motion-fast` | 100 ms | a press, a small list that closes |
| `--motion-normal` | 180 ms | colours, the sliding mark, page and tab content, everything that leaves |
| `--motion-dropdown` | 220 ms | lists that open, filters, folded sections |
| `--motion-modal` | 250 ms | dialogs, side panels and phone sheets that open |
| `--motion-sidebar` | 280 ms | the side menu, the watchlist drawer, the result bars of the days |
| `--ease-out` | `cubic-bezier(.2,.7,.2,1)` | what comes in |
| `--ease-in` | `cubic-bezier(.5,0,.9,.5)` | what goes away |
| `--ease-in-out` | `cubic-bezier(.4,0,.2,1)` | what moves from place to place |

The sign-in and Admin pages are made by the server without these files. They repeat 180 ms and 100 ms in `lib/server/html.ts` and `lib/server/authPages.ts`.

## Parts

| Part | Use it for | How |
|---|---|---|
| `Modal` (`ui.tsx`) | every dialog | nothing to do: it opens, leaves, and can be pulled down on a phone |
| `Pop` (`ui.tsx`) | something that floats over the page | `<Pop className="…">` instead of `<div>`; it must have `position: absolute` or `fixed`; add its entrance in `motion.css` |
| `Spinner` (`ui.tsx`) | a button whose work is running | with `disabled` and `aria-busy`, and words such as "Saving…" |
| `Segments` (`Parts.tsx`) | one choice out of a few | nothing to do: the mark slides and the width stays |
| `useSlide(selector, value)` | the mark in another row of choices | give the returned ref to the row; the chosen item needs a `:before`, see `motion.css` |
| `useTurn(key)` | a page of a calendar | the new one comes in from the side it lies on |
| `useFoldSlide(fold)` | the side menu only | |

**How something leaves.** React removes an element at once. `leaveDialog` and `useLeave` put a copy in its place that cannot be
pressed, focused or read out, let it fade, and remove it. So no action waits for a movement. The copy has no ids, no field names, no
password and no iframe or video.

## Rules

1. Move only `opacity`, `translate`, `scale` and `transform`. The exceptions are small and named in `motion.css`: the width of the side
   menu, and the height of filters and folded sections.
2. Hover rules go inside `@media (hover: hover)`. A press (`:active`) must show something without hover.
3. Only things that can be pressed react to the pointer. Statistics cards do not.
4. Never delay an action, a value or a price for a movement. Never animate candles, ticks, or numbers that count up.
5. Waiting shows what is really known: the step the server reported, never a percentage. Earlier data stays while new data loads.
6. Skeletons start after 150 ms, the chart's loading box after 250 ms.
7. Nothing runs without end except a spinner or a skeleton while something is loading.
8. With "reduce motion" on the device, nothing moves: the rule at the end of `globals.css` for CSS, `calm()` in `motion.ts` for the rest.
