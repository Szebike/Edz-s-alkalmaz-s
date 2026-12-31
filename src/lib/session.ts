import { getExercise } from '../data/exercises';
import type { ActiveSession, AppState, Area, ItemResult, PlanItem, Workout } from '../types';
import { itemSeconds, setSeconds, TRANSITION } from './generator';
import { effectiveLevel } from './profile';
import { activeRestrictions, alternativeFor, prescribe } from './progression';

const result = (i: PlanItem): ItemResult => ({ exerciseId: i.exerciseId, section: i.section, plannedSets: i.sets, plannedAmount: i.amount, done: [] });

export const startSession = (workout: Workout): ActiveSession => ({ workout, index: 0, set: 0, phase: 'intro', results: workout.items.map(result), activeMs: 0 });

/** Az intro után: ha a gyakorlat már kész volt, elölről kezdi. */
export function beginWork(s: ActiveSession): ActiveSession {
  const item = s.workout.items[s.index];
  if (s.results[s.index].done.length < item.sets) return { ...s, phase: 'work', set: s.results[s.index].done.length };
  return { ...s, phase: 'work', set: 0, results: s.results.map((r, i) => (i === s.index ? { ...r, done: [] } : r)) };
}
export function goTo(s: ActiveSession, index: number): ActiveSession {
  if (index >= s.workout.items.length) return { ...s, phase: 'feedback' };
  const i = Math.max(0, index);
  return { ...s, index: i, set: Math.min(s.results[i].done.length, s.workout.items[i].sets - 1), phase: 'intro' };
}
export function completeSet(s: ActiveSession, amount: number): ActiveSession {
  const item = s.workout.items[s.index];
  const next = { ...s, results: s.results.map((r, i) => (i === s.index ? { ...r, done: [...r.done, Math.max(0, Math.round(amount))] } : r)) };
  const lastSet = s.set + 1 >= item.sets;
  if (lastSet && s.index + 1 >= s.workout.items.length) return { ...next, phase: 'feedback' };
  if (item.rest > 0) return { ...next, phase: 'rest' };
  return lastSet ? goTo(next, s.index + 1) : { ...next, set: s.set + 1, phase: 'work' };
}
export function afterRest(s: ActiveSession): ActiveSession {
  const item = s.workout.items[s.index];
  return s.set + 1 >= item.sets ? goTo(s, s.index + 1) : { ...s, set: s.set + 1, phase: 'work' };
}

/** Túl nehéz vagy fájdalmas gyakorlat cseréje. Fájdalomnál a hátralévő részből is kikerül, ami a területet terheli. */
export function replaceCurrent(s: ActiveSession, state: Pick<AppState, 'profile' | 'blocks'>, issue: 'hard' | 'pain', area?: Area): { session: ActiveSession; replacement: string | null } {
  const profile = state.profile!;
  const date = s.workout.date;
  const limits = activeRestrictions(profile, state.blocks, date);
  const level = effectiveLevel(profile);
  const cur = s.workout.items[s.index];
  const inUse = new Set(s.workout.items.map((i) => i.exerciseId));
  const alt = alternativeFor(cur.exerciseId, limits, state.blocks, date, issue === 'pain' ? area : undefined);
  const swapFor = (item: PlanItem, id: string, sets: number): PlanItem => ({ ...item, exerciseId: id, sets, amount: prescribe(id, 0, level).amount });

  const head = s.workout.items.slice(0, s.index + 1), headR = s.results.map((r, i) => (i === s.index ? { ...r, issue, painArea: issue === 'pain' ? area : undefined } : r)).slice(0, s.index + 1);
  const replacement = alt && !inUse.has(alt) ? alt : null;
  let rest = s.workout.items.slice(s.index + 1);
  let restR = s.results.slice(s.index + 1);
  if (issue === 'pain' && area) {
    const seen = new Set([...inUse, ...(replacement ? [replacement] : [])]);
    const pairs = rest.flatMap((item, i): [PlanItem, ItemResult][] => {
      if (!getExercise(item.exerciseId).loads[area] || restR[i].done.length) return [[item, restR[i]]];
      const other = alternativeFor(item.exerciseId, limits, state.blocks, date, area);
      if (!other || seen.has(other)) return [];
      seen.add(other);
      const n = swapFor(item, other, item.sets);
      return [[n, result(n)]];
    });
    rest = pairs.map((p) => p[0]);
    restR = pairs.map((p) => p[1]);
  }
  if (replacement) {
    const n = swapFor(cur, replacement, Math.max(1, cur.sets - s.results[s.index].done.length));
    rest = [n, ...rest];
    restR = [result(n), ...restR];
  }
  const session: ActiveSession = { ...s, workout: { ...s.workout, items: [...head, ...rest] }, results: [...headR, ...restR] };
  return { session: goTo(session, s.index + 1), replacement };
}

/** Hátralévő edzésidő másodpercben; `left` az aktuális fázisból hátralévő idő. */
export function remaining(s: ActiveSession, left: number): number {
  const item = s.workout.items[s.index];
  if (s.phase === 'feedback') return 0;
  const later = s.workout.items.slice(s.index + 1).reduce((n, i) => n + itemSeconds(i), 0);
  const one = setSeconds(item.exerciseId, item.amount) + item.rest;
  const setsAfter = item.sets - s.set - 1;
  if (s.phase === 'intro') return later + Math.min(left, TRANSITION) + (setsAfter + 1) * one;
  if (s.phase === 'work') return later + left + item.rest + setsAfter * one;
  return later + left + setsAfter * one;
}
