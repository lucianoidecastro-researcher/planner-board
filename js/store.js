// The only file that reads or writes saved data. Pages use rows/get/put/patch/remove.
// Records are {id, ..., u: time of last change, x: 1 if deleted}, as in the first planner, so that
// its data can be imported. js/sync.js merges copies from GitHub and from this Mac through mergeIn.
import{sample}from'./sample.js';
const KEY='planner-board.v1',UIKEY='planner-board.ui';
export const TABLES=['areas','activity_types','projects','people','project_people','outlets','hosts','submissions','tasks','plan_items','time','thoughts','documents','weeks'];
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const blank=()=>Object.fromEntries(TABLES.map(t=>[t,[]]));

let S=read(KEY);
if(!S||!S.data)S={data:{...blank(),...sample()},sample:true,timer:null};
TABLES.forEach(t=>{S.data[t]=S.data[t]||[]});
const DEF_ACTS=()=>sample().activity_types;

let saved=()=>{};
/** f runs after every change made on this device (not after records arrive from a sync). */
export const onSave=f=>{saved=f};
function save(quiet){
  try{localStorage.setItem(KEY,JSON.stringify(S))}
  catch(e){alert('Não foi possível guardar esta mudança ('+e.name+'). Exporte uma cópia de segurança em Ajustes.')}
  if(!quiet)saved();
}
const good=(t,r)=>r&&typeof r.id==='string'&&(t!=='time'||(r.start&&r.end));
export const snapshot=()=>S.data;
/** Merges records from elsewhere: by id, newest change wins. Returns how many were added or replaced. */
export function mergeIn(data){let n=0;
  for(const t of TABLES){const at=new Map(S.data[t].map((r,i)=>[r.id,i]));
    for(const r of Array.isArray(data[t])?data[t]:[]){if(!good(t,r))continue;const i=at.get(r.id);
      if(i==null){at.set(r.id,S.data[t].push({...r})-1);n++}else if((r.u||0)>(S.data[t][i].u||0)){S.data[t][i]={...r};n++}}}
  if(n)save(true);return n}
/** Whether this device has anything the other copy lacks. */
export const hasNewer=data=>TABLES.some(t=>{const u=new Map((data[t]||[]).map(r=>[r.id,r.u||0]));return S.data[t].some(r=>!(u.get(r.id)>=(r.u||0)))});
/** Another tab of this browser saved: take its version in, so that the two do not overwrite each other. */
export const onOtherTab=f=>addEventListener('storage',e=>{if(e.key!==KEY||!e.newValue)return;const o=read(KEY);if(!o||!o.data)return;
  if(!!o.sample!==!!S.sample){S=o;TABLES.forEach(t=>{S.data[t]=S.data[t]||[]})}else{S.timer=o.timer;mergeIn(o.data)}f()});
export const rows=t=>S.data[t].filter(r=>!r.x);
export const get=(t,id)=>S.data[t].find(r=>r.id===id&&!r.x);
export function put(t,r){const a=S.data[t],i=a.findIndex(x=>x.id===r.id);r={...r,u:Date.now()};if(i<0)a.push(r);else a[i]=r;save();return r}
export const patch=(t,id,ch)=>{const r=get(t,id);return r&&put(t,{...r,...ch})};
/** Marks records as deleted; returns a function that brings them back. */
export function remove(...list){
  const hit=list.map(([t,id])=>S.data[t].find(r=>r.id===id&&!r.x)).filter(Boolean);
  const set=x=>{hit.forEach(r=>{if(x)r.x=1;else delete r.x;r.u=Date.now()});save()};
  set(1);return()=>set(0);
}
export const timer=()=>S.timer;
export const setTimer=t=>{S.timer=t;save()};
export const isSample=()=>!!S.sample;
export function startEmpty(){S={data:{...blank(),activity_types:DEF_ACTS()},sample:false,timer:null};save()}
const madeUp=()=>{const s=sample(),ids=Object.fromEntries(TABLES.map(t=>[t,new Set(t==='activity_types'?[]:s[t].map(r=>r.id))]));return(t,r)=>ids[t].has(r.id)||(t==='time'&&/^sm\d+_\d+$/.test(r.id))};
/** How many records in here are the user's own while sample data is still showing. */
export function ownRecords(){const is=madeUp();return TABLES.filter(t=>t!=='activity_types').reduce((n,t)=>n+S.data[t].filter(r=>!is(t,r)).length,0)}
/** Ends the sample: removes only the made-up records and keeps everything else, with a copy of the state before. */
export function leaveSample(){if(!S.sample)return;const is=madeUp();
  if(ownRecords())try{localStorage.setItem(KEY+'.before',JSON.stringify(S))}catch{}
  TABLES.forEach(t=>{S.data[t]=S.data[t].filter(r=>!is(t,r))});S.sample=false;save()}
export function loadSample(){S={data:{...blank(),...sample()},sample:true,timer:null};save()}
export const exportAll=()=>JSON.stringify(S.data,null,1);
/** Adds records that are not here yet, and replaces those that are newer in the file. */
export function importAll(text){
  const j=JSON.parse(text);
  if(!TABLES.some(t=>Array.isArray(j&&j[t])))throw new Error('Este arquivo não é uma cópia de segurança do Life.');
  leaveSample();
  const n=mergeIn(j);save();return n;
}
// How you left each page (view, filters, closed groups). Kept on this device only.
export const ui={group:'area',kgroup:'kind',kdone:false,sort:'',q:'',fs:'',fp:'',ta:'',mainOnly:'',plist:false,shut:{},menu:{},span:6,tr:'week',tg:'attention',theme:'',th:'',...read(UIKEY)};
if(ui.tg==='activity')ui.tg='attention';   // totals by activity type no longer exist
export function setUi(ch){Object.assign(ui,ch);try{localStorage.setItem(UIKEY,JSON.stringify(ui))}catch{}}
