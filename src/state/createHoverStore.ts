import { useSyncExternalStore } from 'react';

export interface HoverStore<T extends Record<string, unknown>> {
  getSnapshot: () => T;
  subscribe: (listener: () => void) => () => void;
  set: (next: T) => void;
  patch: (partial: Partial<T>) => void;
  clear: () => void;
  useHoverStore: () => T;
}

/**
 * Creates an external zero-rerender hover store backed by React 19's useSyncExternalStore.
 * Mutating hover state notifies only components subscribed via useHoverStore(), keeping
 * the Three.js <Canvas> and root App tree at 0 re-renders on mouseover.
 */
export function createHoverStore<T extends Record<string, unknown>>(initial: T): HoverStore<T> {
  const empty: T = { ...initial };
  let snapshot: T = { ...initial };
  const listeners = new Set<() => void>();

  const emit = () => {
    for (const listener of listeners) listener();
  };

  const getSnapshot = () => snapshot;

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const set = (next: T) => {
    const keys = Object.keys(next) as Array<keyof T>;
    const unchanged = keys.every((k) => Object.is(snapshot[k], next[k]));
    if (unchanged) return;
    snapshot = { ...next };
    emit();
  };

  const patch = (partial: Partial<T>) => {
    let changed = false;
    for (const k of Object.keys(partial) as Array<keyof T>) {
      if (!Object.is(snapshot[k], partial[k])) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
    snapshot = { ...snapshot, ...partial };
    emit();
  };

  const clear = () => set(empty);

  const useHoverStore = () => useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return { getSnapshot, subscribe, set, patch, clear, useHoverStore };
}
