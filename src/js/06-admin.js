

/* ============ Distributions Page (التوزيعات) ============ */
/* ============ Combined Page: الطلبات والتوزيعات والإداريات ============ */
let distSubTab = 'adminReq';
let reportsSubTab = 'rep';

/* ---- Excel import (SheetJS) ---- */
/* مكتبة SheetJS تأتي من شبكة توصيل خارجية. إن تعذّر تحميلها (انقطاع
   الإنترنت أو حجب الشبكة) كانت أزرار Excel تموت صامتة بلا أي إشعار:
   ReferenceError في الكواليس والمستخدم يظنّ الزرّ معطوبًا. */
/* تُحمَّل مكتبة Excel عند الحاجة فقط (≈900KB) — أول استخدام يجلبها، وتُجلب بهدوء بعد فتح النظام بقليل */
let __xlsxP = null;
function loadXlsx(){
  if(typeof XLSX !== 'undefined' && XLSX && XLSX.utils) return Promise.resolve(true);
  if(__xlsxP) return __xlsxP;
  return (__xlsxP = new Promise(res=>{
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
    sc.onload = ()=>res(true); sc.onerror = ()=>{ __xlsxP = null; res(false); };
    document.head.appendChild(sc);
  }));
}
function withXlsx(fn){
  return function(...a){
    if(typeof XLSX !== 'undefined' && XLSX && XLSX.utils) return fn.apply(this, a);
    toast('جارٍ تجهيز Excel…');
    return loadXlsx().then(()=>fn.apply(this, a));
  };
}
setTimeout(()=>{ try{ (window.requestIdleCallback||setTimeout)(()=>loadXlsx()); }catch(e){} }, 9000);
function xlsxReady(){
  if(typeof XLSX !== 'undefined' && XLSX && XLSX.utils) return true;
  toast('تعذّر تحميل مكتبة Excel — تحقّق من الاتصال بالإنترنت ثم أعد المحاولة');
  return false;
}
/* يزيل محارف العزل الاتجاهي (LRI/PDI) قبل التصدير لملفات Excel */
function stripBidi(v){
  return (v===null||v===undefined) ? v : String(v).replace(/[\u2066-\u2069\u200E\u200F]/g,'');
}
/* يحوّل خلية HTML إلى نص نظيف قبل كتابتها في Excel */
function xlText(v){
  if(typeof v!=='string' || v.indexOf('<')===-1) return v;
  return v.replace(/<br\s*\/?>/gi,' ')
    .replace(/مكان التنفيذ:/g,'— مكان التنفيذ:')
    .replace(/<[^>]+>/g,' ')
    .replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>')
    .replace(/&quot;/g,'"').replace(/&#39;/g,"'")
    .replace(/\s+/g,' ').trim();
}
var exportToExcel = withXlsx(function exportToExcel_(filename, headers, rows, titleAr){
  if(!xlsxReady()) return;
  const now = new Date();
  const dateStr = fmtDate(todayStr());
  const timeStr = now.toLocaleTimeString('ar-QA-u-nu-latn', {hour:'2-digit', minute:'2-digit'});
  const aoa = [];
  if(titleAr){ aoa.push([titleAr]); aoa.push([stripBidi(`تاريخ التصدير: ${dateStr}    وقت التصدير: ${timeStr}`)]); aoa.push([]); }
  aoa.push(headers.map(stripBidi));
  rows.forEach(r=>aoa.push(r.map(v=>stripBidi(xlText(v)))));
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = headers.map(()=>({wch:18}));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'بيانات');
  XLSX.writeFile(wb, filename);
});
var exportToExcelMultiSheet = withXlsx(function exportToExcelMultiSheet_(filename, sheets, titleAr){
  // sheets: [{name, headers, rows}]
  if(!xlsxReady()) return;
  const now = new Date();
  const dateStr = fmtDate(todayStr()), timeStr = now.toLocaleTimeString('ar-QA-u-nu-latn', {hour:'2-digit', minute:'2-digit'});
  const wb = XLSX.utils.book_new();
  sheets.forEach(s=>{
    const aoa = [];
    if(titleAr){ aoa.push([titleAr]); aoa.push([stripBidi(`تاريخ التصدير: ${dateStr}    وقت التصدير: ${timeStr}`)]); aoa.push([]); }
    aoa.push(s.headers.map(stripBidi));
    s.rows.forEach(r=>aoa.push(r.map(v=>stripBidi(xlText(v)))));
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = s.headers.map(()=>({wch:18}));
    XLSX.utils.book_append_sheet(wb, ws, (s.name||'بيانات').slice(0,31));
  });
  XLSX.writeFile(wb, filename);
});
/* حذف المكرر: مدارس، مشرفون، أرقام، بريد */
/* دمج المدارس التي تحمل الاسم نفسه مع مشرفيها — بلا تكرار */
/* ══════════ دمج المدارس ══════════ */
const _mzNz = s => String(s||'').replace(/[\u064B-\u0652\u0640]/g,'')
  .replace(/[أإآا]/g,'ا').replace(/[ىي]/g,'ي').replace(/ة/g,'ه')
  .replace(/[\-–—_.,،()]/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
const _mzDigits = s => String(s||'').replace(/\D/g,'');
function downloadBackupFile(){
  try{
    const src = __archMode ? Object.assign({}, state, {orders: __archMode.savedOrders, auditLog: __archMode.savedAudit}) : state;
    const blob = new Blob([JSON.stringify(src, null, 2)], {type:'application/json'});
    try{ localStorage.setItem('backup_dl_at', new Date().toISOString()); }catch(e){}
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `نسخة-احتياطية-${todayStr()}.json`;
    a.click(); URL.revokeObjectURL(a.href);
    toast('تم تنزيل النسخة الاحتياطية');
  }catch(e){ toast('تعذّر التنزيل: '+e.message); }
}
/* ══════════════════════════════════════════════════════════════════
   استرجاع السجلات المفقودة بالدمج (لا يمسح شيئًا)
   ──────────────────────────────────────────────────────────────────
   للحالة التي تُدخل فيها بيانات على جهاز ثم لا تظهر لأن جهازًا آخر
   كتب نسخة أقدم فوقها. النسخة الاحتياطية المحلية في ذلك الجهاز
   ما زالت تحملها، فنُضيف منها ما هو مفقود فقط.
   ══════════════════════════════════════════════════════════════════ */
const RECOVER_COLLECTIONS = ['orders','schools','trainers','users','fields','programTypes',
  'placeTypes','venues','adminRequestsList','trainerRequests','quranActivities','tasks'];
const RECOVER_LABEL = { orders:'فعالية', schools:'جهة/مدرسة', trainers:'مقدّم مبادرة',
  users:'مستخدم', fields:'مجال', programTypes:'مسار', placeTypes:'نوع مكان', venues:'مكان تنفيذ',
  adminRequestsList:'طلب إداري', trainerRequests:'طلب مقدّم', quranActivities:'نشاط قرآني', tasks:'مهمة' };


/* ══════════════════════════════════════════════════════════════════
   سجل التعديلات — من فعل ماذا ومتى
   ══════════════════════════════════════════════════════════════════ */
const AUDIT_LABEL = { create:'إنشاء', edit:'تعديل', delete:'حذف', cancel:'إلغاء', uncancel:'تراجع عن الإلغاء',
  postpone:'ترحيل', status:'تغيير حالة الإنجاز', evaluate:'تقييم', duplicate:'نسخ', series:'سلسلة أسبوعية',
  move:'تعديل التاريخ', archive:'أرشفة' };
const AUDIT_TONE = { create:'ok', duplicate:'ok', series:'ok', move:'info', archive:'warn', edit:'info', status:'info', evaluate:'info',
  postpone:'warn', cancel:'warn', uncancel:'info', delete:'dan' };
const AUDIT_MAX = 1500;
function logAudit(action, o, note, noSave){
  try{
    if(!state) return;
    if(!Array.isArray(state.auditLog)) state.auditLog = [];
    state.auditLog.push({
      id: uid(), at: Date.now(), action,
      user: currentUser ? (currentUser.displayName || currentUser.username) : '—',
      orderId: o ? o.id : '', serial: o ? (o.serial||'') : '', title: o ? (o.title||'') : '',
      note: note || ''
    });
    if(state.auditLog.length > AUDIT_MAX) state.auditLog = state.auditLog.slice(-AUDIT_MAX);
    if(!noSave) saveState();
  }catch(e){ console.warn('audit', e); }
}
function auditCardHtml(){
  const list = (state.auditLog||[]).slice().sort((a,b)=>b.at-a.at);
  const rows = list.slice(0,150);
  const fmtAt = t => { const d=new Date(t); return `${fmtDate(dateToISO(d))} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
  return `<div class="card">
    <h2>${icon('history',15)} سجل التعديلات
      <span style="display:inline-flex;gap:6px;align-items:center;">
        <span class="helper">${list.length} عملية مسجّلة</span>
        <button class="icon-btn" onclick="exportAuditLog()" title="تنزيل Excel" aria-label="تنزيل Excel" style="width:28px;height:28px;padding:0;">${icon('sheet',14)}</button>
      </span></h2>
    ${rows.length ? `<div class="tbl-scroll" style="max-height:360px;overflow:auto;"><table class="set-table audit-tbl"><thead><tr>
      <th>الوقت</th><th>المستخدم</th><th>العملية</th><th>أمر التكليف</th><th style="text-align:right;">الفعالية</th><th style="text-align:right;">تفاصيل</th>
    </tr></thead><tbody>
      ${rows.map(r=>`<tr>
        <td style="direction:ltr;">${fmtAt(r.at)}</td>
        <td>${escapeHtml(r.user||'—')}</td>
        <td><span class="st st-${({ok:'done',info:'new',warn:'hold',dan:'late'})[AUDIT_TONE[r.action]]||'new'}">${escapeHtml(AUDIT_LABEL[r.action]||r.action)}</span></td>
        <td>${r.serial?`<span class="badge">${escapeHtml(String(r.serial))}</span>`:'—'}</td>
        <td style="text-align:right;">${r.orderId && state.orders.some(o=>o.id===r.orderId)
          ? `<a href="#" onclick="viewOrderReadOnly('${r.orderId}');return false;">${escapeHtml(r.title||'')}</a>` : escapeHtml(r.title||'')}</td>
        <td style="text-align:right;">${escapeHtml(r.note||'')}</td>
      </tr>`).join('')}
    </tbody></table></div>` : `<div class="empty-state">لا توجد عمليات مسجّلة بعد — يبدأ التسجيل من الآن</div>`}
  </div>`;
}
function exportAuditLog(){
  const list = (state.auditLog||[]).slice().sort((a,b)=>b.at-a.at);
  if(!list.length){ toast('السجل فارغ'); return; }
  exportToExcel('سجل_التعديلات.xlsx', ['الوقت','المستخدم','العملية','أمر التكليف','الفعالية','تفاصيل'],
    list.map(r=>[new Date(r.at).toLocaleString('ar-QA-u-nu-latn'), r.user, AUDIT_LABEL[r.action]||r.action, r.serial, r.title, r.note]),
    'سجل التعديلات');
}


/* ── بدائل مؤقتة: الدوال الحقيقية في حزمة «admin» تُحمَّل عند الحاجة ── */
function renderStatsPage(...a){ return __lazyCall('admin','renderStatsPage',a); }
function renderResultsPage(...a){ return __lazyCall('admin','renderResultsPage',a); }
function renderDistributionsPage(...a){ return __lazyCall('admin','renderDistributionsPage',a); }
function renderTrainerPortalPage(...a){ return __lazyCall('admin','renderTrainerPortalPage',a); }
function renderApprovalsPage(...a){ return __lazyCall('admin','renderApprovalsPage',a); }
function renderSettingsPage(...a){ return __lazyCall('admin','renderSettingsPage',a); }
function editSchool(...a){ return __lazyCall('admin','editSchool',a); }
function editSupervisor(...a){ return __lazyCall('admin','editSupervisor',a); }
