import { getExercise } from '../data/exercises';
import type { SessionLog } from '../types';
import { addDays, mondayOf } from './date';

export interface Point { label: string; full: string; value: number }

export function weekly(logs: SessionLog[], date: string, weeks = 8) {
  const first = addDays(mondayOf(date), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, i) => {
    const start = addDays(first, i * 7), end = addDays(start, 6);
    const inWeek = logs.filter((l) => l.date >= start && l.date <= end);
    return {
      start, end, count: inWeek.length,
      minutes: Math.round(inWeek.reduce((s, l) => s + l.seconds, 0) / 60),
      sets: inWeek.reduce((s, l) => s + l.results.filter((r) => r.section === 'main').reduce((n, r) => n + r.done.filter((d) => d > 0).length, 0), 0),
    };
  });
}

/** Egymást követő hetek, amelyekben volt legalább egy edzés. A folyó hét még nem szakítja meg. */
export function weekStreak(logs: SessionLog[], date: string) {
  const weeks = new Set(logs.map((l) => mondayOf(l.date)));
  let w = mondayOf(date), n = 0;
  if (!weeks.has(w)) w = addDays(w, -7);
  while (weeks.has(w)) { n++; w = addDays(w, -7); }
  return n;
}

const mainResults = (l: SessionLog) => l.results.filter((r) => r.section === 'main' && getExercise(r.exerciseId).pattern && r.done.some((d) => d > 0));

export function exerciseHistory(logs: SessionLog[], id: string) {
  return logs.flatMap((l) => {
    const rs = mainResults(l).filter((r) => r.exerciseId === id);
    if (!rs.length) return [];
    const done = rs.flatMap((r) => r.done);
    return [{ date: l.date, best: Math.max(...done), total: done.reduce((a, b) => a + b, 0) }];
  });
}
export const performedExercises = (logs: SessionLog[]) => {
  const n = new Map<string, number>();
  for (const l of logs) for (const id of new Set(mainResults(l).map((r) => r.exerciseId))) n.set(id, (n.get(id) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).map(([id]) => id);
};
export function records(logs: SessionLog[]) {
  return performedExercises(logs).map((id) => {
    const top = exerciseHistory(logs, id).reduce((a, b) => (b.best > a.best ? b : a));
    return { id, value: top.best, date: top.date };
  });
}
/** Mely gyakorlatokban született új rekord az utolsó edzésen (az első alkalom nem számít annak). */
export function newRecords(previous: SessionLog[], log: SessionLog) {
  return performedExercises([log]).filter((id) => {
    const old = exerciseHistory(previous, id);
    return old.length > 0 && exerciseHistory([log], id)[0].best > Math.max(...old.map((o) => o.best));
  });
}
export const amountLabel = (id: string, n: number) => {
  const e = getExercise(id);
  return `${n} ${e.unit === 'reps' ? 'ismétlés' : 'mp'}${e.perSide ? ' / oldal' : ''}`;
};
