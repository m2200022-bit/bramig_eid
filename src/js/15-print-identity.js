/* ══════════════════════════════════════════════════════════════════
   هوية الكشوفات والتقارير المطبوعة (الإصدار الموحّد)
   • الخطوط: Tajawal للعناوين والأرقام، Lusail لنص الجداول
   • الترويسة: صندوق عنابي فاتح، خط يمين 5px، شعار في دائرة بإطار ذهبي، العنوان وسطًا، الفترة يسارًا
   • شريط مؤشرات بحدود رفيعة، رأس جدول عنابي غامق، صفوف متناوبة، تذييل (المركز يمينًا والطباعة يسارًا)
   • الطباعة: A4 بهوامش 9mm 0 11mm وترقيم «صفحة X من Y» (doPrintDoc يتعرّف على العلامة IDP)
   ══════════════════════════════════════════════════════════════════ */
const IDC = { m:'#6E1E3A', md:'#4A1226', ml:'#F7EEF1', g:'#B8955A', ok:'#1F7A4D', no:'#B42318', ln:'#E7E1E3', zb:'#FBF9FA' };
const IDP_MARK = '<!--IDP-->';
const ID_FONTS = `<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">`;
/* تصغير الصفحة على الجوال لتناسب الشاشة، وإعادتها لمقاسها عند الطباعة */
const ID_FIT_SCRIPT = `<script>(function(){
  function fit(){ var d=document.querySelector('.doc'); if(!d) return; document.body.style.zoom='';
    var w=d.scrollWidth, vw=document.documentElement.clientWidth-8; document.body.style.zoom = (w>vw && vw>0) ? (vw/w).toFixed(3) : ''; }
  window.addEventListener('resize', fit); window.addEventListener('load', fit); fit();
  window.addEventListener('beforeprint', function(){ document.body.style.zoom=''; });
  window.addEventListener('afterprint', fit);
})();<\/script>`;
function idPeriodFrom(sub){
  const m = String(sub||'').match(/(\d{1,2}\/\d{1,2}\/\d{4})[^\d]+(\d{1,2}\/\d{1,2}\/\d{4})/);
  return m ? [m[1], m[2]] : null;
}
function idHeaderHtml(title, opts={}){
  const ph = Object.assign({line1:'مؤسسة عيد الخيرية', line2:'مركز عيد الثقافي', slogan:'معاً… نبني جيل المستقبل'}, state.printHeader||{});
  const slogan = String(ph.slogan||'').replace(/\.\.+\s*/,'… ');
  const logo = state.logo && typeof safeImgSrc==='function' && safeImgSrc(state.logo) ? `<img src="${safeImgSrc(state.logo)}" alt="">` : BRAND_MARK_SVG;
  const per = opts.period;
  return `<header class="idh"><div class="idh-lg">${logo}</div>
    <div class="idh-t"><h1 class="title-ar">${escapeHtml(title||'')}</h1>
      <div class="idh-s">${[ph.line1, ph.line2, slogan].filter(Boolean).map(escapeHtml).join(' · ')}</div>
      ${opts.sub?`<div class="idh-sub">${escapeHtml(opts.sub)}</div>`:''}</div>
    ${per ? `<div class="idh-p"><span>الفترة</span><b><bdi dir="ltr">${escapeHtml(per[0])}</bdi></b><b><bdi dir="ltr">${escapeHtml(per[1])}</bdi></b></div>` : '<div class="idh-p e"></div>'}
  </header>`;
}
function idKpisHtml(kpis){
  if(!kpis || !kpis.length) return '';
  return `<div class="idk">${kpis.map(k=>{ const l = String(k.l).replace(/^((?:\p{Extended_Pictographic}|️|‍)+)\s*/u,'');
    return `<div class="idk-c"><b>${escapeHtml(String(k.v))}</b><span>${escapeHtml(l)}</span></div>`; }).join('')}</div>`;
}
function idFooterHtml(sign){
  const ph = state.printHeader || {}; const now = new Date();
  const t = now.toLocaleTimeString('ar-QA-u-nu-latn',{hour:'2-digit',minute:'2-digit'});
  return `${sign?`<div class="ids"><div><span>مُعِدّ الكشف</span><i></i></div><div><span>اعتماد مدير المركز</span><i></i></div></div>`:''}
  <footer class="idf"><span>${escapeHtml([ph.line1, ph.line2].filter(Boolean).join(' – '))}</span>
    <span>تاريخ الطباعة: <bdi dir="ltr">${fmtDateRaw(todayStr())}</bdi> · الساعة <bdi dir="ltr">${t}</bdi></span></footer>`;
}
const ID_CSS = `<style>
  *{-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  body{font-family:'Lusail','Tajawal',Arial,sans-serif;color:#1F1A1B;}
  .idh{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:12px;background:${IDC.ml};border-radius:12px;border-right:5px solid ${IDC.m};padding:10px 14px;margin-bottom:10px;}
  .idh-lg{width:50px;height:50px;border-radius:50%;border:2px solid ${IDC.g};background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden;color:${IDC.m};}
  .idh-lg img{width:42px;height:42px;object-fit:contain;} .idh-lg svg{width:30px;height:30px;}
  .idh-t{text-align:center;} .idh-t h1{margin:0!important;font-family:'Tajawal',Arial;font-size:19px!important;font-weight:800;color:${IDC.md}!important;line-height:1.3;}
  .idh-s{font-size:10.5px;color:#6F5A62;margin-top:2px;font-family:'Tajawal',Arial;}
  .idh-sub{font-size:11px;color:${IDC.m};margin-top:3px;font-weight:700;font-family:'Tajawal',Arial;}
  .idh-p{display:flex;flex-direction:column;align-items:flex-end;gap:1px;font-family:'Tajawal',Arial;min-width:80px;}
  .idh-p span{font-size:10px;color:#6F5A62;} .idh-p b{font-size:12px;color:${IDC.md};}
  .idk{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;border:1px solid ${IDC.ln};border-radius:10px;overflow:hidden;margin-bottom:10px;background:#fff;}
  .idk-c{padding:6px 4px;text-align:center;border-inline-start:1px solid ${IDC.ln};display:flex;flex-direction:column;gap:1px;}
  .idk-c:first-child{border-inline-start:0;}
  .idk-c b{font-family:'Tajawal',Arial;font-size:16px;font-weight:800;color:${IDC.m};line-height:1.2;} .idk-c span{font-size:10px;color:#6F5A62;}
  .ids{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin:16px 6px 8px;}
  .ids div{display:flex;flex-direction:column;gap:22px;font-family:'Tajawal',Arial;font-size:11.5px;color:${IDC.md};font-weight:700;}
  .ids i{display:block;border-bottom:1.5px dotted #9B8A90;}
  .idf{display:flex;justify-content:space-between;gap:10px;border-top:1px solid ${IDC.ln};margin-top:10px;padding-top:6px;font-size:10px;color:#6F5A62;font-family:'Tajawal',Arial;}
  table{border-collapse:separate;border-spacing:0;}
  thead{display:table-header-group;} tr{break-inside:avoid;page-break-inside:avoid;}
</style>`;
/* طبقة الهوية فوق تقارير صفحة التقارير (buildReportDoc) */
const REP_ID_CSS = `<style>
  .rep-doc.v2{background:#fff!important;border:0!important;padding:0 10mm!important;}
  .rep-doc .v2-deco{display:none!important;}
  .rep-doc, .rep-doc table{font-family:'Lusail','Tajawal',Arial,sans-serif;}
  .rep-doc table thead th{background:${IDC.md}!important;color:#fff!important;font-family:'Tajawal',Arial;font-weight:700;border-color:${IDC.md}!important;}
  .rep-doc table thead tr:first-child th:first-child{border-top-right-radius:8px;} .rep-doc table thead tr:first-child th:last-child{border-top-left-radius:8px;}
  .rep-doc table tbody tr:nth-child(even) td{background:${IDC.zb};}
  .rep-doc table td,.rep-doc table th{border-color:${IDC.ln}!important;}
  .rep-doc .sec-t{color:${IDC.md}!important;font-family:'Tajawal',Arial;border-color:${IDC.g}!important;}
  .rep-doc .v2-ftr, .rep-doc .v3-hdr, .rep-doc .v2-hdr{display:none!important;}
</style>`;
(function(){
  if(typeof buildReportDoc!=='function') return;
  buildReportDoc = function(opts){
    const theme = opts.theme || PRINT_THEME;
    let html = printDocOpen(theme);
    html = html.replace('</head>', ID_FONTS + REPORT_STYLES + REP_V2_CSS + ID_CSS + REP_ID_CSS + IDP_MARK + '</head>');
    html = html.replace('<div class="doc">', '<div class="doc rep-doc v2">');
    const per = idPeriodFrom(opts.subtitle);
    const sub = per ? String(opts.subtitle||'').replace(/(الفترة\s*)?(من\s*)?[^\d]{0,12}\d{1,2}\/\d{1,2}\/\d{4}\s*(إلى|—|-|–)\s*[^\d]{0,12}\d{1,2}\/\d{1,2}\/\d{4}/,'').replace(/^[\s—·\-]+|[\s—·\-]+$/g,'').trim() : (opts.subtitle||'');
    html += idHeaderHtml(opts.titleAr, { period: per, sub });
    html += idKpisHtml(opts.kpis);
    let body = '';
    if(opts.headers && opts.rows) body += repTableHtml(opts.headers, opts.rows, { colWidths: opts.colWidths, tableClass: opts.tableClass });
    if(opts.extraHtml) body += opts.extraHtml;
    html += repPhoneLinks(repV2ThIcons(body));
    html += idFooterHtml(!!opts.sign);
    html += REPORT_FIT_SCRIPT + ID_FIT_SCRIPT;
    html += printDocClose();
    return html;
  };
})();

/* ══ كشف إتاحة مقدّمي المبادرات — «المضغوط بعمودين» في صفحة A4 عمودية ══
   ids: معرّفات المقدّمين، rows: [{d, st:[{k}], free}] كما يحسبها grpCompute */
function buildAvailSheet(F, T, ids, rows, tName){
  const MON = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  const n = ids.length, full = rows.filter(r=>n && r.free===n).length;
  const cells = rows.length*n, freeCells = rows.reduce((s,r)=>s+r.free,0);
  const pct = cells ? Math.round(freeCells/cells*100) : 0;
  const byMon = {}; rows.forEach(r=>{ if(r.free>0){ const k=r.d.slice(0,7); byMon[k]=(byMon[k]||0)+1; } });
  const top = Object.entries(byMon).sort((a,b)=>b[1]-a[1])[0];
  const topTxt = top ? `${MON[+top[0].slice(5)-1]} (${top[1]})` : '—';
  const initial = nm => { const s = String(nm||'').replace(/^(أ\.|د\.|م\.|الأستاذ|الشيخ|أستاذ)\s*/,'').trim(); return s.charAt(0) || '؟'; };
  const dmy = d => `${d.slice(8)}/${d.slice(5,7)}/${d.slice(0,4)}`;
  const half = Math.ceil(rows.length/2), parts = [rows.slice(0,half), rows.slice(half)].filter(p=>p.length);
  let idx = 0;
  const tbl = part => `<table class="avs"><colgroup><col class="c-n"><col class="c-d"><col class="c-w">${ids.map(()=>'<col class="c-t">').join('')}<col class="c-s"></colgroup>
    <thead><tr><th>#</th><th>التاريخ</th><th>اليوم</th>${ids.map(id=>`<th title="${escapeHtml(tName(id))}">${escapeHtml(initial(tName(id)))}</th>`).join('')}<th>∑</th></tr></thead>
    <tbody>${part.map(r=>`<tr><td class="n">${++idx}</td><td><bdi dir="ltr">${dmy(r.d)}</bdi></td><td>${escapeHtml(dayNameOf(r.d))}</td>${r.st.map(s=>`<td><i class="${s.k==='free'?'ok':'no'}" aria-label="${s.k==='free'?'متاح':'غير متاح'}"></i></td>`).join('')}<td class="s">${r.free}</td></tr>`).join('')}</tbody></table>`;
  const css = `<style>
    @page{size:A4 portrait;margin:9mm 0 11mm;@bottom-center{content:"صفحة " counter(page) " من " counter(pages);font-family:'Tajawal',Arial;font-size:9px;color:#6F5A62;}@top-center{content:"";}}
    html,body{margin:0;background:#fff;}
    .doc{width:210mm;box-sizing:border-box;padding:0 9mm;margin:0 auto;}
    .avl{display:flex;flex-wrap:wrap;gap:4px 12px;margin:0 0 8px;font-size:10.5px;color:#1F1A1B;}
    .avl span{display:inline-flex;align-items:center;gap:4px;} .avl em{font-style:normal;width:16px;height:16px;border-radius:4px;background:${IDC.m};color:#fff;font-family:'Tajawal',Arial;font-weight:800;font-size:10px;display:inline-flex;align-items:center;justify-content:center;}
    .avw{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:start;}
    .avw.one{grid-template-columns:1fr;}
    table.avs{width:100%;table-layout:fixed;font-size:10.5px;}
    .avs col.c-n{width:20px;} .avs col.c-d{width:66px;} .avs col.c-w{width:48px;} .avs col.c-s{width:22px;}
    .avs thead th{background:${IDC.md};color:#fff;font-family:'Tajawal',Arial;font-weight:700;padding:4px 2px;text-align:center;font-size:10.5px;}
    .avs thead th:first-child{border-top-right-radius:8px;} .avs thead th:last-child{border-top-left-radius:8px;}
    .avs td{padding:2.5px 2px;text-align:center;border-bottom:1px solid ${IDC.ln};font-family:'Lusail','Tajawal',Arial;}
    .avs tbody tr:nth-child(even) td{background:${IDC.zb};}
    .avs td.n{color:#8A7A80;font-family:'Tajawal',Arial;} .avs td.s{font-family:'Tajawal',Arial;font-weight:800;color:${IDC.m};}
    .avs i{display:inline-flex;width:15px;height:15px;border-radius:3px;vertical-align:middle;align-items:center;justify-content:center;position:relative;}
    .avs i.ok{background:${IDC.ok};} .avs i.ok::after{content:"";width:4px;height:8px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg);margin-top:-2px;}
    .avs i.no{background:${IDC.no};} .avs i.no::after{content:"";width:8px;height:2px;background:#fff;border-radius:1px;}
    .ave{text-align:center;color:#6F5A62;padding:20px;}
  </style>`;
  const idPer = [dmy(F), dmy(T)];
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>كشف إتاحة مقدّمي المبادرات</title>${ID_FONTS}${ID_CSS}${css}${IDP_MARK}</head>
  <body><div class="doc">
    ${idHeaderHtml('كشف إتاحة مقدّمي المبادرات', {period:idPer})}
    ${idKpisHtml([{v:rows.length,l:'عدد الأيام'},{v:n,l:'عدد المقدّمين'},{v:full,l:'أيام الإتاحة الكاملة'},{v:pct+'%',l:'نسبة الإتاحة'},{v:topTxt,l:'أكثر الأشهر أيامًا'}])}
    <div class="avl">${ids.map(id=>`<span><em>${escapeHtml(initial(tName(id)))}</em>${escapeHtml(tName(id))}</span>`).join('')}</div>
    ${rows.length ? `<div class="avw${parts.length<2?' one':''}">${parts.map(tbl).join('')}</div>` : '<div class="ave">لا توجد أيام في هذه الفترة</div>'}
    ${idFooterHtml(true)}
  </div>${ID_FIT_SCRIPT}</body></html>`;
}
