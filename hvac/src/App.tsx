import { useEffect, useState } from 'react';
import { useStore } from './lib/store';
import { Icon } from './components/Icons';
import { go } from './components/ui';
import { Onboarding } from './screens/Onboarding';
import { Home } from './screens/Home';
import { Learn } from './screens/Learn';
import { LessonScreen } from './screens/Lesson';
import { Review } from './screens/Review';
import { Exam, FaultCall, FaultList, GaugeGame, PracticeHub, SpeedMatch } from './screens/Practice';
import { Tools } from './screens/Tools';
import { Me } from './screens/Me';

const TABS = [
  { path: '/', icon: 'home', label: 'Home' }, { path: '/learn', icon: 'learn', label: 'Learn' }, { path: '/practice', icon: 'practice', label: 'Practice' },
  { path: '/tools', icon: 'tools', label: 'Tools' }, { path: '/me', icon: 'me', label: 'Me' },
];
const route = () => location.hash.replace(/^#/, '') || '/';

export function App() {
  const s = useStore();
  const [path, setPath] = useState(route);
  useEffect(() => {
    const on = () => { setPath(route()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  if (!s.onboarded) return <div className="app"><Onboarding /></div>;
  const [, a, b, c] = path.split('/');
  let view, tabs = true;
  if (a === 'lesson' && b) { view = <LessonScreen key={b} id={b} />; tabs = false; }
  else if (a === 'review') { view = <Review />; tabs = false; }
  else if (a === 'learn') view = <Learn />;
  else if (a === 'tools') view = <Tools />;
  else if (a === 'me') view = <Me />;
  else if (a === 'practice') {
    tabs = !b;
    view = b === 'fault' ? (c ? <FaultCall key={c} id={c} /> : <FaultList />) : b === 'gauges' ? <GaugeGame /> : b === 'match' ? <SpeedMatch /> : b === 'exam' ? <Exam /> : <PracticeHub />;
  } else view = <Home />;
  return (
    <div className="app">
      <main key={tabs ? a || 'home' : path} className="view">{view}</main>
      {tabs && (
        <nav className="tabbar">
          {TABS.map((t) => (
            <button key={t.path} className={(t.path === '/' ? !a : a === t.path.slice(1)) ? 'on' : ''} onClick={() => go(t.path)}>
              <Icon name={t.icon} size={24} /><span>{t.label}</span>
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
