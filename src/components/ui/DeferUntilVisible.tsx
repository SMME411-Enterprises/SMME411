import React, { useEffect, useRef, useState } from 'react';

// Wraps a below-the-fold panel so its React.lazy() chunk isn't requested
// until the panel scrolls near the viewport. React.lazy() alone only
// splits code into a separate chunk -- it still fetches/parses/executes
// that chunk the moment the lazy component is first rendered, regardless
// of whether it's on- or off-screen. HomeTab.tsx renders several heavy,
// chart-dependent panels (MasterDashboard, GrowthMetrics, SMMECommandNode)
// unconditionally below the fold, so their chunks (recharts alone is
// ~148KB) were being fetched during the home route's critical rendering
// path and delaying FCP/LCP for content the visitor hadn't scrolled to yet.
export function DeferUntilVisible({
  children,
  placeholder = null,
  rootMargin = '300px',
}: {
  children: React.ReactNode;
  placeholder?: React.ReactNode;
  rootMargin?: string;
}) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible, rootMargin]);

  return <div ref={ref}>{visible ? children : placeholder}</div>;
}
