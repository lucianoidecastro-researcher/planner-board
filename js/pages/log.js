// Log: choose kind, area, sub-area and project (what you did last is already chosen), then Start and Stop. Beside it, what was logged that day.
import{html,raw,today,addDays,niceDay,tstr,hm,byText}from'../util.js';
import{rows,timer,setTimer,get,put}from'../store.js';
import{KINDS,NOKIND,areas,areaOf,inScope,whereArea,planFor,entries,minutes,len,whereKey,whereTitle,whereColor,otherId,unWhere,actType,hue,LIVE}from'../model.js';
import{ACT,CHG,INP,SUBMIT,opts,whereOpts,startTimer,timeIn,toast,refresh,icon}from'../ui.js';
import{entryList}from'./time.js';
import{calendar,toMin}from'../calendar.js';
export function log(arg){
  const d=/^\d{4}-\d\d-\d\d$/.test(arg||'')?arg:today(),es=entries(d,d).sort((a,b)=>a.start<b.start?-1:1),t=timer(),go=n=>'#log/'+addDays(d,n);
  const blocks=es.map(e=>{const a=actType(e.activity_id);return{id:e.id,a:toMin(e.start.slice(11)),b:e.end.slice(0,10)>d?1440:toMin(e.end.slice(11)),title:e.description||whereTitle(e)||'Untitled',sub:e.description&&whereTitle(e),color:a?hue(a.color):whereColor(e),act:'entryEdit',tip:e.start.slice(11)+' to '+e.end.slice(11)+', '+hm(len(e))+'\n'+(whereTitle(e)||'No project')+(a?'\n'+a.title:'')}});
  const planned=planFor(today()).filter(p=>!p.done);
  return html`<div class="head"><h1>Log time</h1></div><div class="grid2"><div>${t&&running(t)}
   ${form(t)}
   ${planned.length>0&&html`<section class="panel"><h2>From today's plan</h2>${planned.map(p=>html`<div class="item"><span class="num mut" style="flex:none;width:92px">${p.start?p.start+'–'+p.end:'Any time'}</span><div class="t"><div>${p.title}</div><div class="sm mut">${whereTitle(p)}</div></div><button class="btn" data-act="lgPlan" data-id="${p.id}" aria-label="Start ${p.title}">${icon('play')}Start</button></div>`)}</section>`}
  </div><section class="panel"><div class="phead"><h2>${d===today()?'Logged today':niceDay(d)}</h2><span class="mut">${hm(minutes(es))}</span><span style="flex:1"></span><span class="nav"><a class="btn ico" href="${go(-1)}" aria-label="Previous day">${icon('left')}</a>${d!==today()&&html`<a class="btn" href="#log">Today</a>`}${d<today()&&html`<a class="btn ico" href="${go(1)}" aria-label="Next day">${icon('right')}</a>`}<button class="btn" data-act="entryNew" data-v="${d}">${icon('plus')}Past entry</button></span></div>${calendar(d,blocks)}${es.length>0&&html`<h3 style="margin:20px 0 4px">Entries</h3>${entryList(es)}`}</section></div>`}
const running=t=>html`<section class="panel running" style="--c:${whereColor(t)}"><div class="runtop"><div class="t"><div class="runwhat">${whereTitle(t)||t.desc||'No project'}</div><div class="bigclock" data-clock></div></div><button class="btn stopbtn" data-act="timerStop">${icon('stop')}Stop</button></div>
  <div class="addline"><input class="grow" id="tdesc" data-inp="timerDesc" value="${t.desc}" placeholder="What are you doing?" autocomplete="off" aria-label="Description"></div>
  <div class="addline"><select class="grow" data-chg="timerSet" data-f="where" aria-label="Project or area">${whereOpts(t)}</select><label class="mut">Started ${timeIn(html`data-chg="timerStart" aria-label="Started at"`,tstr(new Date(t.start)))}</label><button class="btn ghost bad" data-act="timerDrop">Discard</button></div></section>`;
/* What to start: kind > area > sub-area > project. pick is null until you change something; it then starts from what you did last. */
let pick=null;
const levels=r=>{const a=whereArea(r);return{k:a?a.kind||'none':r.project_id?'none':'',a:a?a.parent||a.id:'',s:a&&a.parent?a.id:'',p:r.project_id||''}};
function recent(t){const seen=new Set(t?[whereKey(t)]:[]),out=[];
  for(const e of rows('time').sort((a,b)=>a.start<b.start?1:-1)){const k=whereKey(e);if(!k||seen.has(k)||!whereTitle(e))continue;seen.add(k);out.push(e);if(out.length===3)break}return out}
const current=()=>pick||levels(recent(timer())[0]||{});
function form(t){
  const c=current(),all=areas(),rec=recent(t),inKind=a=>!c.k||(a.kind||'none')===c.k,tops=all.filter(a=>!a.parent&&inKind(a)).sort((x,y)=>(x.id===otherId(x.kind))-(y.id===otherId(y.kind))),subs=all.filter(a=>a.parent&&a.parent===c.a),scope=inScope(c.s||c.a||(c.k&&'k-'+(c.k==='none'?'':c.k)));
  const ps=rows('projects').filter(p=>p.id===c.p||(scope(p)&&!['Published','Archived'].includes(p.status))).sort(byText(p=>p.title)),live=p=>LIVE.includes(p.status),m=p=>[p.id,p.title];
  const loose=all.some(a=>!a.kind)||rows('projects').some(p=>!areaOf(p)),sel=(f,l,o,off)=>html`<label class="field"><span>${l}</span><select data-chg="lgPick" data-f="${f}" ${off&&raw('disabled')}>${o}</select></label>`;
  return html`<section class="panel"><h2>${t?'Switch to something else':'Start an activity'}</h2>
   ${rec.length>0&&html`<div class="chips" style="margin-bottom:14px"><span class="mut sm" style="align-self:center">Recent</span>${rec.map(e=>html`<button class="areachip ${whereKey(e)===(c.p?'p:'+c.p:'a:'+(c.s||c.a))?'on':''}" data-act="lgRecent" data-v="${whereKey(e)}"><span class="dot" style="--c:${whereColor(e)}"></span>${whereTitle(e)}</button>`)}</div>`}
   <form data-submit="lgStart"><div class="lgsel">${sel('k','Kind',opts([...KINDS.map(k=>[k[0],k[1]]),...(loose?[['none',NOKIND[1]]]:[])],c.k,'All kinds'))}${sel('a','Area',opts(tops.map(m),c.a,tops.length?'Any area':'No areas yet'))}${sel('s','Sub-area',opts(subs.map(m),c.s,subs.length?'Any sub-area':'None'),!subs.length)}
    ${sel('p','Project',html`<option value="">${c.a||c.k?'Other (no project)':'Choose a project'}</option><optgroup label="In progress">${opts(ps.filter(live).map(m),c.p)}</optgroup><optgroup label="Not in progress">${opts(ps.filter(p=>!live(p)).map(m),c.p)}</optgroup>`)}</div>
   <div class="lgstart"><input id="lgdesc" data-inp="lgDesc" value="${desc}" placeholder="What are you doing? (optional)" autocomplete="off" aria-label="What are you doing"><button class="btn startbtn">${icon('play')}${t?'Switch':'Start'}</button></div></form></section>`}
let desc='';
const begin=t=>{pick=null;desc='';startTimer(t);document.getElementById('main').scrollTop=0};
CHG.lgPick=el=>{const c=current(),v=el.value,f=el.dataset.f;
  pick=f==='k'?{k:v,a:'',s:'',p:''}:f==='a'?(v?levels({area_id:v}):{...c,a:'',s:'',p:''}):f==='s'?{...c,s:v,p:''}:v?levels({project_id:v}):{...c,p:''};refresh()};
ACT.lgRecent=el=>{pick=levels(unWhere(el.dataset.v));refresh()};
INP.lgDesc=el=>{desc=el.value};
/** Only a kind chosen: the time goes to that kind's area 'Other', which is made when first needed. */
const otherArea=k=>(get('areas',otherId(k))||put('areas',{id:otherId(k),title:'Other',kind:k,parent_id:''})).id;
SUBMIT.lgStart=()=>{const c={...current()},d=desc.trim();if(!c.p&&!c.a&&c.k&&c.k!=='none')c.a=otherArea(c.k);if(!c.p&&!c.a&&(c.k||!d)){toast('Choose an area or a project first');return}
  begin({project_id:c.p,area_id:c.p?'':c.s||c.a,desc:d})};
ACT.lgPlan=el=>{const p=get('plan_items',el.dataset.id);begin({project_id:p.project_id||'',area_id:p.area_id||'',task_id:p.task_id||'',desc:p.title})};
INP.timerDesc=el=>{const t=timer();if(t)setTimer({...t,desc:el.value})};
CHG.timerSet=el=>{const t=timer();if(!t)return;if(el.dataset.f==='where'){const w=unWhere(el.value);setTimer({...t,...w,task_id:w.project_id===t.project_id?t.task_id:''})}else setTimer({...t,[el.dataset.f]:el.value});refresh()};
CHG.timerStart=el=>{const t=timer();if(!t||!el.value)return;let s=new Date(today()+'T'+el.value);if(s>new Date())s=new Date(addDays(today(),-1)+'T'+el.value);setTimer({...t,start:+s})};
ACT.timerDrop=()=>{const t=timer();setTimer(null);toast('Timer discarded',()=>setTimer(t));refresh()};
