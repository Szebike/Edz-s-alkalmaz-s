import { describe, expect, it } from 'vitest';
import { getExercise } from '../src/data/exercises';
import { addDays, diffDays, weekday } from '../src/lib/date';
import { generateWorkout } from '../src/lib/generator';
import { effectiveLevel, minTarget } from '../src/lib/profile';
import { adapt, alternativeFor, applyBreak, initialProgress, isAllowed, PATTERNS, prescribe, score, shift } from '../src/lib/progression';
import { newRecords, records, weekly, weekStreak } from '../src/lib/stats';
import { emptyState, parseState } from '../src/lib/store';
import { doAll, fb, log, profile, skipped, state, strong } from './helpers';

const D = '2026-01-05';
const w = (s = state(), t: 'full' | 'upper' = 'full') => generateWorkout(s, D, t)!;

describe('kezdő terhelés', () => {
  it('kihagyott teszteknél minden az első fokon', () => {
    const p = initialProgress(profile({ level: 'advanced' }), skipped);
    for (const k of PATTERNS) expect(p[k].tier).toBe(1);
  });
  it('kezdő erős eredménnyel sem indul a második fok fölött', () => {
    const p = initialProgress(profile({ level: 'beginner' }), strong);
    for (const k of PATTERNS) { expect(p[k].tier).toBeLessThanOrEqual(2); expect(p[k].step).toBeLessThanOrEqual(1); }
  });
  it('jobb eredmény magasabb kezdést ad', () => {
    expect(score(initialProgress(profile(), strong))).toBeGreaterThan(score(initialProgress(profile(), skipped)));
  });
  it('egészségügyi jel, kor és tapasztalat hiánya kezdő szintre húz', () => {
    expect(effectiveLevel(profile({ level: 'advanced', redFlag: true }))).toBe('beginner');
    expect(effectiveLevel(profile({ level: 'advanced', age: 70 }))).toBe('beginner');
    expect(effectiveLevel(profile({ level: 'advanced', experience: 'none' }))).toBe('beginner');
    expect(initialProgress(profile({ redFlag: true }), strong).cardio.tier).toBe(1);
  });
  it('a célsúly alsó határa az egészséges tartomány', () => expect(minTarget(175)).toBe(57));
});

describe('progresszió', () => {
  it('előbb ismétlés, aztán sorozat, végül nehezebb változat', () => {
    const a = prescribe('squat', 0, 'beginner'), b = prescribe('squat', 1, 'beginner'), c = prescribe('squat', 3, 'beginner');
    expect(b.amount).toBeGreaterThan(a.amount);
    expect(c.sets).toBe(a.sets + 1);
    expect(prescribe('plank', 2, 'beginner').amount).toBeGreaterThan(prescribe('plank', 0, 'beginner').amount);
    expect(shift('squat', { tier: 2, step: 5 }, 1)).toEqual({ tier: 3, step: 0 });
    expect(shift('squat', { tier: 2, step: 5 }, 1, false)).toEqual({ tier: 2, step: 5 });
    expect(shift('squat', { tier: 1, step: 0 }, -2)).toEqual({ tier: 1, step: 0 });
    expect(shift('squat', { tier: 4, step: 8 }, 1)).toEqual({ tier: 4, step: 8 });
  });
  it('sikeres edzés növel, nehéz csökkent, közepesen nehéz tart', () => {
    const s = state(profile(), { ...strong, results: { ...strong.results, squat: { status: 'done', value: 30 } } });
    const r = doAll(w(s));
    const step = (f = {}) => adapt(s, s.profile!, D, r, fb(f)).progress.squat.step - s.progress!.squat.step;
    expect(step()).toBe(1);
    expect(step({ rpe: 4 })).toBe(2);
    expect(step({ rpe: 8 })).toBe(0);
    expect(step({ rpe: 10 })).toBe(-1);
    expect(step({ fatigue: 4 })).toBe(0);
    expect(step({ completed: 'partly' })).toBe(0);
  });
  it('a be nem fejezett gyakorlat csökken, a meg sem kezdett nem változik', () => {
    const s = state();
    const r = doAll(w(s)).map((x) => { const p = getExercise(x.exerciseId).pattern; return p === 'squat' ? { ...x, done: [1] } : p === 'push' ? { ...x, done: [] } : x; });
    const o = adapt(s, s.profile!, D, r, fb({ completed: 'partly' }));
    expect(score(o.progress)).toBeLessThan(score(s.progress!));
    expect(o.progress.push).toEqual(s.progress!.push);
  });
  it('fáradtságnál rövidebb edzés, majd regeneráció', () => {
    const s = state();
    const o = adapt(s, s.profile!, D, doAll(w(s)), fb({ fatigue: 5 }));
    expect(o.readiness).toBe('reduced');
    expect(w({ ...s, readiness: 'reduced' }).seconds).toBeLessThan(w(s).seconds);
    expect(adapt({ ...s, readiness: 'reduced' }, s.profile!, D, doAll(w(s)), fb({ fatigue: 5 })).readiness).toBe('recovery');
  });
  it('hosszú kihagyás után egyszer vesz vissza', () => {
    const s = { ...state(), logs: [log(w())] };
    expect(applyBreak(s, addDays(D, 8))).toBe(s);
    const a = applyBreak(s, addDays(D, 12));
    expect(score(a.progress!)).toBeLessThan(score(s.progress!));
    expect(applyBreak(a, addDays(D, 13))).toBe(a);
    const b = applyBreak(a, addDays(D, 30));
    expect(b.progress).toEqual(applyBreak(s, addDays(D, 30)).progress);
  });
});

describe('fájdalom', () => {
  it('a fájdalmas gyakorlat és terület kimarad a következő edzésből', () => {
    const s = state();
    const r = doAll(w(s, 'upper'));
    const i = r.findIndex((x) => getExercise(x.exerciseId).pattern === 'push');
    r[i] = { ...r[i], done: [3], issue: 'pain', painArea: 'shoulder' };
    const o = adapt(s, s.profile!, D, r, fb({ completed: 'partly' }));
    const next = generateWorkout({ ...s, ...o }, addDays(D, 3), 'upper')!;
    for (const x of next.items) { expect(x.exerciseId).not.toBe(r[i].exerciseId); expect(getExercise(x.exerciseId).loads.shoulder ?? 0).toBeLessThanOrEqual(1); }
    expect(PATTERNS.every((p) => o.progress[p].tier * 10 + o.progress[p].step <= s.progress![p].tier * 10 + s.progress![p].step)).toBe(true);
    // Lejárat után újra választható.
    expect(isAllowed(r[i].exerciseId, {}, o.blocks, addDays(D, 15))).toBe(true);
  });
  it('ismétlődő fájdalomnál teljes kímélet és orvosi javaslat', () => {
    const s = { ...state(), logs: [log(w(), { feedback: fb({ pain: ['knee'] }) })] };
    const o = adapt(s, s.profile!, addDays(D, 5), doAll(w()), fb({ pain: ['knee'] }));
    expect(o.blocks.find((b) => b.area === 'knee')?.severity).toBe('severe');
    expect(o.changes.join()).toContain('orvossal');
  });
  it('az alternatíva nem terheli a fájó területet', () => {
    const alt = alternativeFor('knee-drive-lunge', {}, [], D, 'ankle');
    if (alt) expect(getExercise(alt).loads.ankle ?? 0).toBe(0);
    expect(alternativeFor('pushup', {}, [], D)).toBe('knee-pushup');
    expect(alternativeFor('wall-pushup', {}, [], D)).toBeNull();
    // A térdelő plank a térdet terheli, ezért fájó térdnél nincs könnyebb csere.
    expect(alternativeFor('plank', {}, [], D, 'knee')).toBeNull();
  });
});

describe('statisztika és mentés', () => {
  const s = state();
  const l1 = log(w(s), { id: 'a' });
  const l2 = log(w(s), { id: 'b', date: addDays(D, 7), results: l1.results.map((r) => ({ ...r, done: r.done.map((d) => d + 1) })) });
  it('heti összesítés, sorozat és rekord', () => {
    const wk = weekly([l1, l2], addDays(D, 7));
    expect(wk).toHaveLength(8);
    expect(wk[7].count).toBe(1); expect(wk[6].count).toBe(1); expect(wk[5].count).toBe(0);
    expect(weekStreak([l1, l2], addDays(D, 14))).toBe(2);
    expect(weekStreak([l1, l2], addDays(D, 21))).toBe(0);
    expect(records([l1, l2])[0].date).toBe(addDays(D, 7));
    expect(newRecords([], l1)).toEqual([]);
    expect(newRecords([l1], l2).length).toBeGreaterThan(0);
  });
  it('mentés visszatöltése veszteségmentes, hibás adat elutasítva', () => {
    const full = { ...s, logs: [l1, l2] };
    expect(parseState(JSON.stringify(full))).toEqual(full);
    expect(() => parseState('{}')).toThrow();
    expect(() => parseState('nem json')).toThrow();
    expect(() => parseState(JSON.stringify({ ...emptyState(), logs: [{ ...l1, results: [{ exerciseId: 'x', done: [] }] }] }))).toThrow();
  });
  it('dátumkezelés óraátállításkor is helyes', () => {
    expect(weekday(D)).toBe(0);
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(diffDays('2026-03-01', '2026-11-01')).toBe(245);
  });
});
