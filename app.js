'use strict';
const CFG = window.FS_CONFIG || {};
const TOKEN_KEY = 'fs_token';
/* رموز رسالة واتساب (لا تظهر داخل واجهة التطبيق) */
const WA = { head:'\u{1F534}', client:'\u{1F4CC}', person:'\u{1F464}', reel:'\u{1F3AC}', post:'\u{1F5BC}\uFE0F', story:'\u{1F4F1}', task:'\u{1F4DD}', todo:'\u23F3', done:'\u2705', money:'\u{1F4B0}', date:'\u{1F4C5}', link:'\u{1F517}' };

/* ---------- كتالوج ونظام التسعير (من Focus Studio Pricing System) ---------- */
const sv = (code,name,unit,cost,price=null) => ({code,name,unit,cost,price});
const DEFAULTS = {
  margin:.45, reserve:.08,
  services:[sv('S01','تصميم بوست ثابت','تصميم',2),sv('S02','تصميم Carousel','حتى 5 شرائح',5),sv('S03','تصميم Story','تصميم',1.5),
    sv('S04','مونتاج Reel من مواد العميل','فيديو',6),sv('S05','تصوير Reel منفرد','فيديو',15),sv('S06','جلسة تصوير منتجات','جلسة',30),
    sv('S07','جلسة تصوير ميدانية','جلسة',40),sv('S08','كتابة محتوى لمنشور','منشور',2),sv('S09','إعداد خطة محتوى شهرية','خطة',10),
    sv('S10','إدارة حساب اجتماعي','حساب/شهر',18),sv('S11','إعداد حملة إعلانية','حملة',15),sv('S12','إدارة إعلانات ممولة','شهر',25),
    sv('S13','تصميم هوية بصرية','مشروع',60),sv('S14','تصميم شعار','مشروع',28),sv('S15','تصميم موقع تعريفي','مشروع',140),
    sv('S16','إنشاء متجر إلكتروني','مشروع',230),sv('S17','تصوير فعالية','فعالية',65),sv('S18','تصوير درون','ساعة',35)],
  packages:[
    {id:'STARTER',ar:'انطلاق',approved:null,items:[['S01',8],['S04',4],['S08',8],['S10',1],['S09',1]]},
    {id:'GROWTH',ar:'نمو',approved:null,items:[['S01',10],['S04',8],['S08',10],['S10',2],['S09',1],['S07',1]]},
    {id:'PREMIUM',ar:'احتراف',approved:null,items:[['S01',12],['S04',12],['S08',12],['S10',3],['S09',1],['S07',1],['S12',1]]}]
};
const KINDS = {
  reel:{t:'الريلز',one:'ريلز',count:'reels',stages:['فكرة','قيد التصوير','مونتاج','جاهز للنشر'],fields:[['idea','فكرة الريلز'],['hook','الهوك'],['body','المحتوى الأساسي'],['cta','الدعوة للإجراء (CTA)'],['cover','غلاف الريلز'],['caption','الكابشن'],['refNotes','ملاحظات الريفرانس']]},
  post:{t:'البوست',one:'بوست',count:'posts',types:['تصميم فردي','كاروسيل','إنفوجرافيك'],stages:['فكرة','قيد التصميم','جاهز للنشر'],fields:[['details','تفاصيل البوست والنص داخل التصميم'],['caption','الكابشن'],['refNotes','ملاحظات الريفرانس']]},
  story:{t:'الستوري التفاعلية',one:'ستوري',count:'stories',types:['تصويت Poll','سؤال Q&A','اختبار Quiz','سلايدر'],stages:['فكرة','قيد التصميم','جاهز للنشر'],fields:[['idea','فكرة الستوري والنص'],['refNotes','ملاحظات الريفرانس']]}
};
const BRIEF = [['summary','نبذة عن العلامة والمنتج/الخدمة'],['audience','الجمهور المستهدف'],['tone','نبرة الصوت والأسلوب'],['colors','الألوان والخطوط المعتمدة'],['competitors','المنافسون ونقاط التمايز'],['donts','الممنوعات والمحاذير'],['websiteNotes','ملاحظات الموقع والروابط']];
const STATUS = {todo:'مطلوبة',doing:'قيد التنفيذ',done:'منجزة'};

/* ---------- أدوات ---------- */
const $ = (s,r=document) => r.querySelector(s), $$ = (s,r=document) => [...r.querySelectorAll(s)];
const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = v => { const n = parseFloat(String(v??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٫]/,'.')); return isFinite(n)?n:0; };
const cents = v => Math.round(num(v)*100);
const money = v => `<span class="num">${moneyT(v)}</span>`;
const moneyT = v => (v<-0.004?'-':'') + '$' + Math.abs(num(v)).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const pad = n => String(n).padStart(2,'0');
const today = () => { const d=new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
const nextMonth = () => { const d=new Date(); if(d.getDate()>=20) d.setMonth(d.getMonth()+1,1); return `${d.getFullYear()}-${pad(d.getMonth()+1)}`; };
const fmtDate = s => s ? new Date(s.slice(0,10)+'T12:00:00').toLocaleDateString('ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long'}) : '';
const fmtMonth = m => m ? new Date(m+'-15T12:00:00').toLocaleDateString('ar-EG-u-nu-latn',{month:'long',year:'numeric'}) : '';
const safeUrl = u => { u=(u||'').trim(); return !u?'':/^https?:\/\//i.test(u)?u:'https://'+u; };

const P = {
  home:'<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
  clients:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/>',
  team:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.500-6s6.500 2.400 6.500 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2.200.7 3.500 2.700 3.500 5.500"/>',
  tasks:'<path d="M9 6h12M9 12h12M9 18h12M3 6l1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"/>',
  gear:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',
  wallet:'<path d="M3 7a2 2 0 0 1 2-2h13v4M3 7v11a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2zM17 14.500h.01"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.600-6.500 8-6.500s8 2.500 8 6.500"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  print:'<path d="M7 9V3h10v6M7 18H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-3M7 14h10v7H7z"/>',
  chat:'<path d="M3 21l1.700-4.700A8.500 8.500 0 1 1 8 19.500zM8.500 9.500c.3 2.800 3 5.500 6 6l1.200-1.500-2.200-1-1 1c-1.200-.5-2.200-1.500-2.700-2.700l1-1-1-2.200z"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  back:'<path d="M9 5l7 7-7 7"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  check:'<path d="M4 12.500l5 5L20 6.500"/>',
  link:'<path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.800"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
  out:'<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 8l-4 4 4 4M6 12h10"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const btn = (act,icon,label,cls='',data='') => `<button type="button" class="btn ${cls}" data-act="${act}" ${data}>${icon?ic(icon):''}${label}</button>`;
const ib = (act,icon,label,data='',cls='') => `<button type="button" class="ib ${cls}" data-act="${act}" ${data} aria-label="${label}" title="${label}">${ic(icon)}</button>`;
const opt = (v,l,sel) => `<option value="${esc(v)}"${String(v)===String(sel??'')?' selected':''}>${esc(l)}</option>`;
const field = (label,name,val,type='text',extra='') => `<label class="f">${label}<input name="${name}" type="${type}" value="${esc(val)}" ${extra}></label>`;
const area = (label,name,val) => `<label class="f">${label}<textarea name="${name}">${esc(val)}</textarea></label>`;
const sign = () => `<footer class="sign"><bdi dir="rtl">النظام تابع لإدارة Focus Studio Marketing Agency</bdi><bdi dir="ltr">@manar group ©2027</bdi></footer>`;
function toast(m){ const t=$('#toast'); t.innerHTML=`<div>${esc(m)}</div>`; clearTimeout(toast.t); toast.t=setTimeout(()=>t.innerHTML='',2600); }

/* ---------- الاتصال ---------- */
let D = null, lastLoad = 0;
const UI = {tab:'open', plan:'plan', month:'', emp:'', status:'open', set:'packages', list:'plans', push:''};
const token = () => { try{return localStorage.getItem(TOKEN_KEY);}catch(e){return null;} };
const setToken = t => { try{ t?localStorage.setItem(TOKEN_KEY,t):localStorage.removeItem(TOKEN_KEY);}catch(e){} };
const ERR = {bad_login:'اسم المستخدم أو كلمة المرور غير صحيحة',locked:'محاولات كثيرة. انتظر 15 دقيقة ثم أعد المحاولة',username_taken:'اسم المستخدم مستخدم لموظف آخر',
  short_password:'كلمة المرور قصيرة (6 خانات للموظف و8 للمسؤول)',missing:'أكمل الحقول المطلوبة',has_history:'لا يمكن حذف موظف له مهام أو دفعات. أوقف حسابه بدلاً من ذلك',
  bad_old:'كلمة المرور الحالية غير صحيحة',forbidden:'غير مسموح'};
async function api(action,payload={}){
  const h={'Content-Type':'application/json',apikey:CFG.key};
  if(CFG.key.startsWith('eyJ')) h.Authorization='Bearer '+CFG.key;
  let r;
  try{ r=await fetch(CFG.url.replace(/\/+$/,'')+'/rest/v1/rpc/fs_api',{method:'POST',headers:h,body:JSON.stringify({action,token:token(),payload})}); }
  catch(e){ throw new Error('تعذر الاتصال. تحقق من الإنترنت'); }
  const j=await r.json().catch(()=>null);
  if(!r.ok||!j) throw new Error('خطأ من الخادم'+(j&&j.message?': '+j.message:''));
  if(j.error==='auth'){ setToken(null); D=null; closeSheet(); render(); throw new Error('انتهت الجلسة، سجّل الدخول من جديد'); }
  if(j.error) throw new Error(ERR[j.error]||j.error);
  return j;
}
async function load(){
  D=await api('bootstrap'); lastLoad=Date.now(); render();
  if(D.me.role!=='admin'&&!UI.push) syncPush(false).then(ok=>ok&&render()).catch(()=>{});
}
/* تنفيذ عملية ثم تحديث البيانات */
async function run(action,payload,msg='تم الحفظ'){
  const r=await api(action,payload); await load(); toast(msg); return r;
}

/* ---------- حسابات ---------- */
const isAdmin = () => D.me.role==='admin';
const cfg = () => Object.assign({}, DEFAULTS, D.settings||{});
const catalog = () => cfg().services.concat([sv('COVER','تصميم غلاف ريل','غلاف',(cfg().services.find(s=>s.code==='S01')||{cost:2}).cost)]);
const service = c => catalog().find(s=>s.code===c);
const unitPrice = s => !s?0:(s.price!=null&&s.price!==''?num(s.price):num(s.cost)*(1+num(cfg().reserve))/(1-Math.min(num(cfg().margin),.95)));
const client = id => D.clients.find(c=>c.id===id);
const user = id => isAdmin()?D.users.find(u=>u.id===id):D.me;
const card = id => D.cards.find(c=>c.id===id);
const isQuote = c => c.data.type==='quote';
const plans = () => D.clients.filter(c=>!isQuote(c));
const quotes = () => D.clients.filter(isQuote);
const defaultFee = (emp,code,qty) => { const u=user(emp), r=u&&u.rates?u.rates[code]:undefined; const s=service(code); return Math.round((r!=null?num(r):(s?num(s.cost):0))*num(qty)*100)/100; };

/* رصيد الموظف: الدفعات تُغطّي المهام المنجزة الأقدم أولاً */
function account(emp){
  const tasks=D.tasks.filter(t=>t.employee_id===emp), pays=D.payments.filter(p=>p.employee_id===emp);
  const done=tasks.filter(t=>t.status==='done').sort((a,b)=>(a.done_at+a.id).localeCompare(b.done_at+b.id));
  const paidTotal=pays.reduce((a,p)=>a+cents(p.amount),0);
  let pool=paidTotal, earned=0; const cover={};
  done.forEach(t=>{const f=cents(t.fee),x=Math.min(f,pool);pool-=x;earned+=f;cover[t.id]=x;});
  const isPaid=t=>cover[t.id]>=cents(t.fee);
  return {tasks,pays,cover,earned:earned/100,paid:paidTotal/100,balance:(earned-paidTotal)/100,
    open:tasks.filter(t=>t.status!=='done'),
    unpaid:done.filter(t=>!isPaid(t)).reverse(), settled:done.filter(isPaid).reverse()};
}
/* ما غطته كل دفعة من مهام */
function payCoverage(emp){
  const a=account(emp);
  const q=a.tasks.filter(t=>t.status==='done').sort((x,y)=>(x.done_at+x.id).localeCompare(y.done_at+y.id)).map(t=>({t,left:cents(t.fee)}));
  const out={}; let i=0;
  a.pays.slice().sort((x,y)=>(x.paid_on+x.created_at).localeCompare(y.paid_on+y.created_at)).forEach(p=>{
    let m=cents(p.amount); out[p.id]=[];
    while(m>0&&i<q.length){ const x=Math.min(m,q[i].left); if(x>0) out[p.id].push({t:q[i].t,amount:x/100}); m-=x; q[i].left-=x; if(!q[i].left)i++; }
  });
  return out;
}
/* تسعير الباقة للعميل */
function quote(c){
  const d=c.data, pr=d.pricing||{}, n=d.counts||{};
  const items=[[pr.postService||'S01',num(n.posts)],[pr.reelService||'S04',num(n.reels)],['S03',num(n.stories)]]
    .concat((pr.extras||[]).map(e=>[e.code,num(e.qty)])).filter(x=>x[1]>0&&service(x[0]));
  const lines=items.map(([code,qty])=>{const s=service(code);return{code,name:s.name,qty,unit:unitPrice(s),total:qty*unitPrice(s),cost:qty*num(s.cost)};});
  const sub=lines.reduce((a,l)=>a+l.total,0), disc=Math.min(Math.max(num(pr.discount),0),sub);
  const custom=pr.price!=null&&pr.price!=='';
  return {lines,sub,disc:custom?0:disc,total:custom?num(pr.price):sub-disc,custom,cost:lines.reduce((a,l)=>a+l.cost,0)};
}
const monthOf = t => { const k=t.card_id&&card(t.card_id); return (k&&k.data.month)||(t.due||'').slice(0,7); };

/* ---------- عناصر العرض ---------- */
function refBlock(k){
  const d=k.data, u=safeUrl(d.refUrl);
  return (u?`<div style="margin-top:8px"><a class="btn keep" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${ic('link')}رابط الريفرانس</a></div>`:'')+
    (k.has_image?`<div data-img="${k.id}" style="margin-top:8px">${btn('img','image','صورة الريفرانس','',`data-id="${k.id}"`)}</div>`:'');
}
function cardDetails(k){
  const kv=KINDS[k.kind].fields.filter(f=>k.data[f[0]]).map(f=>`<dt>${f[1]}</dt><dd>${esc(k.data[f[0]])}</dd>`).join('');
  return `<dl class="kv">${kv}</dl>${refBlock(k)}`;
}
function taskItem(t,a,opts={}){
  const k=t.card_id&&card(t.card_id), c=t.client_id&&client(t.client_id);
  const cov=a.cover[t.id]||0;
  const pay=t.status!=='done'?'':cov>=cents(t.fee)?'<span class="badge ok">مدفوعة</span>':cov>0?`<span class="badge warn">مدفوع ${moneyT(cov/100)}</span>`:'<span class="badge red">غير مدفوعة</span>';
  const isNew=t.status==='todo'&&Date.now()-new Date(t.created_at)<3*864e5;
  const due=t.due||(k&&k.data.date);
  return `<article class="card">
  <div class="row"><div class="grow"><b>${esc(t.title)}</b>${num(t.qty)!==1?` <span class="badge">العدد ${num(t.qty)}</span>`:''}
    <div class="small mut">${esc(t.client_name||'مهمة عامة')}${due?' · '+fmtDate(due):''}</div></div><b>${money(t.fee)}</b></div>
  <div class="wrapf" style="margin-top:6px">${isNew?'<span class="badge red">جديدة</span>':''}<span class="badge ${t.status==='done'?'ok':t.status==='doing'?'warn':''}">${STATUS[t.status]}</span>${pay}${opts.who?`<span class="badge">${esc((user(t.employee_id)||{}).name)}</span>`:''}</div>
  ${t.note?`<div class="small" style="margin-top:6px;white-space:pre-wrap">${esc(t.note)}</div>`:''}
  ${k?`<details><summary>تفاصيل بطاقة ال${KINDS[k.kind].one}${k.data.stage?' · '+esc(k.data.stage):''}</summary>${cardDetails(k)}</details>`:''}
  ${c&&!isAdmin()&&c.data.brief&&Object.values(c.data.brief).some(Boolean)?`<details><summary>بريف العميل</summary><dl class="kv">${BRIEF.filter(f=>c.data.brief[f[0]]).map(f=>`<dt>${f[1]}</dt><dd>${esc(c.data.brief[f[0]])}</dd>`).join('')}</dl>${c.data.hasWebsite&&c.data.websiteUrl?`<a class="btn" style="margin-top:8px" target="_blank" rel="noopener noreferrer" href="${esc(safeUrl(c.data.websiteUrl))}">${ic('link')}موقع العميل</a>`:''}</details>`:''}
  ${isAdmin()?`<div class="wrapf no-print" style="margin-top:8px">${t.status!=='done'?btn('status','check','تم الإنجاز','pri',`data-id="${t.id}" data-s="done"`):btn('status','refresh','إعادة فتح','',`data-id="${t.id}" data-s="todo"`)}${t.status==='todo'?btn('status','','قيد التنفيذ','',`data-id="${t.id}" data-s="doing"`):''}${ib('editTask','edit','تعديل المهمة',`data-id="${t.id}"`,'sm')}</div>`:''}
  </article>`;
}
const taskList = (list,a,o,empty) => list.length?list.map(t=>taskItem(t,a,o)).join(''):`<div class="empty">${empty}</div>`;
const seg = (key,items) => `<div class="seg">${items.map(([v,l])=>`<button type="button" class="${UI[key]===v?'on':''}" data-act="seg" data-k="${key}" data-v="${v}">${l}</button>`).join('')}</div>`;
const tools = (extra='') => `<div class="wrapf no-print" style="margin-bottom:12px">${btn('print','print','طباعة')}${btn('wa','chat','رسالة واتساب')}${extra}</div>`;
const hero = (title,sub,stats) => `<section class="hero"><h1>${esc(title)}</h1><div class="small mut">${sub}</div>${stats?`<div class="stats">${stats.map(s=>`<div class="stat"><b>${s[0]}</b><span>${s[1]}</span></div>`).join('')}</div>`:''}</section>`;
const moneyStats = a => [[money(a.earned),'قيمة المنجز'],[money(a.paid),'المستلم'],[money(a.balance),a.balance<0?'سلفة':'الرصيد المتبقي']];

function statement(emp){
  const a=account(emp), cov=payCoverage(emp);
  return a.pays.length?a.pays.map(p=>`<div class="card"><div class="row"><div class="grow"><b>${fmtDate(p.paid_on)}</b><div class="small mut">${esc(p.note||'دفعة')}</div></div><b>${money(p.amount)}</b>${isAdmin()?ib('delPay','trash','حذف الدفعة',`data-id="${p.id}"`,'sm no-print'):''}</div>
    ${cov[p.id].length?`<details><summary>مقابل ${cov[p.id].length} مهمة</summary>${cov[p.id].map(x=>`<div class="line small"><span>${esc(x.t.title)} · ${esc(x.t.client_name)}</span>${money(x.amount)}</div>`).join('')}</details>`:'<div class="small mut">سلفة لم تغطِّ مهاماً بعد</div>'}</div>`).join(''):'<div class="empty">لا توجد دفعات مسجلة بعد.</div>';
}

/* ---------- صفحات الموظف ---------- */
const V = {};
V.my = () => {
  const a=account(D.me.id);
  if(!['open','unpaid','settled'].includes(UI.tab)) UI.tab='open';
  return (pushOk()&&UI.push!=='on'?pushCard():'')+hero(D.me.name, esc(D.me.job), [[a.open.length,'مطلوبة'],[a.unpaid.length,'منجزة غير مدفوعة'],[a.settled.length,'منجزة مدفوعة']])+
    seg('tab',[['open','المطلوبة'],['unpaid','بانتظار الدفع'],['settled','مدفوعة']])+
    taskList(a[UI.tab],a,{}, UI.tab==='open'?'لا توجد مهام مطلوبة حالياً.':'لا توجد مهام في هذا القسم.');
};
V.money = () => hero('مستحقاتي', esc(D.me.name), moneyStats(account(D.me.id)))+'<h2>ما استلمته</h2>'+statement(D.me.id);
V.account = () => `<h1>حسابي</h1><div class="card"><b>${esc(D.me.name)}</b><div class="small mut">اسم المستخدم: <bdi dir="ltr">${esc(D.me.username)}</bdi></div></div>
  ${isAdmin()?`<form class="card" data-form="password">${field('كلمة المرور الحالية','old','','password','required autocomplete="current-password"')}${field('كلمة المرور الجديدة (8 خانات على الأقل)','new','','password','required minlength="8" autocomplete="new-password"')}<button class="btn pri block">تغيير كلمة المرور</button></form>`:''}
  ${isAdmin()?'':pushCard()}
  <div class="card"><b>تثبيت التطبيق على الجهاز</b><p class="small mut">أندرويد: من قائمة المتصفح اختر «تثبيت التطبيق». آيفون: من Safari اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».</p>${installEvt?btn('install','plus','تثبيت الآن','pri'):''}</div>
  ${btn('logout','out','تسجيل الخروج','block danger')}`;

/* ---------- صفحات المسؤول ---------- */
V.home = () => {
  const acc=D.users.map(u=>({u,a:account(u.id)}));
  const open=D.tasks.filter(t=>t.status!=='done').length, owed=acc.reduce((s,x)=>s+Math.max(x.a.balance,0),0);
  const total=plans().reduce((s,c)=>s+quote(c).total,0);
  return hero('لوحة التحكم','Focus Studio',[[plans().length,'عملاء'],[D.users.filter(u=>u.active).length,'الفريق'],[open,'مهام مفتوحة']])+
    `<div class="card"><div class="line"><span>قيمة الباقات الشهرية</span><b>${money(total)}</b></div><div class="line"><span>مستحقات غير مسددة للفريق</span><b>${money(owed)}</b></div></div>
    ${!D.users.length?'<div class="empty">ابدأ بإضافة الموظفين من قسم «الفريق»، ثم أضف العملاء وخططهم.</div>':''}
    <h2>أرصدة الفريق</h2>${acc.map(x=>`<a class="card row" href="#/emp/${x.u.id}"><div class="grow"><b>${esc(x.u.name)}</b><div class="small mut">${esc(x.u.job)} · ${x.a.open.length} مهمة مفتوحة</div></div><b>${money(x.a.balance)}</b></a>`).join('')||'<div class="empty">لا يوجد موظفون بعد.</div>'}`;
};
V.clients = () => `<h1>العملاء</h1>${btn('addClient','plus','إضافة عميل','dashed')}<div style="height:10px"></div>${seg('list',[['plans',`خطط المحتوى (${plans().length})`],['quotes',`عروض الأسعار (${quotes().length})`]])}`+
  (UI.list==='quotes'
    ?quotes().map(c=>`<a class="card row" href="#/client/${c.id}"><div class="grow"><b>${esc(c.data.name)}</b><div class="small mut">${esc(c.data.quote.packageName||'باقة خاصة')} · ${fmtDay(c.data.quote.date)}</div></div><b>${money(c.data.quote.final)}</b></a>`).join('')||'<div class="empty">لا توجد عروض أسعار بعد.</div>'
    :plans().map(c=>`<a class="card row" href="#/client/${c.id}"><div class="grow"><b>${esc(c.data.name)}</b><div class="small mut">${num(c.data.counts.posts)} بوست · ${num(c.data.counts.reels)} ريلز · ${num(c.data.counts.stories)} ستوري</div></div><b>${money(quote(c).total)}</b></a>`).join('')||'<div class="empty">لا يوجد عملاء بعد.</div>');

V.client = id => {
  const c=client(id); if(!c) return '<div class="empty">العميل غير موجود.</div>';
  if(isQuote(c)) return quoteView(c);
  const d=c.data, month=UI.month||d.month;
  const cards=D.cards.filter(k=>k.client_id===id&&k.data.month===month);
  const n=d.counts;
  let h=hero(d.name,`خطة المحتوى · ${fmtMonth(month)}`,[[num(n.posts),'بوست'],[num(n.reels),'ريلز'],[num(n.stories),'ستوري']])+
    `<div class="row no-print" style="margin-bottom:10px"><a class="btn" href="#/clients">${ic('back')}العملاء</a><div class="tools">${ib('editClient','edit','تعديل العميل',`data-id="${id}"`)}${ib('delClient','trash','حذف العميل',`data-id="${id}"`)}</div></div>`+
    seg('plan',[['plan','الخطة والتسعير'],['brief','البريف']])+
    tools(btn('printClient','print','نسخة العميل'));
  if(UI.plan==='brief'){
    const b=d.brief||{};
    return h+`<form class="card no-print" data-form="brief" data-id="${id}">${BRIEF.map(f=>area(f[1],f[0],b[f[0]])).join('')}<button class="btn pri block">حفظ البريف</button></form>
      <div class="card" style="display:none" data-printonly><dl class="kv">${BRIEF.map(f=>`<dt>${f[1]}</dt><dd>${esc(b[f[0]]||'—')}</dd>`).join('')}</dl></div>`;
  }
  h+=`<label class="f no-print">شهر الخطة<input type="month" data-change="month" value="${month}"></label>
    <div class="card small">${d.hasWebsite?`يوجد موقع إلكتروني ${d.websiteUrl?`· <a target="_blank" rel="noopener noreferrer" href="${esc(safeUrl(d.websiteUrl))}"><bdi dir="ltr">${esc(d.websiteUrl)}</bdi></a>`:''}`:'لا يوجد موقع إلكتروني'}</div>`;
  if(cards.length) h+=`<div class="no-print" style="margin-top:10px">${btn('toggleCards','','توسيع / طي كل التفاصيل')}</div>`;
  for(const [kind,K] of Object.entries(KINDS)){
    const list=cards.filter(k=>k.kind===kind);
    h+=`<h2>قسم ${K.t} <span class="badge red">${list.length} / ${num(n[K.count])}</span></h2>`+
      list.map((k,i)=>{
        const ts=D.tasks.filter(t=>t.card_id===k.id);
        return `<article class="card"><div class="row"><span class="num-i">${i+1}</span><div class="grow"><b>${k.data.date?fmtDate(k.data.date):'بدون تاريخ'}</b><div class="small mut">${[k.data.type,k.data.stage].filter(Boolean).map(esc).join(' · ')}</div></div>${ib('editCard','edit','تعديل البطاقة',`data-id="${k.id}"`,'sm no-print')}${ib('delCard','trash','حذف البطاقة',`data-id="${k.id}"`,'sm no-print')}</div>
          ${k.data.idea||k.data.details?`<div class="clip no-print">${esc(k.data.idea||k.data.details)}</div>`:''}
          <details class="cd"><summary>التفاصيل</summary>${cardDetails(k)}</details>
          <div class="internal" style="margin-top:8px">${ts.map(t=>`<div class="line small"><span>${esc((service(t.service)||{}).name||t.title)} · <b>${esc((user(t.employee_id)||{}).name)}</b></span><span class="badge ${t.status==='done'?'ok':''}">${STATUS[t.status]}</span></div>`).join('')||'<span class="badge warn">لم تُسند لأحد</span>'}</div></article>`;
      }).join('')+
      btn('newCard','plus','إضافة بطاقة '+K.one,'dashed',`data-kind="${kind}" data-client="${id}"`);
  }
  /* التسعير أسفل الصفحة */
  const q=quote(c), fees=D.tasks.filter(t=>t.client_id===id&&monthOf(t)===month).reduce((s,t)=>s+num(t.fee),0);
  h+=`<section id="pricing"><h2>تسعير الباقة</h2><div class="card">
    <div class="small mut">${esc(d.name)} · ${fmtMonth(month)}</div>
    ${q.lines.map(l=>`<div class="line"><span>${esc(l.name)} <span class="mut num">× ${l.qty}</span></span>${q.custom?'':money(l.total)}</div>`).join('')||'<div class="empty">حدد أعداد الباقة من زر تعديل العميل.</div>'}
    ${q.disc>0?`<div class="line"><span>الإجمالي قبل الخصم</span>${money(q.sub)}</div><div class="line"><span>الخصم</span>${money(-q.disc)}</div>`:''}
    <div class="line big"><span>سعر الباقة الشهري</span>${money(q.total)}</div>
    <div class="internal"><div class="line small"><span>السعر المحسوب من نظام التسعير</span>${money(q.sub)}</div>
    <div class="line small"><span>التكلفة القياسية</span>${money(q.cost)}</div>
    <div class="line small"><span>أجور الفريق المسندة لهذا الشهر</span>${money(fees)}</div>
    <div class="line small"><span>الربح بعد الأجور المسندة</span>${money(q.total-fees)}</div>
    ${fees>0&&q.total>0&&(q.total-fees)/q.total<num(cfg().margin)?'<span class="badge warn">الهامش أقل من المستهدف</span>':''}</div></div>
    <div class="wrapf no-print">${btn('editPricing','edit','تعديل التسعير','',`data-id="${id}"`)}${btn('printQuote','print','طباعة عرض السعر')}${btn('waQuote','chat','إرسال عرض السعر','',`data-id="${id}"`)}</div></section>`;
  return h;
};

V.team = () => `<h1>الفريق</h1>${btn('editUser','plus','إضافة موظف','dashed')}<div style="height:10px"></div>`+
  (D.users.map(u=>`<a class="card row" href="#/emp/${u.id}"><div class="grow"><b>${esc(u.name)}</b><div class="small mut">${esc(u.job)} · <bdi dir="ltr">${esc(u.username)}</bdi></div></div>${!u.active?'<span class="badge red">موقوف</span>':!u.has_password?'<span class="badge warn">بدون كلمة مرور</span>':''}</a>`).join('')||'<div class="empty">لا يوجد موظفون بعد.</div>');

V.emp = id => {
  const u=user(id); if(!u) return '<div class="empty">الموظف غير موجود.</div>';
  const a=account(id);
  if(!['open','unpaid','settled','pays'].includes(UI.tab)) UI.tab='open';
  return hero(u.name,esc(u.job),moneyStats(a))+
    `<div class="row no-print" style="margin-bottom:10px"><a class="btn" href="#/team">${ic('back')}الفريق</a><div class="tools">${ib('editUser','edit','تعديل الحساب',`data-id="${id}"`)}${ib('delUser','trash','حذف الموظف',`data-id="${id}"`)}</div></div>`+
    tools(btn('editTask','plus','مهمة','',`data-emp="${id}"`)+btn('pay','wallet','تسجيل دفعة','pri',`data-id="${id}"`))+
    seg('tab',[['open',`المطلوبة (${a.open.length})`],['unpaid','بانتظار الدفع'],['settled','مدفوعة'],['pays','الدفعات']])+
    (UI.tab==='pays'?statement(id):taskList(a[UI.tab],a,{},'لا توجد مهام في هذا القسم.'));
};

function filteredTasks(){
  return D.tasks.filter(t=>(!UI.emp||t.employee_id===UI.emp)&&(UI.status==='open'?t.status!=='done':t.status==='done'));
}
V.tasks = () => {
  const list=filteredTasks(), by={}; list.forEach(t=>by[t.employee_id]=by[t.employee_id]||account(t.employee_id));
  return `<h1>المهام</h1>${seg('status',[['open','المطلوبة'],['done','المنجزة']])}
    <label class="f no-print">المنفذ<select data-change="emp">${opt('','كل المنفذين',UI.emp)}${D.users.map(u=>opt(u.id,u.name,UI.emp)).join('')}</select></label>
    ${tools(btn('editTask','plus','مهمة جديدة','pri'))}<div class="small mut" style="margin-bottom:8px">العدد: ${list.length}</div>`+
    (list.length?list.map(t=>taskItem(t,by[t.employee_id],{who:true})).join(''):'<div class="empty">لا توجد مهام مطابقة.</div>');
};

const pkgPrice = p => p.approved!=null?num(p.approved):Math.round(p.items.reduce((a,[c,q])=>a+unitPrice(service(c))*num(q),0)*100)/100;
V.settings = () => {
  const s=cfg();
  const top=`<h1>الإعدادات</h1>${seg('set',[['packages','الباقات'],['prices','الأسعار'],['data','البيانات']])}`;
  if(UI.set==='packages') return top+`<p class="small mut">تظهر هذه الباقات عند تسعير خطة العميل وعند إنشاء عرض سعر.</p>${btn('editPkg','plus','إضافة باقة','dashed')}<div style="height:10px"></div>`+
    (s.packages.map(p=>`<div class="card"><div class="row"><div class="grow"><b>${esc(p.ar||p.id)}</b> <bdi class="small mut">${esc(p.id)}</bdi></div>${ib('editPkg','edit','تعديل الباقة',`data-id="${esc(p.id)}"`,'sm')}${ib('delPkg','trash','حذف الباقة',`data-id="${esc(p.id)}"`,'sm')}</div>
      ${p.items.map(([c,q])=>`<div class="line small"><span>${esc(service(c)?.name||c)}</span><span class="num">× ${num(q)}</span></div>`).join('')}
      <div class="line"><span>${p.approved!=null?'السعر المعتمد':'السعر المحسوب'}</span><b>${money(pkgPrice(p))}</b></div></div>`).join('')||'<div class="empty">لا توجد باقات.</div>');
  if(UI.set==='prices') return top+`
  <form class="card" data-form="settings"><div class="g2">${field('هامش الربح المستهدف %','margin',Math.round(s.margin*1000)/10,'number','min="0" max="95" step="any"')}${field('الاحتياطي التشغيلي %','reserve',Math.round(s.reserve*1000)/10,'number','min="0" max="100" step="any"')}</div>
    <h2>تكلفة الخدمات ($)</h2><p class="small mut">التكلفة هي أجر المنفذ الافتراضي. سعر العميل = التكلفة × (1 + الاحتياطي) ÷ (1 − الهامش)، إلا إذا كتبت سعراً يدوياً.</p>
    ${s.services.map((x,i)=>`<div class="assign"><b class="small">${esc(x.name)}</b> <span class="small mut">(${money(unitPrice(x))} للعميل)</span><div class="g2">${field('التكلفة','cost'+i,x.cost,'number','min="0" step="any"')}${field('سعر يدوي','price'+i,x.price??'','number','min="0" step="any" placeholder="تلقائي"')}</div></div>`).join('')}
    <button class="btn pri block">حفظ الإعدادات</button></form>
`;
  return top+`
  <div class="card"><b>استيراد من نظام التسعير</b><p class="small mut">من ملف Pricing System اختر «البيانات ← تنزيل نسخة احتياطية» ثم ارفع الملف هنا لتُنقل الأسعار والهوامش والباقات.</p><input type="file" accept=".json,application/json" data-change="import" class="in"></div>
  <div class="card"><b>نسخة احتياطية</b><p class="small mut">تنزيل العملاء والخطط والمهام والدفعات في ملف (دون صور الريفرانس).</p>${btn('backup','','تنزيل النسخة')}</div>`;
};

/* ---------- التوجيه والرسم ---------- */
const NAV = {admin:[['home','الرئيسية','home'],['clients','العملاء','clients'],['team','الفريق','team'],['tasks','المهام','tasks'],['settings','الإعدادات','gear'],['account','حسابي','user']],
  employee:[['my','مهامي','tasks'],['money','مستحقاتي','wallet'],['account','حسابي','user']]};
let lastRoute='';
const TITLE=document.title;
function route(){
  const [name,id]=location.hash.replace(/^#\/?/,'').split('/');
  const allowed=NAV[D.me.role].map(x=>x[0]).concat(isAdmin()?['client','emp']:[]);
  return allowed.includes(name)?[name,id]:[allowed[0]];
}
function render(){
  const app=$('#app');
  if(!CFG.url||!CFG.key){ app.innerHTML=`<div class="wrap login"><img class="logo" src="logo.png" alt="Focus Studio"><div class="card">التطبيق غير مربوط بقاعدة البيانات بعد. ضع رابط المشروع والمفتاح العام في ملف <bdi dir="ltr">config.js</bdi> ثم أعد الرفع.</div>${sign()}</div>`; return; }
  if(!token()){ app.innerHTML=`<div class="wrap login"><img class="logo" src="logo.png" alt="Focus Studio">
    <form class="card" data-form="login">${field('اسم المستخدم','username','','text','required autocomplete="username" autocapitalize="none" dir="ltr"')}${field('كلمة المرور','password','','password','required autocomplete="current-password" dir="ltr"')}<button class="btn pri block">دخول</button></form>${sign()}</div>`; return; }
  if(!D){ app.innerHTML=`<div class="wrap login"><img class="logo" src="logo.png" alt="Focus Studio"><div class="mut" style="text-align:center">جارٍ التحميل…</div></div>`; return; }
  const [name,id]=route(), key=name+'/'+(id||'');
  const open=$$('details[open]').map(x=>$$('details').indexOf(x));
  const y=scrollY;
  document.title=TITLE; document.body.classList.remove('p-client','p-quote');
  document.body.classList.toggle('quote-view',name==='client'&&!!client(id)&&isQuote(client(id)));
  const tab=name==='client'?'clients':name==='emp'?'team':name;
  app.innerHTML=`<header class="top"><div class="wrap"><img src="logo.png" alt="Focus Studio"><div class="tools">${ib('refresh','refresh','تحديث')}</div></div></header>
    <main class="wrap"><div class="print-head"><img src="logo.png" alt="Focus Studio"><span class="small">${fmtDate(today())}</span></div>${V[name](id)}</main>${sign()}
    <nav class="bottom" aria-label="الأقسام"><div class="wrap">${NAV[D.me.role].map(n=>`<a href="#/${n[0]}" class="${tab===n[0]?'on':''}">${ic(n[2])}${n[1]}</a>`).join('')}</div></nav>`;
  if(key===lastRoute){ const all=$$('details'); open.forEach(i=>all[i]&&(all[i].open=true)); scrollTo(0,y); } else scrollTo(0,0);
  lastRoute=key;
}

/* ---------- النوافذ ---------- */
function openSheet(title,html){
  const s=$('#sheet'); s.hidden=false; document.body.style.overflow='hidden';
  s.innerHTML=`<div class="panel" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="row" style="margin-bottom:12px"><h3>${esc(title)}</h3>${ib('close','x','إغلاق','','sm')}</div>${html}</div>`;
}
function closeSheet(){ const s=$('#sheet'); s.hidden=true; s.innerHTML=''; document.body.style.overflow=''; }

function clientForm(id){
  const d=id?client(id).data:{name:'',phone:'',month:nextMonth(),counts:{posts:8,reels:4,stories:15},hasWebsite:false,websiteUrl:'',assignee:''};
  openSheet(id?'تعديل العميل':'عميل جديد',`<form data-form="client" data-id="${id||''}">
    ${field('اسم العميل / العلامة','name',d.name,'text','required')}${field('هاتف العميل (لإرسال واتساب)','phone',d.phone,'tel','dir="ltr" placeholder="+963..."')}
    ${field('الشهر الحالي للخطة','month',d.month,'month','required')}
    <div class="g3">${field('بوست','posts',d.counts.posts,'number','min="0"')}${field('ريلز','reels',d.counts.reels,'number','min="0"')}${field('ستوري','stories',d.counts.stories,'number','min="0"')}</div>
    <label class="f">هل يوجد موقع إلكتروني؟<select name="hasWebsite">${opt('0','لا',d.hasWebsite?'1':'0')}${opt('1','نعم',d.hasWebsite?'1':'0')}</select></label>
    ${field('رابط الموقع','websiteUrl',d.websiteUrl,'text','dir="ltr"')}
    <label class="f">المنفذ الافتراضي<select name="assignee">${opt('','— بدون —',d.assignee)}${D.users.map(u=>opt(u.id,u.name+' · '+u.job,d.assignee)).join('')}</select></label>
    <button class="btn pri block">حفظ</button></form>`);
}

let extras=[];
function pricingForm(id){
  const pr=client(id).data.pricing||{}; extras=(pr.extras||[]).map(e=>({...e}));
  openSheet('تسعير الباقة',`<form data-form="pricing" data-id="${id}">
    <label class="f">تطبيق باقة جاهزة<select data-change="package" data-id="${id}">${opt('','— اختر —','')}${cfg().packages.map(p=>opt(p.id,p.id+' — '+p.ar,'')).join('')}</select></label>
    <label class="f">خدمة الريلز<select name="reelService">${['S04','S05'].map(c=>opt(c,service(c)?.name||c,pr.reelService||'S04')).join('')}</select></label>
    <label class="f">خدمة البوست<select name="postService">${['S01','S02'].map(c=>opt(c,service(c)?.name||c,pr.postService||'S01')).join('')}</select></label>
    <h2>خدمات إضافية</h2><div id="extras">${extraRows()}</div>${btn('addExtra','plus','إضافة خدمة','dashed')}
    <div class="g2" style="margin-top:12px">${field('خصم ($)','discount',pr.discount||0,'number','min="0" step="any"')}${field('سعر نهائي يدوي ($)','price',pr.price??'','number','min="0" step="any" placeholder="تلقائي"')}</div>
    <button class="btn pri block">حفظ التسعير</button></form>`);
}
const extraRows = () => extras.map((e,i)=>`<div class="row" style="margin-bottom:8px"><select class="in grow" data-x="code" data-i="${i}" aria-label="الخدمة">${cfg().services.map(s=>opt(s.code,s.name,e.code)).join('')}</select><input class="in" style="width:74px" type="number" min="0" data-x="qty" data-i="${i}" value="${esc(e.qty)}" aria-label="العدد">${ib('delExtra','trash','حذف',`data-i="${i}"`,'sm')}</div>`).join('');

/* بطاقة المحتوى + إسنادها */
let rows=[], newImage;
function cardForm(id,kind,clientId){
  const k=id?card(id):null; kind=k?k.kind:kind; clientId=k?k.client_id:clientId;
  const K=KINDS[kind], c=client(clientId), month=UI.month||c.data.month;
  const d=k?k.data:{month,date:'',stage:K.stages[0],type:K.types?K.types[0]:''};
  const def=c.data.assignee||'';
  rows=k?D.tasks.filter(t=>t.card_id===id).map(t=>({...t})):
    ({reel:['S04','COVER'],post:['S01'],story:['S03']})[kind].map(code=>({employee_id:def,service:code,qty:1,fee:defaultFee(def,code,1),status:'todo'}));
  newImage=undefined;
  openSheet((id?'تعديل':'إضافة')+' بطاقة '+K.one,`<form data-form="card" data-id="${id||''}" data-kind="${kind}" data-client="${clientId}">
    <div class="g2">${field('شهر الخطة','month',d.month,'month','required')}${field('تاريخ النشر','date',d.date,'date')}</div>
    <div class="g2">${K.types?`<label class="f">النوع<select name="type">${K.types.map(t=>opt(t,t,d.type)).join('')}</select></label>`:''}<label class="f">الحالة<select name="stage">${K.stages.map(t=>opt(t,t,d.stage)).join('')}</select></label></div>
    ${K.fields.map(f=>area(f[1],f[0],d[f[0]])).join('')}
    ${field('رابط الريفرانس','refUrl',d.refUrl,'text','dir="ltr" placeholder="https://..."')}
    <label class="f">صورة ريفرانس${k&&k.has_image?' (مرفوعة، اختر صورة لاستبدالها)':''}<input type="file" accept="image/*" data-change="image" class="in"></label>
    ${k&&k.has_image?'<label class="f"><input type="checkbox" name="removeImage"> إزالة الصورة الحالية</label>':''}
    <h2>المنفذون</h2><div id="assign">${assignRows()}</div>${btn('addRow','plus','إضافة منفذ','dashed')}
    <div style="height:12px"></div><button class="btn pri block">حفظ البطاقة</button></form>`);
}
const assignRows = () => rows.map((r,i)=>`<div class="assign">
  <div class="g2"><label class="f">المنفذ<select data-r="employee_id" data-i="${i}">${opt('','— غير مسند —',r.employee_id)}${D.users.map(u=>opt(u.id,u.name+' · '+u.job,r.employee_id)).join('')}</select></label>
  <label class="f">المهمة<select data-r="service" data-i="${i}">${catalog().map(s=>opt(s.code,s.name,r.service)).join('')}</select></label></div>
  <div class="g3"><label class="f">العدد<input type="number" min="0" step="any" data-r="qty" data-i="${i}" value="${esc(r.qty)}"></label><label class="f">الأجر $<input type="number" min="0" step="any" data-r="fee" data-i="${i}" value="${esc(r.fee)}"></label>
  <label class="f">التنفيذ<select data-r="status" data-i="${i}">${Object.entries(STATUS).map(([v,l])=>opt(v,l,r.status)).join('')}</select></label></div>
  ${btn('delRow','trash','إزالة','danger',`data-i="${i}"`)}</div>`).join('');

function taskForm(id,emp){
  const t=id?D.tasks.find(x=>x.id===id):{employee_id:emp||UI.emp||'',client_id:'',service:'',title:'',qty:1,fee:0,due:'',note:'',status:'todo'};
  openSheet(id?'تعديل المهمة':'مهمة جديدة',`<form data-form="task" data-id="${id||''}" data-card="${t.card_id||''}">
    <label class="f">المنفذ<select name="employee_id" data-change="fee" required>${opt('','— اختر —',t.employee_id)}${D.users.map(u=>opt(u.id,u.name+' · '+u.job,t.employee_id)).join('')}</select></label>
    <label class="f">العميل<select name="client_id" ${t.card_id?'disabled':''}>${opt('','مهمة عامة',t.client_id)}${plans().map(c=>opt(c.id,c.data.name,t.client_id)).join('')}</select></label>
    <label class="f">الخدمة<select name="service" data-change="fee">${opt('','— أخرى —',t.service)}${catalog().map(s=>opt(s.code,s.name,t.service)).join('')}</select></label>
    ${field('عنوان المهمة','title',t.title,'text','placeholder="يُملأ من اسم الخدمة"')}
    <div class="g2">${field('العدد','qty',t.qty,'number','min="0" step="any" data-change="fee"')}${field('الأجر $','fee',t.fee,'number','min="0" step="any"')}</div>
    <div class="g2">${field('موعد التسليم','due',t.due,'date')}<label class="f">التنفيذ<select name="status">${Object.entries(STATUS).map(([v,l])=>opt(v,l,t.status)).join('')}</select></label></div>
    ${area('ملاحظات للمنفذ','note',t.note)}<button class="btn pri block">حفظ</button></form>
    ${id?btn('delTask','trash','حذف المهمة','block danger',`data-id="${id}"`):''}`);
}

function userForm(id){
  const u=id?user(id):{name:'',job:'',username:'',phone:'',active:true,rates:{}};
  openSheet(id?'تعديل حساب الموظف':'موظف جديد',`<form data-form="user" data-id="${id||''}" autocomplete="off">
    ${field('اسم الموظف','name',u.name,'text','required placeholder="حمزة السمرا"')}${field('المهمة','job',u.job,'text','placeholder="مصوّر"')}
    ${field('اسم المستخدم','username',u.username,'text','required dir="ltr" autocapitalize="none" placeholder="Hamzasa"')}
    ${field(id&&u.has_password?'كلمة مرور جديدة (اتركها فارغة للإبقاء)':'كلمة المرور (يمكن تعيينها لاحقاً)','password','','text','dir="ltr" minlength="6" autocomplete="off"')}
    ${field('هاتف (لإرسال واتساب)','phone',u.phone,'tel','dir="ltr" placeholder="+963..."')}
    <label class="f">الحساب<select name="active">${opt('1','فعّال',u.active?'1':'0')}${opt('0','موقوف',u.active?'1':'0')}</select></label>
    <details><summary>أجور خاصة لهذا الموظف (للوحدة)</summary>${catalog().map(s=>field(s.name,'r_'+s.code,u.rates[s.code]??'','number',`min="0" step="any" placeholder="الافتراضي ${num(s.cost)}"`)).join('')}</details>
    <div style="height:12px"></div><button class="btn pri block">حفظ</button></form>`);
}

function payForm(emp){
  const a=account(emp);
  openSheet('تسجيل دفعة',`<p class="small mut">الرصيد المتبقي: ${money(a.balance)}. تُغطّى المهام المنجزة الأقدم أولاً.</p><form data-form="pay" data-id="${emp}">
    ${field('المبلغ $','amount',a.balance>0?a.balance.toFixed(2):'','number','min="0.01" step="0.01" required')}${field('التاريخ','paid_on',today(),'date','required')}${field('ملاحظة','note','')}
    <button class="btn pri block">حفظ الدفعة</button></form>`);
}

/* ---------- الباقات ---------- */
let pkRows=[];
function pkgForm(id){
  const p=id?cfg().packages.find(x=>x.id===id):{id:'',ar:'',approved:null,items:[['S01',8]]};
  pkRows=p.items.map(([code,qty])=>({code,qty}));
  openSheet(id?'تعديل الباقة':'باقة جديدة',`<form data-form="pkg" data-id="${esc(id||'')}">
    ${field('اسم الباقة','ar',p.ar,'text','required placeholder="انطلاق"')}${field('الرمز (بالإنكليزية، اختياري)','code',p.id,'text','dir="ltr" placeholder="STARTER"')}
    <h2>محتويات الباقة</h2><div id="pkrows">${pkRowsHtml()}</div>${btn('addPk','plus','إضافة خدمة','dashed')}
    <div style="height:12px"></div>${field('سعر معتمد $ (اتركه فارغاً ليُحسب تلقائياً)','approved',p.approved??'','number','min="0" step="any"')}
    <button class="btn pri block">حفظ الباقة</button></form>`);
}
const pkRowsHtml = () => pkRows.map((e,i)=>`<div class="row" style="margin-bottom:8px"><select class="in grow" data-p="code" data-i="${i}" aria-label="الخدمة">${cfg().services.map(s=>opt(s.code,s.name,e.code)).join('')}</select><input class="in" style="width:74px" type="number" min="0" step="any" data-p="qty" data-i="${i}" value="${esc(e.qty)}" aria-label="العدد">${ib('delPk','trash','حذف',`data-i="${i}"`,'sm')}</div>`).join('');
const savePackages = (packages,msg) => { const s=cfg(); return run('save_settings',{data:{margin:s.margin,reserve:s.reserve,services:s.services,packages}},msg); };

/* ---------- عرض السعر ---------- */
const fmtDay = s => s ? new Date(s.slice(0,10)+'T12:00:00').toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'long',year:'numeric'}) : '';
const addMonth = s => { const [y,m,d]=s.split('-').map(Number), x=new Date(y,m,d,12); if(x.getDate()!==d) x.setDate(0); return `${x.getFullYear()}-${pad(x.getMonth()+1)}-${pad(x.getDate())}`; };
function duration(a,b){
  if(!a||!b||b<a) return '';
  const days=Math.round((new Date(b)-new Date(a))/864e5), m=Math.round(days/30.44);
  if(m<1) return days+' يوم';
  return m===1?'شهر واحد':m===2?'شهران':m<=10?m+' أشهر':m+' شهراً';
}
let qRows=[];
const qRowsHtml = () => qRows.map((e,i)=>`<div class="row" style="margin-bottom:8px"><input class="in grow" data-q="name" data-i="${i}" value="${esc(e.name)}" aria-label="البند"><input class="in" style="width:74px" type="number" min="0" step="any" data-q="qty" data-i="${i}" value="${esc(e.qty)}" aria-label="العدد">${ib('delQ','trash','حذف البند',`data-i="${i}"`,'sm')}</div>`).join('');
function quoteForm(id){
  const c=id?client(id):null, start=today();
  const q=c?c.data.quote:{packageId:'',price:'',discount:0,final:'',basis:'month',start,end:addMonth(start),duration:duration(start,addMonth(start)),location:'',notes:'',items:[]};
  qRows=q.items.map(x=>({...x}));
  openSheet(id?'تعديل عرض السعر':'عرض سعر جديد',`<form data-form="quote" data-id="${id||''}">
    ${field('اسم العميل','name',c?c.data.name:'','text','required')}${field('هاتف العميل (لإرسال واتساب)','phone',c?c.data.phone:'','tel','dir="ltr" placeholder="+963..."')}
    <label class="f">الباقة<select name="packageId" data-change="qpkg">${opt('','— باقة خاصة —',q.packageId)}${cfg().packages.map(p=>opt(p.id,p.ar||p.id,q.packageId)).join('')}</select></label>
    <h2>بنود الباقة</h2><div id="qrows">${qRowsHtml()}</div>${btn('addQ','plus','إضافة بند','dashed')}
    <h2>السعر</h2><div class="g2">${field('السعر $','price',q.price,'number','min="0" step="any" required data-calc="price"')}${field('الحسم $','discount',q.discount,'number','min="0" step="any" data-calc="discount"')}</div>
    <div class="g2">${field('السعر النهائي $','final',q.final,'number','min="0" step="any" required data-calc="final"')}<label class="f">السعر عن<select name="basis">${opt('month','كل شهر',q.basis)}${opt('total','كامل مدة العقد',q.basis)}</select></label></div>
    <h2>العقد</h2><div class="g2">${field('تاريخ البدء','start',q.start,'date','required data-change="qdates"')}${field('تاريخ الانتهاء','end',q.end,'date','required data-change="qdates"')}</div>
    ${field('مدة العقد','duration',q.duration,'text')}${field('الموقع (عنوان العميل أو موقعه الإلكتروني)','location',q.location)}
    ${area('ملاحظات تظهر للعميل (اختياري)','notes',q.notes)}
    <button class="btn pri block">حفظ العرض</button></form>`);
}
function prices(q,v){
  const usd=moneyT(v), syp=num(q.rate)>0?Math.round(num(v)*num(q.rate)).toLocaleString('en-US')+' ل.س':'';
  if(!syp||q.currency==='usd') return [usd];
  return q.currency==='syp'?[syp]:[usd,syp];
}
const priceHtml = (q,v) => prices(q,v).map(x=>`<bdi class="num">${x}</bdi>`).join('<br>');
function quoteView(c){
  const q=c.data.quote, id=c.id, cur=q.currency||'usd';
  const meta=[['تاريخ البدء',fmtDay(q.start)],['تاريخ الانتهاء',fmtDay(q.end)],['مدة العقد',q.duration],['الموقع',q.location]].filter(x=>x[1]);
  return `<div class="row no-print" style="margin-bottom:10px"><a class="btn" href="#/clients">${ic('back')}العملاء</a><div class="tools">${ib('editQuote','edit','تعديل العرض',`data-id="${id}"`)}${ib('delClient','trash','حذف العرض',`data-id="${id}"`)}</div></div>
  <div class="card no-print"><div class="g2"><label class="f">العملة<select data-change="qcur" data-id="${id}">${opt('usd','دولار',cur)}${opt('syp','ليرة سورية',cur)}${opt('both','الاثنتان',cur)}</select></label>
    <label class="f">سعر صرف الدولار (ل.س)<input type="number" min="0" step="any" inputmode="decimal" data-change="qrate" data-id="${id}" value="${esc(q.rate||'')}"></label></div>
    <div class="wrapf">${btn('printOffer','print','طباعة / حفظ PDF','pri')}${btn('wa','chat','رسالة واتساب')}</div></div>
  <article class="paper">
    <header><img src="logo.png" alt="Focus Studio"><div><h1>عرض سعر</h1><span>${fmtDay(q.date)}</span></div></header>
    <div class="pb">
      <div class="to">مقدَّم إلى<b>${esc(c.data.name)}</b></div>
      ${meta.length?`<dl class="meta">${meta.map(m=>`<div><dt>${m[0]}</dt><dd>${esc(m[1])}</dd></div>`).join('')}</dl>`:''}
      <h2>${q.packageName?'باقة '+esc(q.packageName):'بنود العرض'}</h2>
      <table><thead><tr><th>البند</th><th>العدد</th></tr></thead><tbody>${q.items.map(x=>`<tr><td>${esc(x.name)}</td><td class="num">${num(x.qty)}</td></tr>`).join('')}</tbody></table>
      <div class="totals">${num(q.discount)>0?`<div><span>السعر</span><span>${priceHtml(q,q.price)}</span></div><div><span>الحسم</span><span>${priceHtml(q,q.discount)}</span></div>`:''}
        <div class="fin"><span>السعر النهائي${q.basis==='total'?' لكامل العقد':' الشهري'}</span><span>${priceHtml(q,q.final)}</span></div></div>
      ${cur!=='usd'&&num(q.rate)>0?`<p class="note">سعر الصرف المعتمد: الدولار الواحد = ${num(q.rate).toLocaleString('en-US')} ل.س</p>`:''}
      ${q.notes?`<p class="note" style="white-space:pre-wrap">${esc(q.notes)}</p>`:''}
      <div class="signs"><div>توقيع الوكالة</div><div>توقيع العميل</div></div>
    </div>
    <footer><bdi dir="ltr">Focus Studio Marketing Agency</bdi><bdi dir="ltr">focus-studio.sy</bdi></footer>
  </article>`;
}
const saveQuote = (c,patch) => run('save_client',{id:c.id,data:{...c.data,quote:{...c.data.quote,...patch}}});
function offerMessage(c){
  const q=c.data.quote, pr=v=>prices(q,v).join(' / ');
  return waHead(`${WA.client} *عرض سعر — ${c.data.name}*${q.packageName?'\nباقة '+q.packageName:''}`)+'\n'+q.items.map(x=>`${WA.done} ${x.name} × ${num(x.qty)}`).join('\n')+
    `\n\n${WA.date} من ${fmtDay(q.start)} إلى ${fmtDay(q.end)}${q.duration?' ('+q.duration+')':''}${q.location?'\nالموقع: '+q.location:''}`+
    (num(q.discount)>0?`\n\nالسعر: ${pr(q.price)}\nالحسم: ${pr(q.discount)}`:'')+`\n\n${WA.money} *السعر النهائي${q.basis==='total'?' لكامل العقد':' الشهري'}: ${pr(q.final)}*${waFoot}`;
}

/* ---------- الإشعارات ---------- */
const pushOk = () => !!CFG.vapid&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const b64bytes = s => Uint8Array.from(atob((s+'='.repeat((4-s.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function syncPush(ask){
  if(!pushOk()) return false;
  if(ask&&await Notification.requestPermission()!=='granted') throw new Error('لم يُسمح بالإشعارات. فعّلها من إعدادات الموقع في المتصفح');
  if(Notification.permission!=='granted') return false;
  const reg=await navigator.serviceWorker.ready;
  const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64bytes(CFG.vapid)});
  await api('subscribe',{sub:sub.toJSON()}); UI.push='on'; return true;
}
async function dropPush(){
  if(!pushOk()) return;
  const reg=await navigator.serviceWorker.getRegistration(), sub=reg&&await reg.pushManager.getSubscription();
  if(sub){ await api('unsubscribe',{endpoint:sub.endpoint}).catch(()=>{}); await sub.unsubscribe(); }
  UI.push='';
}
function pushCard(){
  if(!pushOk()) return `<div class="card"><b>الإشعارات</b><p class="small mut">هذا المتصفح لا يدعمها الآن. على آيفون أضف التطبيق إلى الشاشة الرئيسية وافتحه من أيقونته.</p></div>`;
  if(UI.push==='on') return `<div class="card"><b>الإشعارات مفعّلة</b><p class="small mut">تصلك عند مهمة جديدة أو تعديل مهمة أو إدراج دفعة.</p></div>`;
  return `<div class="card"><b>الإشعارات</b><p class="small mut">${Notification.permission==='denied'?'الإشعارات محظورة. اسمح بها من إعدادات الموقع في المتصفح.':'فعّلها ليصلك تنبيه عند مهمة جديدة أو تعديل أو دفعة.'}</p>${btn('enablePush','check','تفعيل الإشعارات','pri')}</div>`;
}

/* ---------- واتساب ---------- */
function waSheet(text,phone){
  openSheet('رسالة واتساب',`<textarea class="in" id="watext" rows="14">${esc(text)}</textarea><div class="wrapf" style="margin-top:10px">${btn('waSend','chat','فتح واتساب','pri',`data-phone="${esc((phone||'').replace(/\D/g,'').replace(/^00/,''))}"`)}${btn('copy','','نسخ النص')}</div>`);
}
const waHead = title => `${WA.head} *Focus Studio*\n${title}\n`;
const waFoot = '\nFocus Studio Marketing Agency';
const waTask = t => `${t.status==='done'?WA.done:WA.todo} ${t.title}${num(t.qty)!==1?' × '+num(t.qty):''}${t.client_name?' — '+t.client_name:''}${t.due?'\n     '+WA.date+' '+fmtDate(t.due):''}`;
function empMessage(id){
  const u=user(id), a=account(id), list=UI.tab==='pays'?null:a[UI.tab]||a.open;
  let s=waHead(`${WA.person} ${u.name}${u.job?' · '+u.job:''}`);
  if(list){ const title={open:'المهام المطلوبة',unpaid:'منجزة بانتظار الدفع',settled:'منجزة ومدفوعة'}[UI.tab]||'المهام المطلوبة';
    s+=`\n*${title}:*\n${list.map(waTask).join('\n')||'لا يوجد'}\n`; }
  else s+=`\n*الدفعات:*\n${a.pays.map(p=>`${WA.done} ${fmtDate(p.paid_on)}: ${moneyT(p.amount)}`).join('\n')||'لا يوجد'}\n`;
  return s+`\n${WA.money} المنجز: ${moneyT(a.earned)}\n${WA.money} المستلم: ${moneyT(a.paid)}\n${WA.money} *${a.balance<0?'سلفة':'المتبقي'}: ${moneyT(Math.abs(a.balance))}*${waFoot}`;
}
function planMessage(id){
  const c=client(id), d=c.data, month=UI.month||d.month;
  let s=waHead(`${WA.client} *${d.name}* — خطة ${fmtMonth(month)}`);
  if(UI.plan==='brief') return s+'\n'+BRIEF.filter(f=>d.brief?.[f[0]]).map(f=>`${WA.task} *${f[1]}:* ${d.brief[f[0]]}`).join('\n')+waFoot;
  for(const [kind,K] of Object.entries(KINDS)){
    const list=D.cards.filter(k=>k.client_id===id&&k.kind===kind&&k.data.month===month);
    if(!list.length) continue;
    s+=`\n${WA[kind]} *${K.t}*\n`+list.map((k,i)=>`${i+1}. ${k.data.date?WA.date+' '+fmtDate(k.data.date)+' — ':''}${k.data.idea||k.data.details||''}${k.data.refUrl?'\n     '+WA.link+' '+safeUrl(k.data.refUrl):''}`).join('\n')+'\n';
  }
  return s+waFoot;
}
function quoteMessage(id){
  const c=client(id), q=quote(c);
  return waHead(`${WA.client} *عرض سعر — ${c.data.name}*\n${WA.date} ${fmtMonth(UI.month||c.data.month)}`)+'\n'+
    q.lines.map(l=>`${WA.done} ${l.name} × ${l.qty}`).join('\n')+(q.disc?`\n\nالخصم: ${moneyT(q.disc)}`:'')+`\n\n${WA.money} *سعر الباقة الشهري: ${moneyT(q.total)}*${waFoot}`;
}
function pageMessage(){
  const [name,id]=route();
  if(name==='client') return [isQuote(client(id))?offerMessage(client(id)):planMessage(id),client(id).data.phone];
  if(name==='emp') return [empMessage(id),user(id).phone];
  return [waHead(`${WA.task} *المهام ${UI.status==='open'?'المطلوبة':'المنجزة'}*`)+'\n'+(filteredTasks().map(t=>waTask(t)+`\n     ${WA.person} ${(user(t.employee_id)||{}).name}`).join('\n')||'لا يوجد')+waFoot, UI.emp?user(UI.emp).phone:''];
}

/* ---------- الطباعة ---------- */
async function loadImage(el){
  const id=el.dataset.img; delete el.dataset.img;
  const r=await api('image',{card_id:id});
  if(r.image&&r.image.startsWith('data:image/')){ const i=new Image(); i.className='ref'; i.alt='صورة ريفرانس'; i.src=r.image; await i.decode().catch(()=>{}); el.replaceChildren(i); }
}
async function doPrint(mode){
  if(mode!=='p-quote') await Promise.all($$('main [data-img]').map(loadImage));
  document.body.classList.remove('p-client','p-quote'); if(mode) document.body.classList.add(mode);
  print();
}
addEventListener('beforeprint',()=>{ $$('main details').forEach(d=>d.open=true); $$('[data-printonly]').forEach(e=>e.style.display='block'); });
addEventListener('afterprint',()=>{ $$('[data-printonly]').forEach(e=>e.style.display='none'); });

/* ---------- الأحداث ---------- */
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;});
const confirmRun = (q,action,payload,after) => { if(confirm(q)) return run(action,payload,'تم الحذف').then(()=>after&&(location.hash=after)); };

const A = {
  close:closeSheet,
  refresh:()=>load().then(()=>toast('تم التحديث')),
  seg:b=>{UI[b.dataset.k]=b.dataset.v;render();},
  logout:async()=>{ try{await dropPush();}catch(e){} try{await api('logout');}catch(e){} setToken(null); D=null; location.hash=''; render(); },
  install:async()=>{ installEvt.prompt(); installEvt=null; },
  print:()=>doPrint(), printClient:()=>doPrint('p-client'), printQuote:()=>doPrint('p-quote'),
  wa:()=>waSheet(...pageMessage()),
  waQuote:b=>waSheet(quoteMessage(b.dataset.id),client(b.dataset.id).data.phone),
  waSend:b=>window.open(`https://api.whatsapp.com/send?${b.dataset.phone?'phone='+b.dataset.phone+'&':''}text=${encodeURIComponent($('#watext').value)}`,'_blank','noopener'),
  copy:()=>navigator.clipboard.writeText($('#watext').value).then(()=>toast('تم النسخ')),
  img:b=>loadImage(b.closest('[data-img]')),
  editClient:b=>clientForm(b.dataset.id),
  addClient:()=>openSheet('إضافة عميل',`${btn('newPlan','tasks','خطة محتوى','block')}<p class="small mut">خطة شهرية ببطاقات الريلز والبوست والستوري.</p>${btn('newQuote','wallet','عرض سعر','block')}<p class="small mut">ملف PDF بالباقة والسعر ومدة العقد.</p>`),
  newPlan:()=>clientForm(), newQuote:()=>quoteForm(), editQuote:b=>quoteForm(b.dataset.id),
  printOffer:()=>{ const [,id]=route(); document.title=`عرض سعر - ${client(id).data.name}`; print(); },
  toggleCards:()=>{ const l=$$('main details.cd'), o=l.some(d=>!d.open); l.forEach(d=>d.open=o); },
  addQ:()=>{qRows.push({name:'',qty:1});$('#qrows').innerHTML=qRowsHtml();},
  delQ:b=>{qRows.splice(+b.dataset.i,1);$('#qrows').innerHTML=qRowsHtml();},
  editPkg:b=>pkgForm(b.dataset.id),
  delPkg:b=>{ if(confirm('حذف هذه الباقة؟')) return savePackages(cfg().packages.filter(p=>p.id!==b.dataset.id),'تم الحذف'); },
  addPk:()=>{pkRows.push({code:'S01',qty:1});$('#pkrows').innerHTML=pkRowsHtml();},
  delPk:b=>{pkRows.splice(+b.dataset.i,1);$('#pkrows').innerHTML=pkRowsHtml();},
  enablePush:async()=>{ await syncPush(true); render(); toast('تم تفعيل الإشعارات'); },
  delClient:b=>confirmRun('حذف العميل وكل بطاقاته ومهامه غير المنجزة؟ المهام المنجزة تبقى في كشوف الموظفين.','delete_client',{id:b.dataset.id},'#/clients'),
  newCard:b=>cardForm(null,b.dataset.kind,b.dataset.client),
  editCard:b=>cardForm(b.dataset.id),
  delCard:b=>confirmRun('حذف البطاقة ومهامها غير المنجزة؟','delete_card',{id:b.dataset.id}),
  addRow:()=>{rows.push({employee_id:'',service:'S01',qty:1,fee:defaultFee('','S01',1),status:'todo'});$('#assign').innerHTML=assignRows();},
  delRow:b=>{ const r=rows[b.dataset.i]; if(r.id&&r.status==='done'&&!confirm('هذه مهمة منجزة وحذفها يغيّر رصيد الموظف. متابعة؟'))return; rows.splice(+b.dataset.i,1);$('#assign').innerHTML=assignRows();},
  editPricing:b=>pricingForm(b.dataset.id),
  addExtra:()=>{extras.push({code:'S08',qty:1});$('#extras').innerHTML=extraRows();},
  delExtra:b=>{extras.splice(+b.dataset.i,1);$('#extras').innerHTML=extraRows();},
  editUser:b=>userForm(b.dataset.id),
  delUser:b=>confirmRun('حذف حساب الموظف؟','delete_user',{id:b.dataset.id},'#/team'),
  editTask:b=>taskForm(b.dataset.id,b.dataset.emp),
  status:b=>run('task_status',{id:b.dataset.id,status:b.dataset.s}),
  delTask:b=>{ if(confirm('حذف المهمة؟')) return run('delete_task',{id:b.dataset.id},'تم الحذف').then(closeSheet); },
  pay:b=>payForm(b.dataset.id),
  delPay:b=>confirmRun('حذف هذه الدفعة؟ سيعود مبلغها إلى رصيد الموظف.','delete_payment',{id:b.dataset.id}),
  backup:()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(D,null,1)],{type:'application/json'})); a.download=`focus-backup-${today()}.json`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000); }
};

const F = {
  login:async(f,v)=>{ const r=await api('login',{username:v.username,password:v.password}); setToken(r.token); location.hash=''; render(); await load(); },
  password:async(f,v)=>{ await api('change_password',v); f.reset(); toast('تم تغيير كلمة المرور'); },
  client:async(f,v)=>{
    const id=f.dataset.id, old=id?client(id).data:{brief:{},pricing:{extras:[{code:'S09',qty:1},{code:'S10',qty:1}]}};
    const data={...old,name:v.name.trim(),phone:v.phone,month:v.month,counts:{posts:num(v.posts),reels:num(v.reels),stories:num(v.stories)},hasWebsite:v.hasWebsite==='1',websiteUrl:v.websiteUrl,assignee:v.assignee};
    const r=await run('save_client',{id,data}); UI.month=''; closeSheet(); location.hash='#/client/'+r.id;
  },
  quote:async(f,v)=>{
    const id=f.dataset.id, old=id?client(id).data:{type:'quote',quote:{date:today(),currency:'usd',rate:''}};
    const items=qRows.map(x=>({name:x.name.trim(),qty:num(x.qty)})).filter(x=>x.name&&x.qty>0);
    if(!items.length) throw new Error('أضف بنداً واحداً على الأقل');
    if(v.end<v.start) throw new Error('تاريخ الانتهاء قبل تاريخ البدء');
    const p=cfg().packages.find(x=>x.id===v.packageId);
    const quote={...old.quote,packageId:v.packageId,packageName:p?(p.ar||p.id):(v.packageId?old.quote.packageName:''),items,price:num(v.price),discount:num(v.discount),final:num(v.final),
      basis:v.basis,start:v.start,end:v.end,duration:v.duration.trim(),location:v.location.trim(),notes:v.notes.trim()};
    const r=await run('save_client',{id,data:{...old,name:v.name.trim(),phone:v.phone,quote}}); UI.list='quotes'; closeSheet(); location.hash='#/client/'+r.id;
  },
  pkg:async(f,v)=>{
    const old=f.dataset.id, list=cfg().packages.slice();
    const items=pkRows.filter(e=>num(e.qty)>0).map(e=>[e.code,num(e.qty)]);
    if(!items.length) throw new Error('أضف خدمة واحدة على الأقل');
    const pid=v.code.trim()||old||'P'+Date.now().toString(36).toUpperCase();
    if(pid!==old&&list.some(p=>p.id===pid)) throw new Error('رمز الباقة مستخدم');
    const p={id:pid,ar:v.ar.trim(),approved:v.approved===''?null:num(v.approved),items};
    const i=list.findIndex(x=>x.id===old); if(i<0) list.push(p); else list[i]=p;
    await savePackages(list); closeSheet();
  },
  brief:async(f,v)=>{ const c=client(f.dataset.id); await run('save_client',{id:c.id,data:{...c.data,brief:v}}); },
  pricing:async(f,v)=>{
    const c=client(f.dataset.id);
    const pricing={reelService:v.reelService,postService:v.postService,extras:extras.filter(e=>num(e.qty)>0),discount:num(v.discount),price:v.price===''?null:num(v.price)};
    await run('save_client',{id:c.id,data:{...c.data,pricing}}); closeSheet();
  },
  card:async(f,v)=>{
    const {id,kind,client:cid}=f.dataset, K=KINDS[kind];
    const data={month:v.month,date:v.date,stage:v.stage,type:v.type||'',refUrl:v.refUrl};
    K.fields.forEach(x=>data[x[0]]=v[x[0]]);
    const label=(data.idea||data.details||(data.date?fmtDate(data.date):'')).split('\n')[0].slice(0,50);
    const assigned=rows.filter(r=>r.employee_id);
    if(rows.length&&!assigned.length&&!confirm('لم تختر أي منفذ. حفظ البطاقة دون إسناد؟'))return;
    const tasks=assigned.map(r=>({id:r.id,employee_id:r.employee_id,service:r.service,qty:num(r.qty),fee:num(r.fee),status:r.status,due:v.date,note:r.note||'',title:(service(r.service)||{name:K.one}).name+(label?' — '+label:'')}));
    const p={id,client_id:cid,kind,data,tasks};
    if(newImage) p.image=newImage; else if(v.removeImage) p.image='';
    await run('save_card',p); UI.month=data.month; closeSheet(); render();
  },
  task:async(f,v)=>{
    const id=f.dataset.id, old=id?D.tasks.find(x=>x.id===id):{};
    const s=service(v.service);
    await run('save_task',{id,card_id:f.dataset.card,client_id:f.dataset.card?old.client_id:v.client_id,employee_id:v.employee_id,service:v.service,
      title:v.title.trim()||(s?s.name:'مهمة'),qty:num(v.qty),fee:num(v.fee),due:v.due,note:v.note,status:v.status}); closeSheet();
  },
  user:async(f,v)=>{
    const rates={}; catalog().forEach(s=>{if(v['r_'+s.code]!=='')rates[s.code]=num(v['r_'+s.code]);});
    await run('save_user',{id:f.dataset.id,name:v.name,job:v.job,username:v.username,password:v.password,phone:v.phone,active:v.active==='1',rates}); closeSheet();
  },
  pay:async(f,v)=>{ await run('add_payment',{employee_id:f.dataset.id,amount:Math.round(num(v.amount)*100)/100,paid_on:v.paid_on,note:v.note},'تم تسجيل الدفعة'); closeSheet(); },
  settings:async(f,v)=>{
    const s=cfg();
    const services=s.services.map((x,i)=>({...x,cost:num(v['cost'+i]),price:v['price'+i]===''?null:num(v['price'+i])}));
    await run('save_settings',{data:{margin:Math.min(num(v.margin),95)/100,reserve:num(v.reserve)/100,services,packages:s.packages}});
  }
};

const C = {
  qcur:el=>{ const c=client(el.dataset.id); return saveQuote(c,{currency:el.value}).then(()=>{ if(el.value!=='usd'&&!num(c.data.quote.rate)) toast('أدخل سعر الصرف'); }); },
  qrate:el=>{ const c=client(el.dataset.id), cur=c.data.quote.currency||'usd'; return saveQuote(c,{rate:num(el.value)||'',currency:cur==='usd'&&num(el.value)>0?'syp':cur}); },
  qdates:el=>{ const f=el.form; if(el.name==='start'&&el.value) f.end.value=addMonth(el.value); f.duration.value=duration(f.start.value,f.end.value); },
  qpkg:el=>{
    const p=cfg().packages.find(x=>x.id===el.value); if(!p) return;
    qRows=p.items.map(([c,q])=>({name:service(c)?.name||c,qty:q})); $('#qrows').innerHTML=qRowsHtml();
    const f=el.form; f.price.value=pkgPrice(p); f.discount.value=0; f.final.value=f.price.value;
  },
  month:el=>{UI.month=el.value;render();},
  emp:el=>{UI.emp=el.value;render();},
  fee:el=>{ const f=el.form; if(f.service.value) f.fee.value=defaultFee(f.employee_id.value,f.service.value,f.qty.value); },
  package:el=>{
    const p=cfg().packages.find(x=>x.id===el.value); if(!p) return;
    const c=client(el.dataset.id), counts={posts:0,reels:0,stories:0}, ex=[];
    const has=x=>p.items.some(i=>i[0]===x), postService=!has('S01')&&has('S02')?'S02':'S01', reelService=!has('S04')&&has('S05')?'S05':'S04';
    p.items.forEach(([code,q])=>{ if(code===postService)counts.posts+=q; else if(code===reelService)counts.reels+=q; else if(code==='S03')counts.stories+=q; else ex.push({code,qty:q}); });
    if(!confirm(`تطبيق باقة ${p.ar}: ${counts.posts} بوست، ${counts.reels} ريلز، ${counts.stories} ستوري. متابعة؟`)) return;
    return run('save_client',{id:c.id,data:{...c.data,counts,pricing:{postService,reelService,extras:ex,discount:0,price:p.approved??null}}}).then(closeSheet);
  },
  image:async el=>{
    const file=el.files[0]; if(!file) return;
    const bmp=await createImageBitmap(file), k=Math.min(1,1000/Math.max(bmp.width,bmp.height));
    const cv=document.createElement('canvas'); cv.width=bmp.width*k; cv.height=bmp.height*k;
    const g=cv.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,cv.width,cv.height); g.drawImage(bmp,0,0,cv.width,cv.height);
    newImage=cv.toDataURL('image/jpeg',.75); toast('الصورة جاهزة للحفظ');
  },
  import:async el=>{
    const file=el.files[0]; if(!file) return;
    let j; try{ j=JSON.parse(await file.text()); }catch(e){ throw new Error('ملف غير صالح'); }
    if(!j.settings||!Array.isArray(j.services)) throw new Error('هذا ليس ملف نسخة من نظام التسعير');
    const services=j.services.map(s=>sv(String(s.code),String(s.name),String(s.unit||''),num(s.fl)+num(s.extra),s.override==null||s.override===''?null:num(s.override)));
    const packages=(j.packages||[]).map(p=>({id:String(p.id),ar:String(p.ar||''),approved:p.approved==null||p.approved===''?null:num(p.approved),items:p.items.map(i=>[String(i.code),num(i.qty)])}));
    await run('save_settings',{data:{margin:num(j.settings.margin),reserve:num(j.settings.reserve),services,packages:packages.length?packages:cfg().packages}},'تم استيراد الأسعار');
  }
};

const fail = e => toast(e.message||'حدث خطأ');
const guard = fn => { try{ Promise.resolve(fn()).catch(fail); }catch(e){ fail(e); } };
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');
  if(b){ e.preventDefault(); guard(()=>A[b.dataset.act](b)); }
});
document.addEventListener('submit',e=>{
  e.preventDefault();
  const f=e.target, submit=$('button:not([type=button])',f);
  if(f.dataset.busy) return; f.dataset.busy='1'; if(submit) submit.disabled=true;
  const v=Object.fromEntries(new FormData(f));
  Promise.resolve().then(()=>F[f.dataset.form](f,v)).catch(fail).finally(()=>{delete f.dataset.busy; if(submit) submit.disabled=false;});
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.x) extras[t.dataset.i][t.dataset.x]=t.value;
  if(t.dataset.p) pkRows[t.dataset.i][t.dataset.p]=t.value;
  if(t.dataset.q) qRows[t.dataset.i][t.dataset.q]=t.value;
  if(t.dataset.calc){
    const f=t.form, r=x=>Math.round(x*100)/100;
    if(t.dataset.calc==='final'){ if(num(f.final.value)>num(f.price.value)){ f.price.value=f.final.value; f.discount.value=0; } else f.discount.value=r(num(f.price.value)-num(f.final.value)); }
    else f.final.value=r(Math.max(num(f.price.value)-num(f.discount.value),0));
  }
  if(t.dataset.r){
    const r=rows[t.dataset.i]; r[t.dataset.r]=t.value;
    if(['employee_id','service','qty'].includes(t.dataset.r)){ r.fee=defaultFee(r.employee_id,r.service,r.qty); $(`[data-r="fee"][data-i="${t.dataset.i}"]`).value=r.fee; }
  }
});
document.addEventListener('change',e=>{ const t=e.target, k=t.dataset.change; if(k) guard(()=>C[k](t)); });
addEventListener('hashchange',()=>{ UI.month=''; UI.tab='open'; UI.plan='plan'; closeSheet(); render(); });
document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&D&&$('#sheet').hidden&&Date.now()-lastLoad>30000&&!document.activeElement.matches('input,textarea,select')) load().catch(fail); });

if('serviceWorker' in navigator){
  navigator.serviceWorker.register('sw.js').catch(()=>{});
  navigator.serviceWorker.addEventListener('message',e=>{ if(e.data==='fs-refresh'&&D&&$('#sheet').hidden) load().catch(fail); });
}
render();
if(CFG.url&&CFG.key&&token()) load().catch(e=>{ fail(e); if(token()) $('#app').innerHTML=`<div class="wrap login"><div class="empty">${esc(e.message)}</div>${btn('refresh','refresh','إعادة المحاولة','pri block')}${sign()}</div>`; });
