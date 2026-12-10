/** One shared IntersectionObserver per option set; each element fires its callback once. */
const observers = new Map<string, IntersectionObserver>();
const callbacks = new WeakMap<Element, () => void>();

export function onceInView(
  el: Element,
  callback: () => void,
  options: { threshold: number; rootMargin?: string },
): () => void {
  if (!('IntersectionObserver' in window)) {
    callback();
    return () => undefined;
  }

  const key = `${options.threshold}|${options.rootMargin ?? ''}`;
  let io = observers.get(key);
  if (!io) {
    io = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          const cb = callbacks.get(entry.target);
          callbacks.delete(entry.target);
          cb?.();
        }
      },
      { threshold: options.threshold, rootMargin: options.rootMargin },
    );
    observers.set(key, io);
  }

  callbacks.set(el, callback);
  io.observe(el);
  const observer = io;
  return () => {
    observer.unobserve(el);
    callbacks.delete(el);
  };
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
