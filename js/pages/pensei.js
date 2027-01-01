// Pensei: notes down the moment a goal, a to-do or an idea comes to mind, with a text if wanted. It never touches the timer.
import{html,dstr,tstr,niceDay,shortDay,today}from'../util.js';
import{rows,get,put,patch,remove,ui,setUi}from'../store.js';
import{THOUGHTS,thoughtOf}from'../model.js';
import{ACT,CHG,INP,SUBMIT,seg,opts,openMenu,closeMenu,openDialog,closeDialog,toast,refresh,icon}from'../ui.js';

const buttons=()=>html`<div class="thinks" role="group" aria-label="Pensei">${THOUGHTS.map(k=>html`<button type="button" class="btn think" style="--c:${k[2]}" data-act="think" data-v="${k[0]}">${icon(k[3])}${k[1]}</button>`)}</div>`;
/** The box at the top of Log time. */
export const penseiBox=()=>html`<section class="panel pensei"><div class="phead"><h2>Pensei:</h2><a class="sm" href="#pensei">Ver anotações</a></div>${buttons()}</section>`;
/* On the other pages the same buttons open from the top bar. */
ACT.penseiMenu=el=>openMenu(el,html`<div class="mh">Pensei:</div>${buttons()}`,330);

/* The record is saved at the press, with its time. The text is saved as it is typed, so closing in any way loses nothing. */
ACT.think=el=>{const d=new Date();closeMenu();edit(put('thoughts',{id:'h'+crypto.randomUUID().slice(0,12),at:dstr(d)+'T'+tstr(d),kind:el.dataset.v,text:''}),true);refresh()};
let before='';
function edit(r,fresh){const k=thoughtOf(r);before=r.text||'';
  openDialog(html`<h2 class="thinkh" style="--c:${k[2]}">${icon(k[3])}${k[1]} <span class="mut num">${r.at.slice(0,10)!==today()&&shortDay(r.at.slice(0,10))+', '}${r.at.slice(11)}</span></h2><form data-submit="thinkSave"><label class="field"><span>Anotação (opcional)</span><textarea name="text" rows="5" data-inp="thinkText" data-id="${r.id}" autofocus>${r.text}</textarea></label>
  ${!fresh&&html`<label class="field"><span>Tipo</span><select data-chg="thinkKind" data-id="${r.id}">${opts(THOUGHTS,r.kind)}</select></label>`}
  <div class="dfoot"><button class="btn pri">Salvar</button><button type="button" class="btn" data-act="thinkClose" data-id="${r.id}">${fresh?'Fechar sem anotar':'Cancelar'}</button><span class="sp"></span><button type="button" class="btn ghost" data-act="thinkDel" data-id="${r.id}">Apagar</button></div></form>`)}
INP.thinkText=el=>{patch('thoughts',el.dataset.id,{text:el.value})};
CHG.thinkKind=el=>{patch('thoughts',el.dataset.id,{kind:el.value});refresh()};
SUBMIT.thinkSave=()=>{closeDialog();toast('Anotado');refresh()};
ACT.thinkClose=el=>{const r=get('thoughts',el.dataset.id);if(r&&(r.text||'')!==before)patch('thoughts',r.id,{text:before});closeDialog();refresh()};
ACT.thinkDel=el=>{toast('Anotação apagada',remove(['thoughts',el.dataset.id]));closeDialog();refresh()};
ACT.thinkEdit=el=>edit(get('thoughts',el.dataset.id));
ACT.thinkShow=el=>{setUi({th:el.dataset.v});refresh()};

export function penseiPage(){
  const all=rows('thoughts').sort((a,b)=>a.at<b.at?1:-1),show=all.filter(r=>!ui.th||r.kind===ui.th),days=[...new Set(show.map(r=>r.at.slice(0,10)))],n=k=>all.filter(r=>r.kind===k).length;
  return html`<div class="head"><h1>Pensei</h1><span class="sub">${all.length}</span></div><section class="panel pensei">${buttons()}</section>
  <div class="tools">${seg('thinkShow',[['','Tudo'],...THOUGHTS.map(k=>[k[0],k[1]+' '+n(k[0])])],ui.th,'Mostrar')}</div>
  ${days.length?days.map(d=>html`<section class="panel"><h2>${niceDay(d)}</h2>${show.filter(r=>r.at.slice(0,10)===d).map(r=>{const k=thoughtOf(r);return html`<div class="item thought"><span class="num mut">${r.at.slice(11)}</span><span class="thinkk" style="--c:${k[2]}">${icon(k[3])}${k[1]}</span><div class="t ${r.text?'':'mut'}">${r.text||'Sem anotação'}</div><button class="btn ghost ico" data-act="thinkEdit" data-id="${r.id}" aria-label="Editar">${icon('more')}</button></div>`})}</section>`):html`<div class="panel empty">Nada anotado ainda.</div>`}`}
