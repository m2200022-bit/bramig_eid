/* ══════════════════════════════════════════════════════════════════
   تقرير فعاليات مدرسة خلال فترة — التصميم المعتمد (بطاقات المدارس)
   • عنوان كبير + «خلال فترة» + كبسولة الفترة
   • أربع بطاقات مؤشرات بأيقونات دائرية (كحلي/عنابي)
   • لكل مدرسة: شريط كحلي بأيقونة مبنى عنابية، المشرف، وشارة عدد الفعاليات
   • جدول: # | الفعالية | التاريخ | الوقت | مقدم الفعالية
   يُستخدم في العرض على الشاشة وفي الطباعة (A4 عمودية) — البيانات نفسها دون تغيير
   ══════════════════════════════════════════════════════════════════ */
const SRX = { nv:'#13254B', nv2:'#1C3263', m:'#7A1F36', m2:'#5E1628', g:'#C49A5A', ln:'#E3E7EE', hd:'#EEF1F6', tx:'#1B2337', mu:'#5B6478' };
const SRX_IC = {
  school:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5v4.2"/><path d="M12 2.5h4.2l-1.2 1.4 1.2 1.4H12"/><path d="M2.5 21.5h19"/><path d="M4 21.5V11.5l8-4.8 8 4.8v10"/><path d="M10 21.5v-4.2h4v4.2"/><path d="M7 12.5h2M15 12.5h2M7 16h2M15 16h2M11 12.5h2"/></svg>',
  user:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="7.6" r="4.3"/><path d="M3.6 21.4c0-4.7 3.8-7.6 8.4-7.6s8.4 2.9 8.4 7.6z"/></svg>',
  cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="M7.5 13h1.5M11.3 13h1.5M15 13h1.5M7.5 16.5h1.5M11.3 16.5h1.5M15 16.5h1.5"/></svg>',
  flag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 21.5V3.5"/><path d="M5.5 4c4-2 7 2 13 0v9c-6 2-9-2-13 0" fill="currentColor"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.4 2.2"/></svg>',
  users:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="7.5" r="3.4"/><path d="M5.8 19.5c0-3.7 2.8-6 6.2-6s6.2 2.3 6.2 6z"/><circle cx="5.2" cy="9.2" r="2.4"/><path d="M.8 18c0-2.6 1.9-4.3 4.4-4.3.8 0 1.5.2 2.1.5-1.3 1.3-2 3-2.1 3.8z"/><circle cx="18.8" cy="9.2" r="2.4"/><path d="M23.2 18c0-2.6-1.9-4.3-4.4-4.3-.8 0-1.5.2-2.1.5 1.3 1.3 2 3 2.1 3.8z"/></svg>'
};
const SRX_CSS = `
.srx{font-family:'Lusail','Tajawal',Arial,sans-serif;color:${SRX.tx};direction:rtl;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
.srx *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
.srx-top{position:relative;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;padding:16px 4px 4px;}
.srx-org{justify-self:start;text-align:center;font-family:'Tajawal',Arial;}
.srx-org .l1{white-space:nowrap;font-size:21px;font-weight:800;color:${SRX.m};line-height:1.25;} .srx-org .l2{font-size:13px;color:#3E3A40;line-height:1.5;}
.srx-mid{text-align:center;} .srx-tt{display:flex;align-items:center;justify-content:center;gap:12px;}
.srx-lg{justify-self:end;display:flex;flex-direction:column;align-items:center;gap:2px;color:${SRX.m};font-family:'Tajawal',Arial;}
.srx-lg img{height:78px;max-width:170px;object-fit:contain;} .srx-lg svg{width:54px;height:54px;}
.srx-lg b{font-size:13px;color:${SRX.m};} .srx-lg i{font-style:normal;font-size:10.5px;color:#9A7A45;font-weight:700;}
.srx-ft{margin-top:14px;border:1px solid ${SRX.ln};border-radius:12px;background:#fff;overflow:hidden;break-inside:avoid;page-break-inside:avoid;}
.srx-ct{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:9px 18px;}
.srx-ct span{display:inline-flex;align-items:center;gap:7px;font-size:13px;color:#2E1A21;}
.srx-ct b{font-weight:700;unicode-bidi:isolate;} .srx-ct svg{width:17px;height:17px;stroke:${SRX.m};color:${SRX.m};flex:none;}
.srx-pt{display:flex;align-items:center;justify-content:center;gap:6px;border-top:1px solid ${SRX.ln};background:#F6F7FA;padding:5px 10px;font-family:'Tajawal',Arial;font-size:11px;color:${SRX.mu};}
.srx-pt svg{width:13px;height:13px;}
.srx-top:before,.srx-top:after{content:"";position:absolute;top:0;height:3px;width:26%;border-radius:2px;}
.srx-top:before{left:0;background:${SRX.nv};} .srx-top:after{right:0;background:${SRX.m};}
.srx-h1{margin:0!important;font-family:'Tajawal',Arial;font-weight:800;font-size:30px;color:${SRX.nv};line-height:1.25;}
.srx-h2{display:flex;align-items:center;justify-content:center;gap:14px;font-family:'Tajawal',Arial;font-size:17px;color:${SRX.nv2};margin:2px 0 10px;font-weight:500;}
.srx-h2:before,.srx-h2:after{content:"";height:1px;width:110px;background:#B8C0CE;}
.srx-per{display:inline-flex;align-items:center;gap:10px;border:1px solid #C9D0DC;background:#F3F5F9;border-radius:12px;padding:6px 8px 6px 18px;font-family:'Tajawal',Arial;font-size:15px;font-weight:700;color:${SRX.nv};}
.srx-per .ic{width:32px;height:32px;border-radius:50%;background:${SRX.nv};color:#fff;display:flex;align-items:center;justify-content:center;}
.srx-per .ic svg{width:17px;height:17px;} .srx-per span{font-weight:500;color:${SRX.nv2};}
.srx-kp{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:14px 0 14px;}
.srx-k{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid ${SRX.ln};border-radius:12px;padding:10px 12px;box-shadow:0 2px 6px rgba(19,37,75,.06);}
.srx-k .ic{flex:none;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 0 0 3px #fff,0 0 0 4px ${SRX.ln};}
.srx-k .ic svg{width:24px;height:24px;} .srx-k.n .ic{background:${SRX.nv};} .srx-k.m .ic{background:${SRX.m};}
.srx-k .tx{flex:1;text-align:center;border-inline-start:1px solid ${SRX.ln};padding-inline-start:8px;min-width:0;}
.srx-k b{display:block;font-family:'Tajawal',Arial;font-weight:800;font-size:25px;color:${SRX.nv};line-height:1.1;}
.srx-k small{display:block;font-family:'Tajawal',Arial;font-size:12px;color:${SRX.mu};margin-top:2px;}
.srx-s{border:1px solid ${SRX.ln};border-radius:12px;overflow:hidden;margin:0 0 12px;background:#fff;break-inside:avoid;page-break-inside:avoid;box-shadow:0 2px 6px rgba(19,37,75,.05);}
.srx-sh{display:flex;align-items:stretch;background:${SRX.nv};color:#fff;min-height:50px;}
.srx-sh .ic{flex:none;width:58px;background:linear-gradient(160deg,${SRX.m},${SRX.m2});display:flex;align-items:center;justify-content:center;color:#fff;border-bottom-left-radius:14px;box-shadow:inset -2px 0 0 ${SRX.g};}
.srx-sh .ic svg{width:30px;height:30px;}
.srx-sh .nm{flex:1;min-width:0;padding:7px 12px;display:flex;flex-direction:column;justify-content:center;}
.srx-sh .nm b{font-family:'Tajawal',Arial;font-weight:800;font-size:17px;line-height:1.3;}
.srx-sh .sp{display:flex;align-items:center;gap:5px;font-size:12px;margin-top:2px;color:#E9ECF3;}
.srx-sh .sp svg{width:13px;height:13px;color:${SRX.g};flex:none;} .srx-sh .sp em{font-style:normal;color:${SRX.g};font-weight:700;}
.srx-sh .bd{align-self:center;margin-inline-end:12px;flex:none;background:${SRX.m};border:1.5px solid #E7B9C3;color:#fff;border-radius:999px;padding:3px 14px;font-family:'Tajawal',Arial;font-weight:700;font-size:13px;white-space:nowrap;}
.srx-t{width:100%;border-collapse:separate;border-spacing:0;font-size:12.5px;}
.srx-t thead{display:table-header-group;}
.srx-t th{background:${SRX.hd};color:${SRX.nv};font-family:'Tajawal',Arial;font-weight:700;padding:6px 6px;text-align:center;border-bottom:1px solid ${SRX.ln};position:relative;}
.srx-t th+th:after,.srx-t td+td:after{content:"";position:absolute;right:0;top:22%;bottom:22%;width:1px;background:#D6DBE4;}
.srx-t td{padding:6px 6px;text-align:center;border-bottom:1px solid #EEF0F4;position:relative;vertical-align:middle;}
.srx-t tr{break-inside:avoid;page-break-inside:avoid;}
.srx-t tbody tr:nth-child(even) td{background:#FAFAF8;} .srx-t tbody tr:last-child td{border-bottom:0;}
.srx-t .no{display:inline-block;min-width:44px;background:${SRX.hd};color:${SRX.nv};font-family:'Tajawal',Arial;font-weight:800;font-size:14px;border-radius:8px;padding:2px 6px;}
.srx-t .ti{font-weight:700;color:${SRX.tx};font-size:13px;} .srx-t .vn{display:block;font-size:10.5px;color:${SRX.mu};font-weight:400;}
.srx-t .dt,.srx-t .tm{white-space:nowrap;font-family:'Tajawal',Arial;font-weight:500;}
.srx-t .dt{display:inline-flex;align-items:center;gap:6px;} .srx-t .dt svg{width:15px;height:15px;color:#8A93A6;flex:none;}
.srx-t .dt2{display:flex;flex-direction:column;gap:1px;font-size:11.5px;} .srx-t .dt2 i{font-style:normal;color:${SRX.mu};font-size:10px;}
.srx-t .tr{display:flex;flex-direction:column;align-items:center;gap:2px;}
.srx-t .tr span{display:inline-flex;align-items:center;gap:6px;font-weight:500;} .srx-t .tr svg{width:15px;height:15px;color:${SRX.g};flex:none;}
.srx-t .tr u{text-decoration:none;color:${SRX.mu};font-size:10.5px;}
.srx-t col.c1{width:13%} .srx-t col.c2{width:25%} .srx-t col.c3{width:18%} .srx-t col.c4{width:17%} .srx-t col.c5{width:27%}
.srx-empty{text-align:center;color:${SRX.mu};padding:30px;border:1px dashed ${SRX.ln};border-radius:12px;}
@media (max-width:640px){
  .srx-top{grid-template-columns:1fr 1fr;} .srx-mid{grid-column:1/-1;grid-row:2;} .srx-org .l1{font-size:17px;} .srx-lg img{height:58px;}
  .srx-ct{justify-content:center;} .srx-kp{grid-template-columns:repeat(2,1fr);} .srx-h1{font-size:23px;} .srx-h2:before,.srx-h2:after{width:50px;}
  .srx-wrap{overflow-x:auto;} .srx-t{min-width:560px;}
}`;
function srxPlural(n){ n=Number(n)||0; return n===2 ? 'فعاليتان' : n+' '+eventWord(n); }
function srxTime(o){
  if(!o.timeFrom && !o.timeTo) return '—';
  return `<span class="tm"><bdi dir="ltr">${escapeHtml(o.timeFrom||'')}</bdi> إلى <bdi dir="ltr">${escapeHtml(o.timeTo||'')}</bdi></span>`;
}
function srxDate(o){
  const s = fmtDate(o.date), e = fmtDate(typeof orderEnd==='function' ? orderEnd(o) : (o.dateTo||o.date));
  if(!o.date) return '—';
  if(!e || e===s) return `<span class="dt">${SRX_IC.cal}<bdi dir="ltr">${s}</bdi></span>`;
  return `<span class="dt">${SRX_IC.cal}<span class="dt2"><span><i>من</i> <bdi dir="ltr">${s}</bdi></span><span><i>إلى</i> <bdi dir="ltr">${e}</bdi></span></span></span>`;
}
function srxTrainers(o){
  const list=(o.trainerIds||[]).map(id=>state.trainers.find(t=>t.id===id)).filter(Boolean);
  if(!list.length) return '—';
  return `<span class="tr">${list.map(t=>`<span>${SRX_IC.user}${escapeHtml(t.name)}${t.phone?` <u><bdi dir="ltr">${escapeHtml(t.phone)}</bdi></u>`:''}</span>`).join('')}</span>`;
}
function srxSups(school, list){
  const ids = [...new Set(list.map(o=>o.supervisorId).filter(Boolean))];
  return ids.map(id=>(school.supervisors||[]).find(x=>x.id===id)).filter(Boolean)
    .map(s=>escapeHtml(s.name)+(s.phone?` <bdi dir="ltr">${escapeHtml(s.phone)}</bdi>`:'')).join(' · ');
}
/* groups: [{school, list}] كما يحسبها تقرير المدرسة */
function srxPh(){ return Object.assign({line1:'مؤسسة عيد الخيرية', line2:'مركز عيد الثقافي', line3:'قسم البرامج المجتمعية', email:'cultural@eidcharity.net', phone:'5560 7826', city:'الدوحة - قطر', web:'www.eidcharity.net'}, state.printHeader||{}); }
const SRX_ORN = '<svg class="orn" width="26" height="16" viewBox="0 0 44 28" aria-hidden="true"><path d="M22 2 L25 11 L34 14 L25 17 L22 26 L19 17 L10 14 L19 11 Z" fill="#7A1F36"/><path d="M4 14 L7 11 L10 14 L7 17 Z M34 14 L37 11 L40 14 L37 17 Z" fill="#C49A5A"/></svg>';
/* تذييل التقرير: الموقع · المدينة · الهاتف · البريد، ثم تاريخ الطباعة ووقتها */
function srxFooterHtml(){
  const ph = srxPh(), now = new Date();
  const h = now.getHours(), t = `<bdi dir="ltr">${String(h%12||12).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}</bdi> ${h<12?'صباحًا':'مساءً'}`;
  const cs = [['globe',ph.web,1],['mapPin',ph.city,0],['phone',ph.phone,1],['mail',ph.email,1]].filter(c=>c[1]);
  return `<footer class="srx-ft">
    ${cs.length?`<div class="srx-ct">${cs.map(c=>`<span>${icon(c[0],16)}<b${c[2]?' dir="ltr"':''}>${escapeHtml(c[1])}</b></span>`).join('')}</div>`:''}
    <div class="srx-pt">${icon('printer',13)} تاريخ الطباعة: <bdi dir="ltr">${fmtDateRaw(todayStr())}</bdi> · ${['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'][now.getDay()]} · الساعة ${t}</div>
  </footer>`;
}
/* الترويسة الموحّدة: المؤسسة يمينًا، العنوان وسطًا، الشعار يسارًا */
function srxHeaderHtml(title, sub, per){
  const ph = srxPh();
  const logo = state.logo && typeof safeImgSrc==='function' && safeImgSrc(state.logo)
    ? `<img src="${safeImgSrc(state.logo)}" alt="">`
    : `${BRAND_MARK_SVG}<b>${escapeHtml(ph.line2||'')}</b><i>Eid Cultural Center</i>`;
  return `<div class="srx-top">
      <div class="srx-org"><div class="l1">${escapeHtml(ph.line1||'')}</div>${ph.line2?`<div class="l2">${escapeHtml(ph.line2)}</div>`:''}${ph.line3?`<div class="l2">${escapeHtml(ph.line3)}</div>`:''}</div>
      <div class="srx-mid"><div class="srx-tt">${SRX_ORN}<h1 class="srx-h1">${escapeHtml(title||'')}</h1>${SRX_ORN}</div>${sub?`<div class="srx-h2">${escapeHtml(sub)}</div>`:''}
        ${per?`<div class="srx-per"><span class="ic">${SRX_IC.cal}</span><span>الفترة:</span><bdi dir="ltr">${escapeHtml(per[0])}</bdi> إلى <bdi dir="ltr">${escapeHtml(per[1])}</bdi></div>`:''}</div>
      <div class="srx-lg">${logo}</div>
    </div>`;
}
/* بطاقات المؤشرات بأيقونة تُختار من نص التسمية */
function srxKpisHtml(kpis){
  if(!kpis || !kpis.length) return '';
  const pick = l => /ساع|وقت/.test(l)?SRX_IC.clock : /مستهدف|مستفيد|مشارك|طلاب|حضور/.test(l)?SRX_IC.users : /يوم|أيام|مدة|المدة|شهر|تاريخ/.test(l)?SRX_IC.cal
    : /مقدّم|مقدم|مدرب|معلم|مشرف/.test(l)?SRX_IC.user : /مدرس|جه|مكان|مدارس/.test(l)?SRX_IC.school : SRX_IC.flag;
  return `<div class="srx-kp" style="grid-template-columns:repeat(${Math.min(kpis.length,5)},1fr)">${kpis.map((k,i)=>{
    const l = String(k.l).replace(/^((?:\p{Extended_Pictographic}|️|‍)+)\s*/u,'');
    return `<div class="srx-k ${i%2?'m':'n'}"><div class="ic">${pick(l)}</div><div class="tx"><b>${escapeHtml(String(k.v))}</b><small>${escapeHtml(l)}</small></div></div>`; }).join('')}</div>`;
}
function schoolReportHtml(groups, from, to){
  const all = groups.flatMap(g=>g.list);
  const days = all.reduce((s,o)=>s+daysCount(o.date,o.dateTo),0);
  const hrs = Math.round(all.reduce((s,o)=>s+computeHours(o.timeFrom,o.timeTo,o.date,o.dateTo),0)*10)/10;
  const ppl = all.reduce((s,o)=>s+(Number(o.participantsCount)||0),0);
  const k = (cls, ic, v, l) => `<div class="srx-k ${cls}"><div class="ic">${ic}</div><div class="tx"><b>${v}</b><small>${l}</small></div></div>`;
  const sections = groups.map(({school,list})=>{
    const sp = srxSups(school, list);
    return `<section class="srx-s">
      <div class="srx-sh"><div class="ic">${SRX_IC.school}</div>
        <div class="nm"><b>${escapeHtml(school.name)}</b>${sp?`<div class="sp">${SRX_IC.user}<em>المشرف:</em> ${sp}</div>`:''}</div>
        <span class="bd">${srxPlural(list.length)}</span></div>
      <div class="srx-wrap"><table class="srx-t"><colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"><col class="c5"></colgroup>
        <thead><tr><th>#</th><th>الفعالية</th><th>التاريخ</th><th>الوقت</th><th>مقدم الفعالية</th></tr></thead>
        <tbody>${list.map(o=>`<tr>
          <td><span class="no">${escapeHtml(String(o.serial||'—'))}</span></td>
          <td><span class="ti">${escapeHtml(o.title||'')}</span>${o.venue?`<span class="vn">مكان التنفيذ: ${escapeHtml(String(o.venue))}</span>`:''}</td>
          <td>${srxDate(o)}</td><td>${srxTime(o)}</td><td>${srxTrainers(o)}</td></tr>`).join('')}</tbody>
      </table></div></section>`;
  }).join('');
  return `<div class="srx">
    ${srxHeaderHtml('تقرير فعاليات مدرسة', 'خلال فترة', [from?fmtDate(from):'—', to?fmtDate(to):'—'])}
    <div class="srx-kp">
      ${k('n', SRX_IC.flag, all.length, 'إجمالي الفعاليات')}
      ${k('m', SRX_IC.cal, days, 'المدة ('+(typeof dayWord==='function'?dayWord(days):'يوماً')+')')}
      ${k('n', SRX_IC.clock, hrs, 'عدد الساعات')}
      ${k('m', SRX_IC.users, ppl, 'المستهدفون')}
    </div>
    ${sections || '<div class="srx-empty">لا توجد فعاليات ضمن هذا الاختيار</div>'}
    ${srxFooterHtml()}
  </div>`;
}
function buildSchoolReportDoc(groups, from, to){
  const css = `<style>${SRX_CSS}
    body{margin:0;background:#F4F5F8;}
    .doc{background:#fff;padding:8mm 10mm 6mm;margin:0 auto;}
    .idf{margin-top:12px;}
    @page{size:A4 portrait;margin:9mm 0 11mm;@bottom-center{content:"صفحة " counter(page) " من " counter(pages);font-family:'Tajawal',Arial;font-size:9px;color:#5B6478;}@top-center{content:"";}}
    @media print{body{background:#fff;} .doc{padding:0 10mm;} .srx-k,.srx-s{box-shadow:none;}}
  </style>`;
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>تقرير فعاليات مدرسة خلال فترة</title>${ID_FONTS}${ID_CSS}${css}${IDP_MARK}</head>
  <body><div class="doc">${schoolReportHtml(groups, from, to)}</div>${ID_FIT_SCRIPT}</body></html>`;
}
/* ══ تطبيق التصميم نفسه على كل تقارير صفحة التقارير (buildReportDoc) ══ */
const SRX_REP_CSS = `<style>
  .rep-doc.v2{padding:0 9mm!important;}
  .rep-doc .idh,.rep-doc .idk,.rep-doc .idf{display:none!important;}
  .rep-doc .srx-h1{font-size:26px!important;color:${SRX.nv}!important;}
  .rep-doc.v2 .srx table{border-collapse:separate!important;border-spacing:0!important;border:1px solid ${SRX.ln}!important;border-radius:10px;overflow:hidden;margin:0 0 12px!important;background:#fff;}
  .rep-doc.v2 .srx table thead th{background:${SRX.hd}!important;color:${SRX.nv}!important;font-family:'Tajawal',Arial!important;font-weight:700!important;border:0!important;border-bottom:1px solid ${SRX.ln}!important;border-inline-start:1px solid #D6DBE4!important;border-radius:0!important;}
  .rep-doc.v2 .srx table thead th{background-image:none!important;padding:2mm 1.5mm!important;vertical-align:middle!important;font-size:10.5pt!important;}
  .rep-doc.v2 .srx th .th-ic{display:none!important;}
  .rep-doc.v2 .srx table td{padding:1.8mm 2mm!important;color:${SRX.tx};}
  .rep-doc.v2 .srx .sec-t + table{margin-top:0!important;}
  .rep-doc.v2 .srx table thead th:first-child{border-inline-start:0!important;}
  .rep-doc.v2 .srx table thead th svg{color:${SRX.m}!important;}
  .rep-doc.v2 .srx table td{border:0!important;border-bottom:1px solid #EEF0F4!important;border-inline-start:1px solid #EEF0F4!important;}
  .rep-doc.v2 .srx table td:first-child{border-inline-start:0!important;}
  .rep-doc.v2 .srx table tbody tr:nth-child(even) td{background:#FAFAF8!important;}
  .rep-doc.v2 .srx table tbody tr:last-child td{border-bottom:0!important;}
  .rep-doc.v2 .srx table tfoot td,.rep-doc.v2 .srx table tr.tot td,.rep-doc.v2 .srx table tr.total td{background:${SRX.nv}!important;color:#fff!important;font-weight:700;}
  .rep-doc.v2 .srx .sec-t{display:flex!important;align-items:center;gap:10px;background:${SRX.nv}!important;color:#fff!important;border:0!important;border-radius:10px 10px 0 0!important;
    padding:0 0 0 12px!important;margin:14px 0 0!important;min-height:40px;font-family:'Tajawal',Arial!important;font-weight:800!important;font-size:15px!important;overflow:hidden;break-after:avoid;page-break-after:avoid;}
  .rep-doc.v2 .srx .sec-t:before{content:"";flex:none;align-self:stretch;width:46px;background:linear-gradient(160deg,${SRX.m},${SRX.m2}) center/24px no-repeat;
    background-image:url("data:image/svg+xml,${encodeURIComponent(SRX_IC.school.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace('currentColor','#fff'))}"),linear-gradient(160deg,${SRX.m},${SRX.m2});background-size:24px,100%;background-position:center;background-repeat:no-repeat;
    border-bottom-left-radius:12px;box-shadow:inset -2px 0 0 ${SRX.g};}
  .rep-doc.v2 .srx .sec-t *{color:inherit!important;}
  .rep-doc.v2 .srx .sec-t + table, .rep-doc.v2 .srx .sec-t + div > table:first-child{border-top-left-radius:0!important;border-top-right-radius:0!important;border-top:0!important;}
  .rep-doc h2,.rep-doc h3{color:${SRX.nv};font-family:'Tajawal',Arial;}
</style>`;
(function(){
  if(typeof buildReportDoc!=='function') return;
  buildReportDoc = function(opts){
    const theme = opts.theme || PRINT_THEME;
    let html = printDocOpen(theme);
    html = html.replace('</head>', ID_FONTS + REPORT_STYLES + REP_V2_CSS + ID_CSS + REP_ID_CSS + '<style>'+SRX_CSS+'</style>' + SRX_REP_CSS + IDP_MARK + '</head>');
    html = html.replace('<div class="doc">', '<div class="doc rep-doc v2"><div class="srx">');
    const per = idPeriodFrom(opts.subtitle);
    const sub = per ? String(opts.subtitle||'').replace(/(الفترة\s*)?(من\s*)?[^\d]{0,12}\d{1,2}\/\d{1,2}\/\d{4}\s*(إلى|—|-|–)\s*[^\d]{0,12}\d{1,2}\/\d{1,2}\/\d{4}/,'').replace(/^[\s—·\-]+|[\s—·\-]+$/g,'').trim() : (opts.subtitle||'');
    html += srxHeaderHtml(opts.titleAr, sub, per);
    html += srxKpisHtml(opts.kpis);
    let body = '';
    if(opts.headers && opts.rows) body += repTableHtml(opts.headers, opts.rows, { colWidths: opts.colWidths, tableClass: opts.tableClass });
    if(opts.extraHtml) body += opts.extraHtml;
    html += repPhoneLinks(repV2ThIcons(body));
    if(opts.sign) html += `<div class="ids"><div><span>مُعِدّ الكشف</span><i></i></div><div><span>اعتماد مدير المركز</span><i></i></div></div>`;
    html += srxFooterHtml() + '</div>';
    html += REPORT_FIT_SCRIPT + ID_FIT_SCRIPT;
    html += printDocClose();
    return html;
  };
})();
(function(){ if(document.getElementById('srx-css')) return; const s=document.createElement('style'); s.id='srx-css'; s.textContent=SRX_CSS; document.head.appendChild(s); })();
