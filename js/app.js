// Starts the app: menu, top bar, page switching, and the event handling shared by all pages.
import{html,raw,$}from'./util.js';
import{rows,timer,isSample,ui,setUi,onOtherTab}from'./store.js';
import{start,listen,status}from'./sync.js';
import{KINDS,NOKIND,areas,overdue,whereTitle,inView,LIVE}from'./model.js';
import{ACT,CHG,INP,SUBMIT,DROP,icon,onRefresh,refresh,openMenu,closeMenu,openDialog,closeDialog,openTask,keyOf,tidyTime}from'./ui.js';
import{projects,openProject}from'./pages/projects.js';
import{project}from'./pages/project.js';
import{tasks}from'./pages/tasks.js';
import{timeline}from'./pages/timeline.js';
import{todayPage,openPlan}from'./pages/today.js';
import{daylog,compare}from'./pages/day.js';
import{log}from'./pages/log.js';
import{penseiPage}from'./pages/pensei.js';
import{docsPage}from'./pages/docs.js';
import{guessPage}from'./pages/guess.js';
import{priorityPage}from'./pages/priority.js';
import{areasPage}from'./pages/areas.js';
import{week}from'./pages/week.js';
import{dashboard}from'./pages/dashboard.js';
import{dayBoard,weekBoard,monthBoard}from'./pages/period.js';
import{time,openEntry}from'./pages/time.js';
import{lists,LISTPAGES}from'./pages/lists.js';
import{settings}from'./pages/settings.js';

/* To add a page: write js/pages/<name>.js, import it above, add it to PAGES and to MENU. */
const PAGES={priority:priorityPage,docs:docsPage,guess:guessPage,today:todayPage,daylog,compare,log,pensei:penseiPage,areas:areasPage,week,tasks,wtasks:tasks,projects,kanban:(a,o)=>projects(a,o,true),project,timeline,dashboard,dday:dayBoard,dweek:weekBoard,dmonth:monthBoard,time,lists,settings};
/* The menu, by time horizon: [address, name, icon if it differs from the address]. My tasks is in two of them. */
const MENU=[['Dia',[['dday','Painel do dia','dashboard'],['log','Registrar tempo'],['pensei','Pensei'],['today','Planejar o dia'],['daylog','Registro do dia'],['compare','Plano e registro'],['tasks','Minhas tarefas'],['time','Histórico']]],
  ['Semana',[['dweek','Painel da semana','dashboard'],['week','Planejar a semana'],['wtasks','Minhas tarefas','tasks']]],
  ['Mês',[['dmonth','Painel do mês','dashboard']]],
  ['Longo prazo',[['dashboard','Painel geral'],['projects','Projetos'],['kanban','Kanban'],['priority','Prioridades','flag'],['timeline','Linha do tempo'],['docs','Documentos'],['guess','Sugestões','pensei'],['areas','Áreas']]],
  ['Listas',LISTPAGES.map(([k,l])=>['lists/'+k,l,k])]];
const PHONE=[['log','Registrar'],['today','Dia'],['week','Semana'],['projects','Projetos']];
const route=()=>{const[p,...a]=location.hash.slice(1).split('/').map(decodeURIComponent);return PAGES[p]?[p,...a]:[innerWidth<=760?'log':'today']};

function drawSide(page,arg){
  const late=overdue().length,cur=page==='project'?'projects':page==='lists'?'lists/'+(arg||LISTPAGES[0][0]):page;
  const link=([k,l,i],n)=>html`<a class="navlink ${cur===k?'on':''}" href="#${k}" ${cur===k&&raw('aria-current="page"')}>${icon(i||k)}<span class="txt">${l}</span>${n}</a>`;
  const all=areas(),base=page==='kanban'?'kanban':'projects',on=v=>page===base&&arg===v;
  const areaLink=a=>html`<a class="navlink ${a.parent?'subnav':''} ${on(a.id)?'on':''}" href="#${base}/${a.id}"><span class="dot" style="--c:${a.color}"></span><span class="txt">${a.title}</span><span class="n">${rows('projects').filter(inView(a.id)).filter(p=>LIVE.includes(p.status)).length||''}</span></a>`;
  const lateMark=late>0&&html`<span class="n late" data-tip="Tarefas atrasadas">${late}</span>`;
  // A closed heading takes the highlight, and the overdue count, of what it hides.
  const group=(t,here,body,mark)=>{const open=!!ui.menu[t];return html`<button class="navgroup ${here&&!open?'on':''}" data-act="menuFold" data-v="${t}" aria-expanded="${open?'true':'false'}">${icon('down','chev '+(open?'':'shut'))}<span class="txt">${t}</span>${!open&&mark}</button>${open&&html`<div class="navitems">${body}</div>`}`};
  $('#side').innerHTML=html`<div class="brand"><img src="icon.svg" alt="">Life</div>
   ${MENU.map(([t,ls])=>group(t,ls.some(l=>l[0]===cur),ls.map(l=>link(l,(l[2]||l[0])==='tasks'&&lateMark)),t==='Dia'&&lateMark))}
   ${all.length>0&&group('Projetos por área',page===base&&!!arg,[...KINDS,NOKIND].map(k=>{const as=all.filter(a=>!a.parent&&a.kind===k[0]);return as.length>0&&html`<a class="navlabel ${on('k-'+k[0])?'on':''}" href="#${base}/k-${k[0]}">${k[1]}</a>${as.map(a=>html`${areaLink(a)}${(on(a.id)||all.some(x=>x.parent===a.id&&on(x.id)))&&all.filter(x=>x.parent===a.id).map(areaLink)}`)}`}))}
   <div class="side-foot">${link(['settings','Ajustes'])}${isSample()&&html`<div class="sample">Dados de exemplo. <a href="#settings">Começar do zero</a></div>`}</div>`;
  const tab=['daylog','compare'].includes(cur)?'today':cur,inPhone=PHONE.some(p=>p[0]===tab);   // the views of a day share one button
  $('#tabbar').innerHTML=html`${PHONE.map(([k,l])=>html`<a href="#${k}" class="${tab===k?'on':''}">${icon(k)}${l}</a>`)}<button data-act="moreMenu" class="${inPhone?'':'on'}">${icon('more')}Mais</button>`;
}
ACT.menuFold=el=>{const v=el.dataset.v;setUi({menu:{...ui.menu,[v]:!ui.menu[v]}});drawSide(...route());$('#side [data-v="'+v+'"]').focus()};
function drawTop(){
  const t=timer();
  $('#top').innerHTML=html`<button class="btn pri" data-act="newMenu" aria-haspopup="menu" aria-label="Novo">${icon('plus')}<span class="lbl">Novo</span></button>${!['log','pensei'].includes(route()[0])&&html`<button class="btn" data-act="penseiMenu" aria-haspopup="menu">${icon('pensei')}Pensei</button>`}<span class="sp"></span><a id="sync" href="#settings" hidden></a>
   ${t?html`<div class="timer live ${route()[0]==='log'?'onlog':''}"><a class="what" href="#log" aria-label="Abrir o cronômetro">${t.desc||whereTitle(t)||'Em andamento'}</a><span class="clock" data-clock></span><button class="btn" style="border-radius:99px" data-act="stopMenu" aria-haspopup="menu">${icon('stop')}Parar</button></div>`
      :html`<a class="btn ${route()[0]==='log'?'onlog':''}" href="#log">${icon('play')}Registrar tempo</a>`}`;
  drawSync();tick();
}
/** Small state at the top; a click opens Settings. */
function drawSync(){const e=$('#sync');if(!e)return;const g=status.github,bad=status.macErr?'Arquivo do Mac fora de alcance':g==='error'?'Erro na sincronização':'';
  e.hidden=!bad&&g==='off';e.className=bad?'late':'mut';e.textContent=bad||{busy:'Sincronizando…',ok:'Sincronizado '+status.at,offline:'Sem internet'}[g]||'';e.dataset.tip=status.msg||'Abrir os ajustes da sincronização'}
let last='',pointerDown=false,wanted=false,queued=false;
function draw(){
  wanted=false;const main=$('#main'),[page,...args]=route(),here=location.hash;
  const a=document.activeElement,inMain=main.contains(a),key=inMain&&keyOf(a),sel=key&&/^(text|search|textarea)$/.test(a.type)?[a.selectionStart,a.selectionEnd]:null;
  const top=main.scrollTop,sc=[...main.querySelectorAll('.bwrap,.kanban,.lanes,.gantt,.weekgrid')].map(e=>e.scrollLeft);
  drawSide(page,args[0]);drawTop();main.innerHTML=PAGES[page](...args);tick();
  document.title=(($('h1',main)||{}).textContent||'Life').trim()+' · Life';
  if(here===last){main.scrollTop=top;main.querySelectorAll('.bwrap,.kanban,.lanes,.gantt,.weekgrid').forEach((e,i)=>{e.scrollLeft=sc[i]||0})}else main.scrollTop=0;
  last=here;$('#tip').hidden=true;
  const f=key&&$(key,main);if(f){f.focus({preventScroll:true});if(sel)try{f.setSelectionRange(...sel)}catch{}}
}
// Redraw just after the current event, and never between pressing and releasing the mouse (that would lose the click).
onRefresh(()=>{wanted=true;if(queued||pointerDown)return;queued=true;setTimeout(()=>{queued=false;if(wanted&&!pointerDown)draw()},0)});
const release=()=>{pointerDown=false;if(wanted)setTimeout(refresh,0)};
addEventListener('pointerdown',e=>{pointerDown=true;if(!$('#menu').contains(e.target))closeMenu()},true);
addEventListener('pointerup',release,true);addEventListener('pointercancel',release,true);addEventListener('dragend',release,true);

// An open list can keep the mouse release to itself, so a choice counts as the release. On touch screens the list also loses focus, or the redraw would open it again.
document.addEventListener('change',e=>{if(!e.target.matches('select'))return;pointerDown=false;if(matchMedia('(pointer:coarse)').matches)e.target.blur();if(wanted)refresh()},true);

const wire=(ev,attr,reg)=>document.addEventListener(ev,e=>{const el=e.target.closest&&e.target.closest('[data-'+attr+']');if(el&&reg[el.dataset[attr]])reg[el.dataset[attr]](el,e)});
// Time fields are tidied before any page sees the change.
document.addEventListener('change',e=>{if(e.target.matches('.t24')&&!tidyTime(e.target))e.stopImmediatePropagation()},true);
wire('click','act',ACT);wire('change','chg',CHG);wire('input','inp',INP);
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;if(![...f.querySelectorAll('.t24')].every(tidyTime))return;SUBMIT[f.dataset.submit]&&SUBMIT[f.dataset.submit](f,Object.fromEntries(new FormData(f)))});
document.addEventListener('keydown',e=>{const m=$('#menu');if(m.hidden)return;
  if(e.key==='Escape'){e.preventDefault();closeMenu(true)}
  if(e.key==='Tab')closeMenu(true);
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const b=[...m.querySelectorAll('button,a')],i=b.indexOf(document.activeElement);b[(i+(e.key==='ArrowDown'?1:-1)+b.length)%b.length].focus()}});
$('#main').addEventListener('scroll',()=>closeMenu());
$('#dialog').addEventListener('pointerdown',e=>{if(e.target===e.currentTarget){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeDialog()}});

$('#dialog').addEventListener('close',()=>refresh());   // closed by Escape or a click outside, after typing

/* Drag and drop: data-drag="table:id" onto data-drop="name:value". Phones use the menus instead. */
let drag=null,over=null;
const mark=el=>{if(over!==el){over&&over.classList.remove('over');over=el;el&&el.classList.add('over')}};
document.addEventListener('dragstart',e=>{const el=e.target.closest&&e.target.closest('[data-drag]');if(!el)return;drag=el.dataset.drag.split(':');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','');el.classList.add('dragging')});
document.addEventListener('dragover',e=>{if(!drag)return;const z=e.target.closest('[data-drop]');mark(z);if(z)e.preventDefault()});
document.addEventListener('drop',e=>{const z=e.target.closest('[data-drop]');if(!drag||!z)return;e.preventDefault();const i=z.dataset.drop.indexOf(':');DROP[z.dataset.drop.slice(0,i)](drag[0],drag[1],z.dataset.drop.slice(i+1));refresh()});
document.addEventListener('dragend',()=>{drag=null;mark(null);document.querySelectorAll('.dragging').forEach(e=>e.classList.remove('dragging'))});

const tipOn=e=>{const el=e.target.closest&&e.target.closest('[data-tip]'),t=$('#tip');if(!el){t.hidden=true;return}
  t.textContent=el.dataset.tip;t.hidden=false;const b=el.getBoundingClientRect(),w=t.offsetWidth;t.style.left=Math.min(Math.max(6,b.left+b.width/2-w/2),innerWidth-w-6)+'px';t.style.top=(b.top-t.offsetHeight-6<4?b.bottom+6:b.top-t.offsetHeight-6)+'px'};
document.addEventListener('pointerover',tipOn);

/* New, More, clock */
ACT.newMenu=el=>openMenu(el,html`<button class="mi" data-act="new" data-v="task">Tarefa</button><button class="mi" data-act="new" data-v="project">Projeto</button><button class="mi" data-act="new" data-v="plan">Atividade planejada</button><button class="mi" data-act="new" data-v="entry">Registro de tempo passado</button>`);
ACT.new=el=>{closeMenu();const[p,a]=route();({task:()=>openTask({project_id:p==='project'?a:''}),project:()=>openProject(['projects','kanban'].includes(p)&&a&&!a.startsWith('k-')?a:''),plan:()=>openPlan({project_id:p==='project'?a:'',date:['today','compare'].includes(p)?a:''}),entry:()=>openEntry({project_id:p==='project'?a:''})})[el.dataset.v]()};
ACT.moreMenu=el=>openMenu(el,html`${[...MENU,['Outros',[['settings','Ajustes']]]].map(([t,ls])=>html`<div class="mh">${t}</div>${ls.filter(l=>!PHONE.some(p=>p[0]===l[0])).map(l=>html`<a class="mi" href="#${l[0]}">${l[1]}</a>`)}`)}`);
function tick(){const t=timer();if(!t)return;const s=Math.max(0,Math.floor((Date.now()-t.start)/1000)),p=n=>String(n).padStart(2,'0');document.querySelectorAll('[data-clock]').forEach(e=>{e.textContent=Math.floor(s/3600)+':'+p(Math.floor(s/60)%60)+':'+p(s%60)})}
setInterval(tick,1000);

if(ui.theme)document.documentElement.dataset.theme=ui.theme;
addEventListener('hashchange',()=>{closeMenu();if($('#dialog').open)closeDialog();refresh()});
draw();
// Records that arrive from elsewhere are shown once nothing is being typed on the page.
const typing=()=>[...$('#main').querySelectorAll('input:not([type=checkbox],[type=search],[type=file]),textarea')].some(e=>e===document.activeElement||e.value!==e.defaultValue);
let waiting=0;const arrive=()=>{clearTimeout(waiting);if(typing())waiting=setTimeout(arrive,1500);else refresh()};
// These two pages show the running timer and the present time.
setInterval(()=>{if(!document.hidden&&['daylog','compare'].includes(route()[0]))arrive()},60000);
onOtherTab(arrive);listen(()=>{drawSync();if(route()[0]==='settings')arrive()},arrive);start();
