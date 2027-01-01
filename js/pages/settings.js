// Settings: lists you can edit, appearance, and backups.
import{html,today,plural}from'../util.js';
import{exportAll,importAll,startEmpty,loadSample,isSample,ui,setUi}from'../store.js';
import{ACT,CHG,SUBMIT,seg,toast,refresh,openDialog,closeDialog}from'../ui.js';
import{LISTPAGES}from'./lists.js';
import{status,connection,connect,disconnect,syncNow}from'../sync.js';
const owner=()=>location.hostname.endsWith('.github.io')?location.hostname.split('.')[0]:'';
function github(){const c=connection();
  if(c)return html`<p>Conectado a <b>${c.owner}/${c.repo}</b>. Os dados lá estão criptografados.</p><p class="${status.github==='error'?'late':'mut'}" style="margin:6px 0 12px">${status.msg||(status.at?'Última sincronização às '+status.at+'.':'Ainda não sincronizado.')}</p><div class="addline"><button class="btn" data-act="syncGo">Sincronizar agora</button><button class="btn" data-act="syncOff">Desconectar este aparelho</button></div>`;
  const f=(n,l,v,type='text')=>html`<label class="field"><span>${l}</span><input name="${n}" type="${type}" value="${v}" ${n!=='pass2'&&html`required`} autocomplete="off" autocapitalize="off" spellcheck="false"></label>`;
  return html`<p class="mut" style="margin-bottom:12px">Não conectado. Seus dados são criptografados neste aparelho antes do envio. Se a frase secreta se perder, ninguém poderá ler a cópia no GitHub.</p><form data-submit="syncOn"><div class="frow">${f('owner','Nome de usuário no GitHub',owner())}${f('repo','Repositório privado dos dados','planner-data')}</div>${f('token','Token','','password')}<div class="frow">${f('pass','Frase secreta','','password')}${f('pass2','Frase secreta de novo (só no primeiro aparelho)','','password')}</div><p id="syncmsg" class="late" role="alert"></p><div class="addline"><button class="btn pri">Conectar e sincronizar</button></div></form>`}
export function settings(){
  const linked=!isSample()&&(connection()||status.mac);
  return html`<div class="head"><h1>Ajustes</h1></div><div style="max-width:760px"><section class="panel"><h2>Áreas e listas</h2><div class="addline"><a class="btn" href="#areas">Áreas</a>${LISTPAGES.map(([k,l])=>html`<a class="btn" href="#lists/${k}">${l}</a>`)}</div></section>
   <section class="panel"><h2>Aparência</h2>${seg('theme',[['','Claro'],['dark','Escuro'],['auto','Igual ao aparelho']],ui.theme,'Aparência')}</section>
   <section class="panel"><h2>Sincronização com o GitHub</h2>${github()}</section>
   ${(status.mac||status.macErr)&&html`<section class="panel"><h2>Arquivo neste Mac</h2><p class="${status.macErr?'late':''}">${status.macErr?'Fora de alcance. Feche o Life e abra de novo; até lá, suas mudanças ficam guardadas aqui.':'Em dia. O Claude pode ler e mudar este arquivo quando você pede. Ele não é criptografado e fica fora do GitHub.'}</p></section>`}
   <section class="panel"><h2>Cópia de segurança</h2>
    <div class="addline"><button class="btn" data-act="backup">Exportar cópia</button><label class="btn">Importar cópia<input type="file" accept=".json,application/json" data-chg="restore" hidden></label></div>
    ${linked?html`<p class="mut" style="margin-top:12px">Não é possível apagar tudo com este aparelho conectado, porque os dados voltariam da outra cópia.</p>`:html`<div class="addline"><button class="btn bad" data-act="askWipe" data-v="empty">${isSample()?'Tirar os dados de exemplo e começar do zero':'Apagar tudo'}</button>${!isSample()&&html`<button class="btn bad" data-act="askWipe" data-v="sample">Trocar por dados de exemplo</button>`}</div>`}</section></div>`}
ACT.theme=el=>{setUi({theme:el.dataset.v});if(ui.theme)document.documentElement.dataset.theme=ui.theme;else delete document.documentElement.dataset.theme;refresh()};
ACT.backup=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([exportAll()],{type:'application/json'}));a.download='life-'+today()+'.backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
CHG.restore=async el=>{const f=el.files[0];if(!f)return;try{const n=importAll(await f.text());toast(plural(n,'registro')+(n===1?' acrescentado':' acrescentados'))}catch(e){toast('Não foi possível importar: '+e.message)}refresh()};
ACT.askWipe=el=>{const s=el.dataset.v==='sample';openDialog(html`<h2>${s?'Trocar tudo por dados de exemplo?':'Apagar tudo neste aparelho?'}</h2><p style="margin-bottom:16px">Todos os projetos, tarefas e registros guardados aqui serão apagados. Só dá para desfazer se você tiver exportado uma cópia.</p><div class="dfoot"><button class="btn pri" data-act="wipe" data-v="${el.dataset.v}">${s?'Trocar':'Apagar e começar do zero'}</button><button class="btn" data-act="closeDialog">Cancelar</button></div>`)};
ACT.wipe=el=>{el.dataset.v==='sample'?loadSample():startEmpty();closeDialog();refresh()};

SUBMIT.syncOn=async(f,d)=>{const b=f.querySelector('.btn'),m=document.getElementById('syncmsg');b.disabled=true;b.textContent='Conectando…';m.textContent='';
  try{await connect(d);f.reset();toast('Conectado');refresh()}catch(e){m.textContent=e.message;b.disabled=false;b.textContent='Conectar e sincronizar'}};
ACT.syncGo=()=>syncNow();
ACT.syncOff=async()=>{await disconnect();toast('Desconectado. Os dados continuam neste aparelho e no GitHub.');refresh()};
