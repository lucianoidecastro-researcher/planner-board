// Log: choose kind (shown as Vida), area, sub-area and project (what you did last is already chosen), then Start. Stopping is one of five buttons, by nível de consciência. On a phone the first panel fills the screen. Beside it, what was logged that day.
import{html,today,addDays,niceDay,tstr,hm,byText}from'../util.js';
import{rows,timer,setTimer,get}from'../store.js';
import{KINDS,NOKIND,areas,areaOf,inScope,whereArea,planFor,entries,minutes,whereKey,whereTitle,whereColor,otherId,unWhere,kindInfo,LIVE}from'../model.js';
import{ACT,CHG,INP,SUBMIT,opts,startTimer,otherArea,levelButtons,timeIn,toast,refresh,icon}from'../ui.js';
import{entryList}from'./time.js';
import{penseiBox}from'./pensei.js';
import{calendar}from'../calendar.js';
import{logBlocks}from'./day.js';
export function log(arg){
  const d=/^\d{4}-\d\d-\d\d$/.test(arg||'')?arg:today(),es=entries(d,d).sort((a,b)=>a.start<b.start?-1:1),t=timer(),go=n=>'#log/'+addDays(d,n);
  const planned=planFor(today()).filter(p=>!p.done);
  return html`<div class="head"><h1>Registrar tempo</h1></div><div class="grid2 logpage"><div><div class="first">${penseiBox()}${t?running(t):form(t)}</div>
   ${t&&form(t)}
   ${planned.length>0&&html`<section class="panel"><h2>Do plano de hoje</h2>${planned.map(p=>html`<div class="item"><span class="num mut" style="flex:none;width:92px">${p.start?p.start+'–'+p.end:'Sem hora'}</span><div class="t"><div>${p.title}</div><div class="sm mut">${whereTitle(p)}</div></div><button class="btn" data-act="lgPlan" data-id="${p.id}" aria-label="Iniciar ${p.title}">${icon('play')}Iniciar</button></div>`)}</section>`}
  </div><section class="panel"><div class="phead"><h2>${d===today()?'Registrado hoje':niceDay(d)}</h2><span class="mut">${hm(minutes(es))}</span><span style="flex:1"></span><span class="nav"><a class="btn ico" href="${go(-1)}" aria-label="Dia anterior">${icon('left')}</a>${d!==today()&&html`<a class="btn" href="#log">Hoje</a>`}${d<today()&&html`<a class="btn ico" href="${go(1)}" aria-label="Próximo dia">${icon('right')}</a>`}<button class="btn" data-act="entryNew" data-v="${d}">${icon('plus')}Registro passado</button></span></div>${calendar(d,logBlocks(d))}${es.length>0&&html`<h3 style="margin:20px 0 4px">Registros</h3>${entryList(es)}`}</section></div>`}
const running=t=>html`<section class="panel running" style="--c:${whereColor(t)}"><div class="runtop"><div class="t"><div class="runwhat">${whereTitle(t)||(t.kind?kindInfo(t.kind)[1]:t.desc||'Sem projeto')}</div><div class="bigclock" data-clock></div></div></div>
  <div class="addline"><input class="grow" id="tdesc" data-inp="timerDesc" value="${t.desc}" placeholder="O que está fazendo?" autocomplete="off" aria-label="Descrição"></div>
  <div class="lgsel">${fields(nowAt(t),'timerSet')}</div>
  <div class="addline"><label class="mut">Início ${timeIn(html`data-chg="timerStart" aria-label="Hora de início"`,tstr(new Date(t.start)))}</label><button class="btn ghost bad" data-act="timerDrop">Descartar</button></div>
  <div class="stopask"><h3>Nível de consciência</h3><p class="mut">Toque em um número para parar.</p>${levelButtons('timerStop')}</div></section>`;
/* What to start: kind > area > sub-area > project. pick is null until you change something; it then starts from what you did last. */
let pick=null;
const levels=r=>{const a=whereArea(r);return{k:a?a.kind||'none':r.project_id?'none':'',a:a?a.parent||a.id:'',s:a&&a.parent?a.id:'',p:r.project_id||''}};
function recent(t){const seen=new Set(t?[whereKey(t)]:[]),out=[];
  for(const e of rows('time').sort((a,b)=>a.start<b.start?1:-1)){const k=whereKey(e);if(!k||seen.has(k)||!whereTitle(e))continue;seen.add(k);out.push(e);if(out.length===3)break}return out}
/** Where the running activity is. Until an area is chosen, the timer itself remembers the kind. */
const nowAt=t=>{const c=levels(t);return{...c,k:c.k||t.kind||''}};
const current=()=>pick||levels(recent(timer())[0]||{});
/** The choices Vida, Área, Tema (only if the area has some) and Projeto. c: what is chosen; chg: the handler. */
function fields(c,chg){
  const all=areas(),inKind=a=>!c.k||(a.kind||'none')===c.k,tops=all.filter(a=>!a.parent&&inKind(a)).sort((x,y)=>(x.id===otherId(x.kind))-(y.id===otherId(y.kind))),subs=all.filter(a=>a.parent&&a.parent===c.a),scope=inScope(c.s||c.a||(c.k&&'k-'+(c.k==='none'?'':c.k)));
  const ps=rows('projects').filter(p=>p.id===c.p||(scope(p)&&!['Published','Archived'].includes(p.status))).sort(byText(p=>p.title)),live=p=>LIVE.includes(p.status),m=p=>[p.id,p.title];
  const loose=all.some(a=>!a.kind)||rows('projects').some(p=>!areaOf(p)),sel=(f,l,o)=>html`<label class="field"><span>${l}</span><select data-chg="${chg}" data-f="${f}">${o}</select></label>`;
  return html`${sel('k','Vida',opts([...KINDS.map(k=>[k[0],k[1]]),...(loose?[['none',NOKIND[1]]]:[])],c.k,'Todas'))}${sel('a','Área',opts(tops.map(m),c.a,tops.length?'Qualquer área':'Nenhuma área ainda'))}${subs.length>0&&sel('s','Tema',opts(subs.map(m),c.s,'Qualquer tema'))}
    ${sel('p','Projeto',html`<option value="">${c.a||c.k?'Sem projeto':'Escolha um projeto'}</option><optgroup label="Em andamento">${opts(ps.filter(live).map(m),c.p)}</optgroup><optgroup label="Outros">${opts(ps.filter(p=>!live(p)).map(m),c.p)}</optgroup>`)}`}
function form(t){
  const c=current(),rec=recent(t);
  return html`<section class="panel starter"><h2>${t?'Mudar de atividade':'Iniciar uma atividade'}</h2>${t&&html`<p class="mut sm" style="margin:-6px 0 12px">Registra a atual e começa outra.</p>`}
   ${rec.length>0&&html`<div class="chips recent" style="margin-bottom:14px"><span class="mut sm" style="align-self:center">Recentes</span>${rec.map(e=>html`<button class="areachip ${whereKey(e)===(c.p?'p:'+c.p:'a:'+(c.s||c.a))?'on':''}" data-act="lgRecent" data-v="${whereKey(e)}"><span class="dot" style="--c:${whereColor(e)}"></span>${whereTitle(e)}</button>`)}</div>`}
   <form data-submit="lgStart"><div class="lgsel">${fields(c,'lgPick')}</div>
   <div class="lgstart"><input id="lgdesc" data-inp="lgDesc" value="${desc}" placeholder="O que vai fazer? (opcional)" autocomplete="off" aria-label="O que vai fazer"><button class="btn startbtn">${icon('play')}${t?'Mudar':'Iniciar'}</button></div></form></section>`}
let desc='';
const begin=t=>{pick=null;desc='';startTimer(t);document.getElementById('main').scrollTop=0};
/** The choices after field f becomes v. A new kind or area clears what is below it; an area, tema or project fills in what is above. */
const change=(c,f,v)=>f==='k'?{k:v,a:'',s:'',p:''}:f==='a'?(v?levels({area_id:v}):{...c,a:'',s:'',p:''}):f==='s'?{...c,s:v,p:''}:v?levels({project_id:v}):{...c,p:''};
CHG.lgPick=el=>{pick=change(current(),el.dataset.f,el.value);refresh()};
ACT.lgRecent=el=>{pick=levels(unWhere(el.dataset.v));refresh()};
INP.lgDesc=el=>{desc=el.value};
SUBMIT.lgStart=()=>{const c={...current()},d=desc.trim();if(!c.p&&!c.a&&c.k&&c.k!=='none')c.a=otherArea(c.k);if(!c.p&&!c.a&&(c.k||!d)){toast('Escolha antes uma área ou um projeto');return}
  begin({project_id:c.p,area_id:c.p?'':c.s||c.a,desc:d})};
ACT.lgPlan=el=>{const p=get('plan_items',el.dataset.id);begin({project_id:p.project_id||'',area_id:p.area_id||'',task_id:p.task_id||'',desc:p.title})};
INP.timerDesc=el=>{const t=timer();if(t)setTimer({...t,desc:el.value})};
CHG.timerSet=el=>{const t=timer();if(!t)return;const n=change(nowAt(t),el.dataset.f,el.value);setTimer({...t,project_id:n.p,area_id:n.p?'':n.s||n.a,kind:n.p||n.a?'':n.k,task_id:n.p&&n.p===t.project_id?t.task_id:''});refresh()};
CHG.timerStart=el=>{const t=timer();if(!t||!el.value)return;let s=new Date(today()+'T'+el.value);if(s>new Date())s=new Date(addDays(today(),-1)+'T'+el.value);setTimer({...t,start:+s})};
ACT.timerDrop=()=>{const t=timer();setTimer(null);toast('Cronômetro descartado',()=>setTimer(t));refresh()};
