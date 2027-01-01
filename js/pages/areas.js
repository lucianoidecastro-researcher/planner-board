// Areas: kinds (fixed) > areas > sub-areas. Opening one area lets you sort its projects into sub-areas.
import{html,raw,plural,byText}from'../util.js';
import{rows,get,put,patch,remove}from'../store.js';
import{KINDS,NOKIND,areas,within}from'../model.js';
import{ACT,CHG,INP,SUBMIT,opts,areaOpts,tag,openDialog,closeDialog,toast,refresh,icon}from'../ui.js';
let q='',loose=false;const picked=new Set();
const count=id=>{const ids=within(id);return rows('projects').filter(p=>ids.includes(p.area_id)).length};
function row(a,all){
  const kids=all.some(x=>x.parent===a.id),val=a.parent?'a:'+a.parent:'k:'+a.kind;
  return html`<div class="arow ${a.parent?'child':''}"><input type="color" value="${a.color}" data-chg="field" data-t="areas" data-id="${a.id}" data-f="color" aria-label="Colour of ${a.title}"><input class="nm" value="${a.title}" data-chg="field" data-t="areas" data-id="${a.id}" data-f="title" aria-label="Name">
   <select data-chg="arPlace" data-id="${a.id}" aria-label="Where ${a.title} belongs"><optgroup label="Area under">${opts([...KINDS,...(a.kind?[]:[NOKIND])].map(k=>['k:'+k[0],k[1]]),val)}</optgroup>${!kids&&html`<optgroup label="Sub-area of">${opts(all.filter(x=>!x.parent&&x.id!==a.id).map(x=>['a:'+x.id,x.title]),val)}</optgroup>`}</select>
   <a class="btn" href="#${a.parent?'projects':'areas'}/${a.id}">${plural(count(a.id),'project')}</a>${!a.parent&&html`<button class="btn" data-act="arSub" data-id="${a.id}">${icon('plus')}Sub-area</button>`}<button class="btn ghost ico" data-act="arDel" data-id="${a.id}" aria-label="Delete ${a.title}">${icon('x')}</button></div>`}
export function areasPage(id){
  const all=areas(),cur=all.find(a=>a.id===id&&!a.parent);if(cur)return one(cur,all);
  const sec=k=>{const as=all.filter(a=>!a.parent&&a.kind===k[0]);return(k[0]||as.length>0)&&html`<section class="panel"><div class="phead"><h2><span class="dot" style="--c:${k[2]}"></span> ${k[1]}</h2><span class="mut">${k[0]?plural(as.length,'area'):'Choose where each of these belongs'}</span></div>${as.map(a=>html`${row(a,all)}${all.filter(x=>x.parent===a.id).map(x=>row(x,all))}`)}
    ${k[0]&&html`<form class="addline" data-submit="arAdd" data-v="${k[0]}"><input class="grow" id="ar-${k[0]}" name="title" placeholder="New area in ${k[1]}" autocomplete="off" aria-label="New area in ${k[1]}"><button class="btn">Add</button></form>`}</section>`};
  return html`<div class="head"><h1>Areas</h1><span class="sub">The five Vidas are fixed. Areas and sub-areas are yours to change.</span></div>${[NOKIND,...KINDS].map(sec)}`}
function one(a,all){
  const subs=all.filter(x=>x.parent===a.id),ids=[a.id,...subs.map(x=>x.id)],every=rows('projects').filter(p=>ids.includes(p.area_id)),ps=every.filter(p=>p.title.toLowerCase().includes(q.toLowerCase())&&(!loose||p.area_id===a.id)).sort(byText(p=>p.title));
  const shown=new Set(ps.map(p=>p.id));[...picked].forEach(x=>{if(!shown.has(x))picked.delete(x)});
  return html`<div class="crumb"><a href="#areas">Areas</a></div><div class="head"><h1>${a.title}</h1><span class="sub">${plural(every.length,'project')}</span><span class="sp"></span><a class="btn" href="#projects/${a.id}">Open board</a></div>
   <section class="panel"><div class="phead"><h2>Sub-areas</h2></div>${subs.length?subs.map(x=>row(x,all)):html`<p class="empty">No sub-areas yet.</p>`}<p style="margin-top:10px"><button class="btn" data-act="arSub" data-id="${a.id}">${icon('plus')}Sub-area</button></p></section>
   <section class="panel"><div class="phead"><h2>Sort projects</h2><span class="mut">Tick several and move them together</span></div>
    <div class="tools" style="margin-bottom:8px"><input id="arq" class="grow" type="search" data-inp="arSearch" value="${q}" placeholder="Search projects" aria-label="Search projects"><label class="nav"><input type="checkbox" data-chg="arLoose" ${loose&&raw('checked')}>Only without a sub-area</label></div>
    <div class="item"><input type="checkbox" data-chg="arAll" ${ps.length>0&&picked.size===ps.length&&raw('checked')} aria-label="Select all shown"><div class="t mut">${picked.size?picked.size+' selected':'Select all shown ('+ps.length+')'}</div>${picked.size>0&&html`<select data-chg="arMove" aria-label="Move selected to">${areaOpts('','Move to…')}</select>`}</div>
    ${ps.map(p=>html`<div class="item"><input type="checkbox" data-chg="arPick" data-id="${p.id}" ${picked.has(p.id)&&raw('checked')} aria-label="Select ${p.title}"><div class="t"><a href="#project/${p.id}">${p.title}</a></div>${tag('projects',p,'status')}<select data-chg="field" data-t="projects" data-id="${p.id}" data-f="area_id" aria-label="Sub-area of ${p.title}" style="width:170px">${opts([[a.id,'No sub-area'],...subs.map(x=>[x.id,x.title])],p.area_id)}</select></div>`)}${!ps.length&&html`<p class="empty">No projects to show.</p>`}</section>`}
const add=(title,ch)=>put('areas',{id:'c'+crypto.randomUUID().slice(0,12),title,...ch});
SUBMIT.arAdd=(f,d)=>{const t=d.title.trim();if(!t)return;add(t,{kind:f.dataset.v,parent_id:''});f.reset();refresh()};
ACT.arSub=el=>openDialog(html`<h2>New sub-areas of ${get('areas',el.dataset.id).title}</h2><form data-submit="arSubs" data-id="${el.dataset.id}"><label class="field"><span>One name per line</span><textarea name="names" required></textarea></label><div class="dfoot"><button class="btn pri">Add</button><button type="button" class="btn" data-act="closeDialog">Cancel</button></div></form>`);
SUBMIT.arSubs=(f,d)=>{d.names.split('\n').map(s=>s.trim()).filter(Boolean).forEach(t=>add(t,{parent_id:f.dataset.id}));closeDialog();refresh()};
CHG.arPlace=el=>{const v=el.value.slice(2);patch('areas',el.dataset.id,el.value[0]==='k'?{kind:v,parent_id:''}:{parent_id:v});refresh()};
/** Projects of a deleted sub-area go up to its area; a deleted area takes its sub-areas with it. */
ACT.arDel=el=>{const id=el.dataset.id,a=areas().find(x=>x.id===id),kids=within(id),ps=a.parent?rows('projects').filter(p=>p.area_id===id).map(p=>p.id):[],n=count(id);
  ps.forEach(p=>patch('projects',p,{area_id:a.parent}));const back=remove(...kids.map(k=>['areas',k]));
  toast(a.parent?'Sub-area deleted. Its projects are now directly in the area.':'Area deleted.'+(n?' '+plural(n,'project')+' now without an area.':''),()=>{back();ps.forEach(p=>patch('projects',p,{area_id:id}))});
  if(!a.parent&&location.hash!=='#areas')location.hash='areas';refresh()};
INP.arSearch=el=>{q=el.value;refresh()};
CHG.arLoose=el=>{loose=el.checked;refresh()};
CHG.arPick=el=>{el.checked?picked.add(el.dataset.id):picked.delete(el.dataset.id);refresh()};
CHG.arAll=el=>{const on=el.checked;document.querySelectorAll('[data-chg=arPick]').forEach(x=>on?picked.add(x.dataset.id):picked.delete(x.dataset.id));refresh()};
CHG.arMove=el=>{if(!el.value)return;const v=el.value,was=[...picked].map(id=>[id,get('projects',id).area_id]);was.forEach(([id])=>patch('projects',id,{area_id:v}));picked.clear();toast(plural(was.length,'project')+' moved',()=>was.forEach(([id,o])=>patch('projects',id,{area_id:o})));refresh()};
