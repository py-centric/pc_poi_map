import { useEffect, useState, type RefObject } from 'react';

export interface ContainerSize {
  width: number;
  height: number;
}

/**
 * Tracks an element's pixel size with ResizeObserver, falling back to a
 * deterministic 800x600 viewport when the host provides no layout (SSR/jsdom).
 */
export function useContainerSize(ref: RefObject<HTMLDivElement | null>): ContainerSize {
  const [size, setSize] = useState<ContainerSize>({ width: 800, height: 600 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      setSize({ width: el.clientWidth || 800, height: el.clientHeight || 600 });
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}
