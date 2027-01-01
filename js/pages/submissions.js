// Where a paper or book was sent: the Submissions tab of a research project.
import{html,today,dayDiff,plural,byText}from'../util.js';
import{rows,get,put,remove}from'../store.js';
import{FIELDS,projTitle,canSubmit}from'../model.js';
import{ACT,SUBMIT,cell,opts,openDialog,closeDialog,toast,refresh,icon}from'../ui.js';
const outlet=s=>(get('outlets',s.outlet_id)||{}).title||'Sem destino ainda';
const waiting=s=>s.submitted&&['Submitted','Under review'].includes(s.status)?plural(Math.max(0,dayDiff(s.submitted,today())),'dia'):'';
export const subTable=(ss,pid)=>html`${ss.length?html`<div class="bwrap" style="--c:#7a55e8"><table class="board" style="min-width:620px"><colgroup><col><col style="width:170px"><col style="width:150px"><col style="width:140px"><col style="width:48px"></colgroup><thead><tr><th class="first">Destino</th><th>Situação</th><th>Enviada em</th><th>Esperando há</th><th></th></tr></thead><tbody>
  ${ss.map(s=>html`<tr class="r"><td class="first">${outlet(s)}</td><td class="fillcell">${cell('submissions',s,'status')}</td><td><input class="inline" type="date" data-chg="field" data-t="submissions" data-id="${s.id}" data-f="submitted" value="${s.submitted}" aria-label="Enviada em"></td><td>${waiting(s)||html`<span class="mut">–</span>`}</td><td class="fillcell"><button class="btn ghost ico" data-act="subEdit" data-id="${s.id}" aria-label="Editar submissão">${icon('more')}</button></td></tr>`)}</tbody></table></div>`:html`<div class="panel empty">Ainda não foi enviado a nenhum lugar.</div>`}
  <p style="margin-top:12px"><button class="btn" data-act="subNew" data-id="${pid}">${icon('plus')}Submissão</button></p>`;
const form=s=>html`<h2>${s.id?'Submissão':'Nova submissão'}</h2><form data-submit="subSave" data-id="${s.id||''}"><label class="field"><span>Projeto</span><select name="project_id" required>${opts(rows('projects').filter(p=>canSubmit(p)||p.id===s.project_id).sort(byText(p=>p.title)).map(p=>[p.id,p.title]),s.project_id,'Escolha uma pesquisa ou um livro')}</select></label>
  <label class="field"><span>Destino</span><input name="outlet" list="outs" value="${s.outlet_id?outlet(s):''}" autocomplete="off" placeholder="Revista, congresso ou editora"><datalist id="outs">${rows('outlets').sort(byText(o=>o.title)).map(o=>html`<option value="${o.title}"></option>`)}</datalist></label>
  <div class="frow"><label class="field"><span>Situação</span><select name="status">${opts(FIELDS['submissions.status'],s.status||'Planned')}</select></label><label class="field"><span>Enviada em</span><input type="date" name="submitted" value="${s.submitted}"></label></div>
  <label class="field"><span>Notas</span><textarea name="notes">${s.notes}</textarea></label><div class="dfoot"><button class="btn pri">Salvar submissão</button><button type="button" class="btn" data-act="closeDialog">Cancelar</button><span class="sp"></span>${s.id&&html`<button type="button" class="btn ghost bad" data-act="subDel" data-id="${s.id}">Apagar</button>`}</div></form>`;
ACT.subNew=el=>openDialog(form({project_id:el.dataset.id}));
ACT.subEdit=el=>openDialog(form(get('submissions',el.dataset.id)));
ACT.subDel=el=>{toast('Submissão apagada',remove(['submissions',el.dataset.id]));closeDialog();refresh()};
SUBMIT.subSave=(f,d)=>{const n=d.outlet.trim();delete d.outlet;const o=n&&(rows('outlets').find(x=>x.title.toLowerCase()===n.toLowerCase())||put('outlets',{id:'o'+crypto.randomUUID().slice(0,12),title:n}));
  put('submissions',{...(get('submissions',f.dataset.id)||{id:'s'+crypto.randomUUID().slice(0,12)}),...d,outlet_id:o?o.id:''});closeDialog();refresh()};
