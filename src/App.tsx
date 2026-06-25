import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { renderStore, type Kind } from "./renderStore";

type Style = { pad: number; theme: string };

function changedKeys(a: Record<string, unknown>, b: Record<string, unknown>) {
  const out: string[] = [];
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  keys.forEach((k) => {
    if (a[k] !== b[k]) out.push(k);
  });
  return out;
}

// The heart of it: track real renders and classify WHY one happened.
function useTracker(name: string, watch: Record<string, unknown>, root = false) {
  const n = useRef(0);
  const prev = useRef(watch);
  const ref = useRef<HTMLDivElement | null>(null);
  n.current += 1;

  let reason: string;
  let kind: Kind;
  if (n.current === 1) {
    reason = "mounted";
    kind = "mount";
  } else if (root) {
    reason = "setState here → re-render";
    kind = "state";
  } else {
    const ch = changedKeys(prev.current, watch);
    if (ch.length) {
      reason = "props changed: " + ch.join(", ");
      kind = "props";
    } else {
      reason = "parent re-rendered (no prop change)";
      kind = "parent";
    }
  }
  prev.current = watch;

  // Runs after every commit → records the render + retriggers the flash.
  useEffect(() => {
    renderStore.push(name, reason, kind);
    const el = ref.current;
    if (el) {
      el.classList.remove("flash");
      void el.offsetWidth; // force reflow so the animation restarts
      el.classList.add("flash");
    }
  });

  return { n: n.current, reason, kind, ref };
}

function Node({
  name,
  watch,
  tone,
  root,
  children,
}: {
  name: string;
  watch: Record<string, unknown>;
  tone: string;
  root?: boolean;
  children?: ReactNode;
}) {
  const { n, reason, kind, ref } = useTracker(name, watch, root);
  return (
    <div ref={ref} className={`node ${tone} ${root ? "root" : ""}`}>
      <div className="node-h">
        <span className="nm">{name}</span>
        <span className="rc">×{n}</span>
      </div>
      <div className={`why k-${kind}`}>{reason}</div>
      {children ? <div className="kids">{children}</div> : null}
    </div>
  );
}

/* ---- the demo component tree (these are REAL components) ---- */
function Header_({ user }: { user: string }) {
  return <Node name="Header" watch={{ user }} tone="t-blue" />;
}
function NavItem({ label, style }: { label: string; style: Style }) {
  return <Node name={"Nav · " + label} watch={{ label, style }} tone="t-violet" />;
}
function Sidebar_({ theme, style }: { theme: string; style: Style }) {
  return (
    <Node name="Sidebar" watch={{ theme, style }} tone="t-teal">
      <NavItem label="Reports" style={style} />
      <NavItem label="Settings" style={style} />
    </Node>
  );
}
function Counter({ tick }: { tick: number }) {
  return <Node name="Counter" watch={{ tick }} tone="t-rose" />;
}
function Content_({ style, tick }: { style: Style; tick: number }) {
  return (
    <Node name="Content" watch={{ style, tick }} tone="t-amber">
      <Counter tick={tick} />
    </Node>
  );
}
const MHeader = memo(Header_);
const MSidebar = memo(Sidebar_);
const MContent = memo(Content_);

function Dashboard() {
  const [tick, setTick] = useState(0);
  const [user, setUser] = useState("devanshu");
  const [theme, setTheme] = useState("dark");
  const [memoOn, setMemoOn] = useState(true);
  const [stableStyle, setStableStyle] = useState(true);

  const stable = useMemo(() => ({ pad: 8, theme }), [theme]);
  const style: Style = stableStyle ? stable : { pad: 8, theme }; // new object each render when "unstable"

  const H = memoOn ? MHeader : Header_;
  const S = memoOn ? MSidebar : Sidebar_;
  const C = memoOn ? MContent : Content_;

  return (
    <div className="stage">
      <div className="controls">
        <button className="btn primary" onClick={() => setTick((t) => t + 1)}>
          setState: tick++ <span className="badge">{tick}</span>
        </button>
        <button className="btn" onClick={() => setUser((u) => (u === "devanshu" ? "asha" : "devanshu"))}>
          change <code>user</code> prop
        </button>
        <button className="btn" onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}>
          change <code>theme</code> prop
        </button>
        <label className="tog">
          <input type="checkbox" checked={memoOn} onChange={(e) => setMemoOn(e.target.checked)} /> React.memo children
        </label>
        <label className="tog">
          <input type="checkbox" checked={stableStyle} onChange={(e) => setStableStyle(e.target.checked)} /> stable props (useMemo)
        </label>
        <button className="btn ghost" onClick={() => renderStore.reset()}>
          reset counts
        </button>
      </div>

      <Node name="Dashboard (root)" watch={{}} tone="t-root" root>
        <div className="row">
          <H user={user} />
          <S theme={theme} style={style} />
          <C style={style} tick={tick} />
        </div>
      </Node>
    </div>
  );
}

function SidePanels() {
  const log = useSyncExternalStore(renderStore.subscribe, renderStore.getLog);
  const counts = useSyncExternalStore(renderStore.subscribe, renderStore.getCounts);
  const wasted = useSyncExternalStore(renderStore.subscribe, renderStore.getWasted);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div className="panels">
      <div className="card stat">
        <div>
          <div className="big">{total}</div>
          <div className="lbl">total renders</div>
        </div>
        <div>
          <div className="big amber">{wasted}</div>
          <div className="lbl">wasted (parent re-render)</div>
        </div>
      </div>
      <div className="card">
        <h3>Render counts</h3>
        {Object.keys(counts).length === 0 ? (
          <p className="muted">interact with the tree to see renders…</p>
        ) : (
          <ul className="counts">
            {Object.entries(counts).map(([k, v]) => (
              <li key={k}>
                <span>{k}</span>
                <b>×{v}</b>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="card">
        <h3>Live render log</h3>
        <ul className="log">
          {log.map((e) => (
            <li key={e.id} className={`k-${e.kind}`}>
              <span className="ln">{e.name}</span>
              <span className="lr">{e.reason}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="wrap">
      <header className="top">
        <h1>
          <span className="atom">⚛️</span> React Render Visualizer
        </h1>
        <a className="gh" href="https://github.com/dev48v/react-render-visualizer" target="_blank" rel="noopener">
          ★ Star on GitHub
        </a>
      </header>
      <p className="sub">
        Click <b>setState: tick++</b> and watch which components actually re-render &mdash; and <i>why</i>. Toggle{" "}
        <b>React.memo</b> and <b>stable props</b> to make wasted renders appear and vanish. This is a <b>real</b> React tree;
        every flash is a genuine render.
      </p>
      <div className="legend">
        <span><i className="d k-mount" />mount</span>
        <span><i className="d k-props" />props changed</span>
        <span><i className="d k-parent" />parent re-rendered (wasteful)</span>
        <span><i className="d k-state" />own state</span>
      </div>
      <div className="layout">
        <Dashboard />
        <SidePanels />
      </div>
      <div className="tips">
        <b>Try this:</b> with memo <b>ON</b> + stable props <b>ON</b>, click <code>tick++</code> &rarr; only <b>Content &rarr; Counter</b>{" "}
        re-render (they use <code>tick</code>); Header &amp; Sidebar skip. Now turn <b>stable props OFF</b> and click again &rarr;
        Sidebar &amp; Content re-render too, because they get a brand-new <code>style</code> object each time and <code>memo</code>{" "}
        sees changed props. Turn <b>memo OFF</b> &rarr; everything re-renders on every click.
      </div>
      <footer>
        Real React 19 · every flash is an actual render · <a href="https://dev48v.infy.uk">&larr; dev48v.infy.uk</a>
      </footer>
    </div>
  );
}
