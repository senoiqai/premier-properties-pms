"use client";

import { useSyncExternalStore } from "react";

let activeRequests = 0;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function startGlobalLoading(): void {
  if (typeof window === "undefined") return;
  activeRequests += 1;
  notify();
}

export function stopGlobalLoading(): void {
  if (typeof window === "undefined") return;
  activeRequests = Math.max(0, activeRequests - 1);
  notify();
}

export function getGlobalLoadingSnapshot(): boolean {
  return activeRequests > 0;
}

export function getGlobalLoadingCount(): number {
  return activeRequests;
}

export function subscribeGlobalLoader(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Wraps any async/await operation with the global loading flag.
 * Ensures the loader turns on before the call and turns off in `finally`.
 */
export async function withGlobalLoader<T>(fn: () => Promise<T>): Promise<T> {
  startGlobalLoading();
  try {
    return await fn();
  } finally {
    stopGlobalLoading();
  }
}

/**
 * React hook to read the global loading flag (`isLoading`) from any component.
 */
export function useGlobalLoader(): { isLoading: boolean; activeCount: number } {
  const isLoading = useSyncExternalStore(
    subscribeGlobalLoader,
    getGlobalLoadingSnapshot,
    () => false
  );
  const activeCount = useSyncExternalStore(
    subscribeGlobalLoader,
    getGlobalLoadingCount,
    () => 0
  );
  return { isLoading, activeCount };
}
