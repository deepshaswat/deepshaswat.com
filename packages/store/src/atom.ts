import { useCallback, useSyncExternalStore } from "react";

// Shared values for client components. It replaces Recoil, which is no longer
// maintained and crashes on React 19, and keeps the names of its hooks.
// ponytail: plain values only, take Jotai when derived or async state is needed.
export interface Atom<T> {
  readonly initial: T;
  value: T;
  readonly listeners: Set<() => void>;
}

type Update<T> = T | ((previous: T) => T);
type Setter<T> = (update: Update<T>) => void;

export function atom<T>(options: { key: string; default: T }): Atom<T> {
  return {
    initial: options.default,
    value: options.default,
    listeners: new Set(),
  };
}

function write<T>(target: Atom<T>, update: Update<T>): void {
  const next =
    typeof update === "function"
      ? (update as (previous: T) => T)(target.value)
      : update;
  if (Object.is(next, target.value)) return;
  target.value = next;
  target.listeners.forEach((listener) => {
    listener();
  });
}

export function useRecoilValue<T>(source: Atom<T>): T {
  return useSyncExternalStore(
    useCallback(
      (listener) => {
        source.listeners.add(listener);
        return () => {
          source.listeners.delete(listener);
        };
      },
      [source],
    ),
    () => source.value,
    // The server is shared by all visitors, so it only ever shows the default.
    () => source.initial,
  );
}

export function useRecoilState<T>(source: Atom<T>): [T, Setter<T>] {
  const value = useRecoilValue(source);
  const set = useCallback<Setter<T>>(
    (update) => {
      write(source, update);
    },
    [source],
  );
  return [value, set];
}

export function useResetRecoilState<T>(source: Atom<T>): () => void {
  return useCallback(() => {
    write(source, source.initial);
  }, [source]);
}
