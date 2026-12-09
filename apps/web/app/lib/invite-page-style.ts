export interface ScrollbarPalette {
  track: string;
  thumb: string;
  hover: string;
}

export const SCROLLBAR: Record<string, ScrollbarPalette> = {
  classic: { track: '#0a0a0a', thumb: '#3d3d3d', hover: '#5f5f5f' },
  light: { track: '#f3f4f6', thumb: '#c3c8cf', hover: '#98a0aa' },
  kids: { track: '#fef08a', thumb: '#a5b4fc', hover: '#6366f1' },
};

export const GLOW: Record<string, string> = {
  classic:
    'radial-gradient(60% 40% at 15% 8%, rgba(255,255,255,0.07), transparent 70%), radial-gradient(50% 35% at 85% 30%, rgba(148,163,184,0.10), transparent 70%)',
  light:
    'radial-gradient(60% 40% at 12% 6%, rgba(99,102,241,0.10), transparent 70%), radial-gradient(50% 35% at 88% 26%, rgba(236,72,153,0.08), transparent 70%)',
  kids:
    'radial-gradient(60% 40% at 18% 8%, rgba(99,102,241,0.16), transparent 70%), radial-gradient(55% 38% at 84% 28%, rgba(244,114,182,0.16), transparent 70%)',
};

function key(templateId: unknown): string {
  return typeof templateId === 'string' && SCROLLBAR[templateId] ? templateId : 'kids';
}

export function pageStyle(templateId: unknown): { css: string; glow: string } {
  const k = key(templateId);
  const bar = SCROLLBAR[k];

  const css = `
    html { scroll-behavior: smooth; }
    body { scrollbar-width: thin; scrollbar-color: ${bar.thumb} ${bar.track}; }
    body::-webkit-scrollbar { width: 10px; }
    body::-webkit-scrollbar-track { background: ${bar.track}; }
    body::-webkit-scrollbar-thumb { background: ${bar.thumb}; border-radius: 999px; border: 2px solid ${bar.track}; }
    body::-webkit-scrollbar-thumb:hover { background: ${bar.hover}; }
    .zovi-nav-scroll { scrollbar-width: none; }
    .zovi-nav-scroll::-webkit-scrollbar { height: 0; width: 0; }
    section[id] { scroll-margin-top: 76px; }
    @keyframes zovi-rise { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: none; } }
    .zovi-rise { animation: zovi-rise 0.75s cubic-bezier(0.22, 1, 0.36, 1) both; }
    @media (prefers-reduced-motion: reduce) {
      html { scroll-behavior: auto; }
      .zovi-rise { animation: none; }
    }
  `;

  return { css, glow: GLOW[k] };
}