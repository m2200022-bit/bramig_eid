/* ══════════════════════════════════════════════════════════════════
   تعديل وترحيل أوامر التكليف بالإصدارات
   • الرقم وتاريخ الإصدار الأصلي ثابتان؛ كل تعديل = إصدار جديد (1، 2، 3…)
   • النسخ السابقة محفوظة كما هي (o.versions) ولا تُحذف ولا يُكتب فوقها
   • سجل كامل لكل تعديل (o.changeLog): الوقت، المستخدم، النوع، القيم، السبب
   • الحالات: ساري، معدل، مُرحّل، ملغى، منفذ
   ══════════════════════════════════════════════════════════════════ */
const AMEND_FIELDS = [
  ['title','عنوان المبادرة', v=>v||'—'],
  ['date','تاريخ المبادرة', v=>v?fmtDateRaw(v):'—'],
  ['dateTo','تاريخ الانتهاء', v=>v?fmtDateRaw(v):'—'],
  ['timeFrom','وقت البداية', v=>v||'—'],
  ['timeTo','وقت النهاية', v=>v||'—'],
  ['fieldId','المجال', v=>{ const f=(state.fields||[]).find(x=>x.id===v); return f?f.name:'—'; }],
  ['programTypeId','اسم النشاط / البرنامج', v=>{ const f=(state.programTypes||[]).find(x=>x.id===v); return f?f.name:'—'; }],
  ['schoolId','الجهة الطالبة', v=>{ const s=(state.schools||[]).find(x=>x.id===v); return s?s.name:'—'; }],
  ['supervisorId','المشرف', (v,o)=>{ const s=(state.schools||[]).find(x=>x.id===o.schoolId); const p=s&&(s.supervisors||[]).find(x=>x.id===v); return p?p.name:'—'; }],
  ['trainerIds','مقدّم المبادرة', v=>(v||[]).map(id=>{ const t=(state.trainers||[]).find(x=>x.id===id); return t?t.name:''; }).filter(Boolean).join('، ')||'—'],
  ['participantsCount','عدد المستهدفين', v=>v||'—'],
  ['venue','مكان التنفيذ', v=>v||'—'],
  ['adminRequests','الطلبات الإدارية', v=>(v||[]).map(id=>{ const r=(state.adminRequestsList||[]).find(x=>x.id===id); return r?r.name:id; }).join('، ')||'—'],
  ['resourceIds','الموارد', v=>(v||[]).map(id=>{ const r=(state.resources||[]).find(x=>x.id===id); return r?r.name:id; }).join('، ')||'—'],
];
const AMEND_SKIP = ['versions','changeLog','lastAmend'];
function amendSnap(o){ const c = JSON.parse(JSON.stringify(o)); AMEND_SKIP.forEach(k=>delete c[k]); return c; }
function amendDiff(a, b){
  const out = [];
  AMEND_FIELDS.forEach(([k,label,fmt])=>{
    const va = a[k], vb = b[k];
    const same = Array.isArray(va)||Array.isArray(vb) ? JSON.stringify([...(va||[])].sort())===JSON.stringify([...(vb||[])].sort()) : String(va==null?'':va)===String(vb==null?'':vb);
    if(!same){
      if(k==='dateTo' && ((!va || va===a.date) && (!vb || vb===b.date))) return;   /* يوم واحد في الحالتين */
      out.push({key:k, label, old:String(fmt(va,a)), new:String(fmt(vb,b))});
    }
  });
  return out;
}
/* يُسجَّل بعد تطبيق التغيير على o؛ before = نسخة ما قبل التغيير */
function amendRecord(o, before, type, reason){
  const changes = amendDiff(before, o);
  if(!changes.length) return null;
  const at = nowStamp(), by = curUserName();
  o.issuedAt = o.issuedAt || before.issuedAt || before.createdAt || null;   /* تاريخ الإصدار الأصلي ثابت */
  const vPrev = before.version || 1;
  o.versions = (o.versions||[]).concat([{ v: vPrev, at, by, data: amendSnap(before) }]);
  o.version = vPrev + 1;
  const isMove = changes.some(c=>c.key==='date');
  const entry = { v:o.version, at, by, type: type || (isMove?'ترحيل':'تعديل'), reason: String(reason||'').trim(), changes,
    fromDate: before.date, toDate: o.date };
  o.changeLog = (o.changeLog||[]).concat([entry]);
  o.lastAmend = entry;
  logAudit('amend', o, `${entry.type} — الإصدار ${o.version}: ${changes.map(c=>c.label).join('، ')} — السبب: ${entry.reason}`);
  return entry;
}
function orderDocStatus(o){
  if(isCancelledOrder(o)) return {k:'cancel', l:'ملغى'};
  if(o.completionStatus==='تم') return {k:'done', l:'منفذ'};
  if(o.status==='postponed' || (o.lastAmend && o.lastAmend.type==='ترحيل')) return {k:'moved', l:'مُرحّل'};
  if((o.version||1) > 1) return {k:'amended', l:'معدل'};
  return {k:'valid', l:'ساري'};
}
function askAmendReason(title, hint){
  for(;;){
    const r = prompt(`${title}\n\nسبب التعديل إلزامي ويُحفظ في سجل أمر التكليف:${hint?'\n'+hint:''}`, '');
    if(r===null) return null;
    if(r.trim().length >= 3) return r.trim();
    alert('يرجى كتابة سبب التعديل (3 أحرف على الأقل).');
  }
}
/* عبارة التعديل داخل أمر التكليف المطبوع */
function amendPrintHtml(o){
  const st = orderDocStatus(o), v = o.version || 1;
  const issued = o.issuedAt || o.createdAt;
  const issuedTxt = issued ? fmtDateRaw(typeof issued==='number' ? dateToISO(new Date(issued)) : String(issued).slice(0,10)) : '';
  let box = '';
  const la = o.lastAmend;
  if(la && v > 1 && !o.__oldVersion){
    const moved = la.changes.find(c=>c.key==='date');
    const others = la.changes.filter(c=>!['date','dateTo'].includes(c.key));
    const parts = [];
    if(moved) parts.push(`تم ترحيل موعد الفعالية من <b>${escapeHtml(moved.old)}</b> إلى <b>${escapeHtml(moved.new)}</b>`);
    others.forEach(c=>parts.push(`${escapeHtml(c.label)}: من «${escapeHtml(c.old)}» إلى «${escapeHtml(c.new)}»`));
    box = `<div class="ao-amend"><b>تعديل على أمر التكليف (الإصدار ${v}):</b> ${parts.join('؛ ')}${moved && !others.length ? '، وتبقى بقية بيانات أمر التكليف دون تغيير.' : '، وتبقى بقية البيانات دون تغيير.'}
      ${la.reason?`<div class="r">سبب التعديل: ${escapeHtml(la.reason)}</div>`:''}</div>`;
  }
  if(o.__oldVersion) box = `<div class="ao-amend old"><b>نسخة سابقة — الإصدار ${v}</b> (استُبدلت بإصدار أحدث، للاطلاع فقط)</div>`;
  const ref = o.refSerial ? `<div class="ao-amend ref">بديل عن أمر التكليف رقم <b>${escapeHtml(String(o.refSerial))}</b> (ملغى)</div>` : '';
  const meta = `<div class="ao-ver"><span>الإصدار <b>${v}</b></span><span>حالة الأمر: <b class="st-${st.k}">${st.l}</b></span>${issuedTxt?`<span>تاريخ الإصدار الأصلي: <b>${issuedTxt}</b></span>`:''}</div>`;
  return meta + box + ref;
}
const AMEND_PRINT_CSS = `<style>
  .ao-ver{display:flex;gap:6mm;justify-content:center;flex-wrap:wrap;font-size:9pt;color:#5B4F55;margin:2mm 0 0;}
  .ao-ver b{color:#231A1E;} .ao-ver .st-cancel{color:#B3261E} .ao-ver .st-done{color:#1E7A46} .ao-ver .st-moved,.ao-ver .st-amended{color:#9A6A00}
  .ao-amend{margin:2.5mm 4mm 0;border:1px solid #F2D79B;background:#FFF8E6;border-radius:2.5mm;padding:2.5mm 4mm;font-size:10pt;line-height:1.7;color:#4A3A10;}
  .ao-amend .r{font-size:9pt;color:#6E5A2A;margin-top:1mm;}
  .ao-amend.old{border-color:#C9C0C4;background:#F4F1F2;color:#5B4F55;text-align:center;}
  .ao-amend.ref{border-color:#CADBF7;background:#EEF4FF;color:#1F3F7A;}
  @media print{ .ao-amend{-webkit-print-color-adjust:exact;print-color-adjust:exact;} }
</style>`;
async function printOrderVersion(id, idx, admin){
  const o = state.orders.find(x=>x.id===id); if(!o) return;
  const ver = (o.versions||[])[idx]; if(!ver) return;
  const snap = Object.assign({}, ver.data, { serial:o.serial, version:ver.v, __oldVersion:true, issuedAt:o.issuedAt||o.createdAt });
  const html = await buildOrderPrintDoc(snap, admin?{}:{showAdminNote:false}, admin?'نسخة الإدارة (كاملة)':'نسخة الجهة الطالبة');
  doPrintDoc(html, true, 'A4', `أمر-تكليف-${o.serial}-الإصدار-${ver.v}`);
}
/* بطاقة الإصدارات وسجل التعديلات في تفاصيل الفعالية */
function amendHistoryHtml(o){
  const vs = o.versions||[], log = o.changeLog||[];
  const st = orderDocStatus(o);
  const rows = log.slice().reverse().map(e=>`<div class="am-row"><div class="h"><b>${escapeHtml(e.type)} — الإصدار ${e.v}</b><span dir="ltr">${escapeHtml(e.at||'')}</span><span>${escapeHtml(e.by||'')}</span></div>
      <ul>${(e.changes||[]).map(c=>`<li>${escapeHtml(c.label)}: <s>${escapeHtml(c.old)}</s> ← <b>${escapeHtml(c.new)}</b></li>`).join('')}</ul>
      ${e.reason?`<div class="r">السبب: ${escapeHtml(e.reason)}</div>`:''}</div>`).join('');
  return `<div class="am"><div class="am-top"><span class="am-st st-${st.k}">${st.l}</span><span>الإصدار الحالي: <b>${o.version||1}</b></span>
      ${vs.length?`<span class="am-vs">النسخ السابقة: ${vs.map((v,i)=>`<button type="button" class="am-v" data-av="${i}">${icon('printer',12)} الإصدار ${v.v}</button>`).join('')}</span>`:''}</div>
    ${rows || '<div class="am-none">لا توجد تعديلات — أمر التكليف بإصداره الأول.</div>'}</div>`;
}
/* ══ ترحيل: الأيام المتاحة في شهر محدّد لمقدّم/مقدّمي الفعالية ══ */
function postponeAvailHtml(o, month){
  const tids = (o.trainerIds||[]).filter(id=>(state.trainers||[]).some(t=>t.id===id));
  const a = tMin(o.timeFrom), b = tMin(o.timeTo);
  const dur = (a!=null && b!=null && b>a) ? b-a : 60;
  const [Y,M] = month.split('-').map(Number);
  const last = new Date(Y, M, 0).getDate(), today = todayStr();
  const days = [];
  for(let d=1; d<=last; d++){
    const day = `${Y}-${String(M).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    if(day < today) continue;
    if(isOffDay(day)) continue;
    try{ if(checkAcademicDate(day,day).some(x=>x.level==='block')) continue; }catch(e){}
    const S = slotsFor(day, dur, tids.length?tids:null, o.id);
    let starts;
    if(tids.length > 1){
      if(S.length < tids.length) starts = [];
      else starts = S[0].starts.filter(x=>S.every(r=>r.starts.includes(x)));
    } else starts = [...new Set(S.flatMap(r=>r.starts))].sort((x,y)=>x-y);
    /* الوقت الأصلي قد يكون خارج ساعات العمل المعرّفة: نفحصه مباشرة */
    let origFree = false;
    if(a!=null){
      origFree = (tids.length?tids:[]).every(t=>!trainerLeaveOn(t,day,day) && trBusy(t,day,o.id).every(([x,y])=> a+dur <= x || a >= y));
      if(!tids.length) origFree = false;
    }
    if(starts.length || origFree) days.push({day, starts, origFree});
  }
  const tn = tids.map(id=>{ const t=state.trainers.find(x=>x.id===id); return t?t.name:''; }).join('، ');
  return `<div class="pp-h">${icon('calendar',14)} الأيام المتاحة لـ <b>${escapeHtml(tn||'المقدّمين')}</b> في ${escapeHtml(ppMonthName(M))} ${Y} <small>(مدة الفعالية ${durTxt(dur)})</small></div>
    ${days.length ? `<div class="pp-days">${days.map(x=>`<div class="pp-d"><b>${escapeHtml(dayNameOf(x.day))} ${Number(x.day.slice(8))}/${Number(x.day.slice(5,7))}</b><span>
        ${x.origFree?`<button type="button" class="orig" data-pd="${x.day}" data-pt="${a}" title="نفس وقت الفعالية الأصلي">${tStr(a)} (الوقت الأصلي)</button>`:''}
        ${x.starts.filter(s=>!(x.origFree && s===a)).slice(0,6).map(s=>`<button type="button" data-pd="${x.day}" data-pt="${s}">${tStr(s)}</button>`).join('')}</span></div>`).join('')}</div>`
      : `<div class="pp-none">${icon('alert',14)} لا توجد أيام متاحة لهذا المقدّم في هذا الشهر — جرّب شهرًا آخر</div>`}`;
}
function ppMonthName(m){ return ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'][m-1]; }
function isOffDay(d){ const w = new Date(d+'T00:00:00').getDay(); return w===5 || w===6; }
function injectPostponeAvail(o){
  const dEl = document.getElementById('mf_date'); if(!dEl || document.getElementById('ppAvail')) return;
  const fc = document.getElementById('modalFields'); if(!fc) return;
  const mb = document.getElementById('modalBox'); if(mb) mb.style.maxWidth = '760px';
  const box = document.createElement('div'); box.id = 'ppAvail'; box.className = 'pp-avail';
  const base = (o.date && o.date >= todayStr()) ? o.date : todayStr();
  const months = []; { let [y,m] = base.split('-').map(Number); for(let i=0;i<6;i++){ months.push(`${y}-${String(m).padStart(2,'0')}`); m++; if(m>12){ m=1; y++; } } }
  box.innerHTML = `<div class="pp-top"><span>${icon('sparkles',14)} اختر شهر الترحيل لعرض الأيام المتاحة للمقدّم:</span>
    <span class="pk-seg">${months.map((mm,i)=>`<button type="button" data-pm="${mm}" class="${i===0?'on':''}">${ppMonthName(+mm.slice(5))}</button>`).join('')}</span></div><div id="ppList"></div>`;
  fc.parentNode.insertBefore(box, fc.nextSibling);
  const draw = mm=>{ box.querySelector('#ppList').innerHTML = postponeAvailHtml(o, mm);
    box.querySelectorAll('[data-pd]').forEach(b=>b.onclick=()=>{
      const st = +b.dataset.pt, a=tMin(o.timeFrom), bb=tMin(o.timeTo), dur=(a!=null&&bb!=null&&bb>a)?bb-a:60;
      const set=(id,v)=>{ const el=document.getElementById(id); if(el){ el.value=v; el.dispatchEvent(new Event('change',{bubbles:true})); } };
      set('mf_date', b.dataset.pd); set('mf_timeFrom', tStr(st)); set('mf_timeTo', tStr(st+dur));
      box.querySelectorAll('[data-pd]').forEach(x=>x.classList.toggle('on', x===b));
      const r = document.getElementById('mf_reason'); if(r) r.focus();
    }); };
  box.querySelectorAll('[data-pm]').forEach(b=>b.onclick=()=>{ box.querySelectorAll('[data-pm]').forEach(x=>x.classList.toggle('on',x===b)); draw(b.dataset.pm); });
  draw(months[0]);
}
/* ══ فعالية بديلة عن أمر ملغى: رقم جديد مع الإشارة للأمر السابق ══ */
function createReplacementOrder(id){
  const o = state.orders.find(x=>x.id===id); if(!o) return;
  window.__replaceRef = {serial:o.serial, id:o.id};
  window.__prefill = { title:o.title, programId:o.programId, schoolId:o.schoolId, trainerId:(o.trainerIds||[])[0], count:o.participantsCount, timeFrom:o.timeFrom, timeTo:o.timeTo,
    note:`بديل عن أمر التكليف رقم ${o.serial} (ملغى)`, contact:'', schoolName:'' };
  try{ closeModal(); }catch(e){}
  editingOrderId = null; currentPage = 'newOrder'; render();
  setTimeout(()=>{ const set=(i,v)=>{ const el=document.getElementById(i); if(el&&v){ el.value=v; el.dispatchEvent(new Event('change',{bubbles:true})); } };
    set('f_field', o.fieldId); set('f_ptype', o.programTypeId); }, 200);
  toast(`فعالية بديلة عن الأمر ${o.serial} — سيصدر لها رقم جديد`);
}

/* الإلغاء النهائي: تُسجَّل الحالة والسبب في سجل الأمر — الأمر لا يُحذف */
(function(){
  if(typeof markCancelled !== 'function') return;
  const _mc = markCancelled;
  markCancelled = function(o, reason){
    const was = isCancelledOrder(o);
    const r = _mc.apply(this, arguments);
    try{ if(!was){ const e = { v:o.version||1, at:nowStamp(), by:curUserName(), type:'إلغاء', reason:String(reason||'').trim(),
        changes:[{key:'status', label:'حالة أمر التكليف', old:'ساري', new:'ملغى'}] };
      o.changeLog = (o.changeLog||[]).concat([e]); } }catch(e){}
    return r;
  };
})();
/* ══ شريط سفلي للجوال (تطبيق الآيفون): أيقونات الصفحات الرئيسية دائمًا ظاهرة ══ */
const MOB_TABS = [['home','الرئيسية','home'],['ordersList','الطلبات','clipboard'],['newOrder','طلب جديد','plus'],['schedule','المقدّمون','calendar'],['trainerPortal','بوابتي','user'],['settings','الإعدادات','settings']];
function mobTabsSync(){
  const app = document.getElementById('app'); if(!app || !document.getElementById('sideNav')) { const o=document.getElementById('mobTabs'); if(o) o.remove(); return; }
  let bar = document.getElementById('mobTabs');
  const avail = MOB_TABS.filter(t=>document.querySelector(`#sideNav [data-page="${t[0]}"]`)).slice(0,4);
  const key = avail.map(t=>t[0]).join(',');
  if(!bar || bar.dataset.k !== key){
    if(bar) bar.remove();
    bar = document.createElement('nav'); bar.id = 'mobTabs'; bar.dataset.k = key; bar.setAttribute('aria-label','التنقل السريع');
    bar.innerHTML = avail.map(t=>`<button type="button" data-mt="${t[0]}" class="${t[0]==='newOrder'?'mt-new':''}">${icon(t[2],20)}<span>${t[1]}</span></button>`).join('')
      + `<button type="button" data-mt="__more">${icon('menu',20)}<span>المزيد</span></button>`;
    document.body.appendChild(bar);
    bar.querySelectorAll('[data-mt]').forEach(b=>b.onclick=()=>{
      const id = b.dataset.mt, sn = document.getElementById('sideNav');
      if(id==='__more'){ sn.classList.toggle('open'); return; }
      sn.classList.remove('open');
      const it = document.querySelector(`#sideNav [data-page="${id}"]`); if(it) it.click(); else { currentPage = id; render(); }
      window.scrollTo(0,0);
    });
  }
  bar.querySelectorAll('[data-mt]').forEach(b=>b.classList.toggle('on', b.dataset.mt===currentPage));
}
(function(){
  if(typeof render!=='function') return;
  const _r = render;
  render = function(){ const r = _r.apply(this, arguments); try{ mobTabsSync(); }catch(e){} return r; };
})();
