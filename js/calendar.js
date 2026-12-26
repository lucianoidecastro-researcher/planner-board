// One day drawn as a calendar: the plan, the logged time, or both side by side.
import{html,today,raw}from'./util.js';
export const toMin=t=>+t.slice(0,2)*60+ +t.slice(3,5);
export const toTime=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
/** blocks: {id, a, b (minutes from midnight), title, sub, color, tip, act, drag, done}. slots: empty half hours can be clicked or dropped on. beside: a second set of blocks, drawn in its own column on the right. */
export function calendar(d,blocks,slots,beside){
  const cols=(beside?[blocks,beside]:[blocks]).map(c=>c.map(b=>({...b})).sort((x,y)=>x.a-y.a)),B=cols.flat(),h0=Math.floor(Math.min(420,...B.map(b=>b.a))/60),h1=Math.ceil(Math.max(slots||beside?1320:1080,...B.map(b=>b.b))/60),px=1.4,y=m=>(m-h0*60)*px;
  cols.forEach((c,k)=>{const lanes=[];c.forEach(b=>{let i=lanes.findIndex(z=>z<=b.a);if(i<0)i=lanes.push(0)-1;lanes[i]=b.b;b.l=i});
    c.forEach(b=>{b.w=100/cols.length/lanes.length;b.x=k*100/cols.length+b.l*b.w})});   // overlapping blocks share the width of their column
  const now=new Date(),nm=now.getHours()*60+now.getMinutes();
  return html`<div class="dayview" style="height:${(h1-h0)*60*px}px;margin-top:10px">${Array.from({length:h1-h0+1},(_,i)=>html`<div class="hr" style="top:${i*60*px}px"><span>${h0+i}:00</span></div>`)}
   ${slots&&Array.from({length:(h1-h0)*2},(_,i)=>toTime(h0*60+i*30)).map((t,i)=>html`<button class="slot" tabindex="-1" style="top:${i*30*px}px;height:${30*px}px" data-act="planAt" data-id="${d}" data-v="${t}" data-drop="slot:${t}" aria-label="Plan something at ${t}"></button>`)}
   ${B.map(b=>{const h=Math.max(20,(b.b-b.a)*px-2);return html`<button class="block ${b.done?'done':''}" data-act="${b.act}" data-id="${b.id}" ${b.drag&&raw('draggable="true"')} ${b.drag&&html`data-drag="${b.drag}:${b.id}"`} style="top:${y(b.a)}px;height:${h}px;left:calc(${b.x}% + 4px);width:calc(${b.w}% - 8px);--c:${b.color}" data-tip="${b.tip}"><b>${b.title}</b>${h>38&&b.sub&&html`<br>${b.sub}`}</button>`})}
   ${beside&&html`<div class="mid"></div>`}${d===today()&&nm>=h0*60&&nm<=h1*60&&html`<div class="now" style="top:${y(nm)}px"></div>`}</div>`}
