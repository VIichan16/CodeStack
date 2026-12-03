import React,{useEffect,useState,useRef} from 'react';
import './learning-extras.css';
export function Favorite({api,id,me}) {
 const [saved,S]=useState(false),[busy,B]=useState(true),[error,E]=useState('');
 useEffect(()=>{let live=true;S(false);B(!!me);E('');if(me)api('/favorites').then(a=>{if(live)S(a.some(c=>String(c.id)===String(id)));}).catch(e=>{if(live)E(e.message);}).finally(()=>{if(live)B(false);});return()=>{live=false;};},[id,me?.id]);
 return <><button type="button" className="favorite-toggle" disabled={busy} aria-pressed={saved} onClick={async()=>{if(!me){location.hash='login';return;}B(true);E('');try{await api('/favorites/'+id,saved?'DELETE':'PUT');S(!saved);}catch(e){E(e.message);}finally{B(false);}}}>{saved?'♥ 찜 해제':'♡ 강의 찜하기'}</button>{error&&<small role="alert">{error}</small>}</>;
}
export function StudyPanel({api,favorites=false}) {
 const [data,D]=useState(null),[error,E]=useState('');
 const load=()=>api(favorites?'/favorites':'/study').then(D).catch(e=>E(e.message));
 useEffect(()=>{D(null);E('');load();},[favorites]);
 if(error)return <p role="alert">{error}</p>;if(!data)return <p>불러오는 중...</p>;
 if(favorites)return <div className="mp-list">{!data.length&&<p>찜한 강의가 없습니다.</p>}{data.map(c=><article className="mp-item" key={c.id}><a href={'#course/'+c.id}>{c.title} ↗</a><button onClick={async()=>{try{await api('/favorites/'+c.id,'DELETE');load();}catch(e){E(e.message);}}}>찜 해제</button></article>)}</div>;
 const days=Array.from({length:7},(_,i)=>{const d=new Date(Date.now()+(i-6)*86400000+9*3600000).toISOString().slice(0,10);return {day:d,seconds:Number(data.days.find(x=>x.day===d)?.seconds||0)};});
 const max=Math.max(60,...days.map(d=>d.seconds));
 return <section className="study-panel"><small>LEARNING ANALYTICS / LAST 7 DAYS</small><h3>학습 시간</h3><strong>{Math.floor(days.reduce((a,d)=>a+d.seconds,0)/60)}분</strong><div className="study-chart" aria-label="최근 7일 학습 시간">{days.map(d=><div key={d.day}><span>{(d.seconds/60).toFixed(1)}분</span><div className="study-track"><i style={{height:`${100*d.seconds/max}%`}}/></div><small>{d.day.slice(5)}</small></div>)}</div><h3>강좌별 학습 진척도</h3>{!data.courses.length&&<p>수강 중인 강의가 없습니다.</p>}{data.courses.map(c=>{const percent=c.total?Math.round(100*c.completed/c.total):0;return <div className="study-course" key={c.id}><a href={'#course/'+c.id}>{c.title}</a><span>{c.completed}/{c.total} · {percent}%</span><progress max="100" value={percent}/></div>;})}<small>영상 종료 기준 · 자료 제외 · 업데이트 이후 기록</small></section>;
}
export function useStudyTracking(api,id) {
 const state=useRef({last:null,seconds:0});
 useEffect(()=>{state.current={last:null,seconds:0};},[id]);
 const flush=(completed=false)=>{const t=state.current,seconds=t.seconds;t.seconds=0;if(seconds>0||completed)api('/study/'+id,'POST',{seconds:Math.min(seconds,15),completed,event:globalThis.crypto?.randomUUID?.()||'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>(c==='x'?Math.random()*16|0:8+Math.random()*4|0).toString(16))}).catch(()=>{});};
 useEffect(()=>()=>{flush();},[id]);
 return {tick(v){const t=state.current,now=performance.now();if(!v.paused&&!v.seeking&&t.last!==null){const delta=(now-t.last)/1000;if(delta<=2)t.seconds+=delta;}t.last=now;if(t.seconds>=10)flush();},stop(){state.current.last=null;flush();},end(){state.current.last=null;flush(true);}};
}
