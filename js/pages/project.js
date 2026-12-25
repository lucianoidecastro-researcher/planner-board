// One project: key facts on top, then tabs.
import{html,hm,httpsUrl,byText}from'../util.js';
import{rows,get,put,patch,remove}from'../store.js';
import{TYPES,alsoOf,areaName,typeOf,canSubmit,topOf,areaOf,peopleOf,tasksOf,isOpen,minutes}from'../model.js';
import{ACT,CHG,SUBMIT,cell,opts,areaOpts,taskTable,toast,refresh,icon}from'../ui.js';
import{entryList}from'./time.js';
import{subTable}from'./submissions.js';

export function project(id,tab='tasks'){
  const p=get('projects',id);if(!p)return html`<h1>Project not found</h1><p><a href="#projects">Back to projects</a></p>`;
  const a=areaOf(p),ts=tasksOf(id).sort((x,y)=>isOpen(y)-isOpen(x)||(x.due||'9').localeCompare(y.due||'9')),subs=rows('submissions').filter(s=>s.project_id===id),es=rows('time').filter(e=>e.project_id===id).sort((x,y)=>x.start<y.start?1:-1),ps=peopleOf(id);
  const inp=(f,type)=>html`<input type="${type}" data-chg="field" data-t="projects" data-id="${id}" data-f="${f}" value="${p[f]}" aria-label="${f}">`;
  const TABS={
    tasks:()=>html`<div class="bwrap" style="--c:${a?a.color:'var(--empty)'}">${taskTable(ts,{project:false,add:{key:'proj',project_id:id}})}</div>`,
    submissions:()=>subTable(subs,id),
    time:()=>html`<div class="panel"><div class="phead"><h2>${hm(minutes(es))} logged</h2><span class="mut">${es.length} entries</span></div>${entryList(es.slice(0,60),true)}${es.length>60&&html`<p class="mut sm">Showing the latest 60. The rest are in Time history.</p>`}</div>`,
    notes:()=>html`<textarea style="min-height:320px;padding:14px" data-chg="field" data-t="projects" data-id="${id}" data-f="notes" aria-label="Notes" placeholder="Decisions, next steps, open questions">${p.notes}</textarea>`,
    details:()=>details(p,ps)};
  const names=[['tasks','Tasks',ts.filter(isOpen).length],...(canSubmit(p)?[['submissions','Submissions',subs.length]]:[]),['time','Time'],['notes','Notes'],['details','People & links',ps.length]];
  if(!names.some(n=>n[0]===tab))tab='tasks';
  return html`<div class="crumb"><a href="#projects">Projects</a>${a&&a.parent&&html` / <a href="#projects/${a.parent}">${topOf(a).title}</a>`}${a&&html` / <a href="#projects/${a.id}">${a.title}</a>`}</div>
   <h1><textarea rows="1" class="inline ptitle" id="ptitle" data-chg="field" data-t="projects" data-id="${id}" data-f="title" aria-label="Project title">${p.title}</textarea></h1>
   <div class="facts" style="margin-top:12px"><div class="fact"><span>Status</span>${cell('projects',p,'status')}</div><div class="fact"><span>Priority</span>${cell('projects',p,'priority')}</div>
    <div class="fact"><span>Area</span><select data-chg="field" data-t="projects" data-id="${id}" data-f="area_id" aria-label="Area">${areaOpts(p.area_id,'No area')}</select></div>
    <div class="fact"><span>Start</span>${inp('start','date')}</div><div class="fact"><span>Due</span>${inp('due','date')}</div><div class="fact"><span>Hours logged</span><div class="val num">${hm(minutes(es))}</div></div></div>
   <div class="also"><span class="mut">Also in</span>${alsoOf(p).map(x=>html`<span class="chip">${areaName(x)}<button data-act="alsoDel" data-id="${id}" data-v="${x.id}" aria-label="Remove ${areaName(x)}">✕</button></span>`)}<select data-chg="alsoAdd" data-id="${id}" aria-label="Add a secondary area">${areaOpts('','+ Secondary area')}</select></div>
   <nav class="tabs" aria-label="Project sections">${names.map(([k,l,n])=>html`<a href="#project/${id}/${k}" class="${tab===k?'on':''}">${l}${n>0&&' '+n}</a>`)}</nav>${TABS[tab]()}`}
function details(p,ps){
  const id=p.id,free=rows('people').filter(x=>!ps.some(y=>y.id===x.id)).sort(byText(x=>x.name));
  const f=(k,l,ph)=>html`<label class="field"><span>${l}</span><input data-chg="field" data-t="projects" data-id="${id}" data-f="${k}" value="${p[k]}" placeholder="${ph||''}"></label>`;
  const gh=httpsUrl(p.github);
  return html`<div class="grid2"><div class="panel"><h2>Co-authors</h2>${ps.length?ps.map(x=>html`<span class="chip">${x.name}<button data-act="ppDel" data-id="${x.link}" aria-label="Remove ${x.name}">✕</button></span>`):html`<p class="empty">No co-authors yet.</p>`}
   <form class="addline" data-submit="ppAdd" data-id="${id}"><input class="grow" name="name" list="ppl" placeholder="Add a name" autocomplete="off" aria-label="Co-author name"><datalist id="ppl">${free.map(x=>html`<option value="${x.name}"></option>`)}</datalist><button class="btn">Add</button></form></div>
   <div class="panel"><h2>Links and files</h2>${f('overleaf','Overleaf project ID')}${f('github','GitHub repository','https://github.com/…')}${f('folder','Local folder')}
   ${p.overleaf&&html`<a class="btn" target="_blank" rel="noopener" href="https://www.overleaf.com/project/${encodeURIComponent(p.overleaf)}">Open in Overleaf</a> `}${gh&&html`<a class="btn" target="_blank" rel="noopener" href="${gh}">Open in GitHub</a>`}
   <label class="field" style="margin-top:12px"><span>Type (research and books have a Submissions tab)</span><select data-chg="field" data-t="projects" data-id="${id}" data-f="kind">${opts(TYPES,typeOf(p))}</select></label></div></div>
   <button class="btn bad" data-act="projDel" data-id="${id}">Delete project</button>`}
const setAlso=(id,ids)=>patch('projects',id,{also_ids:ids});
CHG.alsoAdd=el=>{const p=get('projects',el.dataset.id),v=el.value;if(!v)return;if(v===p.area_id)toast('That is already the main area');else setAlso(p.id,[...new Set([...alsoOf(p).map(a=>a.id),v])]);refresh()};
ACT.alsoDel=el=>{const id=el.dataset.id,was=get('projects',id).also_ids;setAlso(id,was.filter(x=>x!==el.dataset.v));toast('Secondary area removed',()=>setAlso(id,was));refresh()};
SUBMIT.ppAdd=(f,d)=>{const n=d.name.trim();if(!n)return;const pe=rows('people').find(x=>x.name.toLowerCase()===n.toLowerCase())||put('people',{id:'h'+crypto.randomUUID().slice(0,12),name:n});
  if(!peopleOf(f.dataset.id).some(x=>x.id===pe.id))put('project_people',{id:'x'+crypto.randomUUID().slice(0,12),project_id:f.dataset.id,person_id:pe.id});refresh()};
ACT.ppDel=el=>{toast('Co-author removed from this project',remove(['project_people',el.dataset.id]));refresh()};
ACT.projDel=el=>{const id=el.dataset.id,of=t=>rows(t).filter(r=>r.project_id===id).map(r=>[t,r.id]);
  const undo=remove(['projects',id],...of('tasks'),...of('submissions'),...of('project_people'),...of('plan_items'));location.hash='projects';toast('Project and its tasks deleted. Logged time is kept.',undo)};
