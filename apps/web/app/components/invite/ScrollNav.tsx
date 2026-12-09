'use client';

import { useEffect, useMemo, useState } from 'react';
import type { ThemeTokens } from '../../lib/invite-ui';

export interface NavSection {
  id: string;
  label: string;
}

export interface ScrollNavProps {
  sections: NavSection[];
  theme: ThemeTokens;
}

export default function ScrollNav({ sections, theme }: ScrollNavProps) {
  const ids = useMemo(() => sections.map((s) => s.id).join(','), [sections]);
  const [active, setActive] = useState<string>(sections[0]?.id ?? '');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const list = ids.split(',').filter(Boolean);
    if (list.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: [0, 0.2, 0.5, 1] },
    );

    for (const id of list) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [ids]);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const root = document.documentElement;
      const max = root.scrollHeight - root.clientHeight;
      setProgress(max > 0 ? Math.min(100, (root.scrollTop / max) * 100) : 0);
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const jump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  if (sections.length === 0) return null;

  return (
    <header className={`fixed inset-x-0 top-0 z-50 backdrop-blur-xl ${theme.sheet}`}>
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-3">
        <nav className="zovi-nav-scroll flex flex-1 items-center gap-1 overflow-x-auto">
          {sections.map((section) => {
            const isActive = section.id === active;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => jump(section.id)}
                aria-current={isActive ? 'true' : undefined}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  isActive ? `${theme.accent} shadow-md` : `${theme.muted} hover:opacity-100 opacity-70`
                }`}
              >
                {section.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => jump('rsvp')}
          className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold shadow-lg transition-transform duration-150 hover:scale-105 active:scale-95 ${theme.accent}`}
        >
          Ответить
        </button>
      </div>

      <div className="h-0.5 w-full bg-current opacity-10" aria-hidden="true">
        <div
          className={`h-full transition-[width] duration-150 ${theme.accent}`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </header>
  );
}