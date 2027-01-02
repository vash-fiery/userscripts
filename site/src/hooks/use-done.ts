import * as React from 'react';

const KEY = 'setup-done';
const listeners = new Set<() => void>();
// For when Safari blocks storage: the ticks then last until the page closes.
let unsaved = '';

const read = () => {
  try {
    return localStorage.getItem(KEY) ?? unsaved;
  } catch {
    return unsaved;
  }
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * The setup steps that are ticked. They are kept, since the steps lead out of
 * Safari and it may load the page again on the way back.
 */
export function useDone() {
  const done = React.useSyncExternalStore(subscribe, read, () => '')
    .split(' ')
    .filter(Boolean);
  const setDone = (step: string, ticked: boolean) => {
    const next = done.filter((s) => s !== step);
    if (ticked) next.push(step);
    unsaved = next.join(' ');
    try {
      localStorage.setItem(KEY, unsaved);
    } catch {
      // Kept in `unsaved`.
    }
    listeners.forEach((listener) => listener());
  };
  return [done, setDone] as const;
}
