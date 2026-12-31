import { useSyncExternalStore } from 'react';
import { EXERCISES } from '../data/exercises';
import type { AppState } from '../types';
import { today } from './date';
import { applyBreak } from './progression';

export const KEY = 'szemelyi-edzo:v1';
export const emptyState = (): AppState => ({
  version: 1, draft: {}, profile: null, assessment: null, testDraft: {}, progress: null, logs: [], blocks: [], readiness: 'normal', breakFor: null,
  weights: [], active: null, settings: { theme: 'system', sound: true, vibration: true },
});

const ids = new Set(EXERCISES.map((e) => e.id));
/** Betöltött vagy importált adat ellenőrzése. Hibás adatnál kivételt dob. */
export function parseState(json: string): AppState {
  const raw = JSON.parse(json) as Partial<AppState>;
  if (!raw || typeof raw !== 'object' || raw.version !== 1 || !Array.isArray(raw.logs) || !Array.isArray(raw.weights)) throw new Error('Nem ehhez az alkalmazáshoz tartozó mentés.');
  const s: AppState = { ...emptyState(), ...raw, settings: { ...emptyState().settings, ...raw.settings } };
  if (s.logs.some((l) => typeof l?.date !== 'string' || !Array.isArray(l.results) || !l.feedback || l.results.some((r) => !ids.has(r.exerciseId) || !Array.isArray(r.done)))) throw new Error('Sérült edzésnapló a mentésben.');
  if (s.active && (!Array.isArray(s.active.workout?.items) || s.active.workout.items.some((i) => !ids.has(i.exerciseId)))) s.active = null;
  return s;
}

function load(): AppState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
    return raw ? applyBreak(parseState(raw), today()) : emptyState();
  } catch {
    // A sérült adatot nem dobjuk el: külön kulcson megmarad.
    try { if (raw) localStorage.setItem(`${KEY}:serult`, raw); } catch { /* nincs tárhely */ }
    return emptyState();
  }
}

let state = load();
let saveFailed = false;
const listeners = new Set<() => void>();

export const getState = () => state;
export const didSaveFail = () => saveFailed;
export function setState(update: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
  state = { ...state, ...(typeof update === 'function' ? update(state) : update) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = true; }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useStore = () => useSyncExternalStore(subscribe, getState);

// Másik lapon történt módosítás átvétele.
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  try { state = e.newValue ? parseState(e.newValue) : emptyState(); listeners.forEach((l) => l()); } catch { /* marad a jelenlegi */ }
});
