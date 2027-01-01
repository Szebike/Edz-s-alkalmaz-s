import { useRef, useState } from 'react';
import { Figure } from '../components/Figure';
import { ExerciseInfo, Icon, Sheet } from '../components/ui';
import { EXERCISES, getExercise } from '../data/exercises';
import { QUESTIONS } from '../features/Survey';
import { DAY_LONG, DAY_SHORT, longDate, today } from '../lib/date';
import { ACT_LABEL, AREA_LABEL, EXP_LABEL, LEVEL_LABEL, SEX_LABEL, TIME_LABEL } from '../lib/labels';
import { effectiveLevel } from '../lib/profile';
import { isNative, shareFile } from '../lib/native';
import { emptyState, parseState, setState } from '../lib/store';
import type { AppState, Area, Profile as P } from '../types';

export function Profile({ s, profile, toast }: { s: AppState; profile: P; toast: (t: string) => void }) {
  const [edit, setEdit] = useState<{ id: string; draft: Partial<P> } | null>(null);
  const [confirm, setConfirm] = useState<'reset' | { text: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const q = edit && QUESTIONS.find((x) => x.id === edit.id)!;
  const rows: [string, string, string][] = [
    ['sex', 'Nem', SEX_LABEL[profile.sex]], ['age', 'Életkor', `${profile.age} év`], ['height', 'Magasság', `${profile.height} cm`], ['weight', 'Testsúly', `${String(profile.weight).replace('.', ',')} kg`],
    ['target', 'Céltestsúly', profile.targetWeight ? `${profile.targetWeight} kg` : 'Nincs'], ['level', 'Szint', LEVEL_LABEL[profile.level]], ['experience', 'Sportmúlt', EXP_LABEL[profile.experience]],
    ['restrictions', 'Kímélendő', Object.keys(profile.restrictions).map((a) => AREA_LABEL[a as Area]).join(', ') || 'Nincs'], ['redFlag', 'Egészségügyi jelzés', profile.redFlag ? 'Van' : 'Nincs'],
    ['activity', 'Napi aktivitás', ACT_LABEL[profile.activity]], ['minutes', 'Edzésidő', `${profile.minutes} perc`], ['timeOfDay', 'Napszak', TIME_LABEL[profile.timeOfDay]],
  ];
  const set = (settings: Partial<AppState['settings']>) => setState({ settings: { ...s.settings, ...settings } });
  const toggleDay = (d: number) => {
    const days = profile.weekdays.includes(d) ? profile.weekdays.filter((x) => x !== d) : [...profile.weekdays, d].sort((a, b) => a - b);
    if (!days.length) { toast('Legalább egy edzésnap kell.'); return; }
    setState({ profile: { ...profile, weekdays: days, daysPerWeek: days.length } });
  };
  const save = () => {
    const next = { ...profile, ...edit!.draft };
    // Magasság vagy életkor módosítása után a célsúly is érvényes maradjon.
    if (!QUESTIONS.find((x) => x.id === 'target')!.ok(next)) next.targetWeight = null;
    setState({ profile: next, ...(next.weight !== profile.weight ? { weights: [...s.weights.filter((w) => w.date !== today()), { date: today(), kg: next.weight }] } : {}) });
    setEdit(null); toast('Elmentve');
  };
  const exportData = () => {
    const name = `edzo-mentes-${today()}.json`, text = JSON.stringify(s, null, 1);
    // A megosztó ablak bezárása is hibaként érkezik, azt nem kell jelezni.
    if (isNative) { shareFile(name, text).catch((e) => { if (!/cancel/i.test(String(e?.message))) toast('A mentés nem sikerült.'); }); return; }
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  const blocks = s.blocks.filter((b) => b.until >= today());
  return (
    <div className="page">
      <header><h1>Profil</h1><p className="muted">Az edzéseid jelenleg {LEVEL_LABEL[effectiveLevel(profile)].toLowerCase()} terheléssel készülnek.</p></header>
      <section className="card"><h2>Edzésnapok</h2>
        <div className="week">{DAY_SHORT.map((d, i) => <button key={d} className="chip" style={{ padding: 0, textAlign: 'center' }} aria-label={DAY_LONG[i]} aria-pressed={profile.weekdays.includes(i)} onClick={() => toggleDay(i)}>{d}</button>)}</div></section>

      {blocks.length > 0 && <section className="card"><h2>Fájdalom miatt kímélve</h2><div className="list">{blocks.map((b, i) => <div className="row between" key={i} style={{ padding: '8px 0' }}><span>{b.area ? AREA_LABEL[b.area] : getExercise(b.exerciseId!).name}<br /><span className="muted small">eddig: {longDate(b.until)}</span></span><button className="btn small" onClick={() => setState({ blocks: s.blocks.filter((x) => x !== b) })}>Már jó</button></div>)}</div></section>}

      <section className="card"><h2>Adataim</h2><div className="list">{rows.map(([id, l, v]) => <button className="item between" key={id} style={{ minHeight: 52 }} onClick={() => setEdit({ id, draft: { ...profile } })}><span className="muted">{l}</span><b style={{ textAlign: 'right' }}>{v}</b></button>)}</div></section>

      <section className="card"><h2>Megjelenés és jelzések</h2>
        <div className="wrap" role="group" aria-label="Téma">{([['system', 'Automatikus'], ['light', 'Világos'], ['dark', 'Sötét']] as const).map(([v, l]) => <button key={v} className="chip" aria-pressed={s.settings.theme === v} onClick={() => set({ theme: v })}>{l}</button>)}</div>
        {([['sound', 'Hangjelzés'], ['vibration', 'Rezgés']] as const).map(([k, l]) => <div className="row between" key={k}><span>{l}</span><button className="switch" role="switch" aria-label={l} aria-checked={s.settings[k]} onClick={() => set({ [k]: !s.settings[k] })} /></div>)}</section>

      <a className="btn block" href="#/gyakorlatok">Gyakorlattár</a>
      <a className="btn block" href="#/szintfelmeres">Új szintfelmérés</a>

      <section className="card"><h2>Adatmentés</h2><p className="muted small">Az adataid csak ezen az eszközön vannak. Telefoncsere előtt készíts mentést.</p>
        <div className="wrap"><button className="btn small" onClick={exportData}>Mentés fájlba</button><button className="btn small" onClick={() => file.current?.click()}>Visszatöltés</button><button className="btn small danger" onClick={() => setConfirm('reset')}>Minden adat törlése</button></div>
        <input ref={file} type="file" accept={isNative ? undefined : 'application/json,.json'} hidden aria-label="Mentésfájl" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const text = await f.text(); try { parseState(text); setConfirm({ text }); } catch { toast('Ez a fájl nem érvényes mentés.'); } }} /></section>
      <p className="muted small">Az alkalmazás nem helyettesíti az orvosi vagy gyógytornászi tanácsot.</p>

      {edit && q && <Sheet title={q.title} onClose={() => setEdit(null)}><p className="muted">{q.hint}</p>{q.body(edit.draft, (p) => setEdit({ id: edit.id, draft: { ...edit.draft, ...p } }))}<button className="btn primary block" disabled={!q.ok(edit.draft)} onClick={save}>Mentés</button></Sheet>}
      {confirm && <Sheet title={confirm === 'reset' ? 'Törlöd az összes adatot?' : 'Visszatöltöd a mentést?'} onClose={() => setConfirm(null)}>
        <p>{confirm === 'reset' ? 'A profilod, a naplód és a rekordjaid véglegesen törlődnek erről az eszközről.' : 'A mentés felülírja az eszközön lévő jelenlegi adatokat.'}</p>
        <button className="btn block danger" onClick={() => { setState(confirm === 'reset' ? emptyState() : parseState(confirm.text)); setConfirm(null); location.hash = '#/'; }}>{confirm === 'reset' ? 'Végleges törlés' : 'Visszatöltés'}</button><button className="btn block" onClick={() => setConfirm(null)}>Mégse</button></Sheet>}
    </div>
  );
}

const GROUPS = [['strength', 'Erősítés'], ['cardio', 'Kardió'], ['warmup', 'Bemelegítés'], ['stretch', 'Nyújtás']] as const;
export function Library() {
  const [open, setOpen] = useState<string | null>(null);
  const [group, setGroup] = useState<(typeof GROUPS)[number][0]>('strength');
  return (
    <div className="page"><header className="row" style={{ display: 'flex' }}><a className="icon-btn" href="#/profil" aria-label="Vissza a profilhoz" style={{ color: 'inherit' }}><Icon n="back" /></a><h1>Gyakorlattár</h1></header>
      <div className="wrap">{GROUPS.map(([g, l]) => <button key={g} className="chip" aria-pressed={g === group} onClick={() => setGroup(g)}>{l}</button>)}</div>
      <section className="card list" style={{ gap: 0 }}>{EXERCISES.filter((e) => e.category === group).map((e) => <button key={e.id} className="item" onClick={() => setOpen(e.id)}><span className="thumb"><Figure id={e.id} playing={false} label="" /></span><span className="grow"><b>{e.name}</b><br /><span className="muted small">{e.target}{e.pattern ? `, ${e.tier}. fok` : ''}</span></span></button>)}</section>
      {open && <Sheet title={getExercise(open).name} onClose={() => setOpen(null)}><ExerciseInfo id={open} /></Sheet>}
    </div>
  );
}
