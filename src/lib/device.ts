import { useEffect, useRef, useState } from 'react';
import { isNative, keepAwake } from './native';
import { getState } from './store';

let ctx: AudioContext | null = null;
/** A böngészők csak érintés után engedik a hangot, ezért az edzés indításakor hívjuk. */
export function unlockAudio() {
  try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); } catch { /* nincs hang */ }
}
export function cue(kind: 'tick' | 'go' | 'rest') {
  const { sound, vibration } = getState().settings;
  if (vibration) navigator.vibrate?.(kind === 'tick' ? 40 : kind === 'go' ? 250 : [120, 80, 120]);
  if (!sound || !ctx || ctx.state !== 'running') return;
  const o = ctx.createOscillator(), g = ctx.createGain(), len = kind === 'tick' ? 0.09 : 0.32, t = ctx.currentTime;
  o.frequency.value = { tick: 660, go: 990, rest: 495 }[kind];
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}

/**
 * Visszaszámláló a rendszeróra alapján, így háttérben vagy lezárt képernyőnél sem csúszik el.
 * A `key` változása újraindítja. A hátralévő másodpercet adja vissza.
 */
export function useCountdown(key: string, seconds: number, running: boolean, onDone: () => void, onTime?: (ms: number) => void) {
  const [state, setLeft] = useState({ key, left: seconds });
  const ref = useRef({ key, left: seconds, done: false, tick: 0 });
  const cb = useRef({ onDone, onTime });
  cb.current = { onDone, onTime };
  if (ref.current.key !== key) ref.current = { key, left: seconds, done: false, tick: 0 };
  useEffect(() => {
    if (!running) return;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now(), d = Math.max(0, now - last), r = ref.current;
      last = now;
      cb.current.onTime?.(d);
      if (r.done) return;
      r.left -= d / 1000;
      const s = Math.ceil(r.left);
      if (s <= 3 && s >= 1 && s !== r.tick) { r.tick = s; cue('tick'); }
      setLeft({ key: r.key, left: Math.max(0, r.left) });
      if (r.left <= 0) { r.done = true; cb.current.onDone(); }
    }, 100);
    return () => clearInterval(id);
  }, [key, running]);
  const add = (s: number) => { ref.current.left += s; ref.current.tick = 0; setLeft({ key, left: ref.current.left }); };
  return { left: state.key === key ? state.left : seconds, add };
}

export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (on && isNative) { keepAwake(true); return () => keepAwake(false); }
    if (!on || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null, dead = false;
    const get = () => { if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').then((l) => { if (dead) void l.release(); else lock = l; }).catch(() => {}); };
    get();
    document.addEventListener('visibilitychange', get);
    return () => { dead = true; document.removeEventListener('visibilitychange', get); void lock?.release().catch(() => {}); };
  }, [on]);
}

interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
let installEvent: InstallEvent | null = null;
const subs = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e as InstallEvent; subs.forEach((f) => f()); });
  window.addEventListener('appinstalled', () => { installEvent = null; subs.forEach((f) => f()); });
}
export function useInstall() {
  const [, bump] = useState(0);
  useEffect(() => { const f = () => bump((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  const standalone = isNative || matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  return { standalone, install: installEvent ? async () => { const e = installEvent!; await e.prompt(); await e.userChoice; installEvent = null; bump((n) => n + 1); } : null };
}
