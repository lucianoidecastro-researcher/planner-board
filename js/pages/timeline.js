// Timeline: projects as bars from start to due date, with task due dates as diamonds.
import{html,today,addDays,addMonths,dayDiff,monthName,shortDay,byText}from'../util.js';
import{rows,ui,setUi}from'../store.js';
import{areas,areaOf,inScope,option,recurring,tasksOf,isOpen}from'../model.js';
import{ACT,seg,icon,refresh}from'../ui.js';
let shift=0;
export function timeline(){
  const n=+ui.span,from=addMonths(today(),shift-Math.floor(n/3)),to=addMonths(from,n),W=dayDiff(from,to),x=d=>dayDiff(from,d)/W*100;
  const months=Array.from({length:n},(_,i)=>addMonths(from,i)),now=x(today());
  const ps=rows('projects').filter(p=>p.status!=='Archived'),dated=ps.filter(p=>p.start||p.due),undated=ps.filter(p=>!recurring(p)&&!p.start&&!p.due).sort(byText(p=>p.title));
  const grid=lab=>html`${months.map(m=>html`<div class="m" style="left:${x(m)}%">${lab&&monthName(m)}</div>`)}${now>=0&&now<=100&&html`<div class="tl" style="left:${now}%"></div>`}`;
  const row=p=>{const s=p.start||addDays(p.due,-7),e=p.due||addDays(p.start,30),l=Math.max(0,x(s)),r=Math.min(100,x(addDays(e,1))),o=option('projects.status',p.status);
    return html`<div class="grow-g"><div class="gname"><a href="#project/${p.id}">${p.title}</a></div><div class="gtrack">${grid()}${r>l&&html`<a class="gbar" href="#project/${p.id}" style="left:${l}%;width:${r-l}%;--c:${o[2]}" data-tip="${p.title}\n${p.start?shortDay(p.start):'Sem início'} a ${p.due?shortDay(p.due):'sem prazo'}\n${o[1]}">${o[1]}</a>`}
     ${tasksOf(p.id).filter(t=>isOpen(t)&&t.due>=from&&t.due<to).map(t=>html`<span class="gdia" style="left:${x(t.due)}%" data-tip="${t.title}\nPrazo: ${shortDay(t.due)}"></span>`)}</div></div>`};
  const gs=[...areas().filter(a=>!a.parent).map(a=>[a,dated.filter(inScope(a.id))]),[{title:'Sem área',color:'#6d7485'},dated.filter(p=>!areaOf(p))]].filter(g=>g[1].length);
  return html`<div class="head"><h1>Linha do tempo</h1><span class="sp"></span><button class="btn ico" data-act="tlMove" data-v="-1" aria-label="Antes">${icon('left')}</button><button class="btn" data-act="tlMove" data-v="0">Hoje</button><button class="btn ico" data-act="tlMove" data-v="1" aria-label="Depois">${icon('right')}</button>${seg('tlSpan',[['3','3 meses'],['6','6 meses'],['12','Ano']],String(n),'Período')}</div>
   ${gs.length?html`<div class="gantt"><div class="gin"><div class="grow-g ghrow"><div class="gname">Projeto</div><div class="gtrack">${grid(true)}</div></div>${gs.map(([a,list])=>html`<div class="grow-g ghrow"><div class="gname"><span class="dot" style="--c:${a.color}"></span>${a.title}</div><div class="gtrack">${grid()}</div></div>${list.sort((p,q)=>(p.start||p.due).localeCompare(q.start||q.due)).map(row)}`)}</div></div>
   <div class="legend mut"><span>◆ Prazo de tarefa aberta</span><span style="color:var(--bad)">│ Hoje</span></div>`:html`<div class="panel empty">Nenhum projeto tem início ou prazo ainda.</div>`}
   ${undated.length>0&&html`<div class="panel" style="margin-top:18px"><h2>Ainda sem datas</h2>${undated.map(p=>html`<div class="item"><div class="t"><a href="#project/${p.id}">${p.title}</a></div>${[['start','Início'],['due','Prazo']].map(([f,l])=>html`<label class="sm mut">${l} <input type="date" data-chg="field" data-t="projects" data-id="${p.id}" data-f="${f}"></label>`)}</div>`)}</div>`}`}
ACT.tlMove=el=>{const v=+el.dataset.v;shift=v?shift+v*Math.ceil(ui.span/3):0;refresh()};
ACT.tlSpan=el=>{setUi({span:+el.dataset.v});shift=0;refresh()};
