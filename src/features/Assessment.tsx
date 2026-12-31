import { useState } from 'react';
import { Figure } from '../components/Figure';
import { ExerciseInfo, Icon, Options, Sheet, Stepper } from '../components/ui';
import { ladder } from '../data/exercises';
import { clock, today } from '../lib/date';
import { cue, unlockAudio, useCountdown, useWakeLock } from '../lib/device';
import { AREA_LABEL, AREAS, LEVEL_LABEL, PATTERN_LABEL } from '../lib/labels';
import { effectiveLevel } from '../lib/profile';
import { initialProgress, isAllowed } from '../lib/progression';
import type { Area, Assessment as Result, Profile, PushVariant, TestId, TestResult } from '../types';

const TESTS: { id: TestId; title: string; text: string; ex: string; max: number }[] = [
  { id: 'squat', title: 'Guggolás', text: 'Végezz annyi szabályos guggolást, amennyi kényelmesen megy. Állj meg, amikor még kettő belefért volna.', ex: 'squat', max: 60 },
  { id: 'push', title: 'Fekvőtámasz', text: 'Válaszd ki a hozzád illő változatot, és végezz annyit, amennyi szép kivitelben megy. Kettőt hagyj magadban.', ex: 'pushup', max: 60 },
  { id: 'lunge', title: 'Kitörés', text: 'Lépj hátra kitörésbe. Számold az egyik lábbal végzett ismétléseket, és mindkét lábbal ugyanannyit csinálj.', ex: 'reverse-lunge', max: 40 },
  { id: 'plank', title: 'Plank', text: 'Tartsd ki alkartámaszban, amíg a derekad egyenes marad. A 90 másodperc a felső határ.', ex: 'plank', max: 90 },
  { id: 'cardio', title: 'Állóképesség', text: 'Járj helyben élénk térdemeléssel két percig. Ha nem kapsz levegőt, lassíts vagy hagyd abba.', ex: 'high-knees-walk', max: 120 },
];
const VARIANTS: [PushVariant, string][] = [['wall-pushup', 'Falnál'], ['knee-pushup', 'Térdelve'], ['pushup', 'Teljes']];

type Stage = 'intro' | 'warm' | 'test' | 'timing' | 'result' | 'rest' | 'summary';

export function Assessment({ profile, draft, onDraft, onDone, onCancel }: {
  profile: Profile; draft: Partial<Record<TestId, TestResult>>; onDraft: (d: Partial<Record<TestId, TestResult>>) => void; onDone: (a: Result) => void; onCancel?: () => void;
}) {
  const first = TESTS.findIndex((t) => !draft[t.id]);
  const [i, setI] = useState(first < 0 ? TESTS.length - 1 : first);
  const [stage, setStage] = useState<Stage>(first < 0 ? 'summary' : first > 0 ? 'test' : 'intro');
  const [value, setValue] = useState<number | null>(null);
  const [variant, setVariant] = useState<PushVariant>(profile.level === 'beginner' ? 'wall-pushup' : profile.level === 'intermediate' ? 'knee-pushup' : 'pushup');
  const [pain, setPain] = useState(false);
  const [info, setInfo] = useState(false);
  const t = TESTS[i];
  const ex = t.id === 'push' ? variant : t.ex;
  const timed = t.id === 'plank' || t.id === 'cardio';
  const duration = stage === 'warm' ? 120 : stage === 'rest' ? 60 : t.max;
  const running = stage === 'warm' || stage === 'timing' || stage === 'rest';
  useWakeLock(running);

  const next = () => { setValue(null); if (i + 1 < TESTS.length) { setI(i + 1); setStage('rest'); } else setStage('summary'); };
  const save = (r: TestResult, rest = true) => {
    onDraft({ ...draft, [t.id]: r });
    if (rest) next(); else { setValue(null); if (i + 1 < TESTS.length) { setI(i + 1); setStage('test'); } else setStage('summary'); }
  };
  const stopTimer = (elapsed: number) => { setValue(t.id === 'plank' ? Math.round(elapsed) : null); setStage('result'); };
  const { left } = useCountdown(`${stage}${i}`, duration, running, () => {
    cue('rest');
    if (stage === 'timing') stopTimer(t.max); else setStage('test');
  });

  if (stage === 'intro') return (
    <div className="flow">
      <div>{onCancel && <button className="icon-btn" aria-label="Mégse" onClick={onCancel}><Icon n="close" /></button>}</div>
      <main>
        <h1>Nézzük, honnan indulsz</h1>
        <p>Öt rövid teszt, köztük pihenővel. Nem kell kimaxolnod: a pontos, fájdalommentes mozgás a fontos.</p>
        <ol className="steps">{TESTS.map((x) => <li key={x.id}>{x.title}</li>)}</ol>
        <p className="note">Bármelyiket kihagyhatod, ilyenkor a legkönnyebb változattal indulsz. Ha valami fáj, állj meg és jelezd.</p>
      </main>
      <div className="stack"><button className="btn primary block" onClick={() => { unlockAudio(); setStage('warm'); }}>Bemelegítés indítása</button>
        <button className="btn block" onClick={() => { onDraft(Object.fromEntries(TESTS.map((x) => [x.id, draft[x.id] ?? { status: 'skipped' }]))); setStage('summary'); }}>Az összes teszt kihagyása</button></div>
    </div>
  );

  if (stage === 'warm') {
    const ids = ['easy-march', 'arm-circles', 'hip-circles', 'good-morning'].filter((id) => isAllowed(id, profile.restrictions));
    const id = ids[Math.min(ids.length - 1, Math.floor(((120 - left) / 120) * ids.length))];
    return (
      <div className="flow"><h1>Bemelegítés</h1>
        <main><div className="stage"><Figure id={id} /></div><p className="big">{clock(left)}</p><p>Kövesd az alakot könnyed tempóban. A mozdulatok maguktól váltanak.</p></main>
        <button className="btn primary block" onClick={() => setStage('test')}>Bemelegedtem</button></div>
    );
  }
  if (stage === 'rest') return (
    <div className="flow"><h1>Pihenő</h1>
      <main><p className="big">{clock(left)}</p><p>Lélegezz nyugodtan. Következik: <b>{t.title}</b>.</p><div className="stage"><Figure id={ex} /></div></main>
      <button className="btn primary block" onClick={() => setStage('test')}>Mehetünk tovább</button></div>
  );

  if (stage === 'summary') {
    const a: Result = { date: today(), results: Object.fromEntries(TESTS.map((x) => [x.id, draft[x.id] ?? { status: 'skipped' }])) as Result['results'] };
    const p = initialProgress(profile, a);
    const allSkipped = TESTS.every((x) => a.results[x.id].status !== 'done');
    return (
      <div className="flow"><div />
        <main><h1>Kész a kiindulópontod</h1>
          <p>{allSkipped ? 'Teszteredmény nélkül a legkönnyebb változatokkal indulsz. Az edzések utáni válaszaid alapján gyorsan finomodik a terved.' : 'Ezekkel a gyakorlatokkal kezdesz. Szándékosan óvatos a kezdés, innen építkezünk.'}</p>
          <div className="card list">{(['push', 'pull', 'squat', 'lunge', 'coreFront', 'cardio'] as const).map((k) => (
            <div key={k} className="row between" style={{ padding: '10px 0' }}><span className="muted">{PATTERN_LABEL[k]}</span><b>{ladder(k).filter((e) => e.tier <= p[k].tier && isAllowed(e.id, profile.restrictions)).pop()?.name ?? 'Kimarad, kíméljük'}</b></div>
          ))}</div>
          <p className="muted small">Kezdő terhelés szintje: {LEVEL_LABEL[effectiveLevel(profile)].toLowerCase()}.</p></main>
        <div className="stack"><button className="btn primary block" onClick={() => onDone(a)}>Edzésterv elkészítése</button>
          <button className="btn block" onClick={() => { onDraft({}); setI(0); setStage('intro'); }}>Tesztek megismétlése</button></div>
      </div>
    );
  }

  const risky = !isAllowed(ex, profile.restrictions);
  return (
    <div className="flow">
      <div className="row"><div className="bar grow"><i style={{ width: `${((i + 1) / TESTS.length) * 100}%` }} /></div><span className="num small muted">{i + 1} / {TESTS.length}</span></div>
      <main>
        <h1>{t.title}</h1>
        {stage !== 'result' && <div className="stage"><Figure id={ex} /></div>}
        {stage === 'timing' ? <p className="big">{clock(t.id === 'plank' ? t.max - left : left)}</p> : stage === 'result' && t.id === 'cardio' ? <>
          <p>Mennyire fulladtál ki?</p>
          <Options label="Kifulladás" value={value ?? undefined} onChange={setValue} options={[[1, 'Alig éreztem', 'Végig folyamatosan beszélnék'], [2, 'Könnyű volt', 'Mondatokban tudok beszélni'], [3, 'Közepes', 'Rövid mondatok mennek'], [4, 'Nehéz', 'Csak szavakat tudok mondani'], [5, 'Abba kellett hagynom']]} />
        </> : <>
          {stage === 'test' && <p>{t.text}</p>}
          {risky && <p className="warn">Ez a mozgás terheli a megjelölt érzékeny területet. Javasoljuk, hogy hagyd ki{t.id === 'push' ? ', vagy válassz könnyebb változatot' : ''}.</p>}
          {t.id === 'push' && <div className="wrap" role="group" aria-label="Változat">{VARIANTS.map(([v, l]) => <button key={v} className="chip" aria-pressed={v === variant} onClick={() => setVariant(v)}>{l}</button>)}</div>}
          {(!timed || stage === 'result') && <Stepper label="Eredmény" unit={t.id === 'plank' ? 'mp' : t.id === 'lunge' ? 'ism. / láb' : 'ismétlés'} value={value} min={0} max={200} start={t.id === 'plank' ? 20 : 8} onChange={setValue} />}
        </>}
        {stage !== 'timing' && <div className="row"><button className="link" onClick={() => setInfo(true)}>Hogyan csináljam?</button><button className="link" onClick={() => setPain(true)}>Fáj valami</button></div>}
      </main>
      <div className="stack">
        {stage === 'timing' ? <button className="btn primary block" onClick={() => stopTimer(t.max - left)}>Megállok</button>
          : timed && stage === 'test' ? <button className="btn primary block" onClick={() => { unlockAudio(); setStage('timing'); }}>Időmérő indítása</button>
            : <button className="btn primary block" disabled={value === null || value < 0 || value > 200} onClick={() => save({ status: 'done', value: Math.round(value!), ...(t.id === 'push' ? { variant } : {}) })}>Eredmény mentése</button>}
        <button className="btn block" onClick={() => save({ status: 'skipped' }, false)}>Kihagyom</button>
      </div>
      {info && <Sheet title={t.title} onClose={() => setInfo(false)}><ExerciseInfo id={ex} /></Sheet>}
      {pain && <Sheet title="Hol fáj?" onClose={() => setPain(false)}><p>Ezt a tesztet befejezzük, és két hétig kíméljük a területet. Erős vagy tartós fájdalommal fordulj orvoshoz.</p>
        <div className="wrap">{AREAS.map((a: Area) => <button key={a} className="chip" onClick={() => { setPain(false); save({ status: 'pain', area: a }, false); }}>{AREA_LABEL[a]}</button>)}</div></Sheet>}
    </div>
  );
}
