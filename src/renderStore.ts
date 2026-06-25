// A tiny external store so render events from the demo tree update the side
// panels WITHOUT re-rendering the demo tree (which would pollute the counts).
// Read it with useSyncExternalStore.

export type RenderEvent = { id: number; name: string; reason: string; kind: Kind };
export type Kind = "mount" | "props" | "parent" | "state";

let seq = 0;
let log: RenderEvent[] = [];
let counts: Record<string, number> = {};
let wasted = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export const renderStore = {
  push(name: string, reason: string, kind: Kind) {
    seq += 1;
    counts = { ...counts, [name]: (counts[name] || 0) + 1 };
    if (kind === "parent") wasted += 1;
    log = [{ id: seq, name, reason, kind }, ...log].slice(0, 60);
    emit();
  },
  reset() {
    log = [];
    counts = {};
    wasted = 0;
    emit();
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  getLog: () => log,
  getCounts: () => counts,
  getWasted: () => wasted,
};
