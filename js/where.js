// Where time or a plan goes: the choices Vida, Área, Tema and Projeto, one below the other. Used by Registrar tempo and by the dialogs for a past entry and a planned activity.
import{html,byText}from'./util.js';
import{rows}from'./store.js';
import{KINDS,NOKIND,areas,areaOf,inScope,whereArea,otherId,FINISHED}from'./model.js';
import{CHG,opts,projGroups,otherArea}from'./ui.js';
/** What is chosen in a record with project_id or area_id: {k: kind, a: area, s: sub-area, p: project}. */
export const levels=r=>{const a=whereArea(r);return{k:a?a.kind||'none':r.project_id?'none':'',a:a?a.parent||a.id:'',s:a&&a.parent?a.id:'',p:r.project_id||''}};
/** The choices after field f becomes v. A new kind or area clears what is below it; an area, tema or project fills in what is above. */
export const change=(c,f,v)=>f==='k'?{k:v,a:'',s:'',p:''}:f==='a'?(v?levels({area_id:v}):{...c,a:'',s:'',p:''}):f==='s'?{...c,s:v,p:''}:v?levels({project_id:v}):{...c,p:''};
/** What to save. With only a Vida chosen, it goes to that Vida's area Outros, which is made when first needed. */
export const placeOf=c=>({project_id:c.p,area_id:c.p?'':c.s||c.a||(c.k&&c.k!=='none'?otherArea(c.k):'')});
/** The choices (Tema only if the area has some). c: what is chosen; chg: the handler; old: finished projects too. */
export function fields(c,chg,old){
  const all=areas(),inKind=a=>!c.k||(a.kind||'none')===c.k,tops=all.filter(a=>!a.parent&&inKind(a)).sort((x,y)=>(x.id===otherId(x.kind))-(y.id===otherId(y.kind))),subs=all.filter(a=>a.parent&&a.parent===c.a),scope=inScope(c.s||c.a||(c.k&&'k-'+(c.k==='none'?'':c.k)));
  const ps=rows('projects').filter(p=>p.id===c.p||(scope(p)&&(old||!FINISHED.includes(p.status)))).sort(byText(p=>p.title)),m=p=>[p.id,p.title];
  const loose=all.some(a=>!a.kind)||rows('projects').some(p=>!areaOf(p)),sel=(f,l,o)=>html`<label class="field"><span>${l}</span><select data-chg="${chg}" data-f="${f}">${o}</select></label>`;
  return html`${sel('k','Vida',opts([...KINDS.map(k=>[k[0],k[1]]),...(loose?[['none',NOKIND[1]]]:[])],c.k,'Todas'))}${sel('a','Área',opts(tops.map(m),c.a,tops.length?'Qualquer área':'Nenhuma área ainda'))}${subs.length>0&&sel('s','Tema',opts(subs.map(m),c.s,'Qualquer tema'))}
    ${sel('p','Projeto',html`<option value="">${c.a||c.k?'Sem projeto':'Escolha um projeto'}</option>${projGroups(ps,c.p)}`)}`}
/* In a dialog, which the page does not redraw: the block redraws itself and tells the dialog when the project changes. Only one dialog is open at a time. */
let at=levels({}),moved=()=>{};
export const placeBlock=(r,onProject=()=>{})=>{at=levels(r);moved=onProject;return html`<div class="lgsel" id="place">${fields(at,'place',true)}</div>`};
export const chosen=()=>placeOf(at);
CHG.place=el=>{const{f}=el.dataset,was=at.p,box=document.getElementById('place');at=change(at,f,el.value);box.innerHTML=fields(at,'place',true);
  if(!matchMedia('(pointer:coarse)').matches)box.querySelector('[data-f='+f+']').focus();if(at.p!==was)moved(at.p)};
