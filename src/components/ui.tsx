import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CAT_NAME, OSI_LAYERS } from '../data';
import { LEVELS, type Term } from '../data/types';
import { Ui } from './Icons';

/** OSI 7 層のどこに位置するかを示す目盛り。NetAtlas 全体で共通の表現です */
export function LayerStrip({ layers, label = false }: { layers?: number[]; label?: boolean }) {
  if (!layers?.length) return null;
  const text = layers.map((l) => `第 ${l} 層 ${OSI_LAYERS[l]}`).join('、');
  return (
    <span className="layers" role="img" aria-label={`OSI 参照モデル: ${text}`} title={text}>
      {[1, 2, 3, 4, 5, 6, 7].map((l) => <i key={l} className={layers.includes(l) ? 'on' : ''}>{layers.includes(l) ? l : ''}</i>)}
      {label && <span className="layers-text">{layers.map((l) => `L${l}`).join(' / ')}</span>}
    </span>
  );
}

export const LevelTag = ({ level }: { level: Term['level'] }) => <span className={`tag lv${level}`}>{LEVELS[level]}</span>;

export function TermRow({ t, extra }: { t: Term; extra?: ReactNode }) {
  return (
    <Link to={`/terms/${t.id}`} className="row">
      <span className="row-main">
        <span className="row-title">{t.ja}{t.en !== t.ja && <span className="row-en">{t.en}</span>}</span>
        <span className="row-desc">{t.one}</span>
        <span className="row-meta"><span>{CAT_NAME[t.cat]}</span><LevelTag level={t.level} />{extra}</span>
      </span>
      <LayerStrip layers={t.layers} />
    </Link>
  );
}

export function CopyButton({ text, label = 'コピー' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); }
    catch { // クリップボード API が使えない環境向け
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    setDone(true); setTimeout(() => setDone(false), 1600);
  };
  return <button type="button" className="btn small" onClick={copy} aria-live="polite"><Ui name={done ? 'check' : 'copy'} size={15} />{done ? 'コピーしました' : label}</button>;
}

export function Code({ code, copy = true }: { code: string; copy?: boolean }) {
  return <div className="code">{copy && <CopyButton text={code} />}<pre tabIndex={0}><code>{code}</code></pre></div>;
}

export function Section({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return <section className="sec" id={id}><h2>{title}</h2>{children}</section>;
}

export const List = ({ items }: { items?: string[] }) => (items?.length ? <ul className="list">{items.map((x) => <li key={x}>{x}</li>)}</ul> : null);

export function PageHead({ title, lead, children }: { title: string; lead?: string; children?: ReactNode }) {
  return <header className="page-head"><h1>{title}</h1>{lead && <p className="lead">{lead}</p>}{children}</header>;
}

export function Tabs<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string }) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {options.map(([v, name]) => <button key={v} type="button" role="tab" aria-selected={v === value} className={v === value ? 'tab on' : 'tab'} onClick={() => onChange(v)}>{name}</button>)}
    </div>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>;
