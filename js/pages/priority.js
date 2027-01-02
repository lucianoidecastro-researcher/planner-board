// Prioridades: open projects by relevância (projects.value) and completude (projects.stage), as a grid of three by three and as a quick list to fill in.
import{html,monthName,byText,plural}from'../util.js';
import{rows,get,patch,ui,setUi}from'../store.js';
import{FIELDS,areas,areaOf,areaName,topOf,kindInfo,seatIn,inView,docsOf,docAt}from'../model.js';
import{ACT,DROP,tag,icon,openMenu,closeMenu,toast,refresh}from'../ui.js';
import{places}from'./projects.js';
const V=FIELDS['projects.value'].filter(o=>o[0]),S=FIELDS['projects.stage'].filter(o=>o[0]),ORDER=FIELDS['projects.status'].map(o=>o[0]),RANK={Resubmit:0,Active:1,'Under review':2};
const known=(l,v)=>l.some(o=>o[0]===v),sorted=p=>known(V,p.value)&&known(S,p.stage),rank=p=>RANK[p.status]??3+ORDER.indexOf(p.status);
const lastDoc=p=>docsOf(p).map(docAt).sort().pop()||'';
/** areaId as in the page Projetos. Without one it shows Intelectual; 'all' shows every Vida. */
export function priorityPage(areaId='k-thinker',only=''){
  if(areaId==='all')areaId='';
  const every=areas(),area=every.find(a=>a.id===areaId),kind=areaId.startsWith('k-')?kindInfo(areaId.slice(2)):null,top=topOf(area),subs=top?every.filter(a=>a.parent===top.id):[],seat=seatIn(area||kind?areaId:'');
  const open=rows('projects').filter(p=>!['Published','Archived'].includes(p.status)),all=open.filter(p=>seat(p)!==null&&(only!=='none'||seat(p)===areaId)).sort((a,b)=>rank(a)-rank(b)||a.title.localeCompare(b.title)),todo=all.filter(p=>!sorted(p)),grid=ui.prtab==='grid';
  return html`<div class="head"><h1>Prioridades</h1><span class="sub">${plural(all.length,'projeto')} em aberto</span><span class="sp"></span><div class="seg" role="group" aria-label="Modo de ver">${[['','Classificar ('+todo.length+')'],['grid','Matriz ('+(all.length-todo.length)+')']].map(([v,l])=>html`<button data-act="prTab" data-v="${v}" class="${grid===!!v?'on':''}" aria-pressed="${grid===!!v?'true':'false'}">${l}</button>`)}</div></div>
  <div class="tools">${places(every,kind||(top&&kindInfo(top.kind)),top,subs,areaId,only,top?open.filter(inView(top.id)):[])}</div>
  ${grid?matrix(all.filter(sorted)):todo.length?html`<section class="panel">${todo.map(line)}</section>`:html`<div class="panel empty">${all.length?'Todos classificados. Veja a Matriz.':'Nenhum projeto em aberto aqui.'}</div>`}`}
const pick=(p,f,l)=>html`<div class="seg" role="group" aria-label="${f==='value'?'Relevância':'Completude'} de ${p.title}">${l.map(o=>html`<button data-act="prSet" data-id="${p.id}" data-f="${f}" data-v="${o[0]}" class="${p[f]===o[0]?'on':''}" aria-pressed="${p[f]===o[0]?'true':'false'}">${o[1]}</button>`)}</div>`;
const line=p=>{const d=lastDoc(p),a=areaOf(p);return html`<div class="item prline"><div class="t"><a class="ptl" href="#project/${p.id}">${p.title}</a><div class="pmeta">${tag('projects',p,'status',true)}<span>${a?areaName(a):'Sem área'}</span>${d&&html`<span>Documento alterado em ${monthName(d).toLowerCase()}</span>`}</div></div><div class="prpick">${pick(p,'value',V)}${pick(p,'stage',S)}</div></div>`};
const matrix=ps=>html`<div class="prgrid"><div class="prcorner"></div>${S.map(s=>html`<div class="prtop">${s[1]}</div>`)}
  ${V.map(v=>html`<div class="prside" style="--c:${v[2]}">${v[1]}</div>${S.map(s=>{const here=ps.filter(p=>p.value===v[0]&&p.stage===s[0]);return html`<section class="prcell" data-drop="prio:${v[0]}|${s[0]}" style="--c:${v[2]}" aria-label="${v[1]}, ${s[1]}"><header><span class="prname">${v[1]} · ${s[1]}</span><span class="mut num">${here.length}</span></header>
    ${here.map(p=>html`<article class="card-k" draggable="true" data-drag="projects:${p.id}"><div class="prcard"><a href="#project/${p.id}" draggable="false">${p.title}</a><button class="btn ghost ico" data-act="prMenu" data-id="${p.id}" aria-haspopup="menu" aria-label="Mudar a classificação de ${p.title}">${icon('more')}</button></div><div class="foot">${tag('projects',p,'status',true)}</div></article>`)}</section>`})}`)}</div>`;
/** Changes one or both marks and offers to undo when the project moves from the list to the grid, or within the grid. */
function mark(id,ch){const p=get('projects',id);if(!p)return;const was={value:p.value||'',stage:p.stage||''};patch('projects',id,ch);const now=get('projects',id),l=(list,v)=>(list.find(o=>o[0]===v)||['',''])[1];
  if(sorted(now))toast(l(V,now.value)+' · '+l(S,now.stage)+': '+p.title,()=>patch('projects',id,was));else if(sorted(p))toast('Voltou para Classificar: '+p.title,()=>patch('projects',id,was));refresh()}
ACT.prTab=el=>{setUi({prtab:el.dataset.v});refresh()};
ACT.prSet=el=>{const{id,f,v}=el.dataset;mark(id,{[f]:(get('projects',id)||{})[f]===v?'':v})};
ACT.prMenu=el=>{const p=get('projects',el.dataset.id);if(!p)return;const part=(t,f,l)=>html`<div class="mh">${t}</div>${l.map(o=>html`<button class="mi" role="menuitemradio" aria-checked="${p[f]===o[0]?'true':'false'}" data-act="prPicked" data-id="${p.id}" data-f="${f}" data-v="${o[0]}">${p[f]===o[0]?'✓ ':''}${o[1]}</button>`)}`;
  openMenu(el,html`${part('Relevância','value',V)}${part('Completude','stage',S)}<div class="mh">Outras</div><button class="mi" data-act="prPicked" data-id="${p.id}" data-f="" data-v="">Classificar de novo</button>`,200)};
ACT.prPicked=el=>{const{id,f,v}=el.dataset;closeMenu();mark(id,f?{[f]:v}:{value:'',stage:''})};
DROP.prio=(t,id,v)=>{const[value,stage]=v.split('|');if(t==='projects')mark(id,{value,stage})};
