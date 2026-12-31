import { useState, type PointerEvent } from 'react';
import type { Point } from '../lib/stats';

const W = 340, H = 170, L = 34, R = 10, T = 26, B = 24;
const nice = (max: number) => {
  if (max <= 4) return { top: 4, step: 1 };
  const raw = max / 4, p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw && (Number.isInteger(k) || max < 10))!;
  return { top: Math.ceil(max / step) * step, step };
};
const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

/** Egy adatsoros oszlop- vagy vonaldiagram, érintésre és billentyűre is leolvasható értékekkel, táblázatos nézettel. */
export function Chart({ data, kind, unit, title, fit }: { data: Point[]; kind: 'bar' | 'line'; unit: string; title: string; fit?: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const values = data.map((d) => d.value);
  let lo = 0, { top, step } = nice(Math.max(1, ...values));
  if (fit) {
    // Testsúlynál a változás a lényeg, ezért a tengely az adatokhoz igazodik.
    const min = Math.min(...values), max = Math.max(...values);
    step = Math.max(1, Math.ceil((max - min + 2) / 4));
    lo = Math.floor((min - 1) / step) * step;
    top = Math.max(lo + step * 2, Math.ceil((max + 1) / step) * step);
  }
  const iw = W - L - R, ih = H - T - B, slot = iw / data.length;
  const x = (i: number) => (kind === 'bar' ? L + slot * (i + 0.5) : data.length === 1 ? L + iw / 2 : L + 8 + ((iw - 16) * i) / (data.length - 1));
  const y = (v: number) => T + ih - ((v - lo) / (top - lo)) * ih;
  const ticks = Array.from({ length: Math.round((top - lo) / step) + 1 }, (_, i) => lo + i * step);
  const every = Math.ceil(data.length / 5);
  const last = data.length - 1, shown = hover !== null && hover <= last ? hover : null;
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    data.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i; });
    setHover(best);
  };
  const bw = Math.min(24, slot - 6);
  return (
    <div className="stack">
      <div className="row between"><h2>{title}</h2><button className="btn small" aria-pressed={table} onClick={() => setTable(!table)}>{table ? 'Grafikon' : 'Táblázat'}</button></div>
      {table ? (
        <div className="scroll"><table><thead><tr><th>Időpont</th><th>{unit}</th></tr></thead><tbody>{[...data].reverse().map((d, i) => <tr key={i}><td>{d.full}</td><td className="num">{fmt(d.value)}</td></tr>)}</tbody></table></div>
      ) : (
        <div className="chart">
          {shown !== null && <div className="tip" style={{ left: `${Math.min(82, Math.max(18, (x(shown) / W) * 100))}%` }}><b className="num">{fmt(data[shown].value)} {unit}</b>{data[shown].full}</div>}
          <svg viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0} aria-label={`${title}. Legutóbbi érték: ${fmt(data[last].value)} ${unit}.`}
            onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHover(null)} onBlur={() => setHover(null)}
            onKeyDown={(e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setHover(Math.min(last, Math.max(0, (shown ?? last) + (e.key === 'ArrowLeft' ? -1 : 1)))); } }}>
            <rect width={W} height={H} fill="transparent" />
            {ticks.map((t) => <g key={t}><line className="grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} /><text x={L - 6} y={y(t) + 4} textAnchor="end">{fmt(t)}</text></g>)}
            {data.map((d, i) => ((last - i) % every === 0) && <text key={i} x={x(i)} y={H - 6} textAnchor="middle">{d.label}</text>)}
            {kind === 'bar' ? data.map((d, i) => {
              const h = y(lo) - y(d.value), r = Math.min(4, h);
              return h > 0 && <path key={i} fill="var(--chart)" opacity={shown === null || shown === i ? 1 : 0.5} d={`M${x(i) - bw / 2} ${y(lo)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`} />;
            }) : <>
              {shown !== null && <line className="grid" style={{ stroke: 'var(--muted)' }} x1={x(shown)} x2={x(shown)} y1={T} y2={y(lo)} />}
              <path d={'M' + data.map((d, i) => `${x(i)} ${y(d.value)}`).join('L')} fill="none" stroke="var(--chart)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              <circle cx={x(shown ?? last)} cy={y(data[shown ?? last].value)} r="5" fill="var(--chart)" stroke="var(--surface)" strokeWidth="2" />
            </>}
          </svg>
        </div>
      )}
    </div>
  );
}
