// My tasks: every task across projects, by when it is due.
import{html,byText,plural}from'../util.js';
import{rows,ui}from'../store.js';
import{BUCKETS,bucket,bucketDate,isOpen,inView}from'../model.js';
import{groupHead,taskTable,areaOpts}from'../ui.js';
export function tasks(){
  const inArea=new Set(rows('projects').filter(inView(ui.ta)).map(p=>p.id));
  const all=rows('tasks').filter(t=>!ui.ta||inArea.has(t.project_id)),open=all.filter(isOpen),rank={High:0,Medium:1,Low:2};
  const order=(a,b)=>(a.due||'').localeCompare(b.due||'')||(rank[a.priority]??3)-(rank[b.priority]??3)||byText(t=>t.title)(a,b);
  const done=all.filter(t=>!isOpen(t)).sort((a,b)=>(b.u||0)-(a.u||0)).slice(0,30);
  const sec=(k,title,color,list,add)=>html`<section class="group">${groupHead('t-'+k,title,list.length,color)}${!ui.shut['t-'+k]&&html`<div class="bwrap" style="--c:${color}">${taskTable(list,{add})}</div>`}</section>`;
  return html`<div class="head"><h1>Minhas tarefas</h1><span class="sub">${plural(open.length,'aberta')}</span><span class="sp"></span><select data-chg="pSet" data-f="ta" aria-label="Filtrar por área">${areaOpts(ui.ta,'Todas as áreas',true)}</select></div>
   ${BUCKETS.map(([k,l,c])=>{const ts=open.filter(t=>bucket(t)===k).sort(order);return(k!=='late'||ts.length)&&sec(k,l,c,ts,k!=='late'&&!ui.ta&&{key:k,due:bucketDate(k)})})}
   ${done.length>0&&sec('done','Feitas há pouco','#127a57',done)}`}
