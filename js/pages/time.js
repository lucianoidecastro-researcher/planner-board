// Time history: every entry, and totals by nível de consciência, project, area or co-author.
import{html,today,addDays,weekStart,niceDay,shortDay,hm,sum,byText,uid}from'../util.js';
import{rows,get,put,remove,ui,setUi}from'../store.js';
import{entries,minutes,len,projTitle,whereTitle,whereArea,unWhere,topOf,areaName,kindInfo,LEVELS,NOLEVEL,levelOf,peopleOf,isOpen}from'../model.js';
import{ACT,CHG,SUBMIT,seg,timeIn,whereOpts,opts,openDialog,closeDialog,toast,refresh,icon}from'../ui.js';
export const entryList=(es,dated)=>es.length?es.map(e=>{const l=levelOf(e);return html`<div class="item"><span class="num mut" style="flex:none;width:${dated?150:88}px">${dated&&shortDay(e.start.slice(0,10))+' '}${e.start.slice(11)}–${e.end.slice(11)}</span><div class="t"><div>${e.description||'Sem descrição'}</div><div class="sm mut">${l&&html`<span class="lvltxt"><span class="dot" style="--c:${l[2]}"></span> Nível ${l[1]}</span>`}${l&&!dated&&whereTitle(e)&&' · '}${!dated&&whereTitle(e)}</div></div><span class="num">${hm(len(e))}</span><button class="btn ghost ico" data-act="entryEdit" data-id="${e.id}" aria-label="Editar registro">${icon('more')}</button></div>`}):html`<p class="empty">Nenhum tempo registrado.</p>`;
export function range(){const t=today(),w=weekStart(t);return({week:[w,addDays(w,6)],last:[addDays(w,-7),addDays(w,-1)],month:[t.slice(0,8)+'01',t.slice(0,8)+'31'],d30:[addDays(t,-29),t],all:['0000','9999'],custom:[ui.from||t,ui.to||t]})[ui.tr]}
/** Horizontal bars with the value written beside each. */
export const bars=(list,total)=>{const mx=Math.max(1,...list.map(r=>r[1]));return html`<div class="hbars">${list.map(([k,m])=>html`<div class="k" title="${k}">${k}</div><div class="b" data-tip="${k}: ${hm(m)}"><i style="width:${m/mx*100}%"></i></div><div class="num">${hm(m)}${total>0&&html` <span class="mut">${Math.round(m/total*100)}%</span>`}</div>`)}</div>`};
export function totals(es,by){const m=new Map(),add=(k,v)=>m.set(k,(m.get(k)||0)+v);
  es.forEach(e=>{const n=len(e);if(by==='person')peopleOf(e.project_id).forEach(p=>add(p.name,n));
    else add(by==='attention'?(levelOf(e)||[])[1]||NOLEVEL:by==='project'?whereTitle(e)||'Sem projeto':by==='kind'?kindInfo((whereArea(e)||{}).kind)[1]:(by==='sub'?areaName(whereArea(e)):areaName(topOf(whereArea(e))))||'Sem área',n)});
  return[...m].sort((a,b)=>by==='attention'?levelRank(a[0])-levelRank(b[0]):b[1]-a[1])}
/** Levels keep their own order, from 5 to 1, with what was not classified at the end. */
export const levelRank=name=>(LEVELS.findIndex(l=>l[1]===name)+LEVELS.length+1)%(LEVELS.length+1);
export function time(tab='log'){
  const[f,t]=range(),es=entries(f,t+'~').sort((a,b)=>a.start<b.start?1:-1),tot=minutes(es),days=[...new Set(es.map(e=>e.start.slice(0,10)))];
  const sel=html`<select data-chg="pSet" data-f="tr" aria-label="Período">${opts([['week','Esta semana'],['last','Semana passada'],['month','Este mês'],['d30','Últimos 30 dias'],['all','Todo o período'],['custom','Escolher datas']],ui.tr)}</select>${ui.tr==='custom'&&html`<input type="date" data-chg="trDate" data-f="from" value="${f}" aria-label="De"><input type="date" data-chg="trDate" data-f="to" value="${t}" aria-label="Até">`}`;
  const list=tab==='totals'?totals(es,ui.tg):[];
  return html`<div class="head"><h1>Histórico</h1><span class="sub">${hm(tot)}</span><span class="sp"></span><button class="btn" data-act="entryNew">${icon('plus')}Registro passado</button></div>
  <nav class="tabs"><a href="#time" class="${tab==='log'?'on':''}">Registros</a><a href="#time/totals" class="${tab==='totals'?'on':''}">Totais</a></nav><div class="tools">${sel}${tab==='totals'&&seg('tgSet',[['attention','Consciência'],['kind','Vida'],['area','Área'],['sub','Tema'],['project','Projeto'],['person','Coautor']],ui.tg,'Total por')}</div>
  ${!es.length?html`<div class="panel empty">Nenhum tempo registrado neste período.</div>`:tab==='totals'?html`<div class="panel">${bars(list,ui.tg==='person'?0:tot)}${ui.tg==='person'&&html`<p class="sm mut" style="margin-top:14px">O tempo de um projeto em comum conta por inteiro para cada coautor.</p>`}</div>`
   :days.map(d=>{const x=es.filter(e=>e.start.slice(0,10)===d);return html`<section class="panel"><div class="phead"><h2>${niceDay(d)}</h2><span class="mut">${hm(minutes(x))}</span></div>${entryList(x)}</section>`})}`}
ACT.tgSet=el=>{setUi({tg:el.dataset.v});refresh()};
CHG.trDate=el=>{if(el.value>'1990'){setUi({[el.dataset.f]:el.value});refresh()}};
const taskOpts=(pid,val)=>opts(rows('tasks').filter(t=>t.id===val||(isOpen(t)&&(!pid||t.project_id===pid))).sort(byText(t=>t.title)).map(t=>[t.id,t.title]),val,'Sem tarefa');
export function openEntry(e){const s=e.start||today()+'T09:00',n=e.end||s.slice(0,10)+'T10:00';openDialog(html`<h2>${e.id?'Registro de tempo':'Novo registro de tempo'}</h2><form data-submit="entrySave" data-id="${e.id||''}"><label class="field"><span>Descrição</span><input name="description" value="${e.description}" autocomplete="off"></label>
  <div class="frow"><label class="field"><span>Data</span><input type="date" name="d" required value="${s.slice(0,10)}"></label><label class="field"><span>Início</span>${timeIn(html`name="s" required`,s.slice(11))}</label><label class="field"><span>Fim</span>${timeIn(html`name="e" required`,n.slice(11))}</label></div>
  <label class="field"><span>Projeto ou área</span><select name="where" data-chg="entryProj">${whereOpts(e)}</select></label><label class="field"><span>Tarefa</span><select name="task_id" id="entrytask">${taskOpts(e.project_id,e.task_id)}</select></label><label class="field"><span>Nível de consciência</span><select name="attention">${opts(LEVELS,e.attention,NOLEVEL)}</select></label>
  <div class="dfoot"><button class="btn pri">Salvar registro</button><button type="button" class="btn" data-act="closeDialog">Cancelar</button><span class="sp"></span>${e.id&&html`<button type="button" class="btn ghost bad" data-act="entryDel" data-id="${e.id}">Apagar</button>`}</div></form>`)}
CHG.entryProj=el=>{document.getElementById('entrytask').innerHTML=taskOpts(unWhere(el.value).project_id,'')};
ACT.entryNew=el=>openEntry(el.dataset.v?{start:el.dataset.v+'T09:00'}:{});
ACT.entryEdit=el=>openEntry(get('time',el.dataset.id));
ACT.entryDel=el=>{toast('Registro apagado',remove(['time',el.dataset.id]));closeDialog();refresh()};
SUBMIT.entrySave=(f,v)=>{if(v.s===v.e){toast('O fim precisa ser diferente do início');return}
  const{d,s,e,where,...rest}=v;put('time',{...(get('time',f.dataset.id)||{id:uid()}),...rest,attention:+v.attention||'',...unWhere(where),start:d+'T'+s,end:(e<s?addDays(d,1):d)+'T'+e});closeDialog();refresh()};
