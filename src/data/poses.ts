/**
 * Kétdimenziós csontváz-animációk. Egy póz a csípőt, a törzs irányát és a kéz/láb célpontjait adja meg,
 * a könyök és a térd helyét inverz kinematika számolja, így a támaszpontok nem csúsznak.
 * Oldalnézetben az alak jobbra néz. A padló y = 140.
 */
export type P2 = [number, number];
export interface Pose {
  hip: P2;
  /** A törzs iránya a csípőtől a vállig, fokban (-90 = felfelé). */
  torso: number;
  head: number;
  hands: [P2, P2];
  feet: [P2, P2];
  elbow: [number, number];
  knee: [number, number];
  foot: [number, number];
  /** A gerinc íve. */
  curve: number;
  /** Váll emelése. */
  lift: number;
}
export interface Motion { view: 'side' | 'front' | 'top'; wall?: number; linear?: boolean; frames: [Pose, number][] }

const G = 135;
type Patch = Partial<Omit<Pose, 'foot'>> & { foot?: number | [number, number] };
const make = (base: Pose, o: Patch = {}): Pose => {
  const foot = typeof o.foot === 'number' ? [o.foot, o.foot] as [number, number] : o.foot ?? base.foot;
  return { ...base, ...o, head: o.head ?? o.torso ?? base.head, foot };
};
const S: Pose = { hip: [100, 71.2], torso: -90, head: -90, hands: [[103, 71], [97, 71]], feet: [[101, G], [99, G]], elbow: [1, 1], knee: [-1, -1], foot: [0, 0], curve: 0, lift: 0 };
const F: Pose = { ...S, hands: [[118, 70], [82, 70]], feet: [[109, G], [91, G]], elbow: [-1, 1], knee: [-1, 1], foot: [65, 115] };
const st = (o: Patch = {}) => make(S, o);
const fr = (o: Patch = {}) => make(F, o);
/** Egyenes test a bokától a vállig. */
const body = (ax: number, ay: number, sx: number, sy: number): Pick<Pose, 'hip' | 'torso' | 'head' | 'feet'> => {
  const k = 63.75 / Math.hypot(sx - ax, sy - ay), hip: P2 = [ax + (sx - ax) * k, ay + (sy - ay) * k];
  const torso = (Math.atan2(sy - hip[1], sx - hip[0]) * 180) / Math.PI;
  return { hip, torso, head: torso, feet: [[ax, ay], [ax, ay]] };
};
const both = (x: number, y: number): [P2, P2] => [[x, y], [x, y]];

const PLANK = st({ ...body(42, 128, 140, 97), hands: [[141, G], [138, G]], foot: 90 });
const LOW = st({ ...body(42, 128, 144.5, 121), hands: [[141, G], [138, G]], foot: 90 });
const ELBOW = st({ ...body(28, 128, 130, 115), hands: [[150, G], [148, G]], foot: 90 });
const KNEE_HI = st({ hip: [96, 118], torso: -32, hands: [[131, G], [128, G]], feet: both(39, 124), foot: 200 });
const KNEE_LO = st({ hip: [100.4, 128], torso: -11, hands: [[131, G], [128, G]], feet: both(39, 124), foot: 200 });
const KPLANK = st({ hip: [91.6, 126], torso: -16, hands: [[150, G], [148, G]], feet: both(33, 124), foot: 200 });
const QUAD = st({ hip: [78, 103], torso: -10, hands: [[118, G], [115, G]], feet: [[47, G], [45, G]], foot: 180 });
const PIKE = st({ hip: [96, 71], torso: 44, hands: [[146, 134], [143, 134]], feet: [[71, 128], [69, 128]], foot: 60 });
const PRONE = st({ hip: [90, 131], torso: 0, hands: [[168, 131], [166, 131]], feet: both(27, 131), foot: 180 });
const SUPINE = st({ hip: [98, 131], torso: 180, hands: [[97, 134], [96, 134]], feet: [[136, G], [133, G]] });
const BRIDGE = make(SUPINE, { hip: [95, 114], torso: 155, head: 180 });
const TABLE = make(SUPINE, { hands: [[60, 92], [57, 92]], feet: [[130, 100], [128, 100]], foot: -30 });
const SQUAT = st({ hip: [76, 108], torso: -58, head: -70, hands: [[136, 72], [133, 72]] });
const HIPS = both(104, 65);
const SPLIT = st({ hip: [94, 80], hands: HIPS.map(([, y]) => [98, y + 8]) as [P2, P2], feet: [[125, G], [62, 129]], foot: [0, 50] });
const LUNGE = make(SPLIT, { hip: [95, 104], hands: both(99, 98), feet: [[125, G], [58, 127]], foot: [0, 60] });
const TOP = fr({ foot: [90, 90], feet: [[108, G], [92, G]] });

const m = (view: Motion['view'], frames: [Pose, number][], o: Partial<Motion> = {}): Motion => ({ view, frames, ...o });
const swap = <T,>([a, b]: [T, T]): [T, T] => [b, a];
/** Oldalcsere elölnézetben. */
const mirror = (p: Pose): Pose => {
  const f = ([x, y]: P2): P2 => [200 - x, y];
  return { ...p, hip: f(p.hip), torso: -180 - p.torso, head: -180 - p.head, hands: [f(p.hands[1]), f(p.hands[0])], feet: [f(p.feet[1]), f(p.feet[0])], foot: [180 - p.foot[1], 180 - p.foot[0]], elbow: [-p.elbow[1], -p.elbow[0]], knee: [-p.knee[1], -p.knee[0]] };
};
/** Oldalcsere oldalnézetben: a közeli és a távoli végtag szerepet cserél. */
const other = (p: Pose): Pose => ({ ...p, hands: swap(p.hands), feet: swap(p.feet), foot: swap(p.foot) });

const step = (footX: number, footY: number) => st({ feet: [[footX, footY], [99, G]], hands: [[86, 64], [120, 60]] });
const WIDE = fr({ feet: [[138, G], [62, G]], hip: [100, 80], hands: [[104, 58], [96, 58]] });
const JACK = fr({ hip: [106, 74], feet: [[130, G], [88, G]], hands: [[126, -5], [86, -5]], elbow: [1, -1] });
const SKATE = fr({ hip: [122, 84], torso: -80, feet: [[128, G], [142, 129]], hands: [[112, 62], [98, 66]], knee: [-1, -1] });

export const MOTIONS: Record<string, Motion> = {
  'wall-pushup': m('side', [[st({ ...body(95, G, 117, 35), hands: both(156, 48) }), 1.4], [st({ ...body(95, G, 137, 41), hands: both(156, 48) }), 1.2]], { wall: 160 }),
  'knee-pushup': m('side', [[KNEE_HI, 1.4], [KNEE_LO, 1.2]]),
  pushup: m('side', [[PLANK, 1.4], [LOW, 1.2]]),
  'close-pushup': m('side', [[PLANK, 2], [LOW, 1.2]]),
  'archer-pushup': m('side', [[make(PLANK, { hands: [[134, G], [160, G]] }), 1.6], [make(LOW, { hands: [[134, G], [174, G]] }), 1.4]]),

  'wall-angel': m('front', [[fr({ hands: [[132, 14], [68, 14]], elbow: [1, -1] }), 1.6], [fr({ hands: [[121, -5], [79, -5]], elbow: [1, -1] }), 1.6]], { wall: -1 }),
  'kneeling-tap': m('side', [[QUAD, 0.6], [make(QUAD, { hands: [[124, 106], [115, G]] }), 0.6], [QUAD, 0.6], [make(QUAD, { hands: [[118, G], [124, 106]] }), 0.6]]),
  'plank-tap': m('side', [[PLANK, 0.6], [make(PLANK, { hands: [[147, 108], [138, G]] }), 0.6], [PLANK, 0.6], [make(PLANK, { hands: [[141, G], [147, 108]] }), 0.6]]),
  'pike-pushup': m('side', [[PIKE, 1.4], [make(PIKE, { hip: [103, 75], torso: 50 }), 1.2]]),

  'prone-w': m('top', [[make(TOP, { hands: [[134, 20], [66, 20]], elbow: [1, -1] }), 1.2], [make(TOP, { hands: [[126, 27], [74, 27]], elbow: [1, -1] }), 1.4]]),
  superman: m('side', [[PRONE, 1.2], [make(PRONE, { torso: -10, head: -14, hands: [[167, 110], [165, 110]], feet: both(29, 117) }), 1.4]]),
  swimmer: m('side', [[make(PRONE, { torso: -7, hands: [[167, 108], [167, 128]], feet: [[27, 129], [30, 114]] }), 0.8], [make(PRONE, { torso: -7, hands: [[167, 128], [167, 108]], feet: [[30, 114], [27, 129]] }), 0.8]]),
  'snow-angel': m('top', [[make(TOP, { hands: [[113, -7], [87, -7]] }), 1], [make(TOP, { hands: [[150, 30], [50, 30]] }), 1], [make(TOP, { hands: [[122, 70], [78, 70]] }), 1], [make(TOP, { hands: [[150, 30], [50, 30]] }), 1]], { linear: true }),

  'half-squat': m('side', [[S, 1.2], [st({ hip: [85, 91], torso: -66, head: -76, hands: [[137, 58], [134, 58]] }), 1.2]]),
  squat: m('side', [[S, 1.3], [SQUAT, 1.2]]),
  'pause-squat': m('side', [[S, 2.2], [SQUAT, 1.8], [make(SQUAT, { hip: [76, 109] }), 1.2]]),
  'cossack-squat': m('front', [[WIDE, 1.4], [fr({ hip: [124, 107], feet: [[138, G], [62, G]], hands: [[128, 88], [118, 88]] }), 1.4]]),

  'split-squat': m('side', [[SPLIT, 1.2], [make(SPLIT, { hip: [94, 94], hands: both(98, 88) }), 1.2]]),
  'reverse-lunge': m('side', [[st({ hip: [122, 71.2], hands: both(126, 65), feet: [[124, G], [121, G]] }), 0.7], [st({ hip: [112, 80], hands: both(116, 73), feet: [[125, G], [88, 122]], foot: [0, 40] }), 0.6], [LUNGE, 1], [st({ hip: [112, 80], hands: both(116, 73), feet: [[125, G], [88, 122]], foot: [0, 40] }), 0.6]]),
  'side-lunge': m('front', [[fr({ hip: [79, 71.2], feet: [[88, G], [70, G]], hands: [[90, 58], [70, 58]] }), 1.1], [fr({ hip: [124, 105], torso: -84, feet: [[142, G], [70, G]], hands: [[132, 86], [122, 86]] }), 1.2]]),
  'knee-drive-lunge': m('side', [[LUNGE, 0.9], [st({ hip: [112, 80], hands: both(116, 73), feet: [[125, G], [88, 122]], foot: [0, 40] }), 0.5], [st({ hip: [122, 71.2], hands: both(126, 65), feet: [[124, G], [142, 106]] }), 1], [st({ hip: [112, 80], hands: both(116, 73), feet: [[125, G], [88, 122]], foot: [0, 40] }), 0.5]]),

  'glute-bridge': m('side', [[SUPINE, 1.2], [BRIDGE, 1.4]]),
  'march-bridge': m('side', [[BRIDGE, 0.6], [make(BRIDGE, { head: 180, feet: [[128, 100], [133, G]] }), 0.7], [BRIDGE, 0.6], [make(BRIDGE, { head: 180, feet: [[136, G], [128, 100]] }), 0.7]]),
  'single-bridge': m('side', [[make(SUPINE, { feet: [[150, 96], [133, G]], foot: [-50, 0] }), 1.2], [make(BRIDGE, { head: 180, feet: [[150, 84], [133, G]], foot: [-50, 0] }), 1.3]]),
  'single-rdl': m('side', [[st({ feet: [[101, G], [94, 131]] }), 1.4], [st({ hip: [94, 73], torso: -8, head: -4, hands: [[134, 107], [131, 107]], feet: [[101, G], [32, 74]], foot: [0, 110] }), 1.4]]),
  'calf-raise': m('side', [[st({ hands: [[138, 44], [97, 71]] }), 1], [st({ hip: [100, 64.3], hands: [[138, 38], [97, 64]], feet: [[101, 128], [99, 128]], foot: 42 }), 1.2]], { wall: 143 }),
  'single-calf': m('side', [[st({ hands: [[138, 44], [97, 71]], feet: [[84, 112], [99, G]], foot: [60, 0] }), 1], [st({ hip: [100, 64.3], hands: [[138, 38], [97, 64]], feet: [[84, 105], [99, 128]], foot: [60, 42] }), 1.4]], { wall: 143 }),

  'knee-plank': m('side', [[KPLANK, 2], [make(KPLANK, { hip: [91.6, 124.5], torso: -14 }), 2]]),
  plank: m('side', [[ELBOW, 2], [make(ELBOW, { curve: -2 }), 2]]),
  'high-plank-reach': m('side', [[PLANK, 0.8], [make(PLANK, { hands: [[179, 90], [138, G]] }), 0.9], [PLANK, 0.8], [make(PLANK, { hands: [[141, G], [179, 90]] }), 0.9]]),
  'body-saw': m('side', [[st({ ...body(22, 128, 122, 116), hands: [[150, G], [148, G]], foot: 90 }), 1.3], [st({ ...body(36, 128, 138, 115), hands: [[150, G], [148, G]], foot: 90 }), 1.3]]),
  'bird-dog': m('side', [[QUAD, 0.8], [make(QUAD, { hands: [[157, 90], [115, G]], feet: [[47, G], [17, 98]] }), 1.2], [QUAD, 0.8], [make(QUAD, { hands: [[118, G], [157, 90]], feet: [[17, 98], [45, G]] }), 1.2]]),
  'knee-side-plank': m('side', [[make(KPLANK, { hands: [[130, 77], [150, G]] }), 2], [make(KPLANK, { hip: [91.6, 124.5], torso: -14, hands: [[130, 76], [150, G]] }), 2]]),
  'side-plank': m('side', [[make(ELBOW, { ...body(28, 131, 130, 115), hands: [[130, 76], [150, G]], foot: 0 }), 2], [make(ELBOW, { ...body(28, 131, 130, 114), hands: [[130, 75], [150, G]], foot: 0 }), 2]]),
  'side-plank-dip': m('side', [[make(ELBOW, { ...body(28, 131, 130, 115), hands: [[130, 76], [150, G]], foot: 0 }), 1.2], [make(ELBOW, { ...body(28, 131, 130, 115), hip: [92, 131], torso: -22, hands: [[130, 77], [150, G]], foot: 0 }), 1.2]]),
  'dead-bug': m('side', [[TABLE, 0.8], [make(TABLE, { hands: [[21, 118], [57, 92]], feet: [[130, 100], [158, 124]] }), 1.3], [TABLE, 0.8], [make(TABLE, { hands: [[60, 92], [21, 118]], feet: [[158, 124], [128, 100]] }), 1.3]]),
  'reverse-crunch': m('side', [[make(TABLE, { hands: SUPINE.hands }), 1.2], [make(TABLE, { hip: [94, 121], torso: 166, head: 180, hands: SUPINE.hands, feet: [[97, 78], [95, 78]], foot: -70 }), 1.1]]),
  'leg-lower': m('side', [[make(SUPINE, { feet: [[104, 69], [102, 69]], foot: -60 }), 2], [make(SUPINE, { feet: [[156, 109], [154, 109]], foot: -20 }), 1.2]]),
  'hollow-hold': m('side', [[make(SUPINE, { torso: 192, hands: [[23, 106], [21, 107]], feet: [[157, 110], [155, 111]], foot: -20 }), 1.6], [make(SUPINE, { torso: 194, hands: [[24, 102], [22, 103]], feet: [[156, 107], [154, 108]], foot: -20 }), 1.6]]),

  march: m('side', [[step(105, 114), 0.55], [S, 0.35], [other(step(105, 114)), 0.55], [S, 0.35]]),
  boxing: m('side', [[st({ hip: [98, 74], torso: -84, hands: [[118, 38], [114, 40]], feet: [[116, G], [80, G]] }), 0.35], [st({ hip: [101, 74], torso: -80, hands: [[147, 34], [114, 40]], feet: [[116, G], [80, G]] }), 0.3], [st({ hip: [98, 74], torso: -84, hands: [[118, 38], [114, 40]], feet: [[116, G], [80, G]] }), 0.35], [st({ hip: [101, 74], torso: -80, hands: [[118, 38], [147, 34]], feet: [[116, G], [80, G]] }), 0.3]]),
  'step-jack': m('front', [[F, 0.6], [JACK, 0.6], [F, 0.6], [mirror(JACK), 0.6]]),
  'high-knees-walk': m('side', [[step(118, 104), 0.5], [S, 0.3], [other(step(118, 104)), 0.5], [S, 0.3]]),
  'skater-step': m('front', [[SKATE, 0.9], [mirror(SKATE), 0.9]]),
  'slow-climber': m('side', [[PLANK, 0.6], [make(PLANK, { feet: [[101, 123], [42, 128]], foot: [15, 90] }), 0.7], [PLANK, 0.6], [make(PLANK, { feet: [[42, 128], [101, 123]], foot: [90, 15] }), 0.7]]),
  inchworm: m('side', [[st({ hip: [42, 71.2], hands: both(45, 71), feet: both(42, G) }), 0.9], [st({ hip: [34, 76], torso: 62, hands: both(66, 134), feet: both(42, G) }), 0.9], [st({ hip: [75, 76], torso: 40, hands: both(126, G), feet: both(42, 130), foot: 40 }), 0.9], [PLANK, 1], [st({ hip: [75, 76], torso: 40, hands: both(126, G), feet: both(42, 130), foot: 40 }), 0.9], [st({ hip: [34, 76], torso: 62, hands: both(66, 134), feet: both(42, G) }), 0.9]]),
  'step-burpee': m('side', [[st({ hip: [90, 71.2], hands: [[95, -6], [92, -6]], feet: both(91, G) }), 0.8], [st({ hip: [80, 110], torso: 0, hands: [[121, G], [118, G]], feet: both(95, G) }), 0.6], [st({ ...body(22, 128, 120, 97), hands: [[121, G], [118, G]], feet: [[22, 128], [95, 130]], foot: [90, 10] }), 0.6], [st({ ...body(22, 128, 120, 97), hands: [[121, G], [118, G]], foot: 90 }), 0.7], [st({ hip: [80, 110], torso: 0, hands: [[121, G], [118, G]], feet: both(95, G) }), 0.7]]),

  'easy-march': m('side', [[step(100, 122), 0.6], [S, 0.4], [other(step(100, 122)), 0.6], [S, 0.4]]),
  'arm-circles': m('side', Array.from({ length: 12 }, (_, i): [Pose, number] => { const a = Math.PI / 2 + (i * Math.PI) / 6, h = [100 + 39 * Math.cos(-a), 32.5 + 39 * Math.sin(-a)] as P2; return [st({ hands: [h, h] }), 0.2]; }), { linear: true }),
  'hip-circles': m('front', ([[109, 74], [100, 72], [91, 74], [100, 76]] as P2[]).map((hip): [Pose, number] => [fr({ hip, torso: -90 - (hip[0] - 100) * 1.2, head: -90, feet: [[116, G], [84, G]], hands: [[hip[0] + 11, 68], [hip[0] - 11, 68]], elbow: [-1, 1] }), 0.6])),
  'cat-cow': m('side', [[make(QUAD, { curve: -13, head: 45 }), 1.8], [make(QUAD, { curve: 9, head: -45 }), 1.8]]),
  'good-morning': m('side', [[st({ hands: HIPS }), 1.3], [st({ hip: [84, 77], torso: -22, hands: both(97, 80) }), 1.3]]),
  'ankle-rock': m('side', [[st({ hip: [100, 66], hands: [[138, 40], [97, 65]], feet: [[101, 128], [99, 128]], foot: 42 }), 1.1], [st({ hands: [[138, 44], [97, 71]], foot: -28 }), 1.1]], { wall: 143 }),
  'shoulder-roll': m('front', [[F, 0.8], [fr({ lift: 7, hands: [[118, 63], [82, 63]] }), 0.8], [fr({ lift: 3, hands: [[121, 66], [79, 66]] }), 0.6]]),

  'child-pose': m('side', [[st({ hip: [72, 118], torso: 12, head: 25, hands: [[149, G], [147, G]], feet: both(64, G), foot: 180, curve: -5 }), 2], [st({ hip: [71, 119], torso: 13, head: 27, hands: [[149, G], [147, G]], feet: both(64, G), foot: 180, curve: -8 }), 2]]),
  'hip-flexor': m('side', [[st({ hip: [94, 103], hands: both(110, 95), feet: [[128, G], [50, G]], foot: [0, 180] }), 2], [st({ hip: [105, 107], torso: -93, hands: both(118, 100), feet: [[128, G], [50, G]], foot: [0, 180] }), 2]]),
  hamstring: m('side', [[make(SUPINE, { hands: both(91, 110), feet: [[118, 72], [133, G]], foot: [-50, 0] }), 2], [make(SUPINE, { hands: both(88, 108), feet: [[102, 69], [133, G]], foot: [-70, 0] }), 2]]),
  'figure-four': m('side', [[make(SUPINE, { hands: both(92, 114), feet: [[112, 101], [130, 104]], foot: [-90, -30] }), 2], [make(SUPINE, { hands: both(88, 112), feet: [[104, 99], [122, 102]], foot: [-90, -30] }), 2]]),
  cobra: m('side', [[make(PRONE, { hip: [85, 131], torso: -28, hands: both(122, G), feet: both(22, 131), curve: 4 }), 2], [make(PRONE, { hip: [85, 131], torso: -44, head: -65, hands: both(122, G), feet: both(22, 131), curve: 6 }), 2]]),
  'down-dog': m('side', [[PIKE, 2], [make(PIKE, { hip: [95, 71], torso: 46 }), 2]]),
  'thread-needle': m('side', [[make(QUAD, { hands: [[118, 57], [115, G]] }), 1.6], [make(QUAD, { torso: 14, head: 30, hands: [[92, 133], [146, G]] }), 2]]),
  'side-bend': m('front', [[fr({ feet: [[114, G], [86, G]], hands: [[118, 70], [86, -6]], elbow: [-1, -1] }), 1.6], [fr({ hip: [97, 73], torso: -66, feet: [[114, G], [86, G]], hands: [[132, 72], [134, 10]], elbow: [-1, -1] }), 2]]),
  'knees-to-chest': m('side', [[make(SUPINE, { hands: both(80, 109), feet: both(104, 102), foot: -30 }), 1.6], [make(SUPINE, { hip: [97, 129], torso: 177, head: 180, hands: both(76, 109), feet: both(97, 100), foot: -30 }), 1.8]]),
  'chest-open': m('side', [[st({ hands: both(88, 69) }), 1.8], [st({ torso: -95, head: -100, hands: both(72, 61), curve: 4 }), 2]]),
  'calf-stretch': m('side', [[st({ hip: [94, 84], torso: -72, hands: both(144, 50), feet: [[118, G], [56, G]] }), 1.8], [st({ hip: [99, 85], torso: -70, hands: both(145, 50), feet: [[118, G], [61, G]] }), 1.8]], { wall: 150 }),
  breathing: m('side', [[make(SUPINE, { hands: both(86, 121), curve: 0 }), 2.5], [make(SUPINE, { hands: both(86, 115), curve: 10 }), 3.2]]),
};
