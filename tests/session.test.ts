import { describe, expect, it } from 'vitest';
import { getExercise } from '../src/data/exercises';
import { generateWorkout } from '../src/lib/generator';
import { afterRest, beginWork, completeSet, goTo, remaining, replaceCurrent, startSession } from '../src/lib/session';
import { AREAS } from '../src/lib/labels';
import { state } from './helpers';

const s = state();
const w = generateWorkout(s, '2026-01-05', 'full')!;

describe('edzés lépései', () => {
  it('végigvitt edzés minden sorozatot rögzít, a hátralévő idő csökken', () => {
    let a = startSession(w), guard = 0, prev = remaining(a, 10);
    expect(Math.abs(prev - w.seconds)).toBeLessThanOrEqual(1);
    while (a.phase !== 'feedback' && guard++ < 500) {
      const item = a.workout.items[a.index];
      a = a.phase === 'intro' ? beginWork(a) : a.phase === 'work' ? completeSet(a, item.amount) : afterRest(a);
      const r = remaining(a, 0);
      expect(r).toBeLessThanOrEqual(prev);
      prev = r;
    }
    expect(a.phase).toBe('feedback');
    for (const r of a.results) expect(r.done).toEqual(Array(r.plannedSets).fill(r.plannedAmount));
  });
  it('visszalépve megmarad az eredmény, újrakezdésnél nullázódik', () => {
    let a = beginWork(startSession(w));
    a = completeSet(a, 40);
    expect(a.index).toBe(1);
    a = goTo(a, 0);
    expect(a.results[0].done).toEqual([40]);
    expect(beginWork(a).results[0].done).toEqual([]);
  });
  it('utolsó gyakorlat után a visszajelzés jön', () => expect(goTo(startSession(w), w.items.length).phase).toBe('feedback'));
  it('fájdalomnál a hátralévő részben semmi sem terheli a területet', () => {
    for (const area of AREAS) for (let i = 0; i < w.items.length; i++) {
      const { session } = replaceCurrent(goTo(startSession(w), i), s, 'pain', area);
      expect(session.results).toHaveLength(session.workout.items.length);
      expect(session.results[i]).toMatchObject({ issue: 'pain', painArea: area });
      for (const it of session.workout.items.slice(i + 1)) expect(getExercise(it.exerciseId).loads[area] ?? 0).toBe(0);
    }
  });
  it('túl nehéznél könnyebb változatot ad', () => {
    const i = w.items.findIndex((x) => getExercise(x.exerciseId).pattern === 'push');
    const { session, replacement } = replaceCurrent(goTo(startSession(w), i), s, 'hard');
    expect(getExercise(replacement!).tier).toBeLessThan(getExercise(w.items[i].exerciseId).tier);
    expect(session.workout.items[session.index].exerciseId).toBe(replacement);
  });
});
