// Settings: lists you can edit, appearance, and backups.
import{html,today}from'../util.js';
import{exportAll,importAll,startEmpty,loadSample,isSample,ui,setUi}from'../store.js';
import{ACT,CHG,SUBMIT,seg,toast,refresh,openDialog,closeDialog}from'../ui.js';
import{LISTPAGES}from'./lists.js';
import{status,connection,connect,disconnect,syncNow}from'../sync.js';
const owner=()=>location.hostname.endsWith('.github.io')?location.hostname.split('.')[0]:'';
function github(){const c=connection();
  if(c)return html`<p>Connected to <b>${c.owner}/${c.repo}</b>. The data there is encrypted.</p><p class="${status.github==='error'?'late':'mut'}" style="margin:6px 0 12px">${status.msg||(status.at?'Last synced at '+status.at+'.':'Not synced yet.')}</p><div class="addline"><button class="btn" data-act="syncGo">Sync now</button><button class="btn" data-act="syncOff">Disconnect this device</button></div>`;
  const f=(n,l,v,type='text')=>html`<label class="field"><span>${l}</span><input name="${n}" type="${type}" value="${v}" ${n!=='pass2'&&html`required`} autocomplete="off" autocapitalize="off" spellcheck="false"></label>`;
  return html`<p class="mut" style="margin-bottom:12px">Not connected. Your data is encrypted on this device before it is sent. If the passphrase is lost, the copy on GitHub cannot be read by anyone.</p><form data-submit="syncOn"><div class="frow">${f('owner','GitHub user name',owner())}${f('repo','Private data repository','planner-data')}</div>${f('token','Token','','password')}<div class="frow">${f('pass','Passphrase','','password')}${f('pass2','Passphrase again (first device only)','','password')}</div><p id="syncmsg" class="late" role="alert"></p><div class="addline"><button class="btn pri">Connect and sync</button></div></form>`}
export function settings(){
  const linked=!isSample()&&(connection()||status.mac);
  return html`<div class="head"><h1>Settings</h1></div><div style="max-width:760px"><section class="panel"><h2>Areas and lists</h2><div class="addline"><a class="btn" href="#areas">Areas</a>${LISTPAGES.map(([k,l])=>html`<a class="btn" href="#lists/${k}">${l}</a>`)}</div></section>
   <section class="panel"><h2>Appearance</h2>${seg('theme',[['','Light'],['dark','Dark'],['auto','Same as device']],ui.theme,'Appearance')}</section>
   <section class="panel"><h2>GitHub sync</h2>${github()}</section>
   ${(status.mac||status.macErr)&&html`<section class="panel"><h2>File on this Mac</h2><p class="${status.macErr?'late':''}">${status.macErr?'Not reachable. Open "Start Planner" again; your changes are kept in this browser until then.':'In step. Claude can read and change this file when you ask. It is not encrypted and stays outside GitHub.'}</p></section>`}
   <section class="panel"><h2>Backup</h2>
    <div class="addline"><button class="btn" data-act="backup">Export backup</button><label class="btn">Import backup<input type="file" accept=".json,application/json" data-chg="restore" hidden></label></div>
    ${linked?html`<p class="mut" style="margin-top:12px">Erasing is off while this device is connected, because the data would come back from the other copy.</p>`:html`<div class="addline"><button class="btn bad" data-act="askWipe" data-v="empty">${isSample()?'Remove sample data and start empty':'Erase everything'}</button>${!isSample()&&html`<button class="btn bad" data-act="askWipe" data-v="sample">Replace with sample data</button>`}</div>`}</section></div>`}
ACT.theme=el=>{setUi({theme:el.dataset.v});if(ui.theme)document.documentElement.dataset.theme=ui.theme;else delete document.documentElement.dataset.theme;refresh()};
ACT.backup=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([exportAll()],{type:'application/json'}));a.download='life-'+today()+'.backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
CHG.restore=async el=>{const f=el.files[0];if(!f)return;try{const n=importAll(await f.text());toast(n+' records added')}catch(e){toast('Could not import: '+e.message)}refresh()};
ACT.askWipe=el=>{const s=el.dataset.v==='sample';openDialog(html`<h2>${s?'Replace everything with sample data?':'Erase everything in this browser?'}</h2><p style="margin-bottom:16px">All projects, tasks and time entries stored here will be removed. This cannot be undone unless you exported a backup.</p><div class="dfoot"><button class="btn pri" data-act="wipe" data-v="${el.dataset.v}">${s?'Replace':'Erase and start empty'}</button><button class="btn" data-act="closeDialog">Cancel</button></div>`)};
ACT.wipe=el=>{el.dataset.v==='sample'?loadSample():startEmpty();closeDialog();refresh()};

SUBMIT.syncOn=async(f,d)=>{const b=f.querySelector('.btn'),m=document.getElementById('syncmsg');b.disabled=true;b.textContent='Connecting…';m.textContent='';
  try{await connect(d);f.reset();toast('Connected');refresh()}catch(e){m.textContent=e.message;b.disabled=false;b.textContent='Connect and sync'}};
ACT.syncGo=()=>syncNow();
ACT.syncOff=async()=>{await disconnect();toast('Disconnected. The data stays on this device and on GitHub.');refresh()};
