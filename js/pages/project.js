// One project: key facts on top, then tabs.
import{html,hm,httpsUrl,byText}from'../util.js';
import{rows,get,put,patch,remove}from'../store.js';
import{TYPES,alsoOf,areaName,typeOf,canSubmit,topOf,areaOf,peopleOf,tasksOf,isOpen,minutes}from'../model.js';
import{ACT,CHG,SUBMIT,cell,opts,areaOpts,taskTable,toast,refresh,icon}from'../ui.js';
import{entryList}from'./time.js';
import{subTable}from'./submissions.js';

export function project(id,tab='tasks'){
  const p=get('projects',id);if(!p)return html`<h1>Projeto não encontrado</h1><p><a href="#projects">Voltar aos projetos</a></p>`;
  const a=areaOf(p),ts=tasksOf(id).sort((x,y)=>isOpen(y)-isOpen(x)||(x.due||'9').localeCompare(y.due||'9')),subs=rows('submissions').filter(s=>s.project_id===id),es=rows('time').filter(e=>e.project_id===id).sort((x,y)=>x.start<y.start?1:-1),ps=peopleOf(id);
  const inp=(f,type)=>html`<input type="${type}" data-chg="field" data-t="projects" data-id="${id}" data-f="${f}" value="${p[f]}" aria-label="${{start:'Início',due:'Prazo'}[f]||f}">`;
  const TABS={
    tasks:()=>html`<div class="bwrap" style="--c:${a?a.color:'var(--empty)'}">${taskTable(ts,{project:false,add:{key:'proj',project_id:id}})}</div>`,
    submissions:()=>subTable(subs,id),
    time:()=>html`<div class="panel"><div class="phead"><h2>${hm(minutes(es))} registrados</h2><span class="mut">${es.length===1?'1 registro':es.length+' registros'}</span></div>${entryList(es.slice(0,60),true)}${es.length>60&&html`<p class="mut sm">Aqui estão os 60 mais recentes. Os outros estão no Histórico.</p>`}</div>`,
    notes:()=>html`<textarea style="min-height:320px;padding:14px" data-chg="field" data-t="projects" data-id="${id}" data-f="notes" aria-label="Notas" placeholder="Decisões, próximos passos, questões em aberto">${p.notes}</textarea>`,
    details:()=>details(p,ps)};
  const names=[['tasks','Tarefas',ts.filter(isOpen).length],...(canSubmit(p)?[['submissions','Submissões',subs.length]]:[]),['time','Tempo'],['notes','Notas'],['details','Pessoas e links',ps.length]];
  if(!names.some(n=>n[0]===tab))tab='tasks';
  return html`<div class="crumb"><a href="#projects">Projetos</a>${a&&a.parent&&html` / <a href="#projects/${a.parent}">${topOf(a).title}</a>`}${a&&html` / <a href="#projects/${a.id}">${a.title}</a>`}</div>
   <h1><textarea rows="1" class="inline ptitle" id="ptitle" data-chg="field" data-t="projects" data-id="${id}" data-f="title" aria-label="Título do projeto">${p.title}</textarea></h1>
   <div class="facts" style="margin-top:12px"><div class="fact"><span>Situação</span>${cell('projects',p,'status')}</div><div class="fact"><span>Prioridade</span>${cell('projects',p,'priority')}</div>
    <div class="fact"><span>Área</span><select data-chg="field" data-t="projects" data-id="${id}" data-f="area_id" aria-label="Área">${areaOpts(p.area_id,'Sem área')}</select></div>
    <div class="fact"><span>Início</span>${inp('start','date')}</div><div class="fact"><span>Prazo</span>${inp('due','date')}</div><div class="fact"><span>Horas registradas</span><div class="val num">${hm(minutes(es))}</div></div></div>
   <div class="also"><span class="mut">Também em</span>${alsoOf(p).map(x=>html`<span class="chip">${areaName(x)}<button data-act="alsoDel" data-id="${id}" data-v="${x.id}" aria-label="Tirar ${areaName(x)}">✕</button></span>`)}<select data-chg="alsoAdd" data-id="${id}" aria-label="Acrescentar uma área secundária">${areaOpts('','+ Área secundária')}</select></div>
   <nav class="tabs" aria-label="Partes do projeto">${names.map(([k,l,n])=>html`<a href="#project/${id}/${k}" class="${tab===k?'on':''}">${l}${n>0&&' '+n}</a>`)}</nav>${TABS[tab]()}`}
function details(p,ps){
  const id=p.id,free=rows('people').filter(x=>!ps.some(y=>y.id===x.id)).sort(byText(x=>x.name));
  const f=(k,l,ph)=>html`<label class="field"><span>${l}</span><input data-chg="field" data-t="projects" data-id="${id}" data-f="${k}" value="${p[k]}" placeholder="${ph||''}"></label>`;
  const gh=httpsUrl(p.github);
  return html`<div class="grid2"><div class="panel"><h2>Coautores</h2>${ps.length?ps.map(x=>html`<span class="chip">${x.name}<button data-act="ppDel" data-id="${x.link}" aria-label="Tirar ${x.name}">✕</button></span>`):html`<p class="empty">Nenhum coautor ainda.</p>`}
   <form class="addline" data-submit="ppAdd" data-id="${id}"><input class="grow" name="name" list="ppl" placeholder="Digite um nome" autocomplete="off" aria-label="Nome do coautor"><datalist id="ppl">${free.map(x=>html`<option value="${x.name}"></option>`)}</datalist><button class="btn">Adicionar</button></form></div>
   <div class="panel"><h2>Links e arquivos</h2>${f('overleaf','Código do projeto no Overleaf')}${f('github','Repositório no GitHub','https://github.com/…')}${f('folder','Pasta no computador')}
   ${p.overleaf&&html`<a class="btn" target="_blank" rel="noopener" href="https://www.overleaf.com/project/${encodeURIComponent(p.overleaf)}">Abrir no Overleaf</a> `}${gh&&html`<a class="btn" target="_blank" rel="noopener" href="${gh}">Abrir no GitHub</a>`}
   <label class="field" style="margin-top:12px"><span>Tipo (pesquisas e livros têm a parte Submissões)</span><select data-chg="field" data-t="projects" data-id="${id}" data-f="kind">${opts(TYPES,typeOf(p))}</select></label></div></div>
   <button class="btn bad" data-act="projDel" data-id="${id}">Apagar projeto</button>`}
const setAlso=(id,ids)=>patch('projects',id,{also_ids:ids});
CHG.alsoAdd=el=>{const p=get('projects',el.dataset.id),v=el.value;if(!v)return;if(v===p.area_id)toast('Essa já é a área principal');else setAlso(p.id,[...new Set([...alsoOf(p).map(a=>a.id),v])]);refresh()};
ACT.alsoDel=el=>{const id=el.dataset.id,was=get('projects',id).also_ids;setAlso(id,was.filter(x=>x!==el.dataset.v));toast('Área secundária retirada',()=>setAlso(id,was));refresh()};
SUBMIT.ppAdd=(f,d)=>{const n=d.name.trim();if(!n)return;const pe=rows('people').find(x=>x.name.toLowerCase()===n.toLowerCase())||put('people',{id:'h'+crypto.randomUUID().slice(0,12),name:n});
  if(!peopleOf(f.dataset.id).some(x=>x.id===pe.id))put('project_people',{id:'x'+crypto.randomUUID().slice(0,12),project_id:f.dataset.id,person_id:pe.id});refresh()};
ACT.ppDel=el=>{toast('Coautor retirado deste projeto',remove(['project_people',el.dataset.id]));refresh()};
ACT.projDel=el=>{const id=el.dataset.id,of=t=>rows(t).filter(r=>r.project_id===id).map(r=>[t,r.id]);
  const undo=remove(['projects',id],...of('tasks'),...of('submissions'),...of('project_people'),...of('plan_items'));location.hash='projects';toast('Projeto e tarefas apagados. O tempo registrado fica guardado.',undo)};
