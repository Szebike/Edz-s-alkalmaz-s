import { useEffect, useRef, type ReactNode } from 'react';
import { getExercise } from '../data/exercises';
import { AREAS, AREA_LABEL } from '../lib/labels';
import type { Area } from '../types';
import { Figure } from './Figure';

const PATHS = {
  home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', play: 'M7 4.5v15l12-7.5z', calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', chart: 'M5 20v-7M12 20V5M19 20v-10', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c.6-4 4-6 8-6s7.4 2 8 6',
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', pause: 'M8 5v14M16 5v14', close: 'M6 6l12 12M18 6 6 18', check: 'M5 12.5l5 5L19 7', alert: 'M12 4 2.8 20h18.4zM12 10v4M12 17v.2',
};
export function Icon({ n, size = 24 }: { n: keyof typeof PATHS; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={n === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[n]} /></svg>;
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal?.(); return () => d?.close?.(); }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div>
        <div className="row between"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Bezárás"><Icon n="close" /></button></div>
        {children}
      </div>
    </dialog>
  );
}

export function Options<T extends string | number>({ value, options, onChange, label }: { value: T | undefined; options: [T, string, string?][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="stack" role="radiogroup" aria-label={label}>
      {options.map(([v, text, sub]) => (
        <button key={v} className="option" role="radio" aria-checked={v === value} onClick={() => onChange(v)}>{text}{sub && <small>{sub}</small>}</button>
      ))}
    </div>
  );
}

export function Stepper({ value, onChange, min, max, step = 1, start, unit, label, sunk }: { value: number | null | undefined; onChange: (v: number | null) => void; min: number; max: number; step?: number; start: number; unit: string; label: string; sunk?: boolean }) {
  const bump = (d: number) => onChange(value == null ? start : Math.min(max, Math.max(min, Math.round((value + d) * 10) / 10)));
  return (
    <div className={`stepper${sunk ? ' sunk' : ''}`}>
      <button onClick={() => bump(-step)} aria-label={`${label}: kevesebb`}>−</button>
      <label><input type="number" inputMode="decimal" aria-label={label} placeholder="–" value={value ?? ''} onFocus={(e) => e.target.select()}
        onChange={(e) => { const v = parseFloat(e.target.value.replace(',', '.')); onChange(Number.isFinite(v) ? v : null); }} />{unit}</label>
      <button onClick={() => bump(step)} aria-label={`${label}: több`}>+</button>
    </div>
  );
}

export function Scale({ max, value, onChange, low, high, label }: { max: 5 | 10; value: number | null; onChange: (n: number) => void; low: string; high: string; label: string }) {
  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className={`scale${max === 5 ? ' five' : ''}`} role="radiogroup" aria-label={label}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => <button key={n} role="radio" aria-checked={value === n} onClick={() => onChange(n)}>{n}</button>)}
      </div>
      <div className="row between small muted"><span>{low}</span><span>{high}</span></div>
    </div>
  );
}
export function AreaPicker({ value, onChange }: { value: Area[]; onChange: (a: Area[]) => void }) {
  return <div className="wrap">{AREAS.map((a) => <button key={a} className="chip" aria-pressed={value.includes(a)} onClick={() => onChange(value.includes(a) ? value.filter((x) => x !== a) : [...value, a])}>{AREA_LABEL[a]}</button>)}</div>;
}
export function ExerciseInfo({ id }: { id: string }) {
  const e = getExercise(id);
  return (
    <div className="stack">
      <div className="stage"><Figure id={id} label={`${e.name} bemutatása`} /></div>
      <p className="muted">{e.target}</p>
      <ol className="steps">{e.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <p className="note">{e.tip}</p>
    </div>
  );
}
