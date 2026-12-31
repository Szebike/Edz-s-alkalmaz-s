import { describe, expect, it } from 'vitest';
import { EXERCISES, getExercise } from '../src/data/exercises';
import { addDays, weekday } from '../src/lib/date';
import { generateWorkout, totalSeconds } from '../src/lib/generator';
import { AREAS } from '../src/lib/labels';
import { DEFAULT_DAYS, isComplete } from '../src/lib/profile';
import { activeRestrictions, adapt, isAllowed } from '../src/lib/progression';
import { conflicts, INTENSE, PATTERN_MUSCLE, plannedType, safeTypes, todaysType, workedMuscles } from '../src/lib/schedule';
import type { Level, WorkoutType } from '../src/types';
import { fb, log, profile, skipped, state, strong } from './helpers';

const TYPES: WorkoutType[] = ['full', 'upper', 'lower', 'core', 'cardio', 'mobility', 'recovery'];
const D = '2026-01-05'; // hétfő

describe('gyakorlattár', () => {
  it('egyedi azonosítók, teljes leírás', () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
    for (const e of EXERCISES) { expect(e.steps).toHaveLength(3); expect(e.tip).toBeTruthy(); }
  });
});

describe('kevés adat', () => {
  it('hiányos felmérésből nem készít edzést', () => {
    expect(generateWorkout({ ...state(), profile: null }, D, 'full')).toBeNull();
    expect(generateWorkout({ ...state(), progress: null }, D, 'full')).toBeNull();
    for (const k of Object.keys(profile())) {
      const p = { ...profile() } as Record<string, unknown>;
      delete p[k];
      expect(isComplete(p), k).toBe(false);
    }
  });
});

describe('edzésgenerálás minden profilra', () => {
  for (const level of ['beginner', 'intermediate', 'advanced'] as Level[]) for (const minutes of [10, 15, 20, 30, 45, 60]) {
    it(`${level}, ${minutes} perc`, () => {
      for (const type of TYPES) for (const a of [skipped, strong]) for (const timeOfDay of ['morning', 'evening'] as const) for (const logged of [0, 8]) {
        const s = state(profile({ level, minutes, timeOfDay }), a);
        const w0 = generateWorkout(s, D, type)!;
        const w = logged ? generateWorkout({ ...s, logs: Array(logged).fill(log(w0)) }, D, type)! : w0;
        expect(w.type).toBe(type);
        expect(w.seconds, `${type}`).toBeLessThanOrEqual(minutes * 60);
        expect(w.seconds).toBe(totalSeconds(w.items));
        for (const sec of ['warmup', 'main', 'cooldown']) expect(w.items.some((i) => i.section === sec), `${type} ${sec}`).toBe(true);
        const main = w.items.filter((i) => i.section === 'main');
        expect(new Set(main.map((i) => i.exerciseId)).size).toBe(main.length);
        // Csak a típus által vállalt izomcsoportokat terheli.
        for (const i of main) { const p = getExercise(i.exerciseId).pattern; if (p) expect(INTENSE[type]).toContain(PATTERN_MUSCLE[p]); if (p) expect(i.rest).toBeGreaterThan(0); }
      }
    });
  }
  it('kezdő, teszt nélkül csak a legkönnyebb változatokat kapja', () => {
    for (const type of TYPES) for (const i of generateWorkout(state(profile({ level: 'beginner' }), skipped), D, type)!.items) {
      expect(getExercise(i.exerciseId).tier).toBe(1);
      expect(i.sets).toBeLessThanOrEqual(2);
    }
  });
  it('ugyanarra a napra ugyanaz az edzés', () => {
    expect(generateWorkout(state(), D, 'cardio')).toEqual(generateWorkout(state(), D, 'cardio'));
  });
  it('minden sérülésnél betartja a korlátozást és ad edzést', () => {
    for (const a of AREAS) for (const sev of ['mild', 'severe'] as const) for (const type of TYPES) {
      const w = generateWorkout(state(profile({ restrictions: { [a]: sev } })), D, type)!;
      expect(w.items.filter((i) => i.section === 'main').length, `${a} ${sev} ${type}`).toBeGreaterThan(0);
      for (const i of w.items) expect(getExercise(i.exerciseId).loads[a] ?? 0).toBeLessThanOrEqual(sev === 'severe' ? 0 : 1);
    }
  });
  it('minden terület súlyos korlátozása mellett is ad kíméletes mobilitást', () => {
    const w = generateWorkout(state(profile({ restrictions: Object.fromEntries(AREAS.map((a) => [a, 'severe'])) })), D, 'upper')!;
    expect(w.type).toBe('mobility');
    expect(w.items.length).toBeGreaterThan(2);
  });
});

describe('heti beosztás', () => {
  it('egymást követő napokon nem terheli ugyanazt, bármely napválasztásnál', () => {
    for (let mask = 1; mask < 128; mask++) {
      const weekdays = [0, 1, 2, 3, 4, 5, 6].filter((d) => mask & (1 << d));
      const p = profile({ weekdays, daysPerWeek: weekdays.length });
      for (let i = 0; i < 28; i++) {
        const d = addDays(D, i), a = plannedType(p, d), b = plannedType(p, addDays(d, 1));
        expect(a !== null).toBe(weekdays.includes(weekday(d)));
        if (a && b) expect(conflicts(INTENSE[a], INTENSE[b]), `${weekdays} ${d} ${a}-${b}`).toBe(false);
      }
    }
  });
  it('hat napnál hat különböző típus', () => {
    const p = profile({ weekdays: DEFAULT_DAYS[6], daysPerWeek: 6 });
    expect(new Set(DEFAULT_DAYS[6].map((i) => plannedType(p, addDays(D, i)))).size).toBe(6);
  });
  it('tegnapi pótolt edzés után a mai típus alkalmazkodik', () => {
    const s = state();
    const planned = plannedType(s.profile!, D)!;
    const w = generateWorkout(s, addDays(D, -1), planned)!;
    const next = { ...s, logs: [log(w)] };
    const t = todaysType(next, s.profile!, D)!;
    expect(conflicts(workedMuscles(next.logs, addDays(D, -1)), INTENSE[t])).toBe(false);
    expect(safeTypes(next, D)).toContain(t);
  });
});

describe('három hónap szimuláció', () => {
  it.each([3, 5, 7])('heti %i nappal végig szabályos marad', (n) => {
    let s = state(profile({ level: 'beginner', daysPerWeek: n, weekdays: DEFAULT_DAYS[n] }), skipped);
    let prev: string[] = [];
    for (let i = 0; i < 90; i++) {
      const date = addDays(D, i);
      const type = todaysType(s, s.profile!, date);
      if (!type) { prev = []; continue; }
      const w = generateWorkout(s, date, type)!;
      const r = activeRestrictions(s.profile!, s.blocks, date);
      for (const it of w.items) expect(isAllowed(it.exerciseId, r, s.blocks, date)).toBe(true);
      const l = log(w, { id: String(i), feedback: fb({ rpe: i % 17 === 5 ? 9 : 6, pain: i === 30 ? ['knee'] : [] }) });
      const muscles = workedMuscles([l], date);
      expect(muscles.some((m) => prev.includes(m)), `${date} ${type}`).toBe(false);
      prev = muscles;
      const o = adapt(s, s.profile!, date, l.results, l.feedback);
      s = { ...s, progress: o.progress, blocks: o.blocks, readiness: o.readiness, logs: [...s.logs, l] };
    }
    expect(s.progress!.push.tier).toBeGreaterThan(1);
  });
});
