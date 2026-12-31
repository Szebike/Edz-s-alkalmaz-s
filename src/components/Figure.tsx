import { useEffect, useMemo, useRef, useState } from 'react';
import { MOTIONS, type Motion, type P2, type Pose } from '../data/poses';

const TORSO = 40, ARM = 20, LEG = 32;
const rad = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lp = (a: P2, b: P2, t: number): P2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const l2 = (a: [number, number], b: [number, number], t: number): [number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

export function mix(a: Pose, b: Pose, t: number): Pose {
  return {
    hip: lp(a.hip, b.hip, t), torso: lerp(a.torso, b.torso, t), head: lerp(a.head, b.head, t),
    hands: [lp(a.hands[0], b.hands[0], t), lp(a.hands[1], b.hands[1], t)], feet: [lp(a.feet[0], b.feet[0], t), lp(a.feet[1], b.feet[1], t)],
    elbow: l2(a.elbow, b.elbow, t), knee: l2(a.knee, b.knee, t), foot: l2(a.foot, b.foot, t), curve: lerp(a.curve, b.curve, t), lift: lerp(a.lift, b.lift, t),
  };
}
export function poseAt(m: Motion, time: number): Pose {
  let t = time % m.frames.reduce((s, f) => s + f[1], 0);
  for (let i = 0; i < m.frames.length; i++) {
    const [pose, d] = m.frames[i];
    if (t <= d) { const k = t / d; return mix(pose, m.frames[(i + 1) % m.frames.length][0], m.linear ? k : k * k * (3 - 2 * k)); }
    t -= d;
  }
  return m.frames[0][0];
}
/** Kéttagú inverz kinematika: ízület és végpont helye. */
function limb(root: P2, target: P2, len: number, bend: number): [P2, P2] {
  const dx = target[0] - root[0], dy = target[1] - root[1];
  const d = Math.min(Math.max(Math.hypot(dx, dy), 4), len * 2 - 0.2), dir = Math.atan2(dy, dx), a = Math.acos(d / 2 / len) * bend;
  return [[root[0] + len * Math.cos(dir + a), root[1] + len * Math.sin(dir + a)], [root[0] + d * Math.cos(dir), root[1] + d * Math.sin(dir)]];
}
const path = (...p: P2[]) => 'M' + p.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L');

export function solve(p: Pose, front: boolean) {
  const u: P2 = [Math.cos(rad(p.torso)), Math.sin(rad(p.torso))], n: P2 = [-u[1], u[0]];
  const sh: P2 = [p.hip[0] + u[0] * TORSO, p.hip[1] + u[1] * TORSO - p.lift];
  const off = (c: P2, k: number): P2 => [c[0] + n[0] * k, c[1] + n[1] * k];
  const shoulders: [P2, P2] = front ? [off(sh, 11), off(sh, -11)] : [sh, sh];
  const hips: [P2, P2] = front ? [[p.hip[0] + 7, p.hip[1]], [p.hip[0] - 7, p.hip[1]]] : [p.hip, p.hip];
  const mid: P2 = off([(p.hip[0] + sh[0]) / 2, (p.hip[1] + sh[1]) / 2], p.curve * 2);
  const head: P2 = [sh[0] + Math.cos(rad(p.head)) * 16, sh[1] + p.lift * 0.8 + Math.sin(rad(p.head)) * 16];
  const arm = (i: 0 | 1) => { const [e, h] = limb(shoulders[i], p.hands[i], ARM, p.elbow[i]); return path(shoulders[i], e, h); };
  const leg = (i: 0 | 1) => { const [k, f] = limb(hips[i], p.feet[i], LEG, p.knee[i]); const a = rad(p.foot[i]); return path(hips[i], k, f, [f[0] + 9 * Math.cos(a), f[1] + (front ? 3 : 9) * Math.sin(a)]); };
  const f = (q: P2) => q.map((v) => v.toFixed(1)).join(' ');
  const torso = front
    ? `M${f(shoulders[0])}L${f(shoulders[1])}L${f(hips[1])}L${f(hips[0])}Z`
    : `M${f(p.hip)}Q${f(mid)} ${f(sh)}`;
  return { head, torso, arms: [arm(0), arm(1)], legs: [leg(0), leg(1)] };
}

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A gyakorlatot bemutató animált alak egy edzőszőnyegen. */
export function Figure({ id, playing = true, label }: { id: string; playing?: boolean; label?: string }) {
  const motion = MOTIONS[id];
  const front = motion.view !== 'side';
  const still = useMemo(() => motion.frames[Math.min(1, motion.frames.length - 1)][0], [motion]);
  const [pose, setPose] = useState<Pose>(still);
  const clock = useRef(0);
  useEffect(() => { clock.current = 0; setPose(still); }, [still]);
  useEffect(() => {
    if (!playing || reduced()) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      clock.current += Math.min(now - last, 100) / 1000;
      last = now;
      setPose(poseAt(motion, clock.current));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [motion, playing]);
  const s = solve(pose, front);
  return (
    <svg className="figure" viewBox="0 -22 200 172" role="img" aria-label={label ?? 'Gyakorlat bemutatása'}>
      {motion.view === 'top' ? <rect className="fig-mat" x="42" y="-20" width="116" height="168" rx="8" /> : <rect className="fig-mat" x="8" y="140" width="184" height="6" rx="3" />}
      {motion.wall === -1 && <rect className="fig-wall" x="30" y="-20" width="140" height="160" rx="4" />}
      {motion.wall !== undefined && motion.wall > 0 && <rect className="fig-wall" x={motion.wall} y="-20" width="9" height="160" rx="3" />}
      <g className={front ? 'fig-near' : 'fig-far'}><path d={s.legs[1]} /><path d={s.arms[1]} /></g>
      <g className="fig-near">
        <path d={s.legs[0]} />
        <path d={s.torso} className={front ? 'fig-chest' : 'fig-torso'} />
        <circle cx={s.head[0]} cy={s.head[1]} r="9" />
      </g>
      <g className="fig-near fig-top-arm"><path d={s.arms[0]} /></g>
    </svg>
  );
}
