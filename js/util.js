// Small helpers with no knowledge of the planner: escaping, dates, numbers.
class Raw{constructor(s){this.s=s}toString(){return this.s}}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const flat=v=>v==null||v===false||v===true?'':v instanceof Raw?v.s:Array.isArray(v)?v.map(flat).join(''):esc(v);
/** Template tag: every ${value} is escaped, unless it was itself made with html``. */
export const html=(st,...v)=>new Raw(st.reduce((o,s,i)=>o+s+(i<v.length?flat(v[i]):''),''));
export const raw=s=>new Raw(s);
export const $=(s,e)=>(e||document).querySelector(s);
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pad=n=>String(n).padStart(2,'0');

// Dates are local 'YYYY-MM-DD'; times are local 'YYYY-MM-DDTHH:MM' (same as the first planner).
export const dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
export const tstr=d=>pad(d.getHours())+':'+pad(d.getMinutes());
/** Reads a typed time in 24h form: 9, 930, 0930, 9:30, 9.30 or 21h15. Returns 'HH:MM', '' when empty, null when not a time. */
export function time24(v){v=String(v).trim();if(!v)return'';const m=/^(\d{1,2})(?:\s*[:.h]\s*(\d{2})?|(\d{2}))?$/i.exec(v);if(!m)return null;
  const h=+m[1],n=+(m[2]||m[3]||0);return h<24&&n<60?pad(h)+':'+pad(n):null}
export const today=()=>dstr(new Date());
const D=s=>new Date(s+'T00:00');
export const addDays=(s,n)=>{const x=D(s);x.setDate(x.getDate()+n);return dstr(x)};
export const addMonths=(s,n)=>{const x=D(s.slice(0,8)+'01');x.setMonth(x.getMonth()+n);return dstr(x)};
export const weekStart=s=>{const x=D(s);x.setDate(x.getDate()-(x.getDay()+6)%7);return dstr(x)};
export const dayDiff=(a,b)=>Math.round((D(b)-D(a))/864e5);
export const mins=(a,b)=>Math.max(0,Math.round((Date.parse(b)-Date.parse(a))/6e4));
const loc=(s,o)=>D(s).toLocaleDateString('pt-BR',o),cap=s=>s[0].toUpperCase()+s.slice(1),brief=s=>s.replace(/ de /g,' ').replace(/\./g,'');
export const niceDay=s=>cap(loc(s,{weekday:'long',month:'long',day:'numeric'}));
export const shortDay=s=>brief(loc(s,{month:'short',day:'numeric',...(s.slice(0,4)!==today().slice(0,4)&&{year:'numeric'})}));
export const wday=s=>cap(brief(loc(s,{weekday:'short'})));
export const monthName=s=>cap(brief(loc(s,{month:'short',year:'numeric'})));
export const hm=m=>m<60?Math.round(m)+'m':Math.floor(m/60)+'h'+(Math.round(m%60)?' '+pad(Math.round(m%60))+'m':'');
/** 1 projeto, 2 projetos. many: the plural, when it is not the word with an s. */
export const plural=(n,w,many=w+'s')=>n+' '+(n===1?w:many);
export const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
export const byText=f=>(a,b)=>String(f(a)).localeCompare(String(f(b)));
export const httpsUrl=u=>/^https:\/\//i.test(u||'')?u:'';
