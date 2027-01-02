// Sugestões: the documents still without a project, each with the project Claude suggests, to approve, change or leave out.
// A suggestion is documents.guess: {project_id, note, sure: 1 or 0} and, for a project that does not exist yet, also {title, area_id}.
import{html,monthName,plural}from'../util.js';
import{rows,get,patch}from'../store.js';
import{areas,areaName}from'../model.js';
import{ACT,toast,refresh}from'../ui.js';
import{all,KIND,attach,opener,leaveOut}from'./docs.js';
/** Where the suggestion leads: {id, title, area, fresh}, or nothing when its project is gone. */
function target(d){const g=(get('documents',d.id)||{}).guess;if(!g||!g.project_id)return null;const p=get('projects',g.project_id),t=p||(g.title&&g);
  return t&&{id:g.project_id,title:t.title,area:areas().find(a=>a.id===t.area_id),area_id:t.area_id,fresh:!p,sure:!!g.sure,note:g.note||''}}
const row=(d,t)=>html`<div class="item doc"><div class="t"><div class="dname">${d.title}</div>${t&&t.note&&html`<div class="sm">${t.note}</div>`}<div class="sm mut">${t&&(t.sure?'Provável':'Palpite')+' · '}${d.at&&'Alterado em '+monthName(d.at).toLowerCase()}${d.tags.length>0&&' · Etiquetas: '+d.tags.join(', ')}</div></div>
  <div class="dbtn">${t&&html`<button class="btn pri" data-act="guessYes" data-id="${d.id}" aria-label="Aprovar ${d.title} em ${t.title}">Aprovar</button>`}<button class="btn" data-act="docLink" data-id="${d.id}" aria-label="Classificar ${d.title} de outra forma">${t?'Outro projeto':'Ligar a projeto'}</button>${opener(d)}${leaveOut(d)}</div></div>`;
export function guessPage(){
  const ds=all().filter(KIND.free).sort((a,b)=>a.title.localeCompare(b.title)),by=new Map(),none=[];
  for(const d of ds){const t=target(d);if(!t){none.push(d);continue}if(!by.has(t.id))by.set(t.id,{t,list:[]});by.get(t.id).list.push([d,t])}
  const score=g=>g.list.filter(x=>x[1].sure).length/g.list.length,groups=[...by.values()].sort((a,b)=>score(b)-score(a)||b.list.length-a.list.length||a.t.title.localeCompare(b.t.title));
  return html`<div class="head"><h1>Sugestões</h1><span class="sub">${ds.length?plural(ds.length,'documento')+' sem projeto':''}</span></div>
  ${ds.length>0&&html`<p class="mut" style="margin-bottom:14px">Aprove a sugestão ou escolha outro projeto. As prováveis vêm primeiro; palpites são só pelo nome do documento.</p>`}
  ${groups.map(({t,list})=>html`<section class="panel"><div class="phead"><h2>${t.fresh?t.title:html`<a href="#project/${t.id}/docs">${t.title}</a>`}</h2><span class="mut sm">${t.fresh&&html`<b>Projeto novo</b> · `}${t.area?areaName(t.area):'Sem área'}</span><span style="flex:1"></span>${list.length>1&&html`<button class="btn" data-act="guessAll" data-v="${t.id}">Aprovar os ${list.length}</button>`}</div>${list.map(x=>row(...x))}</section>`)}
  ${none.length>0&&html`<section class="panel"><h2>Sem sugestão</h2>${none.map(d=>row(d,null))}</section>`}
  ${!ds.length&&html`<section class="panel empty">Todos os documentos já têm projeto ou ficaram de fora.</section>`}`}
const approve=ds=>{const undo=ds.map(([d,t])=>attach(d,{id:t.id,title:t.title,area_id:t.area_id,note:t.note})).reverse();return()=>undo.forEach(f=>f())};
ACT.guessYes=el=>{const d=all().find(x=>x.id===el.dataset.id),t=d&&target(d);if(!t)return;toast('Ligado a '+t.title,approve([[d,t]]));refresh()};
ACT.guessAll=el=>{const ds=all().filter(KIND.free).map(d=>[d,target(d)]).filter(x=>x[1]&&x[1].id===el.dataset.v);if(!ds.length)return;toast(plural(ds.length,'documento')+' em '+ds[0][1].title,approve(ds));refresh()};
