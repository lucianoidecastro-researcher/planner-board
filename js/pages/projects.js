// Projects: the main board. Table with coloured groups, or Kanban by status.
import{html,hm,sum,byText,plural}from'../util.js';
import{rows,get,put,ui,setUi}from'../store.js';
import{FIELDS,KINDS,NOKIND,TYPES,FINISHED,isLive,recurring,areas,areaOf,areaName,topOf,kindInfo,inScope,inView,seatIn,alsoOf,newType,peopleOf,tasksOf,nextDue,isOpen,len}from'../model.js';
import{ACT,CHG,INP,SUBMIT,DROP,cell,tag,avatars,battery,due,progress,groupHead,opts,areaOpts,setField,recStatus,openDialog,closeDialog,toast,refresh}from'../ui.js';

/** The filter Situação. It sorts projects that can be completed; the recurring ones show only without it, with 'all but finished' and with their own choice. */
const byStatus=p=>!ui.fs?true:ui.fs==='_rec'?recurring(p):ui.fs==='_open'?p.status!==(recurring(p)?'Archived':'Published'):!recurring(p)&&(ui.fs==='_live'?isLive(p):p.status===ui.fs);
const hoursBy=()=>{const m={};rows('time').forEach(e=>{m[e.project_id]=(m[e.project_id]||0)+len(e)});return m};
/** areaId: an area, a sub-area or 'k-<kind>'. only: 'none' shows projects of the area that have no sub-area. */
export function projects(areaId='',only='',board=false){
  const base=board?'kanban':'projects',here=(areaId&&'/'+areaId)+(only&&'/'+only);
  const every=areas(),area=every.find(a=>a.id===areaId),kind=areaId.startsWith('k-')?kindInfo(areaId.slice(2)):null,top=topOf(area),subs=top?every.filter(a=>a.parent===top.id):[],inTop=top?rows('projects').filter(inView(top.id)):[],seat=seatIn(area||kind?areaId:''),H=hoursBy(),q=ui.q.toLowerCase();
  const all=rows('projects').filter(p=>seat(p)!==null&&(only!=='none'||seat(p)===areaId)),guests=rows('projects').some(p=>alsoOf(p).length);
  let list=all.filter(p=>(!q||p.title.toLowerCase().includes(q))&&byStatus(p)&&(!ui.fp||peopleOf(p.id).some(x=>x.id===ui.fp)))
    .map(p=>({...p,_due:nextDue(p),_h:H[p.id]||0}));
  list.sort(ui.sort==='due'?(a,b)=>(a._due||'9').localeCompare(b._due||'9'):ui.sort==='hours'?(a,b)=>b._h-a._h:byText(p=>p.title));
  const rec=list.filter(recurring),done=list.filter(p=>!recurring(p)),can=all.filter(p=>!recurring(p)).length,count=ui.fs==='_rec'?'':done.length===can?plural(can,'projeto'):done.length+' de '+plural(can,'projeto');
  return html`<div class="head"><h1>${area?areaName(area):kind?kind[1]:board?'Kanban':'Projetos'}</h1><span class="sub">${[count,rec.length>0&&plural(rec.length,'recorrente')].filter(Boolean).join(' · ')}</span><span class="sp"></span><nav class="seg" aria-label="Modo de ver">${[['','Tabela'],['1','Lista']].map(([v,l])=>html`<button class="${!board&&!!v===!!ui.plist?'on':''}" data-act="pView" data-v="${v}" data-to="${'projects'+here}">${l}</button>`)}<a class="${board?'on':''}" href="#${'kanban'+here}">Kanban</a></nav></div>
  <div class="tools">${places(every,kind||(top&&kindInfo(top.kind)),top,subs,areaId,only,inTop)}${(area||kind)&&(guests||ui.mainOnly)&&html`<select data-chg="pSet" data-f="mainOnly" aria-label="Áreas secundárias">${opts([['','Principal e secundárias'],['1','Só a área principal']],ui.mainOnly)}</select>`}<input id="pq" class="grow" type="search" data-inp="pSearch" placeholder="Buscar projetos" aria-label="Buscar projetos" value="${ui.q}">
   <select data-chg="pSet" data-f="fs" aria-label="Filtrar por situação">${opts([['_open','Todos menos os concluídos'],['_live','Em andamento'],['_rec','Recorrentes'],...FIELDS['projects.status']],ui.fs,'Todas as situações')}</select>
   <select data-chg="pSet" data-f="fp" aria-label="Filtrar por coautor">${opts(rows('people').sort(byText(p=>p.name)).map(p=>[p.id,p.name]),ui.fp,'Todos os coautores')}</select>
   ${!board&&html`<select data-chg="pSet" data-f="group" aria-label="Agrupar por">${opts([['area','Agrupar por área'],['status','Agrupar por situação'],['kind','Agrupar por Vida']],ui.group)}</select>`}${!board&&ui.plist&&html`<select data-chg="pSet" data-f="sort" aria-label="Ordenar por">${opts([['','Ordenar por título'],['due','Ordenar por prazo'],['hours','Ordenar por horas']],ui.sort)}</select>`}${board&&html`<select data-chg="pSet" data-f="kgroup" aria-label="Quadros">${opts([['kind','Um quadro por Vida'],['area','Um quadro por área'],['','Um quadro só']],ui.kgroup)}</select>`}
   ${(ui.q||ui.fs||ui.fp)&&html`<button class="btn ghost" data-act="pClear">Limpar filtros</button>`}${top&&html`<a class="btn" href="#areas/${top.id}">Organizar em temas</a>`}</div>
  ${board?html`${rec.length>0&&html`<p class="mut sm recnote">${rec.length===1?'1 projeto recorrente não aparece':rec.length+' projetos recorrentes não aparecem'} aqui, porque o Kanban mostra etapas até a conclusão. <a href="#${'projects'+here}">Ver na tabela</a></p>`}${ui.fs!=='_rec'&&boards(done,area,only,kind)}`:table(list,area,all.length,only,kind)}`}

/** The three filters of place: Vida, then area, then tema, which shows only when the area has some. Each value is the address of that view. */
export function places(every,kind,top,subs,areaId,only,inTop){
  const tops=every.filter(a=>!a.parent),pair=a=>[a.id,a.title],sel=(l,o)=>html`<select data-chg="pArea" aria-label="${l}">${o}</select>`,of=k=>tops.filter(a=>kindInfo(a.kind)[0]===k[0]);
  return html`${sel('Vida',opts([...KINDS,...(of(NOKIND).length?[NOKIND]:[])].map(k=>['k-'+k[0],k[1]]),kind?'k-'+kind[0]:'','Todas as Vidas'))}
   ${sel('Área',kind?opts([['k-'+kind[0],'Todas as áreas'],...of(kind).map(pair)],top?top.id:'k-'+kind[0]):html`<option value="">Todas as áreas</option>${[...KINDS,NOKIND].map(k=>of(k).length>0&&html`<optgroup label="${k[1]}">${opts(of(k).map(pair),'')}</optgroup>`)}`)}
   ${subs.length>0&&sel('Tema',opts([[top.id,'Todos os temas ('+inTop.length+')'],...subs.map(s=>[s.id,s.title+' ('+inTop.filter(inView(s.id)).length+')']),[top.id+'/none','Sem tema ('+inTop.filter(p=>seatIn(top.id)(p)===top.id).length+')']],areaId+(only&&'/'+only)))}`}
function groups(list,area,only,kind){
  if(ui.group==='status')return FIELDS['projects.status'].map(o=>({key:o[0],title:o[1],color:o[2],f:'status',ps:list.filter(p=>p.status===o[0])})).filter(g=>g.ps.length);
  if(ui.group==='kind')return kindGroups(list);
  const gs=areaGroups(list,area,only,kind);return ui.q||ui.fs||ui.fp?gs.filter(g=>g.ps.length):gs}
const kindGroups=list=>[...KINDS,NOKIND].map(k=>({key:k[0],title:k[1],color:k[2],f:'',ps:list.filter(inScope('k-'+k[0]))})).filter(g=>g.ps.length);
function areaGroups(list,area,only,kind){
  // Each project shows once: by its main area, or by a secondary area when only that one is in view.
  const seat=seatIn(area?area.id:kind?'k-'+kind[0]:''),at=v=>{const f=inScope(v);return p=>f({area_id:seat(p)})};
  const every=areas(),kids=area&&!only?every.filter(a=>a.parent===area.id):[];
  // Inside an area: one group per sub-area. Elsewhere: one group per area, sub-areas included.
  const gs=kids.length?[...kids.map(a=>({key:a.id,title:a.title,color:a.color,f:'area_id',ps:list.filter(p=>seat(p)===a.id)})),{key:area.id,title:'Sem tema',color:'#6d7485',f:'area_id',ps:list.filter(p=>seat(p)===area.id)}]
    :(area?[area]:every.filter(a=>!a.parent&&(!kind||a.kind===kind[0]))).map(a=>({key:a.id,title:a.title,color:a.color,f:'area_id',ps:list.filter(at(a.id))}));
  const none=list.filter(p=>!areaOf(p)&&!seat(p));if(none.length||(!area&&!gs.length))gs.push({key:'',title:'Sem área',color:'#6d7485',f:'area_id',ps:none});
  return gs}
const sortHead=(k,l)=>html`<th aria-sort="${ui.sort===k?(k==='hours'?'descending':'ascending'):'none'}"><button data-act="pSort" data-v="${k}" class="${ui.sort===k?'on':''}">${l}${ui.sort===k?(k==='hours'?' ↓':' ↑'):''}</button></th>`;
/** Small labels after a title: its sub-area, and whether it is here through, or has, secondary areas. */
const marks=(p,area,home)=>html`${!area&&(areaOf(p)||{}).parent&&html`<span class="subtag">${areaOf(p).title}</span>`}${!home(p)?html`<span class="subtag" data-tip="Área principal: ${areaName(areaOf(p))||'nenhuma'}">2ª</span>`:alsoOf(p).length>0&&html`<span class="subtag" data-tip="Também em: ${alsoOf(p).map(areaName).join(', ')}">+${alsoOf(p).length}</span>`}`;
/** List view of one group: the whole title on its own line, everything else below it. */
const lines=(g,area,home)=>html`<section class="group">${groupHead('p-'+g.f+g.key,g.title,g.ps.length,g.color)}${!ui.shut['p-'+g.f+g.key]&&html`<div class="plines" style="--c:${g.color}">${g.ps.map(p=>{const who=peopleOf(p.id),ts=tasksOf(p.id);return html`<article class="pline"><a class="ptl" href="#project/${p.id}">${p.title}</a><div class="pmeta">${tag('projects',p,'status',true)}${p.priority&&html`<span>Prioridade ${tag('projects',p,'priority',true)}</span>`}${marks(p,area,home)}${who.length>0&&html`<span>com ${who.map(x=>x.name).join(', ')}</span>`}${p._due&&html`<span>Prazo ${due(p._due)}</span>`}${ts.length>0&&html`<span class="num">Tarefas ${ts.filter(t=>!isOpen(t)).length}/${ts.length}</span>`}${p._h>0&&html`<span class="num">${hm(p._h)}</span>`}</div></article>`})}
  ${g.f&&html`<form class="pline" data-submit="projAdd" data-f="${g.f}" data-v="${g.key}" data-id="${area?area.id:''}"><input class="inline" id="addp-${g.f}-${g.key}" name="title" placeholder="+ Novo projeto" autocomplete="off" aria-label="Novo projeto em ${g.title}"></form>`}</div>`}</section>`;
/** The recurring projects come in a group of their own, at the end, unless they are all there is to show. */
function split(list,area,only,kind){if(ui.fs==='_rec'&&ui.group!=='status')return groups(list,area,only,kind);
  const rec=list.filter(recurring),gs=groups(list.filter(p=>!recurring(p)),area,only,kind);
  return rec.length?[...(area&&!gs.some(g=>g.ps.length)?[]:gs),{key:'Recurring',title:'Recorrentes',color:'#00748f',f:'nature',ps:rec}]:gs}
function table(list,area,total,only,kind){
  const gs=split(list,area,only,kind);
  if(!gs.length)return html`<div class="panel empty">${total?'Nenhum projeto com esses filtros.':'Nenhum projeto ainda. Use Novo, no alto, para criar o primeiro.'}</div>`;
  const home=inScope(area?area.id:kind?'k-'+kind[0]:'');
  if(ui.plist)return gs.map(g=>lines(g,area,home));
  return gs.map(g=>html`<section class="group">${groupHead('p-'+g.f+g.key,g.title,g.ps.length,g.color)}${!ui.shut['p-'+g.f+g.key]&&html`<div class="bwrap" style="--c:${g.color}"><table class="board fullnames" style="min-width:920px">
   <colgroup><col><col style="width:104px"><col style="width:136px"><col style="width:104px"><col style="width:128px"><col style="width:140px"><col style="width:92px"></colgroup>
   <thead><tr><th class="first">Projeto</th><th>Coautores</th><th>Situação</th><th>Prioridade</th>${sortHead('due','Próximo prazo')}<th>Tarefas</th>${sortHead('hours','Horas')}</tr></thead><tbody>
   ${g.ps.map(p=>html`<tr class="r"><td class="first"><div class="name">${(ui.group!=='area'||g.f==='nature')&&html`<span class="dot" style="--c:${(areaOf(p)||{}).color||'var(--empty)'}" data-tip="${(areaOf(p)||{}).title||'Sem área'}"></span>`}<a href="#project/${p.id}">${p.title}</a>${marks(p,area,home)}</div></td><td>${avatars(peopleOf(p.id),3)}</td><td class="fillcell">${cell('projects',p,'status')}</td><td class="fillcell">${cell('projects',p,'priority')}</td><td>${due(p._due)}</td><td>${progress(tasksOf(p.id))}</td><td class="num">${p._h?hm(p._h):html`<span class="mut">–</span>`}</td></tr>`)}
   ${g.f&&html`<tr class="addrow"><td class="first" colspan="7"><form data-submit="projAdd" data-f="${g.f}" data-v="${g.key}" data-id="${area?area.id:''}"><input class="inline" id="addp-${g.f}-${g.key}" name="title" placeholder="+ Novo projeto" autocomplete="off" aria-label="Novo projeto em ${g.title}"></form></td></tr>`}
   ${g.ps.length>0&&html`<tr class="sumrow"><td class="first"></td><td></td><td>${battery('projects.status',g.ps,'status')}</td><td>${battery('projects.priority',g.ps,'priority')}</td><td></td><td></td><td class="num">${hm(sum(g.ps,p=>p._h))}</td></tr>`}
   </tbody></table></div>`}</section>`)}
/** One board, or one per kind or area stacked in a single sideways-scrolling frame so that their columns line up. */
function boards(list,area,only,kind){
  if(!ui.kgroup)return kanban(list,'');
  const by=ui.kgroup,gs=(by==='kind'?kindGroups(list):areaGroups(list,area,only,kind)).filter(g=>g.ps.length);
  if(!gs.length)return html`<div class="panel empty">Nenhum projeto para mostrar.</div>`;
  return html`<div class="lanes">${gs.map(g=>html`<section class="lane">${groupHead('k-'+by+g.key,g.title,g.ps.length,g.color)}${!ui.shut['k-'+by+g.key]&&kanban(g.ps,by==='area'?'|'+g.key:'',list)}</section>`)}</div>`}
/** lane is added to the drop target, so that a card dropped on another area's board moves to that area. */
function kanban(list,lane,all=list){
  const cols=FIELDS['projects.status'].filter(o=>!['Unclassified','Archived'].includes(o[0])||all.some(p=>p.status===o[0]));
  return html`<div class="${all===list?'kanban':'lanecols'}">${cols.map(o=>{const ps=list.filter(p=>p.status===o[0]),fold=FINISHED.includes(o[0])&&!ui.kdone;return html`<section class="kcol" data-drop="pstatus:${o[0]}${lane}"><header style="--c:${o[2]};background:${o[2]}"><span>${o[1]}</span><span>${ps.length}</span></header><div class="kbody">
   ${FINISHED.includes(o[0])&&ps.length>0&&html`<button class="btn ghost" data-act="pDone">${fold?'Mostrar '+ps.length:'Esconder'}</button>`}${!fold&&ps.map(card)}</div></section>`})}</div>`}
const card=p=>{const a=areaOf(p),ts=tasksOf(p.id);return html`<article class="card-k" draggable="true" data-drag="projects:${p.id}"><a href="#project/${p.id}" draggable="false">${p.title}</a>${a&&html`<div class="foot sm where"><span class="dot" style="--c:${a.color}"></span><span class="mut">${ui.kgroup==='area'?a.title:areaName(a)}</span></div>`}
    <div class="foot">${tag('projects',p,'status',true)}${p.priority&&tag('projects',p,'priority')}${p._due&&html`<span class="sm">${due(p._due)}</span>`}<span class="push">${peopleOf(p.id).length>0&&avatars(peopleOf(p.id),3)}</span></div>${ts.length>0&&html`<div style="margin-top:8px">${progress(ts)}</div>`}</article>`};

ACT.pView=el=>{setUi({plist:!!el.dataset.v});if(location.hash!=='#'+el.dataset.to)location.hash=el.dataset.to;else refresh()};
ACT.pDone=()=>{setUi({kdone:!ui.kdone});refresh()};
ACT.pSort=el=>{setUi({sort:ui.sort===el.dataset.v?'':el.dataset.v});refresh()};
ACT.pClear=()=>{setUi({q:'',fs:'',fp:''});refresh()};
CHG.pSet=el=>{setUi({[el.dataset.f]:el.value});refresh()};
CHG.pArea=el=>{const at=['kanban','priority'].find(k=>location.hash.startsWith('#'+k))||'projects',to=el.value||(at==='priority'?'all':'');location.hash=at+(to&&'/'+to)};
INP.pSearch=el=>{setUi({q:el.value});refresh()};
DROP.pstatus=(t,id,v)=>{const[st,to]=v.split('|'),p=get('projects',id);if(!p)return;setField('projects',id,'status',st);
  if(to==null||(to?inScope(to)(p):!areaOf(p)))return;const was=p.area_id,title=areas().find(a=>a.id===to);
  setField('projects',id,'area_id',to);toast('Movido para '+(title?areaName(title):'sem área'),()=>{setField('projects',id,'area_id',was);setField('projects',id,'status',p.status)})};
const fresh=ch=>put('projects',{id:'p'+crypto.randomUUID().slice(0,12),title:'',area_id:'',status:'Idea',kind:newType(ch.area_id||''),priority:'',start:'',due:'',folder:'',overleaf:'',github:'',notes:'',...ch,...(ch.nature==='Recurring'&&recStatus(ch.status))});
SUBMIT.projAdd=(f,d)=>{const title=d.title.trim();if(!title)return;fresh({area_id:f.dataset.id,title,[f.dataset.f]:f.dataset.v});f.reset();refresh()};
export function openProject(areaId=''){openDialog(html`<h2>Novo projeto</h2><form data-submit="projNew"><label class="field"><span>Título</span><input name="title" required autocomplete="off"></label>
  <div class="frow"><label class="field"><span>Área</span><select name="area_id">${areaOpts(areaId,'Sem área')}</select></label><label class="field"><span>Situação</span><select name="status">${opts(FIELDS['projects.status'],'Idea')}</select></label></div>
  <div class="frow"><label class="field"><span>Tipo</span><select name="kind">${opts(TYPES,newType(areaId))}</select></label><label class="field"><span>Natureza</span><select name="nature">${opts(FIELDS['projects.nature'],'')}</select></label></div>
  <div class="frow"><label class="field"><span>Início</span><input type="date" name="start"></label><label class="field"><span>Prazo</span><input type="date" name="due"></label></div>
  <div class="dfoot"><button class="btn pri">Criar projeto</button><button type="button" class="btn" data-act="closeDialog">Cancelar</button></div></form>`)}
SUBMIT.projNew=(f,d)=>{const title=d.title.trim();if(!title)return;const p=fresh({...d,title});closeDialog();location.hash='project/'+p.id};
