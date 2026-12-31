import { expect, it } from 'vitest';
import { poseAt, solve } from '../src/components/Figure';
import { EXERCISES } from '../src/data/exercises';
import { MOTIONS } from '../src/data/poses';

it('minden gyakorlatnak van animációja, és nem lóg ki a képből', () => {
  expect(Object.keys(MOTIONS).sort()).toEqual(EXERCISES.map((e) => e.id).sort());
  const bad = new Set<string>();
  for (const [id, m] of Object.entries(MOTIONS)) for (let t = 0; t < 8; t += 0.1) {
    const s = solve(poseAt(m, t), m.view !== 'side');
    const nums = [s.torso, ...s.arms, ...s.legs].flatMap((d) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((x) => [Number(x[1]), Number(x[2])]));
    nums.push([s.head[0], s.head[1] + 4], [s.head[0], s.head[1] - 5]);
    for (const [x, y] of nums) if (!(x >= 4 && x <= 196 && y >= -18 && y <= (m.view === 'top' ? 148 : 141.5))) bad.add(`${id} ${x},${y}`);
  }
  expect([...bad]).toEqual([]);
});
