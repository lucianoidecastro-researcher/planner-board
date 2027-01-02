// Prioridades: open projects by relevância (projects.value) and completude (projects.stage), as a grid of three by three and as a quick list to fill in,
// and the queue: projects.queue is a place in the order (any positive number), projects.turn says whose turn it is, projects.ask when to ask the coauthors.
import{html,raw,today,monthName,plural}from'../util.js';
import{rows,get,patch,ui,setUi}from'../store.js';
import{FIELDS,FINISHED,recurring,areas,areaOf,areaName,topOf,kindInfo,seatIn,inView,docsOf,docAt}from'../model.js';
import{ACT,CHG,DROP,tag,icon,opts,openMenu,closeMenu,toast,refresh}from'../ui.js';
import{places}from'./projects.js';
const V=FIELDS['projects.value'].filter(o=>o[0]),S=FIELDS['projects.stage'].filter(o=>o[0]),ORDER=FIELDS['projects.status'].map(o=>o[0]),RANK={Resubmit:0,Active:1,'Under review':2};
const known=(l,v)=>l.some(o=>o[0]===v),sorted=p=>known(V,p.value)&&known(S,p.stage),rank=p=>RANK[p.status]??3+ORDER.indexOf(p.status);
const away=p=>['Coauthors','Journal'].includes(p.turn),queued=p=>+p.queue>0,mine=p=>queued(p)&&!away(p),byQueue=(a,b)=>a.queue-b.queue;
const isOpenWork=p=>!recurring(p)&&!FINISHED.includes(p.status);
const lastDoc=p=>docsOf(p).map(docAt).sort().pop()||'';
/** areaId as in the page Projetos. Without one it shows Intelectual; 'all' shows every Vida. */
export function priorityPage(areaId='k-thinker',only=''){
  if(areaId==='all')areaId='';
  const every=areas(),area=every.find(a=>a.id===areaId),kind=areaId.startsWith('k-')?kindInfo(areaId.slice(2)):null,top=topOf(area),subs=top?every.filter(a=>a.parent===top.id):[],seat=seatIn(area||kind?areaId:'');
  const open=rows('projects').filter(isOpenWork),all=open.filter(p=>seat(p)!==null&&(only!=='none'||seat(p)===areaId)).sort((a,b)=>rank(a)-rank(b)||a.title.localeCompare(b.title)),todo=all.filter(p=>!sorted(p)),tab=['grid','queue'].includes(ui.prtab)?ui.prtab:'';
  return html`<div class="head"><h1>Prioridades</h1><span class="sub">${plural(all.length,'projeto')} em aberto</span><span class="sp"></span><div class="seg" role="group" aria-label="Modo de ver">${[['','Classificar ('+todo.length+')'],['grid','Matriz ('+(all.length-todo.length)+')'],['queue','Fila ('+all.filter(mine).length+')']].map(([v,l])=>html`<button data-act="prTab" data-v="${v}" class="${tab===v?'on':''}" aria-pressed="${tab===v?'true':'false'}">${l}</button>`)}</div></div>
  <div class="tools">${places(every,kind||(top&&kindInfo(top.kind)),top,subs,areaId,only,top?open.filter(inView(top.id)):[])}</div>
  ${tab==='queue'?queue(all):tab==='grid'?matrix(all.filter(sorted)):todo.length?html`<section class="panel">${todo.map(line)}</section>`:html`<div class="panel empty">${all.length?'Todos classificados. Veja a Matriz.':'Nenhum projeto em aberto aqui.'}</div>`}`}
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

/* The queue. The first is the main project and the second the one for when it gets stuck. */
const label=(k,v)=>(FIELDS['projects.'+k].find(o=>o[0]===v)||['',''])[1];
const about=p=>html`<div class="pmeta">${tag('projects',p,'status',true)}${tag('projects',p,'turn',true)}${sorted(p)&&html`<span>${label('value',p.value)} · ${label('stage',p.stage)}</span>`}<span>${areaName(areaOf(p))||'Sem área'}</span></div>`;
const qrow=(p,lead,btns)=>html`<div class="item prline">${lead}<div class="t"><a class="ptl" href="#project/${p.id}">${p.title}</a>${about(p)}</div><div class="dbtn">${btns}</div></div>`;
function queue(all){
  const q=all.filter(mine).sort(byQueue),co=all.filter(p=>p.turn==='Coauthors').sort((a,b)=>(a.ask||'9').localeCompare(b.ask||'9')||a.title.localeCompare(b.title)),jo=all.filter(p=>p.turn==='Journal');
  const free=all.filter(p=>!queued(p)&&!away(p)),group=(l,ps)=>ps.length>0&&html`<optgroup label="${l}">${opts(ps.map(p=>[p.id,p.title]),'')}</optgroup>`,back=p=>html`<button class="btn" data-act="qBack" data-id="${p.id}" aria-label="Voltou para mim: ${p.title}">Voltou para mim</button>`;
  return html`<section class="panel"><div class="phead"><h2>Minha vez</h2><span class="mut">O primeiro é o principal; o segundo, o secundário</span></div>
   ${q.map((p,i)=>qrow(p,html`<span class="qn num" aria-hidden="true">${i+1}</span>`,html`<button class="btn ico" data-act="qMove" data-id="${p.id}" data-v="-1" ${i===0&&raw('disabled')} aria-label="Subir ${p.title}">↑</button><button class="btn ico" data-act="qMove" data-id="${p.id}" data-v="1" ${i===q.length-1&&raw('disabled')} aria-label="Descer ${p.title}">↓</button><button class="btn ghost" data-act="qOut" data-id="${p.id}" aria-label="Tirar da fila: ${p.title}">Tirar</button>`))}
   ${!q.length&&html`<p class="empty">A fila está vazia.</p>`}
   ${free.length>0&&html`<div class="addline"><select class="grow" data-chg="qAdd" aria-label="Pôr um projeto na fila"><option value="">+ Pôr um projeto no fim da fila</option>${V.flatMap(v=>S.map(s=>group(v[1]+' · '+s[1],free.filter(p=>p.value===v[0]&&p.stage===s[0]))))}${group('Sem classificação',free.filter(p=>!sorted(p)))}</select></div>`}</section>
  <section class="panel"><div class="phead"><h2>Com coautores</h2><span class="mut">${co.length||''}</span></div>${co.length?co.map(p=>qrow(p,'',html`<label class="qask"><span class="sm mut">Perguntar em</span><input type="date" class="${p.ask&&p.ask<=today()?'late':''}" data-chg="field" data-t="projects" data-id="${p.id}" data-f="ask" value="${p.ask||''}" aria-label="Quando perguntar sobre ${p.title}"></label>${back(p)}`)):html`<p class="empty">Nenhum projeto com coautores agora.</p>`}</section>
  <section class="panel"><div class="phead"><h2>Com a revista</h2><span class="mut">${jo.length||''}</span></div>${jo.length?jo.map(p=>qrow(p,'',back(p))):html`<p class="empty">Nenhum projeto com uma revista agora.</p>`}</section>`}
const line2=skip=>rows('projects').filter(p=>mine(p)&&p.id!==skip&&isOpenWork(p)).sort(byQueue);
const change=(id,ch,msg)=>{const p=get('projects',id),was=Object.fromEntries(Object.keys(ch).map(k=>[k,p[k]||'']));patch('projects',id,ch);toast(msg+': '+p.title,()=>patch('projects',id,was));refresh()};
ACT.qMove=el=>{const ids=[...el.closest('.panel').querySelectorAll('[data-act=qOut]')].map(b=>b.dataset.id),i=ids.indexOf(el.dataset.id),a=get('projects',ids[i]),b=get('projects',ids[i+ +el.dataset.v]);if(!a||!b)return;
  const x=a.queue,y=b.queue;patch('projects',a.id,{queue:y});patch('projects',b.id,{queue:x});refresh()};
ACT.qOut=el=>change(el.dataset.id,{queue:0},'Fora da fila');
CHG.qAdd=el=>{const id=el.value;if(!id)return;const last=line2(id).pop();change(id,{queue:(last?last.queue:0)+1,turn:'Me'},'Na fila')};
/** What comes back from others goes second: ahead of the secondary project, never ahead of the main one. */
ACT.qBack=el=>{const[a,b]=line2(el.dataset.id);change(el.dataset.id,{turn:'Me',ask:'',queue:!a?1:b?(a.queue+b.queue)/2:a.queue+1},'De volta na fila')};
