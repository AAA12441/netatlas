import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './styles.css';

// HashRouter を使うことで、GitHub Pages で再読み込みしても 404 になりません
// (URL の # 以降はサーバーに送られないため、常に index.html が返ります)。
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);

// Service Worker を登録し、一度開いた後はオフラインでも閲覧できるようにします。
registerSW({ immediate: true });
