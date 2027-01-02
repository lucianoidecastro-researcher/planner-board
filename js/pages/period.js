// Dashboards for a day, a week and a month: one period beside what is usual, which is the average of the periods before it.
import{html,today,addDays,addMonths,weekStart,niceDay,shortDay,monthName,hm,plural}from'../util.js';
import{entries,minutes,weekType}from'../model.js';
import{icon,weekPick}from'../ui.js';
import{totals,levelRank}from'./time.js';

/* first: start of the period holding a date; step: n periods later; back: how many periods before it make the average */
const UNITS={
  day:{page:'dday',title:'Painel do dia',one:'dia',many:'dias',art:'os',mean:'Média por dia',prev:'Dia anterior',next:'Próximo dia',back:30,first:d=>d,step:addDays,name:niceDay,now:'Hoje',last:'Ontem'},
  week:{page:'dweek',title:'Painel da semana',one:'semana',many:'semanas',art:'as',mean:'Média por semana',prev:'Semana anterior',next:'Próxima semana',back:12,first:weekStart,step:(d,n)=>addDays(d,7*n),name:d=>shortDay(d)+' a '+shortDay(addDays(d,6)),now:'Esta semana',last:'Semana passada'},
  month:{page:'dmonth',title:'Painel do mês',one:'mês',many:'meses',art:'os',mean:'Média por mês',prev:'Mês anterior',next:'Próximo mês',back:12,first:d=>d.slice(0,8)+'01',step:addMonths,name:monthName,now:'Este mês',last:'Mês passado'}};

/** Two bars for each name: the period, and the average. rows: [name, minutes, average minutes] */
const pairs=(rows,a,b)=>{const mx=Math.max(1,...rows.flatMap(r=>[r[1],r[2]]));
  return html`<div class="legend pairkey"><span><i class="dot" style="--c:var(--chart)"></i>${a}</span><span><i class="dot" style="--c:var(--avg)"></i>${b}</span></div>
  <div class="pairs">${rows.map(([k,x,y])=>html`<div class="pair" data-tip="${k}\n${a}: ${hm(x)}\n${b}: ${hm(y)}"><div class="k">${k}</div><div class="b"><i style="width:${x/mx*100}%"></i><i class="avg" style="width:${y/mx*100}%"></i></div><div class="num"><b>${hm(x)}</b><span class="mut">${hm(y)}</span></div></div>`)}</div>`};

function page(unit,arg){
  const U=UNITS[unit],now=U.first(today()),last=U.step(now,-1),asked=/^\d{4}-\d\d-\d\d$/.test(arg||'')?U.first(arg):last,at=asked>now?now:asked;
  const within=s=>entries(s,addDays(U.step(s,1),-1)),es=within(at);
  // Weeks with a type (travel, rest, intense) are unusual and stay out of the average: their days, those weeks, and months with more than half of their days in them.
  const odd=s=>{if(unit!=='month')return!!weekType(s);const end=U.step(s,1);let n=0,o=0;for(let d=s;d<end;d=addDays(d,1)){n++;if(weekType(d))o++}return o>n/2};
  // Periods with nothing logged are left out: they are more often days without a log than days without activity.
  const before=Array.from({length:U.back},(_,i)=>U.step(at,-1-i)).filter(s=>!odd(s)).map(within).filter(x=>x.length),n=before.length,past=before.flat();
  const table=by=>{const x=new Map(totals(es,by)),y=new Map(totals(past,by));
    return[...new Set([...x.keys(),...y.keys()])].map(k=>[k,x.get(k)||0,n?(y.get(k)||0)/n:0]).sort((a,b)=>by==='attention'?levelRank(a[0])-levelRank(b[0]):b[1]+b[2]-a[1]-a[2])};
  const name=at===now?U.now+' até agora':at===last?U.last:U.name(at),mean=U.mean,tot=minutes(es),avg=n?minutes(past)/n:0,diff=Math.round(tot-avg);
  const go=k=>'#'+U.page+'/'+U.step(at,k),any=es.length||n;
  const chart=(h,by)=>html`<section class="panel"><h2>${h}</h2>${any?pairs(table(by),name,mean):html`<p class="empty">Nenhum tempo registrado.</p>`}</section>`;
  return html`<div class="head"><h1>${U.title}</h1><span class="sub">${at>=last&&name+' · '}${U.name(at)}</span>${unit==='week'?weekPick(at):unit==='day'&&weekType(at)&&html`<span class="subtag">Semana: ${weekType(at)[1].toLowerCase()}</span>`}<span class="sp"></span><span class="nav"><a class="btn ico" href="${go(-1)}" aria-label="${U.prev}">${icon('left')}</a>${at<now&&html`<a class="btn ico" href="${go(1)}" aria-label="${U.next}">${icon('right')}</a>`}${at!==last&&html`<a class="btn" href="#${U.page}">${U.last}</a>`}</span></div>
  <div class="stats three"><div class="stat">${name}<b>${hm(tot)}</b><span class="sm mut">registrado</span></div>
   <div class="stat">${mean}<b>${n?hm(avg):'–'}</b><span class="sm mut">${n?'de '+plural(n,U.one,U.many)+' com registro, sem contar semanas atípicas, entre '+U.art+' '+U.back+' anteriores':'nada registrado n'+U.art+' '+U.back+' '+U.many+' anteriores'}</span></div>
   <div class="stat">Diferença<b>${n?hm(Math.abs(diff)):'–'}</b><span class="sm mut">${n>0&&(diff===0?'igual à média':diff>0?'acima da média':'abaixo da média')}</span></div></div>
  <div class="grid2 even">${chart('Tempo por Vida','kind')}${chart('Nível de consciência','attention')}</div>`}
export const dayBoard=a=>page('day',a),weekBoard=a=>page('week',a),monthBoard=a=>page('month',a);
