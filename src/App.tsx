import { useEffect, useState } from 'react';
import { Icon } from './components/ui';
import { Assessment } from './features/Assessment';
import { Player, Summary } from './features/Player';
import { Survey } from './features/Survey';
import { addDays, today } from './lib/date';
import { isComplete } from './lib/profile';
import { applyBreak, initialProgress } from './lib/progression';
import { setBars } from './lib/native';
import { didSaveFail, getState, setState, useStore } from './lib/store';
import { Calendar } from './pages/Calendar';
import { Home } from './pages/Home';
import { Library, Profile } from './pages/Profile';
import { Progress } from './pages/Progress';
import { Today } from './pages/Today';
import type { Assessment as Result, SessionLog } from './types';

const TABS = [['#/', 'home', 'Főoldal'], ['#/edzes', 'play', 'Mai edzés'], ['#/naptar', 'calendar', 'Naptár'], ['#/fejlodes', 'chart', 'Fejlődés'], ['#/profil', 'user', 'Profil']] as const;

function useRoute() {
  const [r, setR] = useState(location.hash || '#/');
  useEffect(() => { const f = () => { setR(location.hash || '#/'); window.scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return r;
}

export function App() {
  const s = useStore();
  const route = useRoute();
  const [, setDay] = useState(today());
  const [toast, setToast] = useState('');
  const [summary, setSummary] = useState<{ log: SessionLog; records: string[] } | null>(null);

  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = s.settings.theme === 'dark' || (s.settings.theme === 'system' && mq.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0f1b22' : '#edf2f3');
      setBars(dark);
    };
    apply(); mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [s.settings.theme]);
  // Éjfél után, háttérből visszatérve is a helyes nap látszódjon.
  useEffect(() => {
    const f = () => { if (document.visibilityState !== 'visible') return; setDay(today()); const st = getState(), n = applyBreak(st, today()); if (n !== st) setState(n); };
    document.addEventListener('visibilitychange', f);
    const id = setInterval(f, 60_000);
    return () => { document.removeEventListener('visibilitychange', f); clearInterval(id); };
  }, []);
  // Vissza gombbal is el lehessen hagyni az összegzést.
  useEffect(() => setSummary(null), [route]);
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(''), 2600); return () => clearTimeout(id); }, [toast]);

  const saveTests = (a: Result) => {
    const st = getState();
    const hurt = Object.values(a.results).flatMap((r) => (r.status === 'pain' ? [{ area: r.area, severity: 'mild' as const, until: addDays(a.date, 14) }] : []));
    // Meglévő naplónál az első felmérés dátuma marad a naptár kezdete.
    setState({ assessment: { ...a, date: st.assessment?.date ?? a.date }, progress: initialProgress(st.profile!, a), testDraft: {}, blocks: [...st.blocks, ...hurt] });
    void navigator.storage?.persist?.();
    location.hash = '#/';
  };

  let body;
  let nav = false;
  if (!s.profile || !isComplete(s.profile)) {
    body = <Survey draft={s.draft} onChange={(p) => setState((st) => ({ draft: { ...st.draft, ...p } }))}
      onDone={() => { const d = getState().draft; if (isComplete(d)) setState({ profile: d, draft: {}, weights: [{ date: today(), kg: d.weight }] }); }} />;
  } else if (!s.assessment || !s.progress || route === '#/szintfelmeres') {
    body = <Assessment profile={s.profile} draft={s.testDraft} onDraft={(testDraft) => setState({ testDraft })} onDone={saveTests} onCancel={s.assessment ? () => { location.hash = '#/profil'; } : undefined} />;
  } else if (summary) {
    body = <Summary {...summary} onClose={() => { setSummary(null); location.hash = '#/'; }} />;
  } else if (route === '#/edzes/folyamat' && s.active) {
    body = <Player session={s.active} onExit={() => { location.hash = '#/'; }} onSaved={(log, records) => { setSummary({ log, records }); window.scrollTo(0, 0); }} />;
  } else {
    nav = true;
    const p = { s, profile: s.profile };
    body = route.startsWith('#/edzes') ? <Today {...p} /> : route === '#/naptar' ? <Calendar {...p} /> : route === '#/fejlodes' ? <Progress {...p} />
      : route === '#/profil' ? <Profile {...p} toast={setToast} /> : route === '#/gyakorlatok' ? <Library /> : <Home {...p} />;
  }
  return (
    <div className="app">
      {didSaveFail() && <p className="warn" role="alert">Az eszköz nem engedi az adatok mentését. Lépj ki a privát böngészésből, vagy szabadíts fel tárhelyet.</p>}
      {body}
      {nav && <nav className="nav" aria-label="Fő navigáció"><div>{TABS.map(([h, i, l]) => <a key={h} href={h} aria-current={(h === '#/' ? route === h : route.startsWith(h)) ? 'page' : undefined}><Icon n={i} />{l}</a>)}</div></nav>}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
