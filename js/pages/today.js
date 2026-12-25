// Plan day: what you intend to do and when. Logging is on its own page (log.js).
import{html,raw,today,addDays,niceDay,hm,sum}from'../util.js';
import{rows,get,put,patch,remove}from'../store.js';
import{planFor,whereTitle,whereColor,unWhere,projTitle,bucket,isOpen}from'../model.js';
import{ACT,CHG,SUBMIT,DROP,whereOpts,planTask,setField,toast,refresh,timeIn,icon,openDialog,closeDialog}from'../ui.js';
import{calendar,toMin,toTime}from'../calendar.js';

/** Completes a start, an end and a length from whichever of them are given. An end before the start means the next day. */
export function timed({start='',end='',planned=0}){
  planned=Math.min(1439,+planned||0);if(!start&&!end)return{start:'',end:'',planned};
  const dur=planned||60;if(!end||end===start)end=toTime(toMin(start)+dur);if(!start)start=toTime(toMin(end)-dur);
  return{start,end,planned:(toMin(end)-toMin(start)+1440)%1440}}
export function todayPage(arg){
  const d=/^\d{4}-\d\d-\d\d$/.test(arg||'')?arg:today(),items=planFor(d),plan=sum(items,p=>+p.planned||0),go=n=>'#today/'+addDays(d,n);
  const sug=rows('tasks').filter(t=>isOpen(t)&&t.due&&t.due<=d&&!items.some(p=>p.task_id===t.id)).sort((a,b)=>a.due.localeCompare(b.due));
  const left=planFor(addDays(d,-1)).filter(p=>!p.done&&!items.some(q=>q.title===p.title));
  const blocks=items.filter(p=>p.start).map(p=>{const a=toMin(p.start),e=toMin(p.end);return{id:p.id,a,b:e<=a?1440:e,title:p.title,sub:whereTitle(p),color:whereColor(p),done:p.done,act:'planEdit',drag:'plan_items',tip:p.start+' to '+p.end+', '+hm(+p.planned)+'\n'+(whereTitle(p)||'No project')}});
  return html`<div class="head"><h1>${niceDay(d)}</h1><span class="sub">${d===today()&&'Today · '}${hm(plan)} planned</span><span class="sp"></span><span class="nav"><a class="btn ico" href="${go(-1)}" aria-label="Previous day">${icon('left')}</a><input type="date" value="${d}" data-chg="dayGo" aria-label="Go to date"><a class="btn ico" href="${go(1)}" aria-label="Next day">${icon('right')}</a>${d!==today()&&html`<a class="btn" href="#today">Today</a>`}</span></div>
  <div class="grid2"><div>
   <section class="panel"><div class="phead"><h2>Plan</h2><span class="mut">${items.filter(p=>p.done).length} of ${items.length} done</span></div>
   ${items.length?items.map(row):html`<p class="empty">Nothing planned yet. Add something below, or click a time in the calendar.</p>`}
   <form class="addline" data-submit="planAdd" data-d="${d}"><input class="grow" id="planadd" name="title" placeholder="Add to plan" autocomplete="off" aria-label="Add to plan"><select name="where" aria-label="Project or area">${whereOpts({})}</select><span class="times">${timeIn(html`name="start" aria-label="Start"`)}<span class="mut">to</span>${timeIn(html`name="end" aria-label="End"`)}</span><button class="btn pri">Add</button></form></section>
   ${left.length>0&&html`<section class="panel"><div class="phead"><h2>Unfinished from the day before</h2><button class="btn" data-act="planCarry" data-v="${d}">Move all here</button></div>${left.map(p=>html`<div class="item"><div class="t">${p.title}</div></div>`)}</section>`}
   ${sug.length>0&&html`<section class="panel"><h2>Due, not in the plan</h2>${sug.slice(0,8).map(t=>html`<div class="item"><div class="t"><div>${t.title}</div><div class="sm mut">${projTitle(t.project_id)}</div></div>${bucket(t)==='late'&&html`<span class="late sm">Overdue</span>`}<button class="btn" data-act="planSug" data-id="${t.id}" data-v="${d}">Add</button></div>`)}</section>`}
  </div><section class="panel"><div class="phead"><h2>Calendar</h2><span class="mut">Click a free time to plan it, or drag something there</span></div>${calendar(d,blocks,true)}</section></div>`}
const time=(p,f)=>timeIn(html`data-chg="planTime" data-id="${p.id}" data-f="${f}" aria-label="${f==='start'?'Start':'End'} of ${p.title}"`,p[f]);
const row=p=>html`<div class="item plan ${p.done?'done':''}" draggable="true" data-drag="plan_items:${p.id}"><input type="checkbox" data-chg="planDone" data-id="${p.id}" ${p.done&&raw('checked')} aria-label="Done: ${p.title}"><div class="t"><div>${p.title}</div><div class="sm mut">${whereTitle(p)&&html`<span class="dot" style="--c:${whereColor(p)}"></span> ${whereTitle(p)}`}${+p.planned>0&&(whereTitle(p)?' · ':'')+hm(+p.planned)}</div></div>
  <span class="times">${time(p,'start')}<span class="mut">to</span>${time(p,'end')}</span><button class="btn ghost ico" data-act="planEdit" data-id="${p.id}" aria-label="Edit ${p.title}">${icon('more')}</button></div>`;
export function openPlan(p){openDialog(html`<h2>${p.id?'Planned activity':'Plan an activity'}</h2><form data-submit="planSave" data-id="${p.id||''}"><label class="field"><span>What</span><input name="title" value="${p.title}" autocomplete="off" placeholder="Leave empty to use the project or area name"></label>
  <label class="field"><span>Project or area</span><select name="where">${whereOpts(p)}</select></label>
  <div class="frow"><label class="field"><span>Date</span><input type="date" name="date" required value="${p.date||today()}"></label><label class="field"><span>Start</span>${timeIn(html`name="start"`,p.start)}</label><label class="field"><span>End</span>${timeIn(html`name="end"`,p.end)}</label></div>
  <label class="field"><span>Minutes, if you have no fixed time</span><input type="number" min="0" step="5" name="planned" value="${p.start?'':p.planned||''}"></label>
  <div class="dfoot"><button class="btn pri">Save</button><button type="button" class="btn" data-act="closeDialog">Cancel</button><span class="sp"></span>${p.id&&html`<button type="button" class="btn ghost bad" data-act="planDel" data-id="${p.id}">Remove</button>`}</div></form>`)}
const fresh=()=>({id:'l'+crypto.randomUUID().slice(0,12),o:Date.now(),task_id:'',done:false});
CHG.dayGo=el=>{if(el.value>'1990')location.hash='today/'+el.value};
CHG.planDone=el=>{const p=patch('plan_items',el.dataset.id,{done:el.checked});if(p.task_id&&get('tasks',p.task_id))setField('tasks',p.task_id,'status',p.done?'done':'open');refresh()};
CHG.planTime=el=>{const p=get('plan_items',el.dataset.id),v=el.value;if(!p)return;
  patch('plan_items',p.id,timed(!v?{planned:p.planned}:el.dataset.f==='start'?{start:v,planned:p.planned}:{start:p.start,end:v,planned:p.planned}));refresh()};
ACT.planEdit=el=>openPlan(get('plan_items',el.dataset.id));
ACT.planAt=el=>openPlan({date:el.dataset.id,start:el.dataset.v,end:toTime(toMin(el.dataset.v)+60)});
ACT.planNew=el=>openPlan({date:el.dataset.v});
ACT.planDel=el=>{toast('Removed from the plan',remove(['plan_items',el.dataset.id]));closeDialog();refresh()};
ACT.planSug=el=>{planTask(el.dataset.id,el.dataset.v);refresh()};
ACT.planCarry=el=>{const d=el.dataset.v,have=new Set(planFor(d).map(p=>p.title));planFor(addDays(d,-1)).filter(p=>!p.done&&!have.has(p.title)).forEach(p=>patch('plan_items',p.id,{date:d,start:'',end:''}));refresh()};
DROP.slot=(t,id,v)=>{const p=t==='plan_items'&&get(t,id);if(p)patch(t,id,timed({start:v,planned:p.planned}))};
SUBMIT.planAdd=(f,v)=>{const w=unWhere(v.where),title=v.title.trim()||whereTitle(w);if(!title)return;put('plan_items',{...fresh(),date:f.dataset.d,title,...w,...timed(v)});f.reset();refresh()};
SUBMIT.planSave=(f,v)=>{const w=unWhere(v.where),old=get('plan_items',f.dataset.id),title=v.title.trim()||whereTitle(w)||'Untitled';
  const task=old&&old.project_id===w.project_id?old.task_id:'';
  put('plan_items',{...(old||fresh()),...w,task_id:task,title,date:v.date,...timed(v)});closeDialog();refresh()};
