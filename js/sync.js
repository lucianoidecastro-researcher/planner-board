// Keeps this device in step with (1) the encrypted copy in a private GitHub repository and (2) the data file on this Mac,
// when the page is opened through tools/server.py. In both, records are merged by id and the newest change wins.
import{snapshot,mergeIn,hasNewer,isSample,leaveSample,ownRecords,onSave}from'./store.js';
const PATH='board/planner.json',ROUNDS=600000,AAD=new TextEncoder().encode('planner-board v1');
export const status={github:'off',at:'',msg:'',mac:false,macErr:false};
let changed=()=>{},redraw=()=>{};
/** onStatus: the state shown at the top changed. onData: records arrived from elsewhere. */
export const listen=(onStatus,onData)=>{changed=onStatus;redraw=onData};

/* ---- the connection, kept in this browser only. The passphrase is never stored: only a key made from it that cannot be read out. ---- */
const idb=(mode,f)=>new Promise((ok,no)=>{const o=indexedDB.open('planner-board',1);o.onupgradeneeded=()=>o.result.createObjectStore('cfg');o.onerror=()=>no(o.error);
  o.onsuccess=()=>{const t=o.result.transaction('cfg',mode),r=f(t.objectStore('cfg'));t.oncomplete=()=>{o.result.close();ok(r.result)};t.onerror=()=>no(t.error)}});
let cfg=null;
export const connection=()=>cfg&&{owner:cfg.owner,repo:cfg.repo};

/* ---- encryption: gzip, then AES-256-GCM with a key derived from the passphrase ---- */
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const un64=s=>Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0));
const pipe=async(u,s)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());
async function makeKey(pass,salt,it){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass.normalize('NFC')),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:it},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(data,c){const iv=crypto.getRandomValues(new Uint8Array(12)),z=await pipe(new TextEncoder().encode(JSON.stringify(data)),new CompressionStream('gzip'));
  return JSON.stringify({v:1,it:c.it,salt:b64(c.salt),iv:b64(iv),data:b64(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:AAD},c.key,z)))})}
async function unseal(box,key){let z;try{z=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(box.iv),additionalData:AAD},key,un64(box.data))}catch{throw new Error('A frase secreta não confere com os dados no GitHub.')}
  return JSON.parse(new TextDecoder().decode(await pipe(new Uint8Array(z),new DecompressionStream('gzip'))))}

/* ---- GitHub ---- */
async function gh(c,path,opt={}){let r;
  try{r=await fetch('https://api.github.com/repos/'+encodeURIComponent(c.owner)+'/'+encodeURIComponent(c.repo)+path,{cache:'no-store',...opt,headers:{Authorization:'Bearer '+c.token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...opt.headers}})}
  catch{const e=new Error('Sem internet. Suas mudanças ficam guardadas aqui e serão enviadas depois.');e.offline=true;throw e}
  if(r.status===401)throw new Error('O GitHub não aceitou o token. Ele pode ter vencido.');
  if(r.status===403||r.status===429)throw new Error('O GitHub recusou. Veja se o token permite "Contents: Read and write".');
  return r}
/** The encrypted file on GitHub: {sha, box}, or null when there is none yet. */
async function fetchBox(c,tag){const r=await gh(c,'/contents/'+PATH,tag?{headers:{'If-None-Match':tag}}:{});if(r.status===304)return{sha:seen};if(r.status===404)return null;if(!r.ok)throw new Error('O GitHub respondeu com o erro '+r.status+'.');
  const j=await r.json();let text;if(j.content)text=new TextDecoder().decode(un64(j.content));
  else{const b=await gh(c,'/git/blobs/'+j.sha,{headers:{Accept:'application/vnd.github.raw+json'}});if(!b.ok)throw new Error('O GitHub respondeu com o erro '+b.status+'.');text=await b.text()}  // over 1 MB
  const box=JSON.parse(text);if(box.v!==1||!(box.it>=100000))throw new Error('O arquivo no GitHub está em um formato que esta versão não conhece.');return{sha:j.sha,box,tag:r.headers.get('ETag')}}
/** Checks everything before saving the connection. create: no data on GitHub yet, so the passphrase is being chosen now. */
export async function connect({owner,repo,token,pass,pass2}){
  const c={owner:owner.trim(),repo:repo.trim(),token:token.trim()},r=await gh(c,'');
  if(r.status===404)throw new Error('Repositório não encontrado. Confira os dois nomes e se o token tem acesso a ele.');
  if(!r.ok)throw new Error('O GitHub respondeu com o erro '+r.status+'.');
  if(!(await r.json()).private)throw new Error('Esse repositório é público. Use um privado para seus dados.');
  const got=await fetchBox(c);
  if(!got){if(pass.length<12)throw new Error('Escolha uma frase secreta com pelo menos 12 caracteres.');if(pass!==pass2)throw new Error('Primeira conexão: digite a mesma frase secreta nos dois campos.')}
  c.salt=got?un64(got.box.salt):crypto.getRandomValues(new Uint8Array(16));c.it=got?got.box.it:ROUNDS;c.key=await makeKey(pass,c.salt,c.it);
  if(got)await unseal(got.box,c.key);
  leaveSample();
  await idb('readwrite',s=>s.put(c,'c'));cfg=c;seen='';last={};await syncNow();
}
export async function disconnect(){await idb('readwrite',s=>s.delete('c'));cfg=null;Object.assign(status,{github:'off',msg:''});changed()}

let busy=false,again=false,seen='',etag='',timerId=0;
export async function syncNow(){
  if(!cfg||isSample())return;if(busy){again=true;return}
  busy=true;again=false;const c=cfg;status.github='busy';changed();
  try{for(let n=0;;n++){
      const got=await fetchBox(c,seen&&etag);let theirs={};if(got&&got.tag)etag=got.tag;
      if(got&&got.sha!==seen){theirs=await unseal(got.box,c.key);if(mergeIn(theirs)){redraw();if(local&&!macOld)macSoon()}last=theirs}   // what came from GitHub also goes into the file on this Mac
      else if(got)theirs=last;
      if(got&&!hasNewer(theirs)){seen=got.sha;break}
      const mine=structuredClone(snapshot()),r=await gh(c,'/contents/'+PATH,{method:'PUT',body:JSON.stringify({message:'planner sync',content:b64(new TextEncoder().encode(await seal(mine,c))),...(got&&{sha:got.sha})})});
      if(r.ok){etag='';seen=(await r.json()).content.sha;last=mine;break}
      if(![409,422].includes(r.status)||n>=4)throw new Error('O GitHub respondeu com o erro '+r.status+'.');   // another device was first: read again and merge
      await new Promise(f=>setTimeout(f,400*(n+1)))}
    Object.assign(status,{github:'ok',at:new Date().toTimeString().slice(0,5),msg:''})}
  catch(e){seen='';Object.assign(status,{github:e.offline?'offline':'error',msg:e.message})}
  busy=false;changed();if(again||(status.github==='ok'&&hasNewer(last)))later();
}
let last={};
const later=()=>{clearTimeout(timerId);timerId=setTimeout(syncNow,4000)};

/* ---- the data file on this Mac ---- */
const local=['localhost','127.0.0.1'].includes(location.hostname);let macVersion='',macBusy=false,macAgain=false,macTimer=0,macOld=false;
const mac=async(what,body)=>{const r=await fetch('/api/'+what,{method:'POST',headers:{'X-Planner':'1'},body});if(!r.ok){const e=new Error(r.status);e.code=r.status;throw e}return r.json()};
async function macSync(){
  if(macBusy){macAgain=true;return}macBusy=true;macAgain=false;
  if(isSample()&&ownRecords()>=20){leaveSample();redraw()}   // real data was imported on top of the sample
  try{const out=await mac('sync',isSample()?'{}':JSON.stringify(snapshot()));
    if(isSample()){if(Object.values(out.data).some(t=>t.length)){leaveSample();mergeIn(out.data);redraw();macAgain=true}}
    else if(mergeIn(out.data)){redraw();later()}
    macVersion=out.version;const was=status.mac&&!status.macErr;Object.assign(status,{mac:true,macErr:false});if(!was)changed()}
  catch(e){if(!status.mac&&[403,404,501].includes(e.code))macOld=true;else if(!status.macErr){status.macErr=true;changed()}}   // macOld: a plain web server without the data file
  macBusy=false;if(macAgain)macSoon();
}
const macSoon=()=>{clearTimeout(macTimer);macTimer=setTimeout(macSync,600)};
async function macWatch(){if(macOld)return;try{const v=(await mac('version')).version;if(v!==macVersion||status.macErr)await macSync()}catch{if(status.mac&&!status.macErr){status.macErr=true;changed()}}}

export async function start(){
  onSave(()=>{if(cfg)later();if(local&&!macOld)macSoon()});
  if(local){await macSync();setInterval(macWatch,4000)}
  try{cfg=await idb('readonly',s=>s.get('c'))||null}catch{}
  if(cfg)syncNow();
  setInterval(()=>{if(!document.hidden)syncNow()},60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden||(cfg&&hasNewer(last)))syncNow()});
  addEventListener('online',syncNow);
}
