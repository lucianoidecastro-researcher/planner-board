// Lists: supporting information, one page for each list. To add a list: add its table to TABLES in store.js and an entry to LISTS here.
import{html,byText,hm,sum}from'../util.js';
import{rows,get,put,remove}from'../store.js';
import{len,projTitle,projColor,option,hue,HUES}from'../model.js';
import{ACT,SUBMIT,INP,opts,toast,refresh,icon}from'../ui.js';
const dash=html`<span class="mut">–</span>`,chips=list=>list.length?html`${list.slice(0,6)}${list.length>6&&html`<span class="mut sm">+${list.length-6} more</span>`}`:dash;
const chip=(pid,tab,color,text)=>html`<a class="chip link sm" href="#project/${pid}${tab}"><span class="dot" style="--c:${color}"></span>${text}</a>`;
/* cols: [field, heading, width, input type or list of choices]; info: [heading, width, what to show]; name: the field holding the name */
const LISTS={
  people:{label:'People',name:'name',add:'Add person',cols:[['affiliation','Affiliation',170],['notes','Notes',190]],
    info:[['Shared projects',250,p=>chips(shared(p.id).map(i=>chip(i,'',projColor(i),projTitle(i))))],['Hours together',110,p=>{const ids=new Set(shared(p.id)),m=sum(rows('time').filter(e=>ids.has(e.project_id)),len);return m?hm(m):dash}]],
    links:id=>rows('project_people').filter(x=>x.person_id===id).map(x=>['project_people',x.id])},
  outlets:{label:'Journals & publishers',name:'title',add:'Add journal or publisher',cols:[['type','Type',130,['Journal','Publisher','Conference','Other']],['notes','Notes',220]],
    info:[['Sent there',300,o=>chips(rows('submissions').filter(s=>s.outlet_id===o.id&&get('projects',s.project_id)).map(s=>{const v=option('submissions.status',s.status);return chip(s.project_id,'/submissions',v[2],projTitle(s.project_id)+': '+v[1].toLowerCase())}))]]},
  hosts:{label:'Universities & conferences',name:'title',add:'Add university or conference',cols:[['type','Type',130,['University','Conference','Institute','Other']],['place','Place',150],['date','Talk date',150,'date'],['notes','Notes',240]],info:[]},
  activity_types:{label:'Activity types',name:'title',add:'Add activity type',color:true,cols:[],info:[['Time entries',130,a=>rows('time').filter(e=>e.activity_id===a.id).length||dash]],
    note:'How you were working, for example writing, reading or in a meeting. Optional: set it when you edit a time entry, and see totals in Time history.'}};
const shared=id=>rows('project_people').filter(x=>x.person_id===id&&get('projects',x.project_id)).map(x=>x.project_id);
/** [key, name] of each list, for the menu. */
export const LISTPAGES=Object.entries(LISTS).map(([k,l])=>[k,l.label]);
let q='',shown='';
export function lists(key='people'){
  if(!LISTS[key])key='people';if(key!==shown){shown=key;q=''}const L=LISTS[key],all=rows(key),rs=all.map((r,i)=>[r,i]).filter(([r])=>[L.name,...L.cols.map(c=>c[0])].some(f=>String(r[f]||'').toLowerCase().includes(q.toLowerCase())));
  if(!L.color)rs.sort(byText(([r])=>r[L.name]));
  const input=(r,[f,h,,type])=>Array.isArray(type)?html`<select class="inline" data-chg="field" data-t="${key}" data-id="${r.id}" data-f="${f}" aria-label="${h}">${opts([...type,...(r[f]&&!type.includes(r[f])?[r[f]]:[])].map(x=>[x,x]),r[f],'–')}</select>`:html`<input class="inline" type="${type||'text'}" data-chg="field" data-t="${key}" data-id="${r.id}" data-f="${f}" value="${r[f]}" aria-label="${h}">`;
  const w=250+sum(L.cols,c=>c[2])+sum(L.info,c=>c[1])+48,n=2+L.cols.length+L.info.length;
  return html`<div class="head"><h1>${L.label}</h1><span class="sub">${all.length} · Click anything to edit it</span></div>
  ${L.note&&html`<p class="mut" style="margin-bottom:14px">${L.note}</p>`}<div class="tools"><input id="lsq" class="grow" type="search" data-inp="lsSearch" value="${q}" placeholder="Search this list" aria-label="Search this list"></div>
  <div class="bwrap" style="--c:var(--acc)"><table class="board" style="min-width:${w}px"><colgroup><col>${[...L.cols.map(c=>c[2]),...L.info.map(c=>c[1])].map(x=>html`<col style="width:${x}px">`)}<col style="width:48px"></colgroup>
  <thead><tr><th class="first">Name</th>${[...L.cols.map(c=>c[1]),...L.info.map(c=>c[0])].map(h=>html`<th>${h}</th>`)}<th></th></tr></thead><tbody>
  ${rs.map(([r,i])=>html`<tr class="r"><td class="first"><div class="name">${L.color&&html`<input type="color" value="${hue(r.color,i)}" data-chg="field" data-t="${key}" data-id="${r.id}" data-f="color" aria-label="Colour of ${r[L.name]}">`}<input class="inline" data-chg="field" data-t="${key}" data-id="${r.id}" data-f="${L.name}" value="${r[L.name]}" aria-label="Name"></div></td>${L.cols.map(c=>html`<td>${input(r,c)}</td>`)}${L.info.map(c=>html`<td class="chipcell">${c[2](r)}</td>`)}<td class="fillcell"><button class="btn ghost ico" data-act="lsDel" data-t="${key}" data-id="${r.id}" aria-label="Delete ${r[L.name]}">${icon('x')}</button></td></tr>`)}
  <tr class="addrow"><td class="first" colspan="${n}"><form data-submit="lsAdd" data-t="${key}"><input class="inline" id="lsadd-${key}" name="name" placeholder="+ ${L.add}" autocomplete="off" aria-label="${L.add}"></form></td></tr></tbody></table></div>`}
INP.lsSearch=el=>{q=el.value;refresh()};
SUBMIT.lsAdd=(f,d)=>{const n=d.name.trim(),t=f.dataset.t;if(!n)return;if(rows(t).some(r=>r[LISTS[t].name].toLowerCase()===n.toLowerCase())){toast(n+' is already in this list');return}
  put(t,{id:'d'+crypto.randomUUID().slice(0,12),[LISTS[t].name]:n,...(LISTS[t].color&&{color:HUES[rows(t).length%HUES.length]})});q='';f.reset();refresh()};
ACT.lsDel=el=>{const{t,id}=el.dataset,L=LISTS[t],n=get(t,id)[L.name];toast(n+' deleted',remove([t,id],...(L.links?L.links(id):[])));refresh()};
