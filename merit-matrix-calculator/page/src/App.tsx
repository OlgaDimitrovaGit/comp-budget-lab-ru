import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Monitor, Moon, Sun, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ReviewParameters } from '@/components/review-parameters';
import { ReviewKpis } from '@/components/review-kpis';
import { Waterfall, MeritMatrix } from '@/components/review-charts';
import { CategoryTables, ReviewPeople } from '@/components/review-tables';
import { ReviewData } from '@/components/review-data';
import { compute, DataContext, DEFAULT_PARAMS, demoBands, demoEmployees, period, toSettings, type Data, type Params, type Source } from './model';

const DEMO: Source = { employees: demoEmployees, bands: demoBands, name: null };

export function App(){
 const [theme,setTheme]=useState<'system'|'light'|'dark'>('system');
 const [dataOpen,setDataOpen]=useState(false);
 const [params,setParams]=useState<Params>(DEFAULT_PARAMS);
 const [source,setSource]=useState<Source>(DEMO);
 const last=useRef<Data|null>(null);
 const data=useMemo(()=>{const s=toSettings(params);if(s){try{last.current=compute(source,s);}catch{/* keep the last result */}}return last.current!;},[params,source]);
 useEffect(()=>{const media=window.matchMedia('(prefers-color-scheme: dark)');const update=()=>document.documentElement.classList.toggle('dark',theme==='dark'||(theme==='system'&&media.matches));update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[theme]);
 const openData=()=>{setDataOpen(true);window.setTimeout(()=>document.getElementById('data-section')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'}),50);};
 const p=period(data);
 return <DataContext.Provider value={data}><main className="app"><div className="masthead"><div className="wordmark"><span className="mark" aria-hidden="true"><i/><i/><i/></span>Comp Budget Lab</div><div className="theme-tools mast-nav"><a className="tools-link" href="../tools/"><ArrowLeft aria-hidden="true"/>Все инструменты</a><Button variant="ghost" size="sm" aria-label={`Тема: ${theme==='system'?'авто':theme==='light'?'светлая':'тёмная'}. Переключить на ${theme==='system'?'светлую':theme==='light'?'тёмную':'авто'}`} onClick={()=>setTheme(theme==='system'?'light':theme==='light'?'dark':'system')}>{theme==='system'?<Monitor/>:theme==='light'?<Sun/>:<Moon/>}<span className="theme-label">Тема: {theme==='system'?'авто':theme==='light'?'светлая':'тёмная'}</span></Button></div></div>
 <header className="page-header"><h1>Пересмотр зарплат:{' '}<span className="title-second">бюджет и результат</span></h1><div className="header-bottom"><p className="lede"><span className="lede-line">Как пересмотр зарплат по матрице повышений повлияет на ФОТ текущего и следующего года?</span>{' '}<span className="lede-line">Уложится ли бюджет повышений в целевой процент?</span>{' '}<span className="lede-line">Где окажутся новые оклады относительно зарплатных вилок?</span></p><div className="source-action"><span className="source-label"><i className="source-dot"/>{source.name?`${source.name} · сотрудников: ${data.headcount}`:`Смоделированные данные · сотрудников: ${data.headcount}`}</span><Button variant="outline" size="sm" onClick={openData}><Upload/>Загрузить свои данные</Button></div></div></header>
 <div className="workspace"><ReviewParameters params={params} setParams={setParams}/><div className="right-content"><ReviewKpis/><Waterfall/><MeritMatrix/><CategoryTables/><ReviewPeople/><ReviewData open={dataOpen} onToggle={()=>setDataOpen(v=>!v)} source={source} demo={DEMO} setSource={setSource} params={params} setParams={setParams}/></div></div>
 <footer className="footer"><span>Ольга Димитрова · <a href="https://www.linkedin.com/in/olga-dimitrova-04311742a/" target="_blank" rel="author noopener noreferrer">LinkedIn</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="license noopener noreferrer">CC BY 4.0</a> · данные смоделированы</span></footer></main></DataContext.Provider>;
}
