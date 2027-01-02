// Made-up data shown on first run, dated around today. Nothing here is real.
import{today,addDays,weekStart}from'./util.js';
export function sample(){
  const T=today(),d=n=>addDays(T,n),mk=(p,list,f)=>list.map((r,i)=>({id:p+(i+1),u:0,...f(r,i)}));
  const areas=mk('sa',[['Labour economics','#1f6bc4','thinker'],['Methods','#0b7d68','thinker'],['Books','#b03a78','thinker'],['Teaching & service','#8a6400','public'],['Sleep & rest','#4b5264','physical'],['Food','#33691e','physical'],['Exercise','#c2540a','physical'],['Family','#c22f5a','social'],['Friends','#6a4ce2','social'],['Meditation','#00748f','spiritual'],
    ['Commuting','','',1],['Wages & hours','','',1],['Inference','','',2],['Software','','',2]],r=>({title:r[0],color:r[1],kind:r[2],parent_id:r[3]?'sa'+r[3]:''}));
  const activity_types=[['Writing','#1f6bc4'],['Reading','#c2540a'],['Estimation / coding','#0b7d68'],['Theory / proofs','#6a4ce2'],['Co-author communication','#b03a78'],['Meetings','#00748f'],['Submission & revision','#c22f5a'],['Teaching & lectures','#8a6400'],['Admin & email','#4b5264'],['Planning & organization','#33691e'],['Personal projects','#7a55e8'],['Other','#6d7485']].map((a,i)=>({id:'t'+String(i+1).padStart(2,'0'),title:a[0],color:a[1],u:0}));
  const people=mk('sp',['Ana Prado','Ben Okafor','Chiara Neri','Dev Malhotra','Elsa Lind'],n=>({name:n}));
  const outlets=mk('so',['Journal of Sample Economics','Review of Invented Methods','Example Letters','Placeholder University Press'],n=>({title:n}));
  const hosts=mk('sh',[['Example University','University','Sampleton'],['Invented Methods Conference','Conference','Placeholder City']],r=>({title:r[0],type:r[1],place:r[2],date:'',notes:''}));
  const P=[['Commuting costs and job search',1,'Active','High',-70,40,'research'],['Night shifts and family time',1,'Under review','Medium',-200,-20,'research'],['Regional wage gaps revisited',1,'Resubmit','High',-240,18,'research'],['Remote work and small towns',1,'Idea','','','','research'],
    ['Robust intervals for small samples',2,'Active','High',-45,75,'research'],['A faster bootstrap for panels',2,'Active','Medium',-120,55,'research'],['Notes on missing data',2,'Published','Low',-330,-60,'research'],['Simulation toolkit',2,'Backlog','Low',30,140,'research'],
    ['Handbook chapter on inequality',3,'Active','Medium',-30,95,'book'],['Statistics for curious readers',3,'On hold','Low',-160,210,'book'],['Spring course redesign',4,'Active','Medium',-14,24,'admin'],['Seminar series',4,'Backlog','',10,120,'admin'],['Weekly reading group',4,'Active','','','','other'],['Choir rehearsal',9,'On hold','','','','other']];
  const projects=mk('sj',P,(r,i)=>({title:r[0],area_id:'sa'+([11,12,12,11,13,13,0,14][i]||r[1]),status:r[2],priority:r[3],start:r[4]===''?'':d(r[4]),due:r[5]===''?'':d(r[5]),kind:r[6],nature:i>11?'Recurring':'',folder:'',overleaf:'',github:'',notes:'',queue:[1,0,2,3][i]||0,turn:['Me','Journal','Me','','Coauthors'][i]||'',ask:i===4?d(5):'',value:['High','High','Medium','Technical'][i]||'',stage:['Middle','Near','Far','Near','Middle'][i]||''}));
  projects[4].also_ids=['sa12'];
  projects[0].notes='Main question: how much do longer commutes reduce the number of applications?\n\nNext: settle the sample period before the robustness section.';
  const project_people=mk('sx',[[1,1],[1,2],[2,1],[3,3],[3,1],[5,4],[6,4],[6,5],[7,5],[9,3],[9,2],[9,4]],r=>({project_id:'sj'+r[0],person_id:'sp'+r[1]}));
  const K=[[1,'Clean the commuting sample','done','High',-9,180],[1,'Run main specification','doing','High',0,120],[1,'Draft the data section','open','Medium',2,150],[1,'Robustness: drop large cities','open','Medium',9,120],[1,'Ask Ben about travel-time data','waiting','Low',-2,20],
    [3,'Answer referee 2, point 4','doing','High',-1,90],[3,'Update tables with new years','open','High',5,120],[3,'Write response letter','open','High',14,180],[3,'Re-check deflators','done','',-6,60],
    [5,'Prove coverage lemma','doing','High',3,240],[5,'Simulation design','open','Medium',12,120],[5,'Literature table','done','Low',-15,90],[6,'Profile the inner loop','open','Medium',7,60],[6,'Benchmark on long panels','open','Low',20,120],
    [9,'Outline sections 1 to 3','done','Medium',-4,90],[9,'Draft measurement section','open','Medium',17,240],[11,'Choose four problem sets','open','Medium',0,45],[11,'Update syllabus','doing','High',1,60],[12,'Invite first two speakers','open','','',30],['','Renew library card','open','Low','',15]];
  const tasks=mk('sk',K,r=>({project_id:r[0]?'sj'+r[0]:'',title:r[1],status:r[2],priority:r[3],due:r[4]===''?'':d(r[4]),estimate:r[5],notes:''}));
  const submissions=mk('ss',[[2,1,'Under review',-74],[3,2,'Revise & resubmit',-150],[7,3,'Accepted',-210],[7,1,'Rejected',-300],[9,4,'Planned',''],[6,2,'Planned','']],r=>({project_id:'sj'+r[0],outlet_id:'so'+r[1],status:r[2],submitted:r[3]===''?'':d(r[3]),notes:''}));
  const pl=(n,k,m,done)=>{const t=tasks[k-1];return{date:d(n),title:t.title,project_id:t.project_id,task_id:t.id,planned:m,done:!!done}};
  const at0=(p,start,end)=>({...p,start,end}),W=[at0(pl(0,2,120),'09:00','11:00'),at0(pl(0,6,60),'11:15','12:15'),pl(0,17,45),at0({date:T,title:'Reply to seminar emails',project_id:'sj12',task_id:'',planned:30,done:true},'08:30','09:00'),at0({date:T,title:'Dinner with family',project_id:'',area_id:'sa8',task_id:'',planned:90,done:false},'19:00','20:30'),pl(-1,9,60,1),pl(-1,3,60),pl(1,18,60),pl(1,3,90),pl(2,10,120),pl(3,7,120)];
  const plan_items=W.map((p,i)=>({id:'sl'+(i+1),u:0,o:i,...p}));
  // Three weeks of plausible working days: [project, activity, description, start hour, minutes]
  const D=[[[1,3,'Main specification, first run',9,105],[3,7,'Referee 2 comments',11.25,60],[12,9,'Seminar emails',13.5,30]],
    [[5,4,'Coverage lemma, first attempt',9,120],[3,3,'Checked deflators',11.5,70],[11,8,'Syllabus',14,75],['',9,'Email',15.5,35]],
    [[1,1,'Data section outline',8.5,95],[6,3,'Profiling notes',10.5,80],[9,6,'Call about chapter',14,50]],
    [[3,1,'Response letter notes',9.25,110],[5,2,'Reading on small samples',13,90]],
    [[1,3,'Sample cleaning',9,150],[9,1,'Chapter outline',13.5,90],['',10,'Weekly planning',16,30]]];
  const time=[];const two=n=>String(n).padStart(2,'0'),at=m=>two(Math.floor(m/60))+':'+two(m%60);
  for(let n=0,k=0;n<24;n++){const day=d(-n);if(n&&[0,6].includes(new Date(day+'T00:00').getDay()))continue;
    D[k++%5].forEach((e,i)=>{const s=Math.round(e[3]*60),t=e[4]+(n*7+i*5)%25;time.push({id:'sm'+n+'_'+i,u:0,start:day+'T'+at(s),end:day+'T'+at(s+t),project_id:e[0]?'sj'+e[0]:'',task_id:'',activity_id:'t'+two(e[1]),attention:[4,3,5,2,'',1][(n+i)%6],description:e[2]})})}
  const thoughts=[['ideia','10:20','Use the seminar data for a teaching example'],['afazer','11:05','Book the room for Thursday'],['meta','15:40','']].map(([kind,t,text],i)=>({id:'sh'+(i+1),u:0,at:d(-1)+'T'+t,kind,text}));
  const documents=[['Commuting_paper',-12,['Work']],['Commuting-slides',-90,['Work','Talks']],['Old notes on deflators',-400,[]],['Beamer template',-700,[]],['Ideas_for_teaching',-30,['Talks']]].map(([title,n,tags],i)=>({id:String(i+1).repeat(24),u:0,title,at:d(n),tags,...[{guess:{project_id:'sj1',note:'',sure:1}},{guess:{project_id:'sj1',note:'Apresentação',sure:0}},{},{guess:{project_id:'sj90',title:'Teaching ideas',area_id:'sa4',note:'',sure:0}},{guess:{project_id:'sj90',title:'Teaching ideas',area_id:'sa4',note:'',sure:0}}][i]}));
  const weeks=[{id:weekStart(d(-14)),u:0,type:'travel'}];
  return{areas,activity_types,projects,people,project_people,outlets,hosts,submissions,tasks,plan_items,time,thoughts,documents,weeks};
}
