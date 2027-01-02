// Documentos: every document on Overleaf in one list, to find it, open it and connect it to a project.
// The list is the table documents; what connects one to a project is still projects.docs (see docsOf in model.js).
import{html,$,monthName,plural}from'../util.js';
import{rows,get,put,patch}from'../store.js';
import{KINDS,NOKIND,docsOf,docAt,areas,areaOf,areaName,inScope,inView,newType}from'../model.js';
import{ACT,CHG,INP,SUBMIT,opts,areaOpts,seg,openDialog,closeDialog,toast,refresh}from'../ui.js';
const STEP=60;
let q='',area='',show='all',sort='at',max=STEP;   // not kept: the page starts on everything
const plain=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[_\-–.]+/g,' ');
/** All documents: those of the list and those only a project knows, each with the projects that hold it. */
export function all(){const m=new Map(rows('documents').map(r=>[r.id,{id:r.id,title:r.title,tags:r.tags||[],out:!!r.out,in:[]}]));
  for(const p of rows('projects'))docsOf(p).forEach((x,i,ds)=>{const d=m.get(x.id)||{id:x.id,title:x.title,tags:[],in:[]};m.set(x.id,d);d.in.push({p,note:x.note,name:x.title,main:i===0&&ds.length>1});if(!d.at||(x.at||'')>d.at)d.at=x.at});
  return[...m.values()].map(d=>({...d,at:docAt(d)}))}
export const KIND={all:()=>true,in:d=>d.in.length>0,free:d=>!d.in.length&&!d.out,out:d=>!d.in.length&&d.out};
export const opener=d=>html`<a class="btn" target="_blank" rel="noopener" href="https://www.overleaf.com/project/${encodeURIComponent(d.id)}" aria-label="Abrir ${d.title||'Documento sem nome'} no Overleaf">Abrir</a>`;
export const leaveOut=d=>html`<button class="btn ghost" data-act="docOut" data-id="${d.id}" data-v="${d.out?'':'1'}" aria-label="${d.out?'Trazer de volta':'Deixar de fora'}: ${d.title}">${d.out?'Trazer de volta':'Deixar de fora'}</button>`;
function row(d){const name=d.title||'Documento sem nome';
  return html`<div class="item doc"><div class="t"><div class="dname">${name}</div>${d.in.map(x=>html`<div class="sm">${x.main&&html`<b>Principal</b> em `}<a href="#project/${x.p.id}/docs">${x.p.title}</a>${areaOf(x.p)&&html`<span class="mut"> · ${areaName(areaOf(x.p))}</span>`}</div>${x.name&&x.name!==name&&html`<div class="sm mut">No projeto: ${x.name}</div>`}${x.note&&html`<div class="sm">${x.note}</div>`}`)}
   ${(d.at||d.tags.length>0)&&html`<div class="sm mut">${d.at&&'Alterado em '+monthName(d.at).toLowerCase()}${d.at&&d.tags.length>0&&' · '}${d.tags.length>0&&'Etiquetas: '+d.tags.join(', ')}</div>`}</div>
   <div class="dbtn">${opener(d)}${!d.in.length&&html`<button class="btn" data-act="docLink" data-id="${d.id}" aria-label="Ligar ${name} a um projeto">Ligar a projeto</button>${leaveOut(d)}`}</div></div>`}
export function docsPage(){
  const ds=all(),words=plain(q).split(' ').filter(Boolean),there=area&&inView(area);
  const found=ds.filter(d=>(!area||d.in.some(x=>there(x.p)))&&(!words.length||(t=>words.every(w=>t.includes(w)))(plain([d.title,...d.tags,...d.in.flatMap(x=>[x.p.title,x.note,x.name])].join(' ')))));
  const n=k=>found.filter(KIND[k]).length,list=found.filter(KIND[show]).sort((a,b)=>sort==='at'?(b.at||'').localeCompare(a.at||'')||a.title.localeCompare(b.title):plain(a.title).localeCompare(plain(b.title)));
  return html`<div class="head"><h1>Documentos</h1><span class="sub">${plural(ds.length,'documento')} no Overleaf</span></div>
  <div class="tools"><input id="docq" class="grow" type="search" data-inp="docFind" value="${q}" placeholder="Buscar por nome, projeto ou etiqueta" aria-label="Buscar documentos"><select data-chg="docArea" aria-label="Área">${areaOpts(area,'Todas as áreas',true)}</select><select data-chg="docSort" aria-label="Ordem">${opts([['at','Mais recentes primeiro'],['title','Por nome']],sort)}</select></div>
  <div class="tools">${seg('docShow',[['all','Todos '+n('all')],['in','Em projetos '+n('in')],['free','Sem projeto '+n('free')],['out','De fora '+n('out')]],show,'Mostrar')}</div>
  <section class="panel">${list.length?list.slice(0,max).map(row):html`<p class="empty">${ds.length?'Nenhum documento aqui.':'A lista ainda está vazia.'}</p>`}</section>
  ${list.length>max&&html`<p><button class="btn" data-act="docMore">Mostrar mais ${Math.min(STEP,list.length-max)}</button> <span class="mut sm">${max} de ${list.length}</span></p>`}`}
INP.docFind=el=>{q=el.value;max=STEP;refresh()};
CHG.docArea=el=>{area=el.value;max=STEP;refresh()};
CHG.docSort=el=>{sort=el.value;refresh()};
ACT.docShow=el=>{show=el.dataset.v;max=STEP;refresh()};
ACT.docMore=()=>{max+=STEP;refresh()};
ACT.docOut=el=>{const{id,v}=el.dataset,was=get('documents',id);if(!was)return;const set=out=>patch('documents',id,{out});set(v?1:0);toast(v?'Deixado de fora. No Overleaf nada muda.':'De volta a Sem projeto',()=>set(was.out||0));refresh()};
/** Puts a document in project `id`, which is created first if it does not exist and a title is given. Returns what undoes it. */
export function attach(d,{id,title,area_id,note}){const doc={id:d.id,title:d.title,note:note||'',...(d.at&&{at:d.at})},p=get('projects',id);
  if(p){const was=docsOf(p);if(!was.some(x=>x.id===d.id))patch('projects',id,{docs:[...was,doc],overleaf:''})}
  else if(title)put('projects',{id,title,area_id,status:'Idea',kind:newType(area_id),priority:'',start:'',due:'',folder:'',overleaf:'',github:'',notes:'',docs:[doc]});
  else return null;
  return()=>{const now=get('projects',id);if(!now)return;const docs=docsOf(now).filter(x=>x.id!==d.id);patch('projects',id,!p&&!docs.length?{docs,x:1}:{docs})}}
/* Connecting, step by step as in Registrar tempo: Vida, then area, tema (only if the area has some) and project. Each choice appears after the one above it.
   seat is the last place used: it is offered again for the next document. */
let seat={k:'',a:'',s:''};
const OLD=['Published','Archived'];
function steps(p=''){const all=areas(),{k,a,s}=seat,inKind=x=>!x.parent&&(x.kind||'none')===k,tops=all.filter(inKind),subs=all.filter(x=>x.parent&&x.parent===a),none=p=>!all.some(x=>x.id===p.area_id);
  const ps=rows('projects').filter(k==='none'&&!a?none:inScope(s||a)).sort((x,y)=>x.title.localeCompare(y.title)),m=x=>[x.id,x.title],ready=a||(k==='none'&&!tops.length);
  const sel=(f,l,o)=>html`<label class="field"><span>${l}</span><select data-chg="docStep" data-f="${f}" required>${o}</select></label>`;
  const group=(l,list)=>list.length>0&&html`<optgroup label="${l}">${opts(list.map(m),p)}</optgroup>`,live=ps.filter(x=>!OLD.includes(x.status));
  return html`${sel('k','Vida',opts([...KINDS.map(x=>[x[0],x[1]]),...(all.some(x=>!x.kind)||rows('projects').some(none)?[['none',NOKIND[1]]]:[])],k,'Escolha'))}
   ${k&&tops.length>0&&sel('a','Área',opts(tops.map(m),a,'Escolha'))}${a&&subs.length>0&&html`<label class="field"><span>Tema</span><select data-chg="docStep" data-f="s">${opts(subs.map(m),s,'Qualquer tema')}</select></label>`}
   ${ready&&sel('p','Projeto',html`<option value="">${ps.length?'Escolha':'Nenhum projeto aqui ainda'}</option>${opts([['new','+ Projeto novo'+(a?' em '+all.find(x=>x.id===(s||a)).title:'')]],p)}${s||!subs.length?group('Em aberto',live):html`${group('Sem tema',live.filter(x=>x.area_id===a))}${subs.map(u=>group(u.title,live.filter(x=>x.area_id===u.id)))}`}${group('Concluídos e arquivados',ps.filter(x=>OLD.includes(x.status)))}`)}`}
ACT.docLink=el=>{const d=all().find(x=>x.id===el.dataset.id);if(!d)return;const as=areas(),at=id=>as.some(a=>a.id===id);
  if(!at(seat.a))seat={k:seat.k,a:'',s:''};else if(!at(seat.s))seat.s='';
  openDialog(html`<h2>Ligar a um projeto</h2><p class="mut">${d.title}</p><form data-submit="docLinkSave" data-id="${d.id}"><div id="docsteps">${steps()}</div>
  <label class="field" data-new hidden><span>Título do projeto novo</span><input name="title" value="${d.title.replace(/_+/g,' ')}" autocomplete="off"></label>
  <label class="field"><span>O que é este documento? (opcional)</span><input name="note" autocomplete="off" placeholder="Por exemplo: versão enviada à revista"></label>
  <div class="dfoot"><button class="btn pri">Ligar</button><button type="button" class="btn" data-act="closeDialog">Cancelar</button></div></form>`)};
CHG.docStep=el=>{const{f}=el.dataset,v=el.value,form=el.form;
  if(f!=='p'){seat=f==='k'?{k:v,a:'',s:''}:f==='a'?{...seat,a:v,s:''}:{...seat,s:v};$('#docsteps').innerHTML=steps();$('#docsteps [data-f='+f+']').focus()}
  const on=f==='p'&&v==='new';$('[data-new]',form).hidden=!on;form.elements.title.required=on};
SUBMIT.docLinkSave=(f,v)=>{const d=all().find(x=>x.id===f.dataset.id),e=$('[data-f=p]',f),to=e&&e.value;if(!d||!to){toast('Escolha um projeto');return}
  const area_id=seat.s||seat.a,title=v.title.trim();if(to==='new'&&!title)return;
  const undo=attach(d,{id:to==='new'?'p'+crypto.randomUUID().slice(0,12):to,title:to==='new'?title:'',area_id,note:v.note.trim()});if(!undo)return;
  closeDialog();toast('Ligado a '+(title&&to==='new'?title:get('projects',to).title),undo);refresh()};
