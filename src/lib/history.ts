/**
 * Immutable undo/redo history. The editor stores whole plan snapshots; plans are
 * small and structurally shared, so this stays cheap even with hundreds of steps.
 */
export type History<T> = {
  past: T[];
  present: T;
  future: T[];
  limit: number;
};

export function createHistory<T>(present: T, limit = 100): History<T> {
  return { past: [], present, future: [], limit };
}

export function push<T>(history: History<T>, next: T): History<T> {
  if (next === history.present) return history;
  return commit(history, history.present, next);
}

/**
 * Records `next` as one step whose undo target is `base`. Used for drags: the
 * present is updated live with `replace`, then the whole gesture is committed
 * from the snapshot taken when it started.
 */
export function commit<T>(history: History<T>, base: T, next: T): History<T> {
  if (next === base) return { ...history, present: next };
  const past = [...history.past, base];
  return {
    ...history,
    past: past.length > history.limit ? past.slice(past.length - history.limit) : past,
    present: next,
    future: [],
  };
}

export function replace<T>(history: History<T>, present: T): History<T> {
  return { ...history, present };
}

export function undo<T>(history: History<T>): History<T> {
  const previous = history.past.at(-1);
  if (previous === undefined) return history;
  return {
    ...history,
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redo<T>(history: History<T>): History<T> {
  const [next, ...rest] = history.future;
  if (next === undefined) return history;
  return { ...history, past: [...history.past, history.present], present: next, future: rest };
}

export const canUndo = (history: History<unknown>) => history.past.length > 0;
export const canRedo = (history: History<unknown>) => history.future.length > 0;
