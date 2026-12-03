import { useEffect } from 'react';
import { NavLink, Route, Routes, useLocation, Link } from 'react-router-dom';
import { Ui } from './components/Icons';
import { actions, useStore } from './lib/store';
import { NAV } from './nav';
import Home from './pages/Home';
import { TermList, TermDetail } from './pages/Terms';
import { Devices, Commands, ComparePage, TroubleList, TroubleDetail } from './pages/Reference';
import { SimList, SimPage } from './pages/Sims';
import Tools from './pages/Tools';
import { Roadmap, Study, Bookmarks, History, Settings, Menu } from './pages/Learn';

const BOTTOM = [NAV[0], NAV[1], { ...NAV[9], label: '復習' }, { ...NAV[6], label: 'ツール' }, { to: '/menu', label: 'メニュー', icon: 'menu', group: '' }];

export default function App() {
  const s = useStore();
  const loc = useLocation();

  useEffect(() => {
    const root = document.documentElement;
    if (s.theme === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', s.theme);
    if (s.reduceMotion) root.setAttribute('data-motion', 'reduce'); else root.removeAttribute('data-motion');
  }, [s.theme, s.reduceMotion]);

  useEffect(() => { window.scrollTo(0, 0); document.getElementById('main')?.focus({ preventScroll: true }); }, [loc.pathname]);

  // 画面を表示している間だけ学習時間を記録する
  useEffect(() => {
    const id = window.setInterval(() => { if (document.visibilityState === 'visible') actions.tick(15); }, 15000);
    return () => clearInterval(id);
  }, []);

  const groups = ['', '調べる', '使う', '学ぶ'];
  return (
    <div className="app">
      <a href="#main" className="skip" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>本文へ移動</a>
      <aside className="side" aria-label="メインメニュー">
        <Link to="/" className="brand"><Logo /><span>NetAtlas<small>ネットワークインフラ図鑑</small></span></Link>
        <nav>
          {groups.map((g) => (
            <div key={g} className="side-group">
              {g && <p>{g}</p>}
              {NAV.filter((n) => n.group === g && n.to !== '/settings').map((n) => (
                <NavLink key={n.to} to={n.to} end={n.to === '/'} className="side-link"><Ui name={n.icon} />{n.label}</NavLink>
              ))}
            </div>
          ))}
          <div className="side-group side-bottom"><NavLink to="/settings" className="side-link"><Ui name="gear" />設定</NavLink></div>
        </nav>
      </aside>
      <header className="topbar">
        <Link to="/" className="brand"><Logo /><span>NetAtlas</span></Link>
        <Link to="/terms?focus=1" className="icon-btn" aria-label="用語を検索"><Ui name="search" size={22} /></Link>
      </header>
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/terms" element={<TermList />} />
          <Route path="/terms/:id" element={<TermDetail />} />
          <Route path="/devices" element={<Devices />} />
          <Route path="/commands" element={<Commands />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/trouble" element={<TroubleList />} />
          <Route path="/trouble/:id" element={<TroubleDetail />} />
          <Route path="/tools" element={<Tools />} />
          <Route path="/sims" element={<SimList />} />
          <Route path="/sims/:id" element={<SimPage />} />
          <Route path="/roadmap" element={<Roadmap />} />
          <Route path="/study" element={<Study />} />
          <Route path="/bookmarks" element={<Bookmarks />} />
          <Route path="/history" element={<History />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/menu" element={<Menu />} />
          <Route path="*" element={<div className="page"><h1>ページが見つかりません</h1><p className="lead">アドレスが変わったか、入力が誤っている可能性があります。</p><Link to="/" className="btn primary">ホームへ戻る</Link></div>} />
        </Routes>
      </main>
      <nav className="bottom" aria-label="主要メニュー">
        {BOTTOM.map((n) => <NavLink key={n.to} to={n.to} end={n.to === '/'} className="bottom-link"><Ui name={n.icon} size={22} /><span>{n.label}</span></NavLink>)}
      </nav>
    </div>
  );
}

function Logo() {
  return (
    <svg width="30" height="30" viewBox="0 0 512 512" aria-hidden="true" className="logo">
      <rect width="512" height="512" rx="112" fill="var(--logo-bg)" />
      <g fill="none" stroke="var(--logo-line)" strokeWidth="20" strokeLinecap="round"><path d="M256 150v212M150 256h212M176 176l160 160M336 176L176 336" opacity=".6" /></g>
      <g fill="var(--logo-node)"><circle cx="256" cy="256" r="46" /><circle cx="256" cy="132" r="30" /><circle cx="256" cy="380" r="30" /><circle cx="132" cy="256" r="30" /><circle cx="380" cy="256" r="30" /></g>
    </svg>
  );
}
