import { useState, useMemo, useEffect, useRef } from 'react';

interface UseVirtualListOptions {
  itemHeight: number;
  overscan?: number;
}

export function useVirtualList<T>(
  items: T[],
  options: UseVirtualListOptions
) {
  const { itemHeight, overscan = 5 } = options;
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(400);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleScroll = (e: Event) => {
      const target = e.currentTarget as HTMLElement;
      setScrollTop(target.scrollTop);
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll);
      setContainerHeight(container.clientHeight);

      // Resize observer to handle dynamic changes
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          setContainerHeight(entry.contentRect.height);
        }
      });
      observer.observe(container);

      return () => {
        container.removeEventListener('scroll', handleScroll);
        observer.disconnect();
      };
    }
    return undefined;
  }, []);

  const totalHeight = items.length * itemHeight;

  const { virtualItems, startIndex, endIndex } = useMemo(() => {
    const startIdx = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const endIdx = Math.min(
      items.length - 1,
      Math.floor((scrollTop + containerHeight) / itemHeight) + overscan
    );

    const rendered = [];
    for (let i = startIdx; i <= endIdx; i++) {
      rendered.push({
        item: items[i],
        index: i,
        offsetTop: i * itemHeight,
      });
    }

    return {
      virtualItems: rendered,
      startIndex: startIdx,
      endIndex: endIdx,
    };
  }, [items, scrollTop, containerHeight, itemHeight, overscan]);

  return {
    containerRef,
    virtualItems,
    totalHeight,
    startIndex,
    endIndex,
  };
}
export default useVirtualList;
