// Lists: supporting information, one page for each list. To add a list: add its table to TABLES in store.js and an entry to LISTS here.
import{html,byText,hm,sum}from'../util.js';
import{rows,get,put,remove}from'../store.js';
import{len,projTitle,projColor,option,hue,HUES}from'../model.js';
import{ACT,SUBMIT,INP,opts,toast,refresh,icon}from'../ui.js';
const dash=html`<span class="mut">–</span>`,chips=list=>list.length?html`${list.slice(0,6)}${list.length>6&&html`<span class="mut sm">mais ${list.length-6}</span>`}`:dash;
const chip=(pid,tab,color,text)=>html`<a class="chip link sm" href="#project/${pid}${tab}"><span class="dot" style="--c:${color}"></span>${text}</a>`;
/* cols: [field, heading, width, input type or list of choices]; info: [heading, width, what to show]; name: the field holding the name */
/* The words stored in `type` stay in English; these are the ones shown. */
const TYPE={Journal:'Revista',Publisher:'Editora',Conference:'Congresso',University:'Universidade',Institute:'Instituto',Other:'Outro'};
const LISTS={
  people:{label:'Pessoas',name:'name',add:'Nova pessoa',cols:[['affiliation','Instituição',170],['notes','Notas',190]],
    info:[['Projetos em comum',250,p=>chips(shared(p.id).map(i=>chip(i,'',projColor(i),projTitle(i))))],['Horas juntos',110,p=>{const ids=new Set(shared(p.id)),m=sum(rows('time').filter(e=>ids.has(e.project_id)),len);return m?hm(m):dash}]],
    links:id=>rows('project_people').filter(x=>x.person_id===id).map(x=>['project_people',x.id])},
  outlets:{label:'Revistas e editoras',name:'title',add:'Nova revista ou editora',cols:[['type','Tipo',130,['Journal','Publisher','Conference','Other']],['notes','Notas',220]],
    info:[['Enviados para lá',300,o=>chips(rows('submissions').filter(s=>s.outlet_id===o.id&&get('projects',s.project_id)).map(s=>{const v=option('submissions.status',s.status);return chip(s.project_id,'/submissions',v[2],projTitle(s.project_id)+': '+v[1].toLowerCase())}))]]},
  hosts:{label:'Universidades e eventos',name:'title',add:'Nova universidade ou evento',cols:[['type','Tipo',130,['University','Conference','Institute','Other']],['place','Lugar',150],['date','Data da palestra',150,'date'],['notes','Notas',240]],info:[]}};
const shared=id=>rows('project_people').filter(x=>x.person_id===id&&get('projects',x.project_id)).map(x=>x.project_id);
/** [key, name] of each list, for the menu. */
export const LISTPAGES=Object.entries(LISTS).map(([k,l])=>[k,l.label]);
let q='',shown='';
export function lists(key='people'){
  if(!LISTS[key])key='people';if(key!==shown){shown=key;q=''}const L=LISTS[key],all=rows(key),rs=all.map((r,i)=>[r,i]).filter(([r])=>[L.name,...L.cols.map(c=>c[0])].some(f=>String(r[f]||'').toLowerCase().includes(q.toLowerCase())));
  if(!L.color)rs.sort(byText(([r])=>r[L.name]));
  const input=(r,[f,h,,type])=>Array.isArray(type)?html`<select class="inline" data-chg="field" data-t="${key}" data-id="${r.id}" data-f="${f}" aria-label="${h}">${opts([...type,...(r[f]&&!type.includes(r[f])?[r[f]]:[])].map(x=>[x,TYPE[x]||x]),r[f],'–')}</select>`:html`<input class="inline" type="${type||'text'}" data-chg="field" data-t="${key}" data-id="${r.id}" data-f="${f}" value="${r[f]}" aria-label="${h}">`;
  const w=250+sum(L.cols,c=>c[2])+sum(L.info,c=>c[1])+48,n=2+L.cols.length+L.info.length;
  return html`<div class="head"><h1>${L.label}</h1><span class="sub">${all.length} · Clique em qualquer item para editar</span></div>
  ${L.note&&html`<p class="mut" style="margin-bottom:14px">${L.note}</p>`}<div class="tools"><input id="lsq" class="grow" type="search" data-inp="lsSearch" value="${q}" placeholder="Buscar nesta lista" aria-label="Buscar nesta lista"></div>
  <div class="bwrap" style="--c:var(--acc)"><table class="board" style="min-width:${w}px"><colgroup><col>${[...L.cols.map(c=>c[2]),...L.info.map(c=>c[1])].map(x=>html`<col style="width:${x}px">`)}<col style="width:48px"></colgroup>
  <thead><tr><th class="first">Nome</th>${[...L.cols.map(c=>c[1]),...L.info.map(c=>c[0])].map(h=>html`<th>${h}</th>`)}<th></th></tr></thead><tbody>
  ${rs.map(([r,i])=>html`<tr class="r"><td class="first"><div class="name">${L.color&&html`<input type="color" value="${hue(r.color,i)}" data-chg="field" data-t="${key}" data-id="${r.id}" data-f="color" aria-label="Cor de ${r[L.name]}">`}<input class="inline" data-chg="field" data-t="${key}" data-id="${r.id}" data-f="${L.name}" value="${r[L.name]}" aria-label="Nome"></div></td>${L.cols.map(c=>html`<td>${input(r,c)}</td>`)}${L.info.map(c=>html`<td class="chipcell">${c[2](r)}</td>`)}<td class="fillcell"><button class="btn ghost ico" data-act="lsDel" data-t="${key}" data-id="${r.id}" aria-label="Apagar ${r[L.name]}">${icon('x')}</button></td></tr>`)}
  <tr class="addrow"><td class="first" colspan="${n}"><form data-submit="lsAdd" data-t="${key}"><input class="inline" id="lsadd-${key}" name="name" placeholder="+ ${L.add}" autocomplete="off" aria-label="${L.add}"></form></td></tr></tbody></table></div>`}
INP.lsSearch=el=>{q=el.value;refresh()};
SUBMIT.lsAdd=(f,d)=>{const n=d.name.trim(),t=f.dataset.t;if(!n)return;if(rows(t).some(r=>r[LISTS[t].name].toLowerCase()===n.toLowerCase())){toast(n+' já está nesta lista');return}
  put(t,{id:'d'+crypto.randomUUID().slice(0,12),[LISTS[t].name]:n,...(LISTS[t].color&&{color:HUES[rows(t).length%HUES.length]})});q='';f.reset();refresh()};
ACT.lsDel=el=>{const{t,id}=el.dataset,L=LISTS[t],n=get(t,id)[L.name];toast('Apagado: '+n,remove([t,id],...(L.links?L.links(id):[])));refresh()};
