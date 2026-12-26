// The three views of one day share this file: the head with the date and tabs, the calendar blocks, and the pages Day log and Plan vs log.
import{html,today,addDays,niceDay,tstr,hm,sum}from'../util.js';
import{timer}from'../store.js';
import{planFor,entries,minutes,len,whereTitle,whereColor,actType,hue}from'../model.js';
import{ACT,CHG,icon}from'../ui.js';
import{calendar,toMin}from'../calendar.js';
import{entryList}from'./time.js';

const VIEWS=[['today','Plan'],['daylog','Log'],['compare','Plan vs log']];
export const dayOf=arg=>/^\d{4}-\d\d-\d\d$/.test(arg||'')?arg:today();
/** Title, day before and after, and tabs to the other views of the same day. */
export function dayHead(page,d,sub){const go=n=>'#'+page+'/'+addDays(d,n);
  return html`<div class="head"><h1>${niceDay(d)}</h1><span class="sub">${d===today()&&'Today · '}${sub}</span><span class="sp"></span><span class="nav"><a class="btn ico" href="${go(-1)}" aria-label="Previous day">${icon('left')}</a><input type="date" value="${d}" data-chg="dayGo" data-page="${page}" aria-label="Go to date"><a class="btn ico" href="${go(1)}" aria-label="Next day">${icon('right')}</a>${d!==today()&&html`<a class="btn" href="#${page}">Today</a>`}</span></div>
  <nav class="tabs">${VIEWS.map(([k,l])=>html`<a href="#${k}${d!==today()&&'/'+d}" class="${k===page?'on':''}">${l}</a>`)}</nav>`}
CHG.dayGo=el=>{if(el.value>'1990')location.hash=el.dataset.page+'/'+el.value};

export const planBlocks=(items,drag)=>items.filter(p=>p.start).map(p=>{const a=toMin(p.start),e=toMin(p.end);return{id:p.id,a,b:e<=a?1440:e,title:p.title,sub:whereTitle(p),color:whereColor(p),done:p.done,act:'planEdit',drag:drag&&'plan_items',tip:p.start+' to '+p.end+', '+hm(+p.planned)+'\n'+(whereTitle(p)||'No project')}});
/** What was logged on a day, with the end of an entry that began the day before, and the timer running on this device. */
export function logBlocks(d){
  const es=entries(addDays(d,-1),d).filter(e=>e.start.slice(0,10)===d||e.end>d+'T00:00'),t=timer(),now=new Date();
  const out=es.map(e=>{const a=actType(e.activity_id);return{id:e.id,a:e.start.slice(0,10)<d?0:toMin(e.start.slice(11)),b:e.end.slice(0,10)>d?1440:toMin(e.end.slice(11)),title:e.description||whereTitle(e)||'Untitled',sub:e.description&&whereTitle(e),color:a?hue(a.color):whereColor(e),act:'entryEdit',tip:e.start.slice(11)+' to '+e.end.slice(11)+', '+hm(len(e))+'\n'+(whereTitle(e)||'No project')+(a?'\n'+a.title:'')}});
  if(t&&d===today()){const s=new Date(t.start),m=s.toDateString()===now.toDateString()?toMin(tstr(s)):0,w=whereTitle(t);
    out.push({id:'',a:m,b:Math.max(m+1,toMin(tstr(now))),title:(t.desc||w||'Timer')+' (running)',sub:t.desc&&w,color:whereColor(t),act:'goLog',tip:'Started '+tstr(s)+', still running'})}
  return out}
ACT.goLog=()=>{location.hash='log'};
const logged=d=>entries(d,d).sort((a,b)=>a.start<b.start?-1:1);

/** Day log: the list of what was logged, and the same as a calendar. */
export function daylog(arg){const d=dayOf(arg),es=logged(d);
  return html`${dayHead('daylog',d,hm(minutes(es))+' logged')}<div class="grid2">
   <section class="panel"><div class="phead"><h2>Log</h2><span class="mut">${es.length} ${es.length===1?'entry':'entries'}</span><span style="flex:1"></span><button class="btn" data-act="entryNew" data-v="${d}">${icon('plus')}Past entry</button></div>${entryList(es)}</section>
   <section class="panel"><h2>Calendar</h2>${calendar(d,logBlocks(d))}</section></div>`}

/** Plan vs log: the plan on the left and what was logged on the right, on one time scale. */
export function compare(arg){const d=dayOf(arg),items=planFor(d),es=logged(d),plan=sum(items,p=>+p.planned||0),loose=items.filter(p=>!p.start);
  return html`${dayHead('compare',d,hm(plan)+' planned · '+hm(minutes(es))+' logged')}<section class="panel"><div class="duohead"><h2>Planned</h2><h2>Logged</h2></div>${calendar(d,planBlocks(items),false,logBlocks(d))}
   ${loose.length>0&&html`<p class="sm mut" style="margin-top:14px">Planned without a time: ${loose.map(p=>p.title).join(', ')}</p>`}</section>`}
