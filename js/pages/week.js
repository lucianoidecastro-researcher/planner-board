// Plan week: seven day columns; drag tasks onto a day, or use the menu on each card.
import{html,today,addDays,weekStart,shortDay,wday,niceDay,hm,sum}from'../util.js';
import{rows,patch,remove}from'../store.js';
import{planFor,whereTitle,whereColor,projColor,isOpen}from'../model.js';
import{ACT,DROP,openMenu,closeMenu,planTask,toast,refresh,icon,due,weekPick}from'../ui.js';
let shown='';
export function week(arg){
  const w=weekStart(/^\d{4}-\d\d-\d\d$/.test(arg||'')?arg:today());shown=w;
  const days=Array.from({length:7},(_,i)=>addDays(w,i)),inWeek=new Set(days.flatMap(planFor).map(p=>p.task_id)),mins=ps=>sum(ps,p=>+p.planned||0);
  const tray=rows('tasks').filter(t=>isOpen(t)&&!inWeek.has(t.id)).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9')),thisW=w===weekStart(today());
  return html`<div class="head"><h1>${shortDay(days[0])} a ${shortDay(days[6])}</h1><span class="sub">${hm(mins(days.flatMap(planFor)))} planejados</span>${weekPick(w)}<span class="sp"></span><a class="btn ico" href="#week/${addDays(w,-7)}" aria-label="Semana anterior">${icon('left')}</a>${!thisW&&html`<a class="btn" href="#week">Esta semana</a>`}<a class="btn ico" href="#week/${addDays(w,7)}" aria-label="Próxima semana">${icon('right')}</a></div>
  <div class="weekgrid">${days.map(d=>{const it=planFor(d);return html`<section class="wday ${d===today()?'today':''}" data-drop="day:${d}"><header><a href="#today/${d}" aria-label="Planejar ${niceDay(d)}">${wday(d)} ${+d.slice(8)}</a><div class="sm mut num">${it.length?hm(mins(it)):'Livre'}</div></header><div class="kbody">
   ${it.map(x=>html`<article class="wcard ${x.done?'done':''}" draggable="true" data-drag="plan_items:${x.id}" style="--c:${whereColor(x)}" data-tip="${whereTitle(x)||'Sem projeto'}">${x.start&&html`<div class="num sm mut">${x.start}–${x.end}</div>`}<div class="wt">${x.title}</div><div class="foot"><span>${+x.planned?hm(+x.planned):''}</span><button class="btn ghost ico" data-act="wMenu" data-id="${x.id}" data-t="plan_items" aria-label="Mudar ${x.title}">${icon('more')}</button></div></article>`)}<button class="btn ghost wadd" data-act="planNew" data-v="${d}" aria-label="Planejar algo: ${niceDay(d)}">${icon('plus')}Novo</button></div></section>`})}</div>
  <section class="panel"><div class="phead"><h2>Tarefas fora desta semana</h2><span class="mut">Arraste para um dia</span></div>${tray.length?html`<div class="tray">${tray.map(t=>html`<article class="wcard" draggable="true" data-drag="tasks:${t.id}" style="--c:${t.project_id?projColor(t.project_id):'var(--empty)'}"><div class="wt">${t.title}</div><div class="foot"><span>${t.due?due(t.due):'Sem data'}</span><button class="btn ghost ico" data-act="wMenu" data-id="${t.id}" data-t="tasks" aria-label="Planejar ${t.title}">${icon('more')}</button></div></article>`)}</div>`:html`<p class="empty">Todas as tarefas abertas estão nesta semana.</p>`}</section>`}
const place=(t,id,d)=>t==='tasks'?planTask(id,d):patch('plan_items',id,{date:d,o:Date.now()});
DROP.day=place;
ACT.wMenu=el=>{const{t,id}=el.dataset;openMenu(el,html`${t==='plan_items'&&html`<button class="mi" data-act="planEdit" data-id="${id}">Editar hora e detalhes</button>`}${Array.from({length:7},(_,i)=>addDays(shown,i)).map(d=>html`<button class="mi" data-act="wPlace" data-t="${t}" data-id="${id}" data-v="${d}">${t==='tasks'?'Planejar para':'Mover para'} ${wday(d).toLowerCase()} ${+d.slice(8)}</button>`)}${t==='plan_items'&&html`<button class="mi bad" data-act="wDrop" data-id="${id}">Tirar do plano</button>`}`)};
ACT.wPlace=el=>{place(el.dataset.t,el.dataset.id,el.dataset.v);closeMenu();refresh()};
ACT.wDrop=el=>{closeMenu();toast('Tirado do plano',remove(['plan_items',el.dataset.id]));refresh()};
