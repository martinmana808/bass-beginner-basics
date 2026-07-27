# Bass Basics 🎸

A small, dark-themed site for learning the bass from zero — built for Ellie, for her first bass.

No build step, no dependencies, no framework. Three files. Open `index.html` and it works.

## What's in it

- **How to read a tab** — why the G string sits on top, what the dashes mean, and the symbols
  (`h`, `p`, `/`, `x`, `~`, `b`) she'll actually run into.
- **The strings** — E A D G, click any one to hear it.
- **The fretboard** — every note from the open string to the 12th fret, on all four strings.
  Clickable (each one plays), with toggles for naturals-only and sharps vs. flats, position
  markers, and click-to-highlight for spotting patterns.
- **Finger numbers** — left hand 1–4 and the one-finger-per-fret rule; right hand `i` / `m` / `p`.
- **Metronome** — 40–240 BPM, tap tempo, 2/3/4/6 beats per bar, subdivisions, accent toggle,
  volume, and a visual beat display. Scheduled through the Web Audio clock rather than
  `setInterval`, so it doesn't drift. Tempo and meter persist in `localStorage`.
- **Six chromatic exercises** — climb, descent, spider (1‑3‑2‑4), string crossing,
  one-finger-across-four-strings, and shifting up the neck. Each renders a real tab with a
  fretting-finger row and a plucking (`i`/`m`) row, plus a suggested starting tempo.

The metronome collapses into a **sticky mini bar** once you scroll past it, so the tempo controls
and beat dots stay on screen while you're reading an exercise. Each exercise's **play it** button
starts the metronome at its suggested tempo without moving the page.

Keyboard: `Space` start/stop · `T` tap tempo · `↑` `↓` nudge BPM.

## Running it

```
open index.html
```

That's it. Or serve the folder with anything static:

```
python3 -m http.server
```

## Files

| File | |
|---|---|
| `index.html` | Page structure and copy |
| `styles.css` | Dark theme, layout, all components |
| `app.js` | Audio engine, fretboard, metronome, tab renderer |
