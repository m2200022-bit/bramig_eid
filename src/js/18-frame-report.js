/* ══════════════════════════════════════════════════════════════════
   الشكل الموحّد للتقارير — نمط «جدول التقديرات» المدمج
   • رأس: شعار المؤسسة يمينًا، اسم المؤسسة وسطًا، شعار المركز يسارًا
   • إطار عنابي لكل قسم وعنوانه على حافته العلوية
   • جدول بخلايا مستديرة منفصلة (رأس عنابي، خلية الفعالية بيج)
   • فاصل منقّط ذهبي عند تغيّر اليوم، وشريط ملخص عنابي
   • تذييل: المؤسسة — المركز — القسم + تاريخ الإصدار + صفحة X من Y
   طبقة عرض فقط: لا تغيّر مصدر البيانات ولا الحسابات
   ══════════════════════════════════════════════════════════════════ */
const FRX = { m:'#7a1c3b', md:'#4f0f25', bg:'#f5e9da', b1:'#2a63c4', b2:'#163a7d', ok:'#1f9d62', mu:'#6b7185', g:'#b8914a' };
const FRP_MARK = '<!--FRP-->';
const FRX_IC = {
  cal:'<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/></svg>',
  clock:'<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.4 2.2"/></svg>',
  wa:'<svg viewBox="0 0 24 24" width="13" height="13" fill="#1f9d62"><path d="M12 2.2A9.8 9.8 0 0 0 3.6 17l-1.3 4.8 4.9-1.3A9.8 9.8 0 1 0 12 2.2zm0 17.8a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1 1 12 20zm4.4-6c-.2-.1-1.4-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.2-.2-.5-.3z"/></svg>',
  ok:'<svg viewBox="0 0 24 24" width="16" height="16"><circle cx="12" cy="12" r="11" fill="#1f9d62"/><path d="M7 12.4l3.2 3.1L17 8.8" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
const FRX_CSS_OLD = `
.frx{direction:rtl;font-family:'Lusail','Tajawal',Arial,sans-serif;color:#2b2230;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
.frx *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
.frx a{color:inherit;text-decoration:none;}
.frx-hd{display:flex;align-items:center;justify-content:center;gap:28px;padding:4px 0 12px;}
.frx-lg{flex:none;width:84px;height:84px;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#fff;border:1.5px solid #eadfd9;}
.frx-lg img{width:100%;height:100%;object-fit:contain;}
.frx-lg.ph{border:1.5px dashed #c9b7bd;color:#a8939a;font-size:10px;text-align:center;line-height:1.4;padding:6px;font-family:'Tajawal',Arial;}
.frx-org{text-align:center;font-family:'Tajawal',Arial;}
.frx-org b{display:block;font-size:24px;font-weight:800;color:${FRX.m};line-height:1.25;}
.frx-org i{display:block;width:150px;height:1.5px;background:${FRX.g};margin:6px auto;}
.frx-org span{font-size:13.5px;color:#4a3d44;}
.frx-kp{display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin:0 0 14px;}
.frx-kp span{border:1.5px solid ${FRX.m};border-radius:12px;padding:4px 12px;font-family:'Tajawal',Arial;font-size:12.5px;color:#4a3d44;}
.frx-kp b{color:${FRX.m};font-size:15px;margin-inline-start:4px;}
.frx-fr{position:relative;border:2px solid ${FRX.m};border-radius:26px;padding:26px 14px 14px;margin:22px 0 16px;break-inside:auto;}
.frx-tt{position:absolute;top:0;left:50%;transform:translate(-50%,-55%);background:#fff;padding:0 16px;white-space:nowrap;max-width:92%;overflow:hidden;text-overflow:ellipsis;
  font-family:'Tajawal',Arial;font-weight:800;font-size:22px;color:${FRX.m};line-height:1.3;}
.frx-t{width:100%;border-collapse:separate;border-spacing:10px 8px;margin:-8px 0 0;table-layout:fixed;}
.frx-t thead{display:table-header-group;}
.frx-t th{background:${FRX.m};color:#fff;font-family:'Tajawal',Arial;font-weight:800;font-size:14px;border-radius:14px;padding:9px 8px;text-align:center;}
.frx-t td{background:#fff;border:1.5px solid ${FRX.m};border-radius:14px;padding:8px 10px;text-align:center;vertical-align:middle;font-size:13px;}
.frx-t tr{break-inside:avoid;page-break-inside:avoid;}
.frx-t td.ev{background:${FRX.bg};}
.frx-ev1{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;}
.frx-ev1 b{color:${FRX.m};font-weight:800;font-size:14.5px;font-family:'Tajawal',Arial;}
.frx-no{display:inline-block;min-width:34px;padding:1px 7px;border-radius:7px;color:#fff;font-weight:800;font-size:12px;font-family:'Tajawal',Arial;background:linear-gradient(180deg,${FRX.b1},${FRX.b2});direction:ltr;}
.frx-ev2{display:flex;align-items:center;justify-content:center;gap:4px 12px;flex-wrap:wrap;margin-top:4px;font-size:12px;color:#3d3340;}
.frx-ev2 span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;}
.frx-ev2 svg{color:${FRX.m};flex:none;}
.frx-pl{font-weight:700;color:#2b2230;}
.frx-pl small{display:block;font-weight:400;font-size:11px;color:${FRX.mu};}
.frx-ph{display:inline-flex;align-items:center;gap:5px;margin-top:3px;font-size:12.5px;direction:ltr;unicode-bidi:isolate;font-weight:700;color:#2b2230;}
.frx-na{display:block;margin-top:3px;font-size:11px;color:${FRX.mu};}
.frx-tr{display:flex;flex-direction:column;align-items:center;gap:5px;}
.frx-tr>span{display:flex;flex-direction:column;align-items:center;}
.frx-tr b{display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:13px;}
.frx-tr svg{flex:none;}
.frx-x{display:inline-block;width:16px;height:16px;border-radius:50%;border:1.5px dashed #b9b3bd;}
.frx-dv td{background:transparent!important;border:0!important;padding:0 4px!important;}
.frx-dv div{display:flex;align-items:center;gap:10px;color:${FRX.g};font-family:'Tajawal',Arial;font-weight:700;font-size:12px;}
.frx-dv div:before,.frx-dv div:after{content:"";flex:1;border-top:1.5px dotted ${FRX.g};}
.frx-sum{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:8px 10px 0;background:${FRX.m};color:#fff;border-radius:16px;padding:8px 12px;font-family:'Tajawal',Arial;font-weight:700;font-size:13.5px;break-inside:avoid;}
.frx-sum .n{background:#fff;color:${FRX.m};border-radius:9px;min-width:38px;text-align:center;padding:2px 8px;font-weight:800;font-size:15px;}
.frx-sum .p{margin-inline-start:auto;display:inline-flex;align-items:center;gap:6px;direction:rtl;}
.frx-sum .p bdi{direction:ltr;unicode-bidi:isolate;}
.frx-ft{margin-top:16px;border-top:1.5px solid ${FRX.g};padding-top:7px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-family:'Tajawal',Arial;font-size:11.5px;color:${FRX.mu};}
.frx-ft b{color:${FRX.m};font-weight:700;}
.frx-empty{text-align:center;color:${FRX.mu};padding:26px;border:1.5px dashed #d8c9ce;border-radius:18px;}
/* تقارير عامة بأعمدة مختلفة داخل الإطار */
.frx-fr table.frx-g{width:100%;border-collapse:separate!important;border-spacing:8px 6px!important;border:0!important;margin:-6px 0 0!important;background:transparent!important;}
.frx-fr table.frx-g th{background:${FRX.m}!important;color:#fff!important;border:0!important;border-radius:12px!important;padding:7px 6px!important;font-family:'Tajawal',Arial;font-weight:800;}
.frx-fr table.frx-g th *{color:#fff!important;}
.frx-fr table.frx-g td{background:#fff!important;border:1.5px solid ${FRX.m}!important;border-radius:12px!important;padding:6px 7px!important;}
.frx-fr table.frx-g tr{break-inside:avoid;page-break-inside:avoid;}
.frx-fr table.frx-g thead{display:table-header-group;}
.frx-fr table.frx-g tfoot td,.frx-fr table.frx-g tr.total td,.frx-fr table.frx-g tr.tot td{background:${FRX.m}!important;color:#fff!important;}
.frx .th-ic{display:none!important;}
/* داخل النظام: تغلب على أنماط الجداول العامة */
.frx table.frx-t{width:100%!important;table-layout:fixed!important;border-collapse:separate!important;border-spacing:10px 8px!important;background:transparent!important;border:0!important;box-shadow:none!important;}
.frx table.frx-t th{background:${FRX.m}!important;color:#fff!important;border:0!important;border-radius:14px!important;position:static!important;}
.frx table.frx-t td{border:1.5px solid ${FRX.m}!important;border-radius:14px!important;background:#fff!important;width:auto!important;}
.frx table.frx-t td.ev{background:${FRX.bg}!important;}
.frx table.frx-t tr.frx-dv td{border:0!important;background:transparent!important;}
.frx table.frx-t tbody tr:hover td{filter:none!important;}
.frx table.frx-g th{position:static!important;}
@media (max-width:700px){ .frx-hd{gap:10px;} .frx-lg{width:56px;height:56px;} .frx-org b{font-size:18px;} .frx-tt{font-size:16px;}
  .frx-fr{padding:22px 6px 10px;} .frx-scroll{overflow-x:auto;} .frx-t{min-width:640px;} }
@media print{ .frx-fr{box-shadow:none;} }`;
function frxPh(){ return Object.assign({line1:'مؤسسة عيد الخيرية', line2:'مركز عيد الثقافي', line3:'قسم البرامج المجتمعية'}, state.printHeader||{}); }
function frxLogo(src, alt){
  const s = src && typeof safeImgSrc==='function' ? safeImgSrc(src) : '';
  return s ? `<span class="frx-lg"><img src="${s}" alt="${escapeHtml(alt)}"></span>` : `<span class="frx-lg ph" title="${escapeHtml(alt)}">شعار<br>${escapeHtml(alt)}</span>`;
}
function frxHeaderHtml(){
  const ph = frxPh();
  const src = state.logo && typeof safeImgSrc==='function' ? safeImgSrc(state.logo) : '';
  return `<div class="frx-hd">
    <div class="frx-org"><b>${escapeHtml(ph.line1||'')}</b><i></i><span>${escapeHtml([ph.line2,ph.line3].filter(Boolean).join(' — '))}</span></div>
    ${src ? `<img class="frx-logo" src="${src}" alt="${escapeHtml(ph.line2||'شعار المركز')}">` : ''}
  </div>`;
}
function frxFooterHtml(){
  const ph = frxPh();
  return `<div class="frx-ft"><span><b>${escapeHtml([ph.line1,ph.line2,ph.line3].filter(Boolean).join(' — '))}</b></span>
    <span>تاريخ الإصدار: <bdi dir="ltr">${fmtDate(todayStr())}</bdi></span></div>`;
}
/* هاتف قابل للاتصال برمز +974 مع أيقونة واتساب */
function frxPhone(p){
  const raw = String(p||'').trim(); if(!raw) return '';
  let d = raw.replace(/[^\d]/g,''); if(d.startsWith('00')) d = d.slice(2);
  const intl = d.startsWith('974') ? d : '974'+d;
  return `<a class="frx-ph" href="tel:+${intl}">${FRX_IC.wa}<span>${escapeHtml(raw)}</span></a>`;
}
function frxDayName(d){ return d ? ['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'][new Date(d+'T00:00:00').getDay()] : ''; }
function frxEventCell(o){
  const end = typeof orderEnd==='function' ? orderEnd(o) : (o.dateTo||o.date);
  const dTxt = !o.date ? '—' : (end && end!==o.date)
    ? `${frxDayName(o.date)} <bdi dir="ltr">${fmtDate(o.date)}</bdi> ← <bdi dir="ltr">${fmtDate(end)}</bdi>`
    : `${frxDayName(o.date)} <bdi dir="ltr">${fmtDate(o.date)}</bdi>`;
  const tTxt = (o.timeFrom||o.timeTo) ? `من <bdi dir="ltr">${escapeHtml(o.timeFrom||'—')}</bdi> إلى <bdi dir="ltr">${escapeHtml(o.timeTo||'—')}</bdi>` : '';
  return `<div class="frx-ev">${o.serial!=null&&o.serial!==''?`<span class="frx-no">${escapeHtml(String(o.serial))}</span>`:''}
    <div class="frx-evt"><b>${escapeHtml(o.title||'')}</b>
    <div class="frx-ev2"><span>${FRX_IC.cal}${dTxt}</span>${tTxt?`<span>${FRX_IC.clock}${tTxt}</span>`:''}</div></div></div>`;
}
function frxPlaceCell(o){
  const sc = (state.schools||[]).find(s=>s.id===o.schoolId);
  const sv = sc ? (sc.supervisors||[]).find(x=>x.id===o.supervisorId) : null;
  return `<div class="frx-pl"><span>${escapeHtml(sc?sc.name:'—')}</span>${sv && sv.phone ? frxPhone(sv.phone) : `<span class="frx-na">هاتف المشرف: غير مسجّل</span>`}</div>
    ${o.venue?`<small class="frx-vn">مكان التنفيذ: ${escapeHtml(String(o.venue))}</small>`:''}`;
}
function frxTrainerCell(o){
  const list = (o.trainerIds||[]).map(id=>(state.trainers||[]).find(t=>t.id===id)).filter(Boolean);
  if(!list.length) return '<span class="frx-na">غير مسجّل</span>';
  const done = o.completionStatus==='تم';
  return `<div class="frx-tr">${list.map(t=>`<span><b>${done?FRX_IC.ok:'<i class="frx-x" title="لم تُنجز بعد"></i>'}${escapeHtml(t.name)}</b>${t.phone?frxPhone(t.phone):''}</span>`).join('')}</div>`;
}
/* جدول الفعاليات بثلاثة أعمدة + فاصل الأيام (دون تغيير ترتيب الصفوف) */
function frxEventsTable(list){
  const rows = list.map(o=>`<tr><td class="ev">${frxEventCell(o)}</td><td>${frxPlaceCell(o)}</td><td>${frxTrainerCell(o)}</td></tr>`).join('');
  return `<div class="frx-scroll"><table class="frx-t"><colgroup><col style="width:38.8%"><col style="width:34.7%"><col style="width:26.5%"></colgroup>
    <thead><tr><th>الفعالية / التاريخ / الوقت</th><th>المكان / هاتف المشرف</th><th>مقدم الفعالية</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}
function frxSumHtml(total, text, from, to){
  return `<div class="frx-sum"><span class="n">${total}</span><span>${text}</span>
    ${(from||to)?`<span class="p">${FRX_IC.cal} <bdi dir="ltr">${from?fmtDate(from):'—'}</bdi> ← <bdi dir="ltr">${to?fmtDate(to):'—'}</bdi></span>`:''}</div>`;
}
function frxFrame(title, inner, sum){
  return `<section class="frx-fr"><div class="frx-tt">${escapeHtml(title)}</div>${inner}${sum||''}</section>`;
}
/* تقرير قائمة فعاليات مقسّمة: sections=[{name, list}] */
function frameReportHtml(o){
  const total = o.sections.reduce((n,s)=>n+s.list.length,0);
  const word = o.countWord || 'عدد الفعاليات';
  const body = o.sections.length ? o.sections.map(s=>frxFrame(
      `${o.title}${s.name?' — '+s.name:''}`, frxEventsTable(s.list),
      frxSumHtml(total, `${word}${s.name?` (${o.sumLabel?o.sumLabel+' ':''}${s.name}: ${s.list.length})`:''}`, o.from, o.to))).join('')
    : (o.preHtml ? '' : `<div class="frx-empty">لا توجد فعاليات ضمن هذا الاختيار</div>`);
  return `<div class="frx">${frxHeaderHtml()}${o.preHtml||''}${body}${frxFooterHtml()}</div>`;
}
function frameDocHtml(bodyHtml, docTitle){
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(docTitle||'تقرير')}</title>
  ${typeof ID_FONTS!=='undefined'?ID_FONTS:''}<style>${FRX_CSS} body{margin:0;background:#fff;} .doc{background:#fff;padding:4mm 0;margin:0 auto;}</style>${FRP_MARK}</head>
  <body><div class="doc">${bodyHtml}</div>${typeof ID_FIT_SCRIPT!=='undefined'?ID_FIT_SCRIPT:''}</body></html>`;
}
function printFrameReport(o, fileName){
  doPrintDoc(frameDocHtml(frameReportHtml(o), fileName||o.title), true, 'A4', fileName||o.title);
}
/* ══ كل التقارير العامة (buildReportDoc) بنفس الشكل: رأس + إطار لكل قسم + خلايا مستديرة + تذييل ══ */
function frxWrapGeneric(bodyHtml, title, period){
  const tmp = document.createElement('div'); tmp.innerHTML = bodyHtml;
  const out = [];
  let cur = null;
  const flush = ()=>{ if(cur){ out.push(frxFrame(cur.t, cur.h.join(''), '')); cur = null; } };
  Array.from(tmp.childNodes).forEach(n=>{
    if(n.nodeType===1 && n.classList.contains('sec-t')){ flush(); cur = {t: (title?title+' — ':'')+n.textContent.trim(), h:[]}; return; }
    if(n.nodeType===3 && !n.textContent.trim()) return;
    if(!cur) cur = {t:title, h:[]};
    if(n.nodeType===1) n.querySelectorAll('table').forEach(t=>t.classList.add('frx-g'));
    if(n.nodeType===1 && n.tagName==='TABLE') n.classList.add('frx-g');
    cur.h.push(n.nodeType===1 ? n.outerHTML : escapeHtml(n.textContent));
  });
  flush();
  return out.join('');
}
(function(){
  if(typeof buildReportDoc!=='function') return;
  buildReportDoc = function(opts){
    const theme = opts.theme || PRINT_THEME;
    let html = printDocOpen(theme);
    html = html.replace('</head>', (typeof ID_FONTS!=='undefined'?ID_FONTS:'') + REPORT_STYLES + REP_V2_CSS + '<style>'+FRX_CSS+' .rep-doc .frx table{font-size:10pt;} .rep-doc .v2-deco,.rep-doc .v2-ftr,.rep-doc .v3-hdr,.rep-doc .v2-hdr{display:none!important;}</style>' + FRP_MARK + '</head>');
    html = html.replace('<div class="doc">', '<div class="doc rep-doc v2"><div class="frx">');
    html += frxHeaderHtml();
    const per = typeof idPeriodFrom==='function' ? idPeriodFrom(opts.subtitle) : null;
    if(opts.kpis && opts.kpis.length) html += `<div class="frx-kp">${opts.kpis.map(k=>`<span>${escapeHtml(String(k.l).replace(/^((?:\p{Extended_Pictographic}|️|‍)+)\s*/u,''))}<b>${escapeHtml(String(k.v))}</b></span>`).join('')}</div>`;
    let body = '';
    if(opts.headers && opts.rows) body += repTableHtml(opts.headers, opts.rows, { colWidths: opts.colWidths, tableClass: opts.tableClass });
    if(opts.extraHtml) body += opts.extraHtml;
    body = repPhoneLinks(repV2ThIcons(body));
    let framed = frxWrapGeneric(body, opts.titleAr||'');
    /* شريط الملخص في آخر إطار: الفترة */
    if(per) framed = framed.replace(/<\/section>(?![\s\S]*<\/section>)/, frxSumHtml(opts.kpis&&opts.kpis[0]?escapeHtml(String(opts.kpis[0].v)):'—', escapeHtml(opts.kpis&&opts.kpis[0]?String(opts.kpis[0].l).replace(/^((?:\p{Extended_Pictographic}|️|‍)+)\s*/u,''):'الفترة'), ...per.map(x=>x.split('/').reverse().join('-'))) + '</section>');
    html += framed;
    if(opts.sign) html += `<div class="ids"><div><span>مُعِدّ الكشف</span><i></i></div><div><span>اعتماد مدير المركز</span><i></i></div></div>`;
    html += frxFooterHtml() + '</div>';
    html += (typeof REPORT_FIT_SCRIPT!=='undefined'?REPORT_FIT_SCRIPT:'') + (typeof ID_FIT_SCRIPT!=='undefined'?ID_FIT_SCRIPT:'');
    html += printDocClose();
    return html;
  };
})();
const FRX_CSS = FRX_CSS_OLD + `
/* ── جداول مدمجة بدل المربعات ── */
.frx-hd{justify-content:space-between!important;gap:20px;padding:0 2px 10px!important;border-bottom:1.5px solid ${FRX.g};margin-bottom:14px;}
.frx-org{text-align:right!important;}
.frx-org i{margin:5px 0!important;}
.frx-logo{height:78px;width:auto;max-width:190px;object-fit:contain;flex:none;}
.frx .frx-fr{border-radius:14px;padding:18px 10px 10px;margin:18px 0 12px;}
.frx .frx-tt{font-size:18px;padding:0 12px;}
.frx table.frx-t,.frx table.frx-g{border-collapse:collapse!important;border-spacing:0!important;margin:0!important;width:100%!important;}
.frx table.frx-t th,.frx table.frx-g th{background:${FRX.m}!important;color:#fff!important;border:1px solid ${FRX.md}!important;border-radius:0!important;padding:6px 8px!important;font-size:12.5px!important;}
.frx table.frx-t td,.frx table.frx-g td{background:#fff!important;border:1px solid #DCC9CF!important;border-radius:0!important;padding:5px 8px!important;font-size:12.5px;vertical-align:middle;}
.frx table.frx-t td.ev{background:${FRX.bg}!important;text-align:right!important;}
.frx table.frx-t tbody tr:nth-child(even) td:not(.ev){background:#FCFAF9!important;}
.frx-ev{display:flex;align-items:flex-start;gap:8px;}
.frx-ev .frx-no{flex:none;margin-top:1px;}
.frx-evt{min-width:0;}
.frx-evt>b{display:block;color:${FRX.m};font-weight:800;font-size:13.5px;line-height:1.35;font-family:'Tajawal',Arial;}
.frx-evt .frx-ev2{justify-content:flex-start;margin-top:1px;gap:2px 10px;font-size:11.5px;}
.frx-pl{display:flex;align-items:center;justify-content:center;gap:4px 10px;flex-wrap:wrap;font-weight:700;}
.frx-pl .frx-ph,.frx-tr .frx-ph{margin:0;font-size:12px;}
.frx-pl .frx-na{display:inline;margin:0;}
.frx-vn{display:block;font-size:11px;color:${FRX.mu};}
.frx-tr{gap:3px!important;}
.frx-tr>span{flex-direction:row!important;flex-wrap:wrap;justify-content:center;gap:4px 10px;}
.frx .frx-sum{color:#fff!important;padding:6px 12px;margin:8px 0 0;border-radius:10px;font-size:13px;}
.frx .frx-sum *{color:#fff;}
.frx .frx-sum .n{color:${FRX.m}!important;}
.frx-kp span{border-radius:8px;}
`;
(function(){ if(document.getElementById('frx-css')) return; const s=document.createElement('style'); s.id='frx-css'; s.textContent=FRX_CSS; document.head.appendChild(s); })();
