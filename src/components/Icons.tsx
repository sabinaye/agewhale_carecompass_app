// Small filled icons in the style of the existing app (SF Symbols-like). Decorative only.
const P = { fill: 'currentColor' };
const L = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export function TabIcon({ name }: { name: 'home' | 'care' | 'resources' }) {
  return (
    <svg width="28" height="24" viewBox="0 0 28 24" aria-hidden="true" focusable="false">
      {name === 'home' && <path {...P} d="M14 2 2 12h3.5v10h7v-6h3v6h7V12H26z" />}
      {name === 'care' && <path {...P} d="M3 5.5A2.5 2.5 0 0 1 5.5 3h5.2l2.4 2.6h9.4A2.5 2.5 0 0 1 25 8.1V19a2.5 2.5 0 0 1-2.5 2.5h-17A2.5 2.5 0 0 1 3 19z" />}
      {name === 'resources' && <g {...P}><rect x="3" y="3" width="4.5" height="19" rx="1" /><rect x="9" y="6" width="4.5" height="16" rx="1" /><rect x="15" y="4" width="3.5" height="18" rx="1" /><path d="m19.5 5.6 3.2-.8 3 16.4-3.3.8z" /></g>}
    </svg>
  );
}

export type GlyphName = 'sparkle' | 'scan' | 'books' | 'case' | 'people' | 'plan' | 'chevron' | 'pencil' | 'plus';

export function Glyph({ name, size = 22 }: { name: GlyphName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {name === 'sparkle' && <path {...P} d="M12 3c.6 3.9 2.1 5.4 6 6-3.9.6-5.4 2.1-6 6-.6-3.9-2.1-5.4-6-6 3.9-.6 5.4-2.1 6-6zM5.5 15c.3 1.7.9 2.3 2.5 2.5-1.6.3-2.2.9-2.5 2.5-.3-1.6-.9-2.2-2.5-2.5 1.6-.2 2.2-.8 2.5-2.5z" />}
      {name === 'scan' && <g {...L}><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" /><rect x="7.5" y="8.5" width="9" height="7" rx="1.5" /><circle cx="12" cy="12" r="1.8" /></g>}
      {name === 'books' && <g {...P}><rect x="3" y="4" width="4" height="16" rx="1" /><rect x="8.5" y="6.5" width="4" height="13.5" rx="1" /><path d="m14 6.8 3.6-.9 3.3 13.3-3.6.9z" /></g>}
      {name === 'case' && <path {...P} d="M9 4h6a1.5 1.5 0 0 1 1.5 1.5V7H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2.5V5.5A1.5 1.5 0 0 1 9 4zm0 1.6V7h6V5.6zM11 10.5V12H9.5v2H11v1.5h2V14h1.5v-2H13v-1.5z" />}
      {name === 'people' && <g {...P}><circle cx="7" cy="8" r="2.6" /><circle cx="12" cy="7" r="3" /><circle cx="17" cy="8" r="2.6" /><path d="M2.5 17c0-2.5 2-4 4.5-4 1 0 1.9.2 2.6.7A5.5 5.5 0 0 0 7 18.5H2.5zM17 13c2.5 0 4.5 1.5 4.5 4v1.5H17a5.5 5.5 0 0 0-2.6-4.8c.7-.5 1.6-.7 2.6-.7zM12 11.5c3 0 5 1.8 5 4.5v2.5H7V16c0-2.7 2-4.5 5-4.5z" /></g>}
      {name === 'plan' && <g {...L}><rect x="5" y="3.5" width="14" height="17" rx="2.5" /><path d="M9 8.5h6M9 12h6M9 15.5h3.5" /></g>}
      {name === 'chevron' && <path {...L} d="m9 5 7 7-7 7" />}
      {name === 'pencil' && <path {...P} d="M4 16.8V20h3.2l9.4-9.4-3.2-3.2zM19.7 7.5a1 1 0 0 0 0-1.4l-1.8-1.8a1 1 0 0 0-1.4 0L15 5.8 18.2 9z" />}
      {name === 'plus' && <path {...L} d="M12 5v14M5 12h14" />}
    </svg>
  );
}
