// The three views of one day share this file: the head with the date and tabs, the calendar blocks, and the pages Day log and Plan vs log.
import{html,today,addDays,niceDay,tstr,hm,sum}from'../util.js';
import{timer}from'../store.js';
import{planFor,entries,minutes,len,whereTitle,whereColor,levelOf}from'../model.js';
import{ACT,CHG,icon}from'../ui.js';
import{calendar,toMin}from'../calendar.js';
import{entryList}from'./time.js';

const VIEWS=[['today','Plano'],['daylog','Registro'],['compare','Plano e registro']];
export const dayOf=arg=>/^\d{4}-\d\d-\d\d$/.test(arg||'')?arg:today();
/** Title, day before and after, and tabs to the other views of the same day. */
export function dayHead(page,d,sub){const go=n=>'#'+page+'/'+addDays(d,n);
  return html`<div class="head"><h1>${niceDay(d)}</h1><span class="sub">${d===today()&&'Hoje · '}${sub}</span><span class="sp"></span><span class="nav"><a class="btn ico" href="${go(-1)}" aria-label="Dia anterior">${icon('left')}</a><input type="date" value="${d}" data-chg="dayGo" data-page="${page}" aria-label="Ir para a data"><a class="btn ico" href="${go(1)}" aria-label="Próximo dia">${icon('right')}</a>${d!==today()&&html`<a class="btn" href="#${page}">Hoje</a>`}</span></div>
  <nav class="tabs">${VIEWS.map(([k,l])=>html`<a href="#${k}${d!==today()&&'/'+d}" class="${k===page?'on':''}">${l}</a>`)}</nav>`}
CHG.dayGo=el=>{if(el.value>'1990')location.hash=el.dataset.page+'/'+el.value};

export const planBlocks=(items,drag)=>items.filter(p=>p.start).map(p=>{const a=toMin(p.start),e=toMin(p.end);return{id:p.id,a,b:e<=a?1440:e,title:p.title,sub:whereTitle(p),color:whereColor(p),done:p.done,act:'planEdit',drag:drag&&'plan_items',tip:p.start+' a '+p.end+', '+hm(+p.planned)+'\n'+(whereTitle(p)||'Sem projeto')}});
/** What was logged on a day, with the end of an entry that began the day before, and the timer running on this device. */
export function logBlocks(d){
  const es=entries(addDays(d,-1),d).filter(e=>e.start.slice(0,10)===d||e.end>d+'T00:00'),t=timer(),now=new Date();
  const out=es.map(e=>{const l=levelOf(e);return{id:e.id,a:e.start.slice(0,10)<d?0:toMin(e.start.slice(11)),b:e.end.slice(0,10)>d?1440:toMin(e.end.slice(11)),title:e.description||whereTitle(e)||'Sem título',sub:e.description&&whereTitle(e),color:whereColor(e),act:'entryEdit',tip:e.start.slice(11)+' a '+e.end.slice(11)+', '+hm(len(e))+'\n'+(whereTitle(e)||'Sem projeto')+(l?'\nNível '+l[1]:'')}});
  if(t&&d===today()){const s=new Date(t.start),m=s.toDateString()===now.toDateString()?toMin(tstr(s)):0,w=whereTitle(t);
    out.push({id:'',a:m,b:Math.max(m+1,toMin(tstr(now))),title:(t.desc||w||'Atividade')+' (em andamento)',sub:t.desc&&w,color:whereColor(t),act:'goLog',tip:'Começou às '+tstr(s)+' e continua'})}
  return out}
ACT.goLog=()=>{location.hash='log'};
const logged=d=>entries(d,d).sort((a,b)=>a.start<b.start?-1:1);

/** Day log: the list of what was logged, and the same as a calendar. */
export function daylog(arg){const d=dayOf(arg),es=logged(d);
  return html`${dayHead('daylog',d,hm(minutes(es))+' registrados')}<div class="grid2">
   <section class="panel"><div class="phead"><h2>Registro</h2><span class="mut">${es.length} ${es.length===1?'registro':'registros'}</span><span style="flex:1"></span><button class="btn" data-act="entryNew" data-v="${d}">${icon('plus')}Registro passado</button></div>${entryList(es)}</section>
   <section class="panel"><h2>Calendário</h2>${calendar(d,logBlocks(d))}</section></div>`}

/** Plan vs log: the plan on the left and what was logged on the right, on one time scale. */
export function compare(arg){const d=dayOf(arg),items=planFor(d),es=logged(d),plan=sum(items,p=>+p.planned||0),loose=items.filter(p=>!p.start);
  return html`${dayHead('compare',d,hm(plan)+' planejados · '+hm(minutes(es))+' registrados')}<section class="panel"><div class="duohead"><h2>Planejado</h2><h2>Registrado</h2></div>${calendar(d,planBlocks(items),false,logBlocks(d))}
   ${loose.length>0&&html`<p class="sm mut" style="margin-top:14px">Planejado sem hora: ${loose.map(p=>p.title).join(', ')}</p>`}</section>`}
