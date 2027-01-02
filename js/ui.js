// Shared interface pieces: icons, coloured cells, menus, dialogs, and the task table used on several pages.
import{html,raw,$,today,shortDay,hm,sum,plural,byText,uid,dstr,tstr,time24}from'./util.js';
import{rows,get,put,patch,remove,setTimer,timer,ui,setUi}from'./store.js';
import{FIELDS,option,HUES,KINDS,NOKIND,WEEKS,weekType,areas,areaOf,projColor,projTitle,isOpen,FINISHED,RECSTATUS,recurring,isLive,choices,LEVELS,planFor,whereKey,whereTitle,otherId}from'./model.js';

/* ---- registries: pages add their handlers here; app.js calls them ----
   data-act = click, data-chg = change, data-inp = typing, data-submit = form, data-drop = drop target */
export const ACT={},CHG={},INP={},SUBMIT={},DROP={};
let draw=()=>{};
export const onRefresh=f=>{draw=f};
export const refresh=()=>draw();

const I={
  pensei:'<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.8 10.6c.8.7 1.3 1.5 1.3 2.4h5c0-.9.5-1.7 1.3-2.4A6 6 0 0012 3z"/>',
  flag:'<path d="M5 21V4M5 4.5h12.5l-2.5 4 2.5 4H5"/>',
  today:'<rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M9 15l2 2 4-4"/>',
  daylog:'<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.8" cy="6" r="1"/><circle cx="3.8" cy="12" r="1"/><circle cx="3.8" cy="18" r="1"/>',
  compare:'<rect x="3" y="4" width="7.5" height="16" rx="2"/><rect x="13.5" y="4" width="7.5" height="16" rx="2"/><path d="M5.5 9h2.5M5.5 14h2.5M16 8h2.5M16 12h2.5M16 16h2.5"/>',
  week:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16M15 4v16"/>',
  tasks:'<path d="M10 6h11M10 12h11M10 18h11M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/>',
  projects:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9.5h18M3 14.7h18M9 9.5V20"/>',
  timeline:'<path d="M3 6h9M8 12h10M12 18h9"/>',
  kanban:'<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="9.5" y="4" width="5" height="10" rx="1.5"/><rect x="16" y="4" width="5" height="13" rx="1.5"/>',
  dashboard:'<path d="M5 20v-7M12 20V4M19 20v-10"/>',
  docs:'<path d="M6 3h8l5 5v13H6zM14 3v5h5M9.5 13h6M9.5 17h6"/>',
  time:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  people:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.8a3.5 3.5 0 010 6.4M18 14.6c2.1.8 3.5 2.8 3.5 5.4"/>',
  outlets:'<path d="M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.6 5-2 9-2V4c-4 0-7 .4-9 2zM12 6v14"/>',
  hosts:'<path d="M3 9l9-5 9 5zM5 20h14M6.5 12v5M12 12v5M17.5 12v5"/>',
  activity_types:'<path d="M3 4h8l10 10-7 7L3 11z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
  log:'<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l5.5-3.5z"/>',
  areas:'<rect x="9" y="3" width="6" height="5" rx="1.5"/><rect x="3" y="16" width="6" height="5" rx="1.5"/><rect x="15" y="16" width="6" height="5" rx="1.5"/><path d="M12 8v4M6 16v-4h12v4"/>',
  settings:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  more:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',play:'<path d="M7 4.5v15l12-7.5z"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',left:'<path d="M15 5l-7 7 7 7"/>',right:'<path d="M9 5l7 7-7 7"/>',down:'<path d="M5 9l7 7 7-7"/>'};
export const icon=(n,cls='')=>raw('<svg class="'+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+I[n]+'</svg>');

/* ---- small pieces ---- */
/** Full-width coloured cell; a click opens the list of values. */
export const cell=(t,r,f)=>{const o=option(t+'.'+f,r[f]);
  return html`<button class="fill ${o[2]?'':'none'}" style="--c:${o[2]}" data-act="pick" data-t="${t}" data-id="${r.id}" data-f="${f}" aria-haspopup="menu" aria-label="${{status:'Situação',priority:'Prioridade',value:'Relevância',stage:'Completude',turn:'De quem é a vez',nature:'Natureza'}[f]||f}: ${o[1]}. Mudar">${o[2]?o[1]:'–'}</button>`};
export const tag=(t,r,f,edit)=>{const o=option(t+'.'+f,r[f]),b=html`class="tag ${o[2]?'':'none'}" style="--c:${o[2]}"`;
  return edit?html`<button ${b} data-act="pick" data-t="${t}" data-id="${r.id}" data-f="${f}" aria-haspopup="menu" aria-label="${o[1]}. Mudar">${o[1]}</button>`:html`<span ${b}>${o[1]}</span>`};
export const opts=(list,val,blank)=>html`${blank!=null&&html`<option value="">${blank}</option>`}${list.map(o=>html`<option value="${o[0]}" ${o[0]===val&&raw('selected')}>${o[1]}</option>`)}`;
/** Options for projects, in groups. What is finished comes last. */
export function projGroups(ps,val){const g={live:[],rec:[],other:[],old:[]};ps.forEach(p=>g[FINISHED.includes(p.status)?'old':recurring(p)?'rec':isLive(p)?'live':'other'].push([p.id,p.title]));
  return[['live','Em andamento'],['rec','Recorrentes'],['other','Outros'],['old','Concluídos e arquivados']].map(([k,l])=>g[k].length>0&&html`<optgroup label="${l}">${opts(g[k],val)}</optgroup>`)}
export const projOpts=(val,blank='Sem projeto')=>html`<option value="">${blank}</option>${projGroups(rows('projects').sort(byText(p=>p.title)),val)}`;
const byKind=f=>[...KINDS,NOKIND].map(k=>{const as=areas().filter(a=>a.kind===k[0]);return as.length>0&&f(k,as.filter(a=>!a.parent).flatMap(a=>[a,...as.filter(x=>x.parent===a.id)]))});
/** Areas with their sub-areas, under each kind. kinds: each kind can be chosen too. */
export const areaOpts=(val,blank,kinds)=>html`<option value="">${blank}</option>${byKind((k,as)=>html`<optgroup label="${k[1]}">${opts([...(kinds?[['k-'+k[0],'Tudo em '+k[1]]]:[]),...as.map(a=>[a.id,(a.parent?'\u00a0\u00a0› ':'')+a.title])],val)}</optgroup>`)}`;
/** Projects and areas together, in a single list, for the line that adds to the day's plan. Elsewhere use js/where.js. Finished projects come last. */
export function whereOpts(r){const val=whereKey(r),ps=rows('projects').sort(byText(p=>p.title)),old=p=>FINISHED.includes(p.status),m=p=>['p:'+p.id,p.title],as=areas();
  return html`<option value="">Sem projeto</option>${byKind((k,list)=>list.map(a=>html`<optgroup label="${a.parent?as.find(x=>x.id===a.parent).title+' › '+a.title:a.title}">${opts([['a:'+a.id,a.title+' (sem projeto)'],...ps.filter(p=>p.area_id===a.id&&!old(p)).map(m)],val)}</optgroup>`))}<optgroup label="Sem área">${opts(ps.filter(p=>!old(p)&&!areaOf(p)).map(m),val)}</optgroup><optgroup label="Concluídos e arquivados">${opts(ps.filter(old).map(m),val)}</optgroup>`}
export const seg=(act,list,val,label)=>html`<div class="seg" role="group" aria-label="${label}">${list.map(o=>html`<button data-act="${act}" data-v="${o[0]}" class="${o[0]===val?'on':''}" aria-pressed="${o[0]===val?'true':'false'}">${o[1]}</button>`)}</div>`;
const initials=n=>n.split(/\s+/).map(w=>w[0]).filter((c,i,a)=>i===0||i===a.length-1).join('').toUpperCase();
export const avatars=(ps,max=4)=>{const all=rows('people').map(p=>p.id);
  return ps.length?html`<div class="avs" data-tip="${ps.map(p=>p.name).join('\n')}">${ps.slice(0,max).map(p=>html`<span class="av" style="--c:${HUES[Math.max(0,all.indexOf(p.id))%HUES.length]}">${initials(p.name)}</span>`)}${ps.length>max&&html`<span class="av" style="--c:#5f6b85">+${ps.length-max}</span>`}</div>`:html`<span class="mut">–</span>`};
/** Share of each status in a list, as one stacked bar. */
export const battery=(key,list,f,big)=>html`<div class="battery ${big?'big':''}">${FIELDS[key].map(o=>[o,list.filter(r=>(r[f]||'')===o[0]).length]).filter(x=>x[1]).map(([o,n])=>html`<i style="--c:${o[2]||'var(--empty)'};flex:${n}" data-tip="${o[1]}: ${n}"></i>`)}</div>`;
export const due=(d,done)=>d?html`<span class="num ${!done&&d<today()?'late':''}">${shortDay(d)}</span>`:html`<span class="mut">–</span>`;
export const progress=ts=>{const d=ts.filter(t=>!isOpen(t)).length;
  return ts.length?html`<div class="prog" data-tip="${d} de ${ts.length} tarefas feitas"><div class="trk"><i style="width:${d/ts.length*100}%"></i></div><span class="num sm">${d}/${ts.length}</span></div>`:html`<span class="mut">–</span>`};
export const groupHead=(key,title,n,color)=>html`<div class="ghead"><button data-act="shut" data-id="${key}" aria-expanded="${ui.shut[key]?'false':'true'}">${icon('down','chev '+(ui.shut[key]?'shut':''))}<span class="dot" style="--c:${color}"></span>${title}</button><span class="mut">${n}</span></div>`;
ACT.shut=el=>{setUi({shut:{...ui.shut,[el.dataset.id]:!ui.shut[el.dataset.id]}});refresh()};

/** Chooses the type of the week that holds a date. */
export const weekPick=w=>html`<select class="weekpick" data-chg="weekType" data-id="${w}" aria-label="Tipo de semana">${opts(WEEKS,(weekType(w)||[''])[0],'Semana normal')}</select>`;
CHG.weekType=el=>{put('weeks',{...(get('weeks',el.dataset.id)||{}),id:el.dataset.id,type:el.value});refresh()};

/* ---- popup menu ---- */
export const keyOf=el=>el&&(el.id?'#'+CSS.escape(el.id):['act','t','id','f','v','submit'].filter(k=>el.dataset&&el.dataset[k]!=null).map(k=>'[data-'+k+'="'+CSS.escape(el.dataset[k])+'"]').join(''));
let menuFrom='';
export function openMenu(anchor,content,min=180){
  const m=$('#menu'),b=anchor.getBoundingClientRect();menuFrom=keyOf(anchor);
  m.innerHTML=content;m.hidden=false;
  const w=Math.max(min,Math.min(b.width,260));m.style.width=w+'px';
  const h=m.offsetHeight,x=Math.min(Math.max(8,b.left+b.width/2-w/2),innerWidth-w-8);
  m.style.left=x+'px';m.style.top=(b.bottom+h+8>innerHeight?Math.max(8,b.top-h-4):b.bottom+4)+'px';
  ($('[aria-checked=true]',m)||$('button,a',m)).focus();
}
export function closeMenu(back){const m=$('#menu');if(m.hidden)return;m.hidden=true;if(back&&menuFrom){const e=$(menuFrom);if(e)e.focus()}}
ACT.pick=el=>{const{t,id,f}=el.dataset,r=get(t,id);if(!r)return;
  openMenu(el,html`${choices(t+'.'+f,r).map(o=>html`<button role="menuitemradio" aria-checked="${o[0]===(r[f]||'')?'true':'false'}" class="fill ${o[2]?'':'none'}" style="--c:${o[2]}" data-act="picked" data-t="${t}" data-id="${id}" data-f="${f}" data-v="${o[0]}">${o[1]}</button>`)}`)};
ACT.picked=el=>{const{t,id,f,v}=el.dataset,was=get(t,id);if(!was)return;setField(t,id,f,v);closeMenu(true);
  // A project that is finished or put away leaves some pages, so this change can be undone.
  if(t==='projects'&&f==='status'&&v!==was.status&&FINISHED.includes(v))toast(option('projects.status',v)[1]+': '+was.title,()=>setField(t,id,f,was.status));
  if(t==='projects'&&f==='nature'&&v!==(was.nature||''))toast(v?'Agora é recorrente: fica fora das contas por situação':'Agora é um projeto com conclusão',()=>put(t,was));refresh()};
/** A project that becomes recurring keeps its status only if recurring projects can have it. */
export const recStatus=s=>RECSTATUS.includes(s)?{}:{status:s==='Published'?'Archived':'Active'};
/** One place for edits, so that finishing a task also ticks it in today's plan. */
export function setField(t,id,f,v){
  patch(t,id,{[f]:v,...(t==='projects'&&f==='nature'&&v&&recStatus(get(t,id).status))});
  if(t==='tasks'&&f==='status')planFor(today()).filter(p=>p.task_id===id&&!!p.done!==(v==='done')).forEach(p=>patch('plan_items',p.id,{done:v==='done'}));
}
CHG.field=el=>{const{t,id,f}=el.dataset;let v=el.value;
  if(el.type==='date'&&v&&v<'1990')return;           // year still being typed
  if(f==='title'||f==='name'){v=v.trim();if(!v){refresh();return}}
  setField(t,id,f,el.type==='number'?+v||0:v);refresh()};

/** A 24h time field. The browser's own time field follows the computer's language and may show AM/PM, so this is a text field. attrs: html`...` */
export const timeIn=(attrs,v)=>html`<input type="text" class="t24 num" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="hh:mm" value="${v}" ${attrs}>`;
/** Tidies what was typed (930 becomes 09:30). Returns false, and puts the old value back, when it is not a time. */
export function tidyTime(el){const v=time24(el.value);if(v===null){el.value=el.defaultValue;toast('Digite uma hora de 0 a 24h, por exemplo 14:30');return false}el.value=v;return true}

/* ---- dialog and message ---- */
export function openDialog(content){const d=$('#dialog');closeMenu();d.innerHTML=content;if(!d.open)d.showModal()}
export const closeDialog=()=>$('#dialog').close();
ACT.closeDialog=closeDialog;
let toastT;
export function toast(msg,undo){const t=$('#toast');t.innerHTML=html`<span>${msg}</span>${undo&&html`<button>Desfazer</button>`}`;t.hidden=false;
  if(undo)$('button',t).onclick=()=>{undo();t.hidden=true;refresh()};
  clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true},undo?7000:3000)}

/* ---- tasks ---- */
const narrow=matchMedia('(max-width:760px)');
narrow.addEventListener('change',()=>refresh());
export function taskTable(tasks,{project=true,add=null}={}){
  // On a phone the project column gives way to a coloured dot, so that status and priority stay in reach.
  const dot=project&&narrow.matches;if(dot)project=false;
  const est=sum(tasks.filter(isOpen),t=>+t.estimate||0);
  return html`<table class="board" style="min-width:${project?940:760}px"><colgroup><col>${project&&html`<col style="width:210px">`}<col style="width:128px"><col style="width:104px"><col style="width:140px"><col style="width:104px"><col style="width:48px"></colgroup>
  <thead><tr><th class="first">Tarefa</th>${project&&html`<th>Projeto</th>`}<th>Situação</th><th>Prioridade</th><th>Prazo</th><th>Estimativa</th><th><span hidden>Ações</span></th></tr></thead><tbody>
  ${tasks.map(t=>html`<tr class="r ${isOpen(t)?'':'isdone'}"><td class="first"><div class="name"><input type="checkbox" data-chg="taskDone" data-id="${t.id}" ${!isOpen(t)&&raw('checked')} aria-label="Feita: ${t.title}">${dot&&html`<span class="dot" style="--c:${projColor(t.project_id)}"></span>`}<input class="inline" data-chg="field" data-t="tasks" data-id="${t.id}" data-f="title" value="${t.title}" aria-label="Título da tarefa"></div></td>
   ${project&&html`<td><div class="name"><span class="dot" style="--c:${projColor(t.project_id)}"></span>${t.project_id?html`<a href="#project/${t.project_id}">${projTitle(t.project_id)}</a>`:html`<span class="mut">Sem projeto</span>`}</div></td>`}
   <td class="fillcell">${cell('tasks',t,'status')}</td><td class="fillcell">${cell('tasks',t,'priority')}</td>
   <td><input class="inline num ${isOpen(t)&&t.due&&t.due<today()?'late':''}" type="date" data-chg="field" data-t="tasks" data-id="${t.id}" data-f="due" value="${t.due}" aria-label="Prazo"></td>
   <td class="num">${+t.estimate?hm(+t.estimate):html`<span class="mut">–</span>`}</td>
   <td class="fillcell"><button class="btn ghost ico" data-act="taskMenu" data-id="${t.id}" aria-label="Mais opções de ${t.title}">${icon('more')}</button></td></tr>`)}
  ${add&&html`<tr class="addrow"><td class="first" colspan="${project?7:6}"><form data-submit="taskAdd" data-id="${add.key}" data-p="${add.project_id||''}" data-d="${add.due||''}"><input class="inline" id="add-${add.key}" name="title" placeholder="+ Nova tarefa" autocomplete="off" aria-label="Nova tarefa"></form></td></tr>`}
  ${est>0&&html`<tr class="sumrow"><td class="first" colspan="${project?5:4}">${plural(tasks.filter(isOpen).length,'tarefa aberta','tarefas abertas')}</td><td class="num">${hm(est)}</td><td></td></tr>`}
  </tbody></table>`}
SUBMIT.taskAdd=(f,d)=>{const title=d.title.trim();if(!title)return;put('tasks',{id:'k'+crypto.randomUUID().slice(0,12),title,project_id:f.dataset.p,status:'open',priority:'',due:f.dataset.d,estimate:0,notes:''});f.reset();refresh()};
CHG.taskDone=el=>{setField('tasks',el.dataset.id,'status',el.checked?'done':'open');refresh()};
ACT.taskMenu=el=>{const id=el.dataset.id;openMenu(el,html`<button class="mi" data-act="taskEdit" data-id="${id}">Editar detalhes</button><button class="mi" data-act="taskPlan" data-id="${id}">Pôr no plano de hoje</button><button class="mi" data-act="taskTimer" data-id="${id}">Iniciar cronômetro</button><button class="mi bad" data-act="taskDel" data-id="${id}">Apagar</button>`)};
export function planTask(id,date){const t=get('tasks',id);if(!t||planFor(date).some(p=>p.task_id===id))return false;
  put('plan_items',{id:'l'+crypto.randomUUID().slice(0,12),o:Date.now(),date,title:t.title,project_id:t.project_id,task_id:id,start:'',end:'',planned:+t.estimate||0,done:false});return true}
ACT.taskPlan=el=>{const ok=planTask(el.dataset.id,today());closeMenu(true);toast(ok?'Posta no plano de hoje':'Já está no plano de hoje');refresh()};
ACT.taskTimer=el=>{const t=get('tasks',el.dataset.id);closeMenu();startTimer({project_id:t.project_id,task_id:t.id,desc:t.title})};
ACT.taskDel=el=>{closeMenu();const undo=remove(['tasks',el.dataset.id]);toast('Tarefa apagada',undo);if($('#dialog').open)closeDialog();refresh()};
export function openTask(t){openDialog(html`<h2>${t.id?'Tarefa':'Nova tarefa'}</h2><form data-submit="taskSave" data-id="${t.id||''}">
  <label class="field"><span>Título</span><input name="title" required value="${t.title}" autocomplete="off"></label>
  <label class="field"><span>Projeto</span><select name="project_id">${projOpts(t.project_id)}</select></label>
  <div class="frow"><label class="field"><span>Situação</span><select name="status">${opts(FIELDS['tasks.status'],t.status||'open')}</select></label><label class="field"><span>Prioridade</span><select name="priority">${opts(FIELDS['tasks.priority'],t.priority||'')}</select></label></div>
  <div class="frow"><label class="field"><span>Prazo</span><input type="date" name="due" value="${t.due}"></label><label class="field"><span>Estimativa (minutos)</span><input type="number" min="0" step="5" name="estimate" value="${t.estimate||''}"></label></div>
  <label class="field"><span>Notas</span><textarea name="notes">${t.notes}</textarea></label>
  <div class="dfoot"><button class="btn pri">Salvar tarefa</button><button type="button" class="btn" data-act="closeDialog">Cancelar</button><span class="sp"></span>${t.id&&html`<button type="button" class="btn ghost bad" data-act="taskDel" data-id="${t.id}">Apagar</button>`}</div></form>`)}
ACT.taskEdit=el=>openTask(get('tasks',el.dataset.id));
SUBMIT.taskSave=(f,d)=>{const old=get('tasks',f.dataset.id);const r=put('tasks',{...(old||{id:'k'+crypto.randomUUID().slice(0,12)}),...d,title:d.title.trim()||'Tarefa sem título',estimate:+d.estimate||0});setField('tasks',r.id,'status',d.status);closeDialog();refresh()};

/* ---- timer ---- */
/** Only a kind chosen: the time goes to that kind's area 'Outros', which is made when first needed. */
export const otherArea=k=>(get('areas',otherId(k))||put('areas',{id:otherId(k),title:'Outros',kind:k,parent_id:''})).id;
/** Stops the clock and logs the entry. Returns [message, undo]. */
function finish(level){const t=timer(),a=new Date(t.start),b=new Date(),m=Math.round((b-a)/6e4),f=d=>dstr(d)+'T'+tstr(d);setTimer(null);
  if(m<1)return['Menos de um minuto: nada foi registrado',()=>setTimer(t)];
  const e=put('time',{id:uid(),start:f(a),end:f(b),project_id:t.project_id||'',area_id:t.area_id||(!t.project_id&&t.kind&&t.kind!=='none'?otherArea(t.kind):''),task_id:t.task_id||'',attention:level||'',description:t.desc||''});
  return['Registrado: '+hm(m)+(whereTitle(e)?' em '+whereTitle(e):''),()=>{remove(['time',e.id]);setTimer(t)},e.id]}
/** The buttons that stop: each also records the nível de consciência. act: what a button does; id: an entry already logged. */
export const levelButtons=(act,id='')=>html`<div class="levels" role="group" aria-label="Nível de consciência">${LEVELS.map(l=>html`<button type="button" class="btn lvl" style="--c:${l[2]}" data-act="${act}" data-id="${id}" data-v="${l[0]}" aria-label="Nível ${l[1]}">${l[1]}</button>`)}</div>`;
ACT.timerStop=el=>{closeMenu();if(!timer())return;const[msg,undo,id]=finish(+el.dataset.v);toast(msg+(id?', nível '+el.dataset.v:''),undo);refresh()};
ACT.stopMenu=el=>openMenu(el,html`<div class="mh">Nível de consciência</div>${levelButtons('timerStop')}`,300);
ACT.levelSet=el=>{if(get('time',el.dataset.id))patch('time',el.dataset.id,{attention:+el.dataset.v});closeDialog();refresh()};
/** Starts the clock. If it was already running, that activity is logged first, and a question asks how it was lived. */
export function startTimer(t){const was=timer()&&finish();setTimer({start:Date.now(),project_id:'',area_id:'',task_id:'',desc:'',...t});
  was?toast(was[0]+'. Novo cronômetro iniciado.',was[1]):toast('Cronômetro iniciado');refresh();
  const e=was&&was[2]&&get('time',was[2]);if(e)openDialog(html`<h2>Nível de consciência</h2><p class="asked">Atividade anterior: ${e.description||whereTitle(e)||'Sem descrição'}</p>${levelButtons('levelSet',e.id)}<div class="dfoot"><span class="sp"></span><button type="button" class="btn ghost" data-act="closeDialog">Pular</button></div>`)}
