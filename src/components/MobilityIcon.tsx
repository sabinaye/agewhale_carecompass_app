// Simple line illustrations for Q11 mobility levels (storyboard B3). Decorative only:
// each card's text label carries the meaning.
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

const head = <circle cx="16" cy="6" r="3" {...S} />;
const ICONS: Record<string, JSX.Element> = {
  Q11_O01: <>{head}<path d="M16 9v9M16 12l-4 4M16 12l4 3M16 18l-3 8M16 18l4 8" {...S} /></>,
  Q11_O02: <>{head}<path d="M16 9v9M16 12l-3 4M16 12l5 2M16 18l-3 8M16 18l3 8M22 14v13" {...S} /></>,
  Q11_O03: <><circle cx="11" cy="6" r="3" {...S} /><circle cx="22" cy="7" r="2.5" {...S} /><path d="M11 9v9M11 18l-2 8M11 18l3 8M11 12l5 2M22 10v8M22 18l-2 8M22 18l2 8M16 14l6-2" {...S} /></>,
  Q11_O04: <><circle cx="14" cy="5" r="3" {...S} /><path d="M14 8v8h7l2 7M14 12h5" {...S} /><circle cx="13" cy="23" r="5" {...S} /></>,
  Q11_O05: <><circle cx="12" cy="6" r="3" {...S} /><path d="M12 9v8h6l2 6M24 8v6l-4 2" {...S} /><circle cx="24" cy="5" r="2" {...S} /><circle cx="11" cy="23" r="5" {...S} /></>,
  Q11_O06: <><circle cx="8" cy="15" r="2.5" {...S} /><path d="M4 20h24M4 20v5M28 18v7M11 17h14" {...S} /></>,
  Q11_O07: <><path d="M8 16a8 8 0 0 1 14-5M24 16a8 8 0 0 1-14 5M22 7v4h-4M10 25v-4h4" {...S} /></>,
  Q11_O08: <><circle cx="16" cy="16" r="10" {...S} /><path d="M13 13a3 3 0 1 1 4 3c-1 .5-1 1-1 2M16 22v.5" {...S} /></>,
};

export function MobilityIcon({ id }: { id: string }) {
  return <svg viewBox="0 0 32 30" width="40" height="38" aria-hidden="true" focusable="false">{ICONS[id]}</svg>;
}
