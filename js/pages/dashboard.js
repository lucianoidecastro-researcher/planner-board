// Long-term dashboard: the week at a glance, what is due, and what has gone quiet.
import{html,today,addDays,weekStart,hm,shortDay,niceDay,wday,plural,dayDiff}from'../util.js';
import{rows}from'../store.js';
import{FIELDS,entries,minutes,isOpen,overdue,projTitle,projColor,isLive,recurring}from'../model.js';
import{battery,due}from'../ui.js';
import{bars,totals}from'./time.js';
export function dashboard(){
  const t=today(),w=weekStart(t),now=minutes(entries(w,t)),prev=minutes(entries(addDays(w,-7),addDays(t,-7))),ps=rows('projects').filter(p=>!recurring(p)),open=rows('tasks').filter(isOpen),late=overdue().length;
  const days=Array.from({length:14},(_,i)=>addDays(t,i-13)).map(d=>[d,minutes(entries(d,d))]),mx=Math.max(1,...days.map(d=>d[1]));
  const soon=[...open.filter(x=>x.due&&x.due<=addDays(t,21)).map(x=>[x.due,x.title,x.project_id]),...ps.filter(p=>p.due&&!['Published','Archived'].includes(p.status)&&p.due>=t&&p.due<=addDays(t,21)).map(p=>[p.due,'Prazo do projeto',p.id])].sort((a,b)=>a[0].localeCompare(b[0])).slice(0,8);
  const lastDay=id=>rows('time').filter(e=>e.project_id===id).map(e=>e.start.slice(0,10)).sort().pop();
  const quiet=ps.filter(p=>p.status==='Active').map(p=>[p,lastDay(p.id)]).filter(([,l])=>!l||dayDiff(l,t)>7).sort((a,b)=>(a[1]||'').localeCompare(b[1]||''));
  const month=entries(addDays(t,-29),t),live=ps.filter(isLive),diff=now-prev;
  return html`<div class="head"><h1>Painel geral</h1></div>
  <div class="stats"><a class="stat" href="#time">Registrado esta semana<b>${hm(now)}</b><span class="sm mut">${diff===0?'Igual à':hm(Math.abs(diff))+(diff>0?' a mais que na':' a menos que na')} semana passada até este dia</span></a>
   <a class="stat" href="#tasks">Tarefas abertas<b>${open.length}</b><span class="sm ${late?'late':'mut'}">${late?plural(late,'atrasada'):'Nenhuma atrasada'}</span></a>
   <a class="stat" href="#projects">Projetos em andamento<b>${live.length}</b><span class="sm mut">de ${ps.length}</span></a>
   <a class="stat" href="#kanban">Esperando decisão<b>${ps.filter(p=>p.status==='Under review').length}</b><span class="sm mut">${plural(ps.filter(p=>p.status==='Resubmit').length,'projeto')} a revisar</span></a></div>
  <section class="panel"><h2>Projetos por situação</h2>${ps.length?html`${battery('projects.status',ps,'status',true)}<div class="legend">${FIELDS['projects.status'].map(o=>[o,ps.filter(p=>p.status===o[0]).length]).filter(x=>x[1]).map(([o,n])=>html`<span><i class="dot" style="--c:${o[2]}"></i>${o[1]} <b class="num">${n}</b></span>`)}</div>`:html`<p class="empty">Nenhum projeto ainda.</p>`}</section>
  <div class="grid2"><section class="panel"><h2>Atrasados e com prazo nas próximas três semanas</h2>${soon.length?soon.map(([d,x,p])=>html`<div class="item"><span class="dot" style="--c:${p?projColor(p):'var(--empty)'}"></span><div class="t"><div>${x}</div>${p&&html`<a class="sm" href="#project/${p}">${projTitle(p)}</a>`}</div>${due(d)}</div>`):html`<p class="empty">Nenhum prazo.</p>`}</section>
   <section class="panel"><h2>Horas por dia, últimos 14 dias</h2><div class="cols">${days.map(([d,m])=>html`<div data-tip="${niceDay(d)}: ${hm(m)}">${m>0&&html`<em>${(m/60).toFixed(1).replace('.',',')}</em>`}<i style="height:${m/mx*85}%"></i></div>`)}</div><div class="colx">${days.map(([d])=>html`<span>${wday(d)[0]}<br>${+d.slice(8)}</span>`)}</div></section></div>
  <section class="panel"><h2>Tempo por Vida, últimos 30 dias</h2>${month.length?bars(totals(month,'kind'),minutes(month)):html`<p class="empty">Nenhum tempo registrado.</p>`}</section>
  <div class="grid2"><section class="panel"><h2>Nível de consciência, últimos 30 dias</h2>${month.length?bars(totals(month,'attention'),minutes(month)):html`<p class="empty">Nenhum tempo registrado.</p>`}</section>
   <section class="panel"><h2>Ativos, sem tempo na última semana</h2>${quiet.length?quiet.map(([p,l])=>html`<div class="item"><span class="dot" style="--c:${projColor(p.id)}"></span><div class="t"><a href="#project/${p.id}">${p.title}</a></div><span class="mut sm">${l?'Último: '+shortDay(l):'Sem registro'}</span></div>`):html`<p class="empty">Todos os projetos ativos tiveram tempo esta semana.</p>`}</section></div>`}
