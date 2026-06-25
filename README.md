# ⚛️ React Render Visualizer

> **Watch a real React tree re-render, live — and see *why*.** Click a button, see which components actually re-rendered, whether it was a prop change, a parent re-render, or their own state — then flip `React.memo` and stable props on/off and watch wasted renders appear and vanish. Every flash is a genuine render, not a simulation.

<p align="center">
  <a href="https://react-render-visualizer.vercel.app/"><b>▶ Live demo</b></a> &nbsp;·&nbsp;
  <a href="#what-it-teaches">What it teaches</a> &nbsp;·&nbsp;
  <a href="#run-it-locally">Run locally</a>
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-818cf8" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-6-646cff" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6" />
</p>

---

## Why

"Why did this component re-render?" is one of the most common React questions — and the answer is usually invisible. This makes it visible. The tree on screen is a **real** React component tree, instrumented so each node flashes on every render, counts its renders, and labels the reason. The side panel tallies a running **wasted-renders** counter (renders caused only by a parent re-rendering, with no prop change).

## What it teaches

The three things that decide whether a component re-renders, shown live:

1. **A parent re-render re-renders all children** — by default. Click `tick++` with `React.memo` **off** and the whole tree flashes, even components whose props never changed. The wasted counter climbs.
2. **`React.memo` skips a re-render when props are unchanged.** Turn memo **on** and click `tick++` → only `Content → Counter` re-render (they actually use `tick`); `Header` and `Sidebar` skip. Wasted renders drop to **0**.
3. **A new object/array/function prop defeats `memo`.** Turn **stable props off** (so the parent passes a brand-new `style` object every render) and click again → `Sidebar` and `Content` re-render *despite* memo, because `memo`'s shallow compare sees a changed reference. This is the `useMemo`/`useCallback` lesson, made concrete.

Try the matrix:

| memo | stable props | click `tick++` re-renders… |
|------|--------------|----------------------------|
| off  | —            | **everything** (parent re-render) |
| on   | on           | only `Content → Counter` (uses `tick`) |
| on   | off          | `Sidebar` + `Content` too (new `style` ref) |

## How it works

A tiny `useTracker(name, watchedProps)` hook records each render, diffs the watched props against the previous render to classify the reason (`mount` / `props changed` / `parent re-rendered` / `own state`), and retriggers a CSS flash. Render events go to a small external store read with `useSyncExternalStore`, so updating the panels never re-renders the tree being measured. No dependencies beyond React.

## Run it locally

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-checked production build
```

## Built with

React 19 + TypeScript + Vite. No UI framework, no state library — the point is the bare mechanics.

## Contributing

Ideas: a Context re-render demo, `useMemo` for expensive children, a "concurrent / transition" mode, or an inspector that shows the actual changed prop values. PRs welcome.

**If this finally made React re-renders click, a ⭐ helps others find it.**

## License

MIT © [dev48v](https://github.com/dev48v)
