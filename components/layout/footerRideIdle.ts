/**
 * Run work in an idle period (falls back to a short timeout where
 * requestIdleCallback is unavailable, e.g. some Safari versions).
 */
export function whenIdle(cb: () => void, timeout = 1000): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(cb, { timeout });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(cb, 50);
  return () => window.clearTimeout(id);
}
