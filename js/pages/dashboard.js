// Long-term dashboard: the week at a glance, what is due, and what has gone quiet.
import{html,today,addDays,weekStart,hm,shortDay,niceDay,wday,plural,dayDiff}from'../util.js';
import{rows}from'../store.js';
import{FIELDS,entries,minutes,isOpen,overdue,projTitle,projColor,LIVE}from'../model.js';
import{battery,due}from'../ui.js';
import{bars,totals}from'./time.js';
export function dashboard(){
  const t=today(),w=weekStart(t),now=minutes(entries(w,t)),prev=minutes(entries(addDays(w,-7),addDays(t,-7))),ps=rows('projects'),open=rows('tasks').filter(isOpen),late=overdue().length;
  const days=Array.from({length:14},(_,i)=>addDays(t,i-13)).map(d=>[d,minutes(entries(d,d))]),mx=Math.max(1,...days.map(d=>d[1]));
  const soon=[...open.filter(x=>x.due&&x.due<=addDays(t,21)).map(x=>[x.due,x.title,x.project_id]),...ps.filter(p=>p.due&&!['Published','Archived'].includes(p.status)&&p.due>=t&&p.due<=addDays(t,21)).map(p=>[p.due,'Project due',p.id])].sort((a,b)=>a[0].localeCompare(b[0])).slice(0,8);
  const lastDay=id=>rows('time').filter(e=>e.project_id===id).map(e=>e.start.slice(0,10)).sort().pop();
  const quiet=ps.filter(p=>p.status==='Active').map(p=>[p,lastDay(p.id)]).filter(([,l])=>!l||dayDiff(l,t)>7).sort((a,b)=>(a[1]||'').localeCompare(b[1]||''));
  const month=entries(addDays(t,-29),t),live=ps.filter(p=>LIVE.includes(p.status)),diff=now-prev;
  return html`<div class="head"><h1>Long-term dashboard</h1></div>
  <div class="stats"><a class="stat" href="#time">Logged this week<b>${hm(now)}</b><span class="sm mut">${diff===0?'Same as':hm(Math.abs(diff))+(diff>0?' more than':' less than')} last week by this day</span></a>
   <a class="stat" href="#tasks">Open tasks<b>${open.length}</b><span class="sm ${late?'late':'mut'}">${late?late+' overdue':'None overdue'}</span></a>
   <a class="stat" href="#projects">Projects in progress<b>${live.length}</b><span class="sm mut">of ${ps.length}</span></a>
   <a class="stat" href="#kanban">Awaiting a decision<b>${ps.filter(p=>p.status==='Under review').length}</b><span class="sm mut">${plural(ps.filter(p=>p.status==='Resubmit').length,'project')} to revise</span></a></div>
  <section class="panel"><h2>Projects by status</h2>${ps.length?html`${battery('projects.status',ps,'status',true)}<div class="legend">${FIELDS['projects.status'].map(o=>[o,ps.filter(p=>p.status===o[0]).length]).filter(x=>x[1]).map(([o,n])=>html`<span><i class="dot" style="--c:${o[2]}"></i>${o[1]} <b class="num">${n}</b></span>`)}</div>`:html`<p class="empty">No projects yet.</p>`}</section>
  <div class="grid2"><section class="panel"><h2>Overdue and due in the next three weeks</h2>${soon.length?soon.map(([d,x,p])=>html`<div class="item"><span class="dot" style="--c:${p?projColor(p):'var(--empty)'}"></span><div class="t"><div>${x}</div>${p&&html`<a class="sm" href="#project/${p}">${projTitle(p)}</a>`}</div>${due(d)}</div>`):html`<p class="empty">Nothing due.</p>`}</section>
   <section class="panel"><h2>Hours per day, last 14 days</h2><div class="cols">${days.map(([d,m])=>html`<div data-tip="${niceDay(d)}: ${hm(m)}">${m>0&&html`<em>${(m/60).toFixed(1)}</em>`}<i style="height:${m/mx*85}%"></i></div>`)}</div><div class="colx">${days.map(([d])=>html`<span>${wday(d)[0]}<br>${+d.slice(8)}</span>`)}</div></section></div>
  <section class="panel"><h2>Time by Vida, last 30 days</h2>${month.length?bars(totals(month,'kind'),minutes(month)):html`<p class="empty">No time logged.</p>`}</section>
  <div class="grid2"><section class="panel"><h2>Nível de consciência, last 30 days</h2>${month.length?bars(totals(month,'attention'),minutes(month)):html`<p class="empty">No time logged.</p>`}</section>
   <section class="panel"><h2>Active, no time in the past week</h2>${quiet.length?quiet.map(([p,l])=>html`<div class="item"><span class="dot" style="--c:${projColor(p.id)}"></span><div class="t"><a href="#project/${p.id}">${p.title}</a></div><span class="mut sm">${l?'Last '+shortDay(l):'Never logged'}</span></div>`):html`<p class="empty">Every active project had time this week.</p>`}</section></div>`}
