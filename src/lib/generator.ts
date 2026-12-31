import { EXERCISES, getExercise, ladder } from '../data/exercises';
import type { AppState, Pattern, PlanItem, Workout, WorkoutType } from '../types';
import { activeRestrictions, isAllowed, prescribe } from './progression';
import { effectiveLevel, isComplete } from './profile';

export const TRANSITION = 10;
const SIDE_CHANGE = 5;

export function setSeconds(exerciseId: string, amount: number) {
  const e = getExercise(exerciseId);
  const one = e.unit === 'secs' ? amount : amount * (e.tempo ?? 3.5);
  return e.perSide ? one * 2 + SIDE_CHANGE : one;
}
export const itemSeconds = (i: PlanItem) => TRANSITION + i.sets * setSeconds(i.exerciseId, i.amount) + i.sets * i.rest;
export const totalSeconds = (items: PlanItem[]) => Math.round(items.reduce((s, i) => s + itemSeconds(i), 0));

/** Reprodukálható véletlen: ugyanarra a napra mindig ugyanaz az edzés készül. */
function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
const shuffle = <T,>(a: T[], r: () => number) => a.map((x) => [r(), x] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

/** A második előfordulás ugyanabból a mintából könnyebb kiegészítő változatot ad. */
const SLOTS: Partial<Record<WorkoutType, Pattern[]>> = {
  full: ['squat', 'push', 'hinge', 'pull', 'coreFront', 'cardio', 'lunge', 'shoulder', 'coreSide', 'calf'],
  upper: ['push', 'pull', 'shoulder', 'push', 'pull', 'shoulder'],
  lower: ['squat', 'hinge', 'lunge', 'calf', 'squat', 'hinge', 'lunge'],
  core: ['coreFront', 'coreSide', 'coreFlex', 'coreFront', 'coreSide', 'coreFlex'],
  cardio: ['cardio', 'cardio', 'cardio', 'cardio', 'cardio', 'cardio', 'cardio', 'cardio'],
};
const WARM: Record<WorkoutType, string[]> = {
  full: ['easy-march', 'cat-cow', 'good-morning', 'arm-circles', 'hip-circles', 'ankle-rock', 'shoulder-roll'],
  upper: ['easy-march', 'shoulder-roll', 'arm-circles', 'cat-cow', 'hip-circles'],
  lower: ['easy-march', 'hip-circles', 'good-morning', 'ankle-rock', 'cat-cow'],
  core: ['easy-march', 'cat-cow', 'hip-circles', 'shoulder-roll', 'good-morning'],
  cardio: ['easy-march', 'ankle-rock', 'hip-circles', 'arm-circles', 'good-morning'],
  mobility: ['easy-march', 'shoulder-roll', 'hip-circles'], recovery: ['easy-march', 'shoulder-roll', 'ankle-rock'],
};
const COOL: Record<WorkoutType, string[]> = {
  full: ['hamstring', 'hip-flexor', 'child-pose', 'chest-open', 'calf-stretch', 'figure-four', 'side-bend'],
  upper: ['chest-open', 'child-pose', 'thread-needle', 'side-bend', 'cobra', 'knees-to-chest'],
  lower: ['hip-flexor', 'hamstring', 'figure-four', 'calf-stretch', 'knees-to-chest', 'down-dog'],
  core: ['cobra', 'knees-to-chest', 'side-bend', 'child-pose', 'thread-needle'],
  cardio: ['calf-stretch', 'hamstring', 'hip-flexor', 'side-bend', 'figure-four'],
  mobility: ['knees-to-chest'], recovery: ['knees-to-chest'],
};

export type GeneratorState = Pick<AppState, 'profile' | 'progress' | 'blocks' | 'readiness' | 'logs'>;

/** Napi edzés. Hiányos felmérésnél null: ilyenkor nincs elég adat személyre szabott tervhez. */
export function generateWorkout(state: GeneratorState, date: string, type: WorkoutType, minutesOverride?: number): Workout | null {
  const { profile, progress } = state;
  if (!isComplete(profile) || !progress) return null;
  const level = effectiveLevel(profile);
  const rand = rng(`${date}:${type}`);
  const limits = activeRestrictions(profile, state.blocks, date);
  const ok = (id: string) => isAllowed(id, limits, state.blocks, date);
  const notes: string[] = [];
  const light = type === 'mobility' || type === 'recovery';
  const reduced = state.readiness !== 'normal' && !light;

  const minutes = Math.min(minutesOverride ?? profile.minutes, profile.minutes);
  const budget = minutes * 60 * (reduced ? 0.75 : 1);
  if (reduced) notes.push('Legutóbb nagyon elfáradtál, ezért ma rövidebb az edzés és kevesebb a sorozat.');

  const take = (ids: string[], section: 'warmup' | 'cooldown', target: number) => {
    const out: PlanItem[] = [];
    for (const id of ids) {
      if (!ok(id) || out.some((i) => i.exerciseId === id)) continue;
      const item: PlanItem = { exerciseId: id, section, sets: 1, amount: getExercise(id).base, rest: 0 };
      if (out.length && totalSeconds([...out, item]) > target) continue;
      out.push(item);
    }
    return out;
  };
  // Reggel hosszabb bemelegítés, este hosszabb levezetés.
  const early = profile.timeOfDay === 'morning', late = profile.timeOfDay === 'evening';
  const warm = take(WARM[type], 'warmup', Math.min(300, Math.max(130, budget * (early ? 0.2 : 0.16))));
  const coolIds = [...COOL[type]];
  if (profile.activity === 'sitting' && coolIds.includes('hip-flexor')) coolIds.unshift('hip-flexor');
  if (late || light) coolIds.unshift('breathing');
  coolIds.push('knees-to-chest', 'side-bend');
  const cool = take(coolIds, 'cooldown', light ? 120 : Math.min(330, Math.max(110, budget * (late ? 0.19 : 0.15))));
  // A légzés mindig a legvégére kerül.
  cool.sort((a, b) => Number(a.exerciseId === 'breathing') - Number(b.exerciseId === 'breathing'));

  const room = budget - totalSeconds(warm) - totalSeconds(cool);
  const main: PlanItem[] = [];
  const used = (id: string) => main.some((i) => i.exerciseId === id);

  if (light) {
    const cap = Math.min(room, type === 'recovery' ? 12 * 60 : 22 * 60);
    const inUse = new Set([...warm, ...cool].map((i) => i.exerciseId));
    const pool = shuffle(EXERCISES.filter((e) => (e.category === 'stretch' || ['cat-cow', 'good-morning', 'arm-circles'].includes(e.id)) && ok(e.id) && !inUse.has(e.id)), rand);
    for (const e of pool) {
      const item: PlanItem = { exerciseId: e.id, section: 'main', sets: 1, amount: e.base, rest: 5 };
      if (totalSeconds([...main, item]) <= cap) main.push(item);
    }
  } else {
    const maxItems = { beginner: 6, intermediate: 7, advanced: 8 }[level];
    const cardioPool = shuffle(ladder('cardio').filter((e) => e.tier <= progress.cardio.tier && ok(e.id)), rand);
    const missing = new Set<Pattern>();
    const seen = new Set<Pattern>();
    for (const p of SLOTS[type]!) {
      if (main.length >= maxItems) break;
      const st = progress[p];
      const second = seen.has(p);
      seen.add(p);
      const ex = p === 'cardio' ? cardioPool.find((e) => !used(e.id))
        : ladder(p).filter((e) => e.tier <= st.tier && ok(e.id) && !used(e.id)).pop();
      if (!ex) { if (!second) missing.add(p); continue; }
      const plan = prescribe(ex.id, second && p !== 'cardio' ? Math.min(st.step, 2) : st.step, level);
      const rest = minutes <= 15 && ex.category !== 'cardio' ? Math.round((plan.rest * 0.7) / 5) * 5 : plan.rest;
      let sets = reduced ? Math.max(1, plan.sets - 1) : plan.sets;
      const item = (n: number): PlanItem => ({ exerciseId: ex.id, section: 'main', sets: n, amount: plan.amount, rest });
      while (sets > 1 && totalSeconds([...main, item(sets)]) > room) sets--;
      if (totalSeconds([...main, item(sets)]) <= room && (sets > 1 || !main.length || p === 'cardio')) main.push(item(sets));
    }
    if (missing.size) notes.push('Néhány mozgás kimaradt, mert terhelné a megjelölt érzékeny területet.');

    // Kitöltés plusz sorozatokkal, de az első edzéseken és nehéz fizikai munka mellett nem.
    const settled = state.logs.length >= (level === 'beginner' ? 6 : 2);
    if (settled && !reduced && profile.activity !== 'physical') {
      const maxSets = level === 'beginner' ? 3 : 4;
      for (let added = true; added;) {
        added = false;
        for (const i of main) if (i.sets < maxSets && totalSeconds(main) + setSeconds(i.exerciseId, i.amount) + i.rest <= room) { i.sets++; added = true; }
      }
    } else if (!settled && minutes >= 30) notes.push('Az első edzések szándékosan rövidebbek, hogy biztonságosan kiderüljön, mennyit bírsz.');
    if (!main.length) return generateWorkout(state, date, 'mobility', minutesOverride);
  }

  const items = [...warm, ...main, ...cool];
  return { date, type, items, seconds: totalSeconds(items), notes };
}
