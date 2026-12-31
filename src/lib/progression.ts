import { getExercise, ladder, maxTier } from '../data/exercises';
import type { AppState, Area, Assessment, Feedback, ItemResult, Level, PainBlock, Pattern, PatternState, Profile, ProgressMap, Restrictions, SessionLog, Severity } from '../types';
import { addDays, diffDays } from './date';
import { AREA_LABEL, PATTERN_LABEL } from './labels';
import { bmi, effectiveLevel } from './profile';

export const PATTERNS: Pattern[] = ['push', 'shoulder', 'pull', 'squat', 'lunge', 'hinge', 'calf', 'coreFront', 'coreSide', 'coreFlex', 'cardio'];
/** Ennyi lépés után jön a nehezebb változat. */
export const TIER_STEPS = 6;
export const MAX_STEP = 8;

const at = (tier: number, step = 0): PatternState => ({ tier, step });

/** Kezdő terhelés a szintfelmérésből. Hiányzó adatnál mindig a legkönnyebb fokról indul. */
export function initialProgress(profile: Profile, a: Assessment): ProgressMap {
  const level = effectiveLevel(profile);
  const cap = { beginner: 2, intermediate: 3, advanced: 4 }[level];
  const heavy = bmi(profile.weight, profile.height) >= 35;
  const untested = at(1, level === 'beginner' ? 0 : 2);
  const r = a.results;
  const pick = (v: number, table: [number, PatternState][]) => {
    let out = table[0][1];
    for (const [min, s] of table) if (v >= min) out = s;
    return out;
  };
  const clamp = (s: PatternState, c = cap): PatternState => {
    const tier = Math.min(s.tier, c);
    const step = tier < s.tier ? 0 : s.step;
    return at(tier, level === 'beginner' ? Math.min(step, 1) : step);
  };
  const upperCap = heavy ? Math.min(cap, 2) : cap;

  let push = untested;
  if (r.push.status === 'done') {
    const v = r.push.value;
    push = r.push.variant === 'pushup' ? pick(v, [[0, at(2, 0)], [5, at(2, 2)], [10, at(3)], [18, at(3, 2)], [25, at(4)]])
      : r.push.variant === 'knee-pushup' ? pick(v, [[0, at(1, 1)], [10, at(2)], [18, at(2, 2)]])
        : pick(v, [[0, at(1)], [12, at(1, 1)], [20, at(2)]]);
  }
  const squat = r.squat.status === 'done' ? pick(r.squat.value, [[0, at(1)], [12, at(1, 2)], [20, at(2)], [30, at(2, 2)], [40, at(3)]]) : untested;
  const lunge = r.lunge.status === 'done' ? pick(r.lunge.value, [[0, at(1)], [6, at(1, 2)], [10, at(2)], [16, at(2, 2)], [20, at(3)]]) : untested;
  const plank = r.plank.status === 'done' ? pick(r.plank.value, [[0, at(1)], [20, at(1, 2)], [40, at(2)], [60, at(2, 2)], [90, at(3)]]) : untested;
  // A kardió eredménye a megterhelés érzete: 1 nagyon könnyű … 5 abba kellett hagyni.
  const cardio = r.cardio.status === 'done' ? pick(6 - r.cardio.value, [[1, at(1)], [3, at(1, 1)], [4, at(2)], [5, at(2, 2)]]) : at(1);

  const p = clamp(push, upperCap), s = clamp(squat), l = clamp(lunge), c = clamp(plank, upperCap);
  const easier = (x: PatternState) => at(Math.max(1, x.tier - 1));
  return {
    push: p, shoulder: easier(p), pull: easier(p), squat: s, lunge: l, hinge: at(Math.min(s.tier, 2)),
    calf: at(l.tier >= 2 && level !== 'beginner' ? 2 : 1), coreFront: c, coreSide: easier(c), coreFlex: easier(c),
    cardio: clamp(cardio, profile.redFlag ? 1 : cap),
  };
}

export function prescribe(exerciseId: string, step: number, level: Level) {
  const e = getExercise(exerciseId);
  const s = Math.max(0, Math.min(MAX_STEP, step));
  const units = s < 3 ? s : s - 2; // 0,1,2 | +1 sorozat: 1,2,3,4…
  const sets = (level === 'beginner' ? 2 : 3) + (s >= 3 ? 1 : 0);
  const rest = e.category === 'cardio'
    ? { beginner: 30, intermediate: 20, advanced: 15 }[level]
    : { beginner: 75, intermediate: 60, advanced: 45 }[level] + (e.tier >= 3 ? 15 : 0);
  return { sets, amount: e.base + e.inc * units, rest };
}

export function shift(p: Pattern, s: PatternState, delta: number, canTierUp = true): PatternState {
  let { tier, step } = s;
  step += delta;
  if (step >= TIER_STEPS && canTierUp && tier < maxTier(p)) return at(tier + 1);
  if (step < 0) return tier > 1 ? at(tier - 1, 3) : at(1);
  return at(tier, Math.min(step, canTierUp ? MAX_STEP : TIER_STEPS - 1));
}

export const score = (m: ProgressMap) => {
  let sum = 0, max = 0;
  for (const p of PATTERNS) { sum += (m[p].tier - 1) * TIER_STEPS + m[p].step; max += (maxTier(p) - 1) * TIER_STEPS + MAX_STEP; }
  return Math.round((sum / max) * 1000) / 10;
};

/** Állandó korlátozások és az aktív, fájdalom miatti ideiglenes tiltások együtt. */
export function activeRestrictions(profile: Profile, blocks: PainBlock[], date: string): Restrictions {
  const out: Restrictions = { ...profile.restrictions };
  for (const b of blocks) if (b.area && b.until >= date && out[b.area] !== 'severe') out[b.area] = b.severity ?? 'mild';
  return out;
}
export function isAllowed(exerciseId: string, r: Restrictions, blocks: PainBlock[] = [], date = ''): boolean {
  if (blocks.some((b) => b.exerciseId === exerciseId && b.until >= date)) return false;
  const { loads } = getExercise(exerciseId);
  return (Object.entries(r) as [Area, Severity][]).every(([a, sev]) => (loads[a] ?? 0) <= (sev === 'severe' ? 0 : 1));
}

/** Könnyebb változat ugyanarra a mozgásmintára; fájdalomnál a fájó területet teljesen kíméli. */
export function alternativeFor(exerciseId: string, r: Restrictions, blocks: PainBlock[], date: string, painArea?: Area): string | null {
  const e = getExercise(exerciseId);
  if (!e.pattern) return null;
  const limits = painArea ? { ...r, [painArea]: 'severe' as const } : r;
  const ok = ladder(e.pattern).filter((x) => x.id !== e.id && isAllowed(x.id, limits, blocks, date) && x.tier <= e.tier && (painArea || x.tier < e.tier));
  return ok.length ? ok[ok.length - 1].id : null;
}

export const ratioOf = (r: ItemResult) => r.done.reduce((a, b) => a + b, 0) / Math.max(1, r.plannedSets * r.plannedAmount);

export interface Outcome { progress: ProgressMap; blocks: PainBlock[]; readiness: AppState['readiness']; changes: string[] }

/** Az edzés eredménye és a visszajelzés alapján módosítja a következő edzéseket. */
export function adapt(state: Pick<AppState, 'progress' | 'blocks' | 'readiness' | 'logs'>, profile: Profile, date: string, results: ItemResult[], fb: Feedback): Outcome {
  const progress: ProgressMap = { ...state.progress! };
  let blocks = state.blocks.filter((b) => b.until >= date);
  const changes: string[] = [];
  const level = effectiveLevel(profile);
  const main = results.filter((r) => r.section === 'main');
  const painful = results.filter((r) => r.issue === 'pain');
  const areas = new Set<Area>([...fb.pain, ...painful.flatMap((r) => (r.painArea ? [r.painArea] : []))]);

  for (const r of painful) {
    blocks = [...blocks.filter((b) => b.exerciseId !== r.exerciseId), { exerciseId: r.exerciseId, until: addDays(date, 14) }];
    changes.push(`${getExercise(r.exerciseId).name}: fájdalom miatt 14 napig kimarad.`);
  }
  for (const area of areas) {
    const repeated = state.logs.some((l) => diffDays(l.date, date) <= 30 && l.id && (l.feedback.pain.includes(area) || l.results.some((r) => r.painArea === area)));
    blocks = [...blocks.filter((b) => b.area !== area), { area, severity: repeated ? 'severe' : 'mild', until: addDays(date, repeated ? 30 : 7) }];
    changes.push(repeated
      ? `${AREA_LABEL[area]}: ismétlődő fájdalom, 30 napig teljesen kíméljük. Beszélj orvossal vagy gyógytornásszal.`
      : `${AREA_LABEL[area]}: 7 napig csak kíméletes gyakorlatok jönnek.`);
  }

  for (const p of PATTERNS) {
    const group = main.filter((r) => getExercise(r.exerciseId).pattern === p);
    if (!group.length) continue;
    const topTier = Math.max(...group.map((r) => getExercise(r.exerciseId).tier));
    // Kardiónál az összes gyakorlat számít, erősítésnél a legnehezebb változat.
    const key = p === 'cardio' ? group : group.filter((r) => getExercise(r.exerciseId).tier === topTier);
    const ratio = key.reduce((s, r) => s + ratioOf(r), 0) / key.length;
    const attempted = group.some((r) => r.done.length > 0 || r.issue);
    if (!attempted) continue;

    const touchesPain = group.some((r) => [...areas].some((a) => getExercise(r.exerciseId).loads[a]));
    let delta = 0;
    if (group.some((r) => r.issue === 'pain')) delta = -2;
    else if (touchesPain || group.some((r) => r.issue === 'hard') || ratio < 0.7 || fb.rpe >= 9) delta = -1;
    else if (fb.completed === 'yes' && !areas.size && ratio >= 0.95 && fb.rpe <= 7 && fb.fatigue <= 3) delta = fb.rpe <= 4 && level !== 'beginner' ? 2 : 1;
    if (!delta) continue;

    const before = progress[p];
    // Ha korlátozás miatt könnyebb változatot végzett, abból nem léphet nehezebb fokra.
    // Egészségügyi figyelmeztetésnél a kardió az első fokon marad.
    const canTierUp = (p === 'cardio' || topTier >= before.tier) && !(profile.redFlag && p === 'cardio');
    const after = shift(p, before, delta, canTierUp);
    if (after.tier === before.tier && after.step === before.step) continue;
    progress[p] = after;
    if (after.tier > before.tier) changes.push(`${PATTERN_LABEL[p]}: nehezebb változat következik (${ladder(p).find((e) => e.tier === after.tier)!.name}).`);
    else if (after.tier < before.tier) changes.push(`${PATTERN_LABEL[p]}: könnyebb változatra váltunk.`);
    else if (delta < 0) changes.push(`${PATTERN_LABEL[p]}: kisebb terhelés legközelebb.`);
    else changes.push(`${PATTERN_LABEL[p]}: ${before.step < 3 && after.step >= 3 ? 'eggyel több sorozat' : 'kicsit több ismétlés vagy idő'} legközelebb.`);
  }

  const exhausted = fb.fatigue >= 5 || fb.rpe >= 9 || (fb.completed === 'no' && fb.fatigue >= 4);
  const readiness = !exhausted ? 'normal' : state.readiness === 'normal' ? 'reduced' : 'recovery';
  if (readiness === 'reduced') changes.push('A következő edzés rövidebb és könnyebb lesz.');
  if (readiness === 'recovery') changes.push('A következő alkalom aktív regeneráció lesz.');
  if (!changes.length) changes.push('A terhelés változatlan marad a következő edzésen.');
  return { progress, blocks, readiness, changes };
}

/** Hosszabb kihagyás után visszavesz a terhelésből, kihagyásonként egyszer. */
export function applyBreak(s: AppState, date: string): AppState {
  const last = s.logs[s.logs.length - 1] as SessionLog | undefined;
  if (!last || !s.progress) return s;
  const gap = diffDays(last.date, date);
  if (gap <= 10) return s;
  const wanted = gap > 21 ? 4 : 2;
  const [id, taken] = (s.breakFor ?? '').split('|');
  const already = id === last.id ? Number(taken) : 0;
  if (already >= wanted) return s;
  const progress = { ...s.progress };
  for (const p of PATTERNS) for (let i = already; i < wanted; i++) progress[p] = shift(p, progress[p], -1);
  return { ...s, progress, breakFor: `${last.id}|${wanted}` };
}
