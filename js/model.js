// What the planner knows about: allowed values with their colours, and questions asked of the data.
import{rows,get,ui}from'./store.js';
import{today,addDays,weekStart,mins,sum}from'./util.js';

// [value stored, label shown, colour]. All colours carry white text at 4.5:1 or better.
// Projects keep the first planner's stored words, so its data still fits: 'Under review' is any work sent off
// and awaiting a decision (a paper, a client proposal), 'Published' is anything finished.
export const FIELDS={
  'projects.status':[['Idea','Ideia','#7a55e8'],['Backlog','Na fila','#5f6b85'],['Active','Ativo','#b45a00'],['Under review','Enviado','#1f6bc4'],['Resubmit','A revisar','#c22f5a'],['Published','Concluído','#127a57'],['On hold','Em pausa','#82651a'],['Unclassified','Sem classificação','#6d7485'],['Archived','Arquivado','#4b5264']],
  'tasks.status':[['open','A fazer','#5f6b85'],['doing','Em andamento','#b45a00'],['waiting','Esperando','#7a55e8'],['done','Feita','#127a57']],
  'submissions.status':[['Unknown','Sem informação','#6d7485'],['Planned','Planejada','#5f6b85'],['Submitted','Enviada','#7a55e8'],['Under review','Em avaliação','#1f6bc4'],['Revise & resubmit','Revisar e reenviar','#b45a00'],['Accepted','Aceita','#127a57'],['Rejected','Rejeitada','#c22f5a'],['Withdrawn','Retirada','#4b5264']],
};
const PRIO=[['High','Alta','#b3261e'],['Medium','Média','#4a5bd0'],['Low','Baixa','#2b7a94'],['','Nenhuma','']];
FIELDS['projects.priority']=PRIO;
// The two marks of the page Prioridades. Never told apart by green against red.
FIELDS['projects.value']=[['High','Alto potencial','#153685'],['Medium','Médio potencial','#3f63c8'],['Technical','Mais técnico','#5f6b85'],['','Nenhuma','']];
FIELDS['projects.stage']=[['Near','Quase terminado','#5b2a86'],['Middle','Intermediário','#7d5fb2'],['Far','Muito a fazer','#5f6b85'],['','Nenhuma','']];
FIELDS['tasks.priority']=PRIO;
// Whose turn it is to work on the project. Only 'Me' and unmarked projects wait in the user's own queue.
FIELDS['projects.turn']=[['Me','Comigo','#153685'],['Coauthors','Com coautores','#7d5fb2'],['Journal','Com a revista','#5f6b85'],['','Sem marca','']];
// Whether a project can be completed, or is something that repeats (a weekly meeting, a routine). Recurring projects are left out of every count and list by status.
FIELDS['projects.nature']=[['','Com conclusão','#5f6b85'],['Recurring','Recorrente','#00748f']];
export const recurring=p=>p.nature==='Recurring';
/** The only statuses a recurring project can have: going on, suspended (holidays), or over for good. */
export const RECSTATUS=['Active','On hold','Archived'];
/** Types of week, in table weeks: the id is the date of the Monday. A week without a type is a normal one; the others are left out of the averages. */
export const WEEKS=[['travel','Com viagem'],['rest','Descanso'],['intense','Intensa']];
export const weekType=d=>WEEKS.find(o=>o[0]===(get('weeks',weekStart(d))||{}).type);
/** Kinds are the fixed top level: kind > area > sub-area > project. A sub-area is an area with a parent_id; on screen it is called Tema. */
// On screen a kind is called Vida. The stored words (first in each row) stay as they were, so no record had to change.
export const KINDS=[['spiritual','Elevada','#6a4ce2'],['physical','Física','#127a57'],['social','Interpessoal','#b03a78'],['thinker','Intelectual','#1f6bc4'],['public','Pública','#b45a00']];
export const NOKIND=['','Sem Vida definida','#6d7485'];
// An earlier version had 'work' and 'home'. Work now counts as Intelectual; home has no equivalent, so it shows as not sorted.
export const kindInfo=k=>KINDS.find(o=>o[0]===(k==='work'?'thinker':k))||NOKIND;
/** What sort of project it is, stored in projects.kind. Only papers and books are submitted anywhere. */
export const TYPES=[['research','Pesquisa'],['book','Livro ou capítulo'],['other','Outro']];
export const typeOf=p=>{const k=p.kind||'research';return TYPES.some(t=>t[0]===k)?k:'other'};
export const HUES=['#1f6bc4','#c2540a','#0b7d68','#b03a78','#6a4ce2','#8a6400','#c22f5a','#33691e','#4b5264','#00748f'];
/** The values a record can be given in a field. */
export const choices=(key,r)=>key==='projects.status'&&recurring(r)?FIELDS[key].filter(o=>RECSTATUS.includes(o[0])):FIELDS[key];
/** Unknown values (for example free-text priorities from the first planner) still show, in grey. */
export const option=(key,v)=>FIELDS[key].find(o=>o[0]===(v||''))||[v,v||'Nenhuma',v?'#6d7485':''];
export const hue=(c,i=0)=>/^#[0-9a-f]{6}$/i.test(c||'')?c:HUES[i%HUES.length];

/** Every area and sub-area. parent is '' for an area; a sub-area takes its kind, and its colour unless it has one, from the area. */
/** In the order of `o` (1, 2, 3...) where an area has one; the others follow in the order they were made. */
export function areas(){const all=rows('areas'),at=new Map(all.map((a,i)=>[a.id,i]));
  return all.map((a,i)=>{const j=at.get(a.parent_id),up=j!=null&&j!==i&&!at.has(all[j].parent_id)?all[j]:null;
    return{...a,parent:up?up.id:'',kind:kindInfo((up||a).kind)[0],color:up&&!a.color?hue(up.color,j):hue(a.color,i)}}).sort((a,b)=>(a.o||99)-(b.o||99))}
export const areaOf=p=>areas().find(a=>a.id===(p&&p.area_id));
export const topOf=a=>a&&a.parent?areas().find(x=>x.id===a.parent):a;
/** Each kind can have an area 'Outros', for whatever has no better place yet. Its fixed id keeps devices from making two. */
export const otherId=k=>'other-'+k;
const isOther=a=>['Outros','Other'].includes(a.title)&&a.id===otherId(a.kind);
export const areaName=a=>!a?'':isOther(a)?kindInfo(a.kind)[1]+' › Outros':a.parent?topOf(a).title+' › '+a.title:a.title;
export const within=id=>[id,...areas().filter(a=>a.parent===id).map(a=>a.id)];
/** Projects inside 'k-<kind>', an area (with its sub-areas) or a sub-area; everything when empty. */
export function inScope(v){if(!v)return()=>true;
  if(v.startsWith('k-')){const k=v.slice(2),ids=new Set(areas().filter(a=>a.kind===k).map(a=>a.id)),any=new Set(areas().map(a=>a.id));return p=>ids.has(p.area_id)||(!k&&!any.has(p.area_id))}
  const ids=within(v);return p=>ids.includes(p.area_id)}
/** A project's documents (each is one project on Overleaf): [{id: its code there, title, note, at: last change there}]. The first is the main one. Until 1 Jan 2027 there was only a code, in overleaf. */
export const docsOf=p=>Array.isArray(p.docs)?p.docs:p.overleaf?[{id:p.overleaf,title:'',note:''}]:[];
/** Last change of a document: the later of the project's note of it and the list in the table documents. */
export const docAt=x=>[x.at||'',(get('documents',x.id)||{}).at||''].sort()[1];
/** Secondary areas of a project: ids in also_ids that still exist and are not its main area. */
export function alsoOf(p){if(!Array.isArray(p.also_ids)||!p.also_ids.length)return[];const all=areas();return p.also_ids.map(id=>all.find(a=>a.id===id)).filter(a=>a&&a.id!==p.area_id)}
/** Where a project sits within a scope: its main area, else its first secondary area there, else nothing. */
export function seatIn(v){const main=inScope(v);return p=>main(p)?p.area_id||'':ui.mainOnly?null:(alsoOf(p).find(a=>main({area_id:a.id}))||{id:null}).id}
/** Like inScope, but counts secondary areas too, unless the user chose main areas only. Never use it to add up time. */
export function inView(v){const seat=seatIn(v);return p=>seat(p)!==null}
export const canSubmit=p=>(typeOf(p)!=='other'&&['','thinker'].includes((areaOf(p)||{kind:''}).kind))||rows('submissions').some(s=>s.project_id===p.id);
/** Type for a new project: like the others in its area. */
export function newType(area_id){const a=areas().find(x=>x.id===area_id);if(a&&!['','thinker'].includes(a.kind))return'other';
  const ps=a?rows('projects').filter(inScope(topOf(a).id)):[];return ps.length&&ps.every(p=>typeOf(p)==='other')?'other':'research'}
/* Plans, time entries and the timer belong to a project or, without one, directly to an area ("where"). */
export const whereArea=r=>r.project_id?areaOf(get('projects',r.project_id)):areas().find(a=>a.id===r.area_id);
export const whereTitle=r=>r.project_id?projTitle(r.project_id):areaName(whereArea(r));
export const whereColor=r=>(whereArea(r)||{color:'#6d7485'}).color;
export const whereKey=r=>r.project_id?'p:'+r.project_id:r.area_id?'a:'+r.area_id:'';
export const unWhere=v=>({project_id:v&&v[0]==='p'?v.slice(2):'',area_id:v&&v[0]==='a'?v.slice(2):''});
export const projColor=id=>{const a=areaOf(get('projects',id));return a?a.color:'#6d7485'};
export const projTitle=id=>{const p=get('projects',id);return p?p.title:''};
/** Nível de consciência: how a logged activity was lived, from 5 (most) to 1 (least), chosen when it stops. Stored in time.attention as a number. Colours go from blue through purple to red: never tell things apart by green against red. */
export const LEVELS=[[5,'5','#153685'],[4,'4','#5f70cf'],[3,'3','#7d3a9c'],[2,'2','#a62c6c'],[1,'1','#bf1f2b']];
/** What came to mind (table thoughts): [stored, shown, colour, icon]. To add one, add a line here and its stored word to THOUGHTS in tools/planner_data.py. */
export const THOUGHTS=[['meta','Metas','#1f6bc4','flag'],['afazer','Afazer','#b45a00','tasks'],['ideia','Ideia','#b03a78','pensei']];
export const thoughtOf=r=>THOUGHTS.find(k=>k[0]===r.kind)||[r.kind,r.kind,'#5f6b85','pensei'];
export const NOLEVEL='Sem classificação';
export const levelOf=e=>LEVELS.find(l=>l[0]===e.attention);
export const peopleOf=pid=>rows('project_people').filter(x=>x.project_id===pid).map(x=>({link:x.id,...get('people',x.person_id)})).filter(x=>x.name);
export const tasksOf=pid=>rows('tasks').filter(t=>t.project_id===pid);
export const len=e=>mins(e.start,e.end);
export const entries=(from,to)=>rows('time').filter(e=>{const d=e.start.slice(0,10);return d>=from&&d<=to});
export const minutes=es=>sum(es,len);
export const planFor=d=>rows('plan_items').filter(p=>p.date===d).sort((a,b)=>(a.start||'99').localeCompare(b.start||'99')||(a.o||0)-(b.o||0));
export const isOpen=t=>t.status!=='done';
export const LIVE=['Active','Under review','Resubmit'],FINISHED=['Published','Archived'];
/** Projects that can be completed and are under way. */
export const isLive=p=>!recurring(p)&&LIVE.includes(p.status);
/** Earliest of the project's own due date and its open tasks' due dates. */
export const nextDue=p=>[...(FINISHED.includes(p.status)?[]:[p.due]),...tasksOf(p.id).filter(isOpen).map(t=>t.due)].filter(Boolean).sort()[0]||'';
export const BUCKETS=[['late','Atrasadas','#c22f5a'],['today','Hoje','#127a57'],['week','Esta semana','#1f6bc4'],['later','Mais tarde','#7a55e8'],['none','Sem data','#5f6b85']];
export function bucket(t){const d=t.due,n=today();return!d?'none':d<n?'late':d===n?'today':d<=addDays(weekStart(n),6)?'week':'later'}
/** Date given to a task that is added inside a bucket. */
export const bucketDate=b=>({today:today(),week:addDays(weekStart(today()),6),later:addDays(weekStart(today()),11)})[b]||'';
export const overdue=()=>rows('tasks').filter(t=>isOpen(t)&&bucket(t)==='late');
