/* ══════════════════════════════════════════════════════════════
   التصميم الرسمي للتقارير (عدا نسختَي أمر التكليف)
   شريط عنوان عنابي بإطار ذهبي، بطاقات مؤشرات بأيقونات معيّنة،
   جدول برأس عنابي وأيقونات للأعمدة، وتذييل بخط ذهبي.
   ══════════════════════════════════════════════════════════════ */
const REP_TH_IC = [
  [/^#$|^م$|^رقم التكليف$|^أمر التكليف$|^رقم الأمر$/, null],
  [/مقدم|مقدّم|المدرب|المعلم/, 'user'],
  [/هاتف|جوال|رقم المشرف/, 'phone'],
  [/المشرف/, 'user'],
  [/الطلبات|طلب/, 'fileText'],
  [/عنوان|الفعالية|المبادرة|البرنامج|اسم/, 'megaphone'],
  [/تاريخ|الشهر|اليوم/, 'calendar'],
  [/الوقت|^الساعة$/, 'clock'],
  [/المدة|الساعات|الأيام/, 'hourglass'],
  [/المكان|الجهة|المدرسة|مكان|المسجد/, 'mapPin'],
  [/المجال|المسار|التصنيف|النوع|المرحلة/, 'layers'],
  [/الحالة|الإنجاز|التقييم|النتيجة/, 'checkCircle'],
  [/المستهدف|المستفيد|الطلاب|المشارك|عدد/, 'users'],
  [/نسبة|%/, 'barChart'],
];
function repThIcon(t){ for(const [re,ic] of REP_TH_IC) if(re.test(t)) return ic; return null; }
function repKpiIcon(l){
  l = String(l||'');
  if(/طلب/.test(l)) return 'fileText';
  if(/مستفيد|مستهدف|طلاب|مشارك/.test(l)) return 'users';
  if(/ساع/.test(l)) return 'clock';
  if(/مدرس|جه|أماكن|مكان|مدارس/.test(l)) return 'school';
  if(/مقدم|مقدّم|مدرب|معلم/.test(l)) return 'user';
  if(/تضارب|تعارض/.test(l)) return 'alert';
  if(/يوم|أيام/.test(l)) return 'calendar';
  if(/منجز|مكتمل|إنجاز|تم/.test(l)) return 'checkCircle';
  if(/فعالي|برامج|مبادر/.test(l)) return 'calendar';
  if(/نسبة|%/.test(l)) return 'barChart';
  return 'barChart';
}
const REP_V2_CSS = `<style>
  .rep-doc.v2{position:relative; overflow:hidden; background:#FDFBFA !important; border:1px solid #E6D9DE !important;
    border-radius:4px !important; padding:5mm 7mm 4mm !important; box-shadow:none;}
  .rep-doc.v2 > *{position:relative; z-index:1;}
  .rep-doc.v2 > .v2-deco{position:absolute; z-index:0; pointer-events:none;}
  .v2-deco.tl{top:0; left:0; width:46mm; height:40mm;}
  .v2-deco.tr{top:40mm; left:3mm; width:16mm; height:12mm;}
  .v2-deco.bl{bottom:0; left:0; width:52mm; height:34mm;}
  .v2-deco.br{bottom:0; right:0; width:44mm; height:30mm;}
  .v2-hdr{display:grid; grid-template-columns:1fr auto 1fr; align-items:center; gap:5mm; margin:0 0 4mm;}
  .v2-org{text-align:right; line-height:1.35; padding-right:3mm;}
  .v2-org .l1{font-family:'Tajawal',Arial; font-weight:800; font-size:17pt; color:#8A1F42; line-height:1.2;}
  .v2-org .l2, .v2-org .l3{font-family:'Tajawal',Arial; font-weight:700; font-size:11pt; color:#8A1F42;}
  .v2-org .l3{display:inline-block; padding-bottom:1mm; border-bottom:1.6px solid #B08D57;}
  .v2-ttl{display:flex; align-items:center; justify-content:center;}
  .v2-docic{width:21mm; height:18mm; flex:none; display:flex; align-items:center; justify-content:center; color:#3E0D21;
    background:linear-gradient(135deg,#F3ECE4,#E4D5C3); clip-path:polygon(18% 0,100% 0,82% 100%,0 100%);
    margin-inline-end:-6mm; z-index:2; position:relative;}
  .v2-docic svg{width:10mm; height:10mm; stroke-width:1.7;}
  .v2-rib-g{background:linear-gradient(135deg,#D7B57C,#A9854D); clip-path:polygon(5% 0,100% 0,95% 100%,0 100%); padding:1.1mm 1.4mm;}
  .v2-rib{background:linear-gradient(135deg,#8A1F42 0%,#5E1430 60%,#3E0D21 100%); clip-path:polygon(5% 0,100% 0,95% 100%,0 100%);
    color:#fff; text-align:center; padding:2.4mm 15mm 2.6mm; min-width:110mm;}
  .v2-rib .title-ar{color:#fff !important; margin:0 !important; font-family:'Tajawal',Arial; font-weight:800; font-size:20pt; line-height:1.2; letter-spacing:.2px;}
  .v2-rib .s{font-family:'IBM Plex Sans Arabic','Tajawal',Arial; font-weight:600; font-size:10.5pt; opacity:.95; margin-top:.6mm;}
  .v2-logo{display:flex; align-items:center; justify-content:flex-start; gap:3mm; direction:ltr; padding-left:3mm;}
  .v2-logo .lg{width:19mm; height:19mm; border-radius:50%; background:#fff; box-shadow:0 1px 4px rgba(62,13,33,.18);
    display:flex; align-items:center; justify-content:center; overflow:hidden; color:#8A1F42; flex:none;}
  .v2-logo .lg img{width:100%; height:100%; object-fit:contain;}
  .v2-logo .tx{direction:rtl; text-align:right; line-height:1.15;}
  .v2-logo .tx b{display:block; font-family:'Tajawal',Arial; font-weight:800; font-size:14pt; color:#8A1F42; white-space:nowrap;}
  .v2-logo .tx i{display:block; font-style:normal; font-size:9.5pt; color:#3E0D21; direction:ltr; text-align:left;}
  .v2-kpis{display:flex; align-items:stretch; justify-content:center; margin:0 0 4mm; gap:0;}
  .v2-k{flex:0 1 66mm; min-width:0; display:flex; align-items:center; gap:5mm; background:#fff; border:1px solid #EADFE3;
    border-radius:9px; padding:2.4mm 5mm 2.4mm 4mm; box-shadow:0 1px 5px rgba(62,13,33,.07);}
  .v2-k .dm{width:12mm; height:12mm; flex:none; transform:rotate(45deg); border-radius:2.6mm; display:flex; align-items:center; justify-content:center;
    background:linear-gradient(135deg,#9A2A4E,#4A0F27); box-shadow:0 2px 5px rgba(62,13,33,.25); margin:0 1.5mm;}
  .v2-k .dm svg{transform:rotate(-45deg); color:#fff; width:6.4mm; height:6.4mm;}
  .v2-k .tx{flex:1; text-align:center; min-width:0;}
  .v2-k .v{font-family:'IBM Plex Sans Arabic','Tajawal',Arial; font-weight:800; font-size:21pt; color:#3E0D21; line-height:1.05;}
  .v2-k .l{font-family:'Tajawal',Arial; font-weight:700; font-size:11pt; color:#3E0D21; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}
  .v2-k.slogan{background:linear-gradient(135deg,#fff,#F8F3EF);} 
  .v2-k.slogan .tx b{display:block; font-family:'Tajawal',Arial; font-weight:800; font-size:15pt; color:#3E0D21; line-height:1.25; white-space:nowrap;}
  .v2-k.slogan{flex:0 0 auto;}
  .v2-k.slogan .pp{color:#8A1F42; flex:none;} .v2-k.slogan .pp svg{width:12mm; height:12mm; stroke-width:2;}
  .v2-sep{width:1.2px; flex:none; background:linear-gradient(#fff0,#B08D57,#fff0); margin:2mm 4.5mm;}
  .v2-kpis.many .v2-k{flex:1 1 0; padding:2mm 3mm; gap:3mm;} .v2-kpis.many .v2-k .v{font-size:17pt;} .v2-kpis.many .v2-k .l{font-size:9.5pt;}
  .v2-kpis.many .v2-k .l{white-space:normal; line-height:1.15; overflow:visible; text-overflow:clip;}
  .v2-kpis.many .v2-k .dm{width:9.5mm; height:9.5mm; margin:0 1mm;} .v2-kpis.many .v2-sep{margin:2mm 2mm;}
  .v2-kpis.many .v2-k.slogan .tx b{font-size:11.5pt;} .v2-kpis.many .v2-k.slogan .pp svg{width:9mm; height:9mm;}
  /* الجدول */
  .rep-doc.v2 table{border-collapse:separate !important; border-spacing:0; border:1px solid #DCCBD2 !important; border-radius:10px; overflow:hidden;
    background:#fff; margin-bottom:4mm;}
  .rep-doc.v2 th{background:linear-gradient(180deg,#8A1F42,#6A1733) !important; color:#fff !important; border:none !important;
    border-left:1px solid rgba(255,255,255,.16) !important; padding:2mm 1.5mm !important; font-family:'Tajawal',Arial; font-weight:800; font-size:10.5pt !important;
    vertical-align:bottom; line-height:1.2;}
  .rep-doc.v2 th:last-child{border-left:none !important;}
  .rep-doc.v2 th:first-child, .rep-doc.v2 td:first-child{width:11mm; min-width:10mm; white-space:nowrap;}
  .rep-doc.v2 th .th-ic{display:block; margin:0 auto 1mm; line-height:0;} .rep-doc.v2 th .th-ic svg{width:5mm; height:5mm; color:#fff; stroke-width:1.9;}
  .rep-doc.v2 td{border:none !important; border-bottom:1px solid #EFE5E9 !important; border-left:1px solid #EFE5E9 !important;
    padding:1.8mm 2mm !important; font-size:10.5pt; color:#2A1A20;}
  .rep-doc.v2 td:last-child{border-left:none !important;}
  .rep-doc.v2 tbody tr:last-child td{border-bottom:none !important;}
  .rep-doc.v2 tfoot td{background:#F3EAEE !important; font-weight:800; color:#3E0D21;}
  .rep-doc.v2 .sec-t{border:none !important; border-right:4px solid #B08D57 !important; padding:0 3mm 0 0 !important; margin:3mm 0 2mm !important;
    color:#8A1F42; font-size:12.5pt;}

  /* رأس الصفحة: شريط أفقي واحد */
  .v3-hdr{display:grid; grid-template-columns:13mm auto 1.4px 1fr auto 15mm; align-items:center; gap:0; height:24mm; margin:0 0 4mm;
    background:#fff; border:1px solid #E3D6DC; border-radius:4px; overflow:hidden; box-shadow:0 1px 4px rgba(62,13,33,.06);}
  .v3-end{width:100%; height:100%; display:block;}
  .v3-org{text-align:right; padding:0 3mm 0 6mm; line-height:1.4;}
  .v3-org .l1{font-family:'Tajawal',Arial; font-weight:800; font-size:13.5pt; color:#7A1A3A; line-height:1.3; white-space:nowrap;}
  .v3-org .l2{font-family:'Tajawal',Arial; font-weight:700; font-size:10pt; color:#3E0D21; white-space:nowrap;}
  .v3-div{width:1.4px; height:62%; background:linear-gradient(#C9A46A00,#C9A46A,#C9A46A00);}
  .v3-ttl{text-align:center; padding:0 5mm; min-width:0;}
  .v3-hdr .v3-ttl .title-ar{font-family:'Tajawal',Arial; font-weight:800; font-size:18pt; color:#7A1A3A !important; line-height:1.25; margin:0;}
  .v3-sub{display:inline-flex; align-items:center; gap:2.5mm; margin-top:1mm; font-size:10.5pt; font-weight:700; color:#3E0D21;}
  .v3-sub .cal{width:7mm; height:7mm; border-radius:1.6mm; background:#7A1A3A; color:#fff; display:inline-flex; align-items:center; justify-content:center; flex:none;}
  .v3-sub .cal svg{width:4.4mm; height:4.4mm;}
  .v3-logo{display:flex; align-items:center; gap:3mm; direction:ltr; padding:0 2mm 0 4mm;}
  .v3-logo .lg{width:17mm; height:17mm; border-radius:50%; background:#fff; box-shadow:0 1px 4px rgba(62,13,33,.18); display:flex; align-items:center; justify-content:center;
    overflow:hidden; color:#7A1A3A; flex:none;}
  .v3-logo .lg img{width:100%; height:100%; object-fit:contain;} .v3-logo .lg svg{width:9mm; height:9mm;}
  .v3-logo .tx{direction:rtl; text-align:right; line-height:1.2;}
  .v3-logo .tx b{display:block; font-family:'Tajawal',Arial; font-weight:800; font-size:12pt; color:#7A1A3A; white-space:nowrap;}
  .v3-logo .tx i{display:block; font-style:normal; font-size:8.5pt; color:#3E0D21; direction:ltr; text-align:left;}
  /* التذييل */
  .v2-ftr{margin-top:5mm; display:grid; grid-template-columns:1fr auto 1fr; align-items:center; gap:4mm; break-inside:avoid; page-break-inside:avoid;}
  .v2-ftr .ln{height:0; border-top:1.4px solid #B08D57; position:relative;}
  .v2-ftr .ln::before{content:''; position:absolute; top:-2.1mm; width:3mm; height:3mm; border:1.3px solid #B08D57; background:#FDFBFA; transform:rotate(45deg);}
  .v2-ftr .ln.r::before{left:-1mm;} .v2-ftr .ln.l::before{right:-1mm;}
  .v2-ftr .mid{display:flex; align-items:center; gap:3mm; font-size:9.5pt; color:#3E0D21; line-height:1.5;}
  .v2-ftr .pr{width:10mm; height:10mm; border-radius:50%; background:#fff; box-shadow:0 1px 4px rgba(62,13,33,.2); display:flex; align-items:center; justify-content:center; color:#8A1F42; flex:none;}
  .v2-ftr .pr svg{width:5.4mm; height:5.4mm;}
  .v2-ftr .mid b{font-weight:700;}
  .rph{display:inline-flex; align-items:center; gap:1mm; white-space:nowrap; direction:ltr;}
  .rph-n{color:inherit !important; text-decoration:none;}
  .rph-n:hover{text-decoration:underline;}
  .rph-w{display:inline-flex; color:#1E8E4E !important; text-decoration:none; line-height:0;}
  .rph-w svg{width:3.4mm; height:3.4mm;}
  @media print{ .rep-doc.v2{border:none !important;} }
</style>`;
const REP_V2_DECO = `
  <svg class="v2-deco bl" viewBox="0 0 52 34" preserveAspectRatio="none" aria-hidden="true">
    <polygon points="0,34 0,6 30,34" fill="#8A1F42" opacity=".9"/><polygon points="0,34 0,18 46,34" fill="#B08D57" opacity=".35"/>
    <polygon points="18,34 52,10 52,34" fill="#5E1430" opacity=".12"/></svg>
  <svg class="v2-deco br" viewBox="0 0 44 30" preserveAspectRatio="none" aria-hidden="true">
    <polygon points="44,30 44,4 18,30" fill="#8A1F42" opacity=".9"/><polygon points="44,30 44,14 4,30" fill="#B08D57" opacity=".35"/></svg>`;
function repV2Header(titleAr, subtitle){
  const ph = Object.assign({line1:'مؤسسة عيد الخيرية', line2:'مركز عيد الثقافي', line3:'قسم البرامج المجتمعية'}, state.printHeader||{});
  const en = /عيد الثقافي/.test(ph.line2||'') ? 'Eid Cultural Center' : '';
  const hasDate = /\d{2}\/\d{2}\/\d{4}/.test(subtitle||'');
  return `<div class="v3-hdr">
    <svg class="v3-end r" viewBox="0 0 40 60" preserveAspectRatio="none" aria-hidden="true">
      <polygon points="22,0 40,0 40,60 22,60 33,30" fill="#7A1A3A"/>
      <polygon points="26,0 40,0 40,60 26,60 37,30" fill="#5E1430"/>
      <polyline points="15,0 27,30 15,60" fill="none" stroke="#C9A46A" stroke-width="3"/></svg>
    <div class="v3-org"><div class="l1">${escapeHtml(ph.line1||'')}</div><div class="l2">${escapeHtml(ph.line2||'')}</div>${ph.line3?`<div class="l2">${escapeHtml(ph.line3)}</div>`:''}</div>
    <span class="v3-div"></span>
    <div class="v3-ttl"><div class="title-ar">${escapeHtml(titleAr||'')}</div>
      ${subtitle?`<div class="v3-sub"><span>${escapeHtml(subtitle)}</span>${hasDate?`<span class="cal">${icon('calendar',16)}</span>`:''}</div>`:''}</div>
    <div class="v3-logo"><div class="lg">${state.logo?`<img src="${safeImgSrc(state.logo)}" alt="">`:BRAND_MARK_SVG}</div>
      <div class="tx"><b>${escapeHtml(ph.line2||'')}</b>${en?`<i>${en}</i>`:''}</div></div>
    <svg class="v3-end l" viewBox="0 0 40 60" preserveAspectRatio="none" aria-hidden="true">
      <polygon points="0,0 26,0 0,44" fill="#7A1A3A"/><polygon points="0,0 14,0 0,24" fill="#5E1430"/>
      <line x1="33" y1="0" x2="0" y2="56" stroke="#C9A46A" stroke-width="3"/></svg>
  </div>`;
}
function repV2Kpis(kpis){
  const ph = Object.assign({slogan:'معاً.. نبنى جيل المستقبل'}, state.printHeader||{});
  const sl = String(ph.slogan||'').replace(/\.\.+\s*/,'…|').split('|');
  const cards = (kpis||[]).length>=5 ? [] : [`<div class="v2-k slogan"><span class="pp">${icon('users',40)}</span><span class="tx"><b>${escapeHtml(sl[0]||'')}</b>${sl[1]?`<b>${escapeHtml(sl[1])}</b>`:''}</span></div>`];
  (kpis||[]).forEach(k=>{
    const m = String(k.l).match(/^((?:\p{Extended_Pictographic}|️|‍)+)\s*(.*)$/u);
    const tx = m ? m[2] : String(k.l);
    cards.push(`<div class="v2-k"><span class="tx"><div class="v">${escapeHtml(String(k.v))}</div><div class="l">${escapeHtml(tx)}</div></span>
      <span class="dm">${icon(repKpiIcon(tx),24)}</span></div>`);
  });
  if(!cards.length) return '';
  return `<div class="v2-kpis${cards.length>4?' many':''}">${cards.join('<span class="v2-sep"></span>')}</div>`;
}
function repV2Footer(){
  const ph = state.printHeader || {};
  const now = new Date();
  const timeStr = now.toLocaleTimeString('ar-QA-u-nu-latn', {hour:'2-digit', minute:'2-digit'});
  return `<div class="v2-ftr"><span class="ln r"></span>
    <div class="mid"><span class="pr">${icon('printer',20)}</span>
      <span><b>${escapeHtml([ph.line1, ph.line2].filter(Boolean).join(' – '))}</b><br>تمت الطباعة بتاريخ ${fmtDate(todayStr())} الساعة ${timeStr}</span></div>
    <span class="ln l"></span></div>`;
}
/* ══════ الهواتف في التقارير: رقم قابل للنقر للاتصال + أيقونة واتساب ══════ */
const REP_PH_RE = /(^|[^\d\/:.\-])((?:\+?974[\s-]?)?[3-7]\d{7})(?![\d\/:.])/g;
function repPhIntl(num){ const bare = String(num).replace(/\D/g,''); return bare.length===8 ? '974'+bare : bare; }
function repPhoneLinks(html){
  return String(html||'').replace(/>([^<]+)</g, (m, txt)=>'>' + txt.replace(REP_PH_RE, (mm, pre, num)=>{
    const intl = repPhIntl(num);
    return `${pre}<span class="rph"><a class="rph-n" href="tel:+${intl}" title="اتصال">${num}</a><a class="rph-w" href="https://wa.me/${intl}" target="_blank" rel="noopener noreferrer" rel="noopener" title="واتساب">${waIcon(12)}</a></span>`;
  }) + '<');
}
function linkifyPhonesIn(root){
  if(!root) return;
  const skip = n=>{ for(let p=n.parentElement; p && p!==root; p=p.parentElement){ if(/^(A|BUTTON|INPUT|TEXTAREA|SELECT|OPTION|SCRIPT|STYLE|LABEL)$/.test(p.tagName) || p.classList.contains('rph')) return true; } return false; };
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n=>{
    if(!n.nodeValue || !/[3-7]\d{7}/.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
    return skip(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
  const nodes = []; while(w.nextNode()) nodes.push(w.currentNode);
  nodes.forEach(n=>{
    REP_PH_RE.lastIndex = 0;
    const html = escapeHtml(n.nodeValue).replace(REP_PH_RE, (mm, pre, num)=>{
      const intl = repPhIntl(num);
      return `${pre}<span class="rph"><a class="rph-n" href="tel:+${intl}" title="اتصال">${num}</a><a class="rph-w" href="https://wa.me/${intl}" target="_blank" rel="noopener noreferrer" rel="noopener" title="واتساب" aria-label="واتساب">${waIcon(13)}</a></span>`;
    });
    if(html === escapeHtml(n.nodeValue)) return;
    const span = document.createElement('span'); span.innerHTML = html;
    n.replaceWith(...span.childNodes);
  });
}
(function(){
  let t = null;
  const run = ()=>{ t = null; const rc = document.getElementById('reportContent'); if(rc) linkifyPhonesIn(rc); };
  const mo = new MutationObserver(muts=>{
    if(!document.getElementById('reportContent')) return;
    if(muts.every(m=>m.target.closest && m.target.closest('.rph'))) return;
    if(!t) t = setTimeout(run, 120);
  });
  const start = ()=>mo.observe(document.body, {childList:true, subtree:true});
  if(document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();

function repV2ThIcons(html){
  html = html.replace(/من الساعة\s*([\d:]+)\s*إلى الساعة\s*([\d:]+)/g, 'من $1<br>إلى $2');
  return html.replace(/<th([^>]*)>([^<]+)<\/th>/g, (all, attrs, txt)=>{
    const t = txt.replace(/&[a-z#0-9]+;/gi,' ').trim();
    const ic = repThIcon(t);
    return ic ? `<th${attrs}><span class="th-ic">${icon(ic,18)}</span>${txt}</th>` : all;
  });
}
function buildReportDoc(opts){
  const theme = opts.theme || PRINT_THEME;
  let html = printDocOpen(theme);
  html = html.replace('</head>', REPORT_STYLES + REP_V2_CSS + '</head>');
  html = html.replace('<div class="doc">', '<div class="doc rep-doc v2">');
  html += REP_V2_DECO;
  html += repV2Header(opts.titleAr, opts.subtitle);
  html += repV2Kpis(opts.kpis);
  let body = '';
  if(opts.headers && opts.rows) body += repTableHtml(opts.headers, opts.rows, { colWidths: opts.colWidths, tableClass: opts.tableClass });
  if(opts.extraHtml) body += opts.extraHtml;
  html += repPhoneLinks(repV2ThIcons(body));
  html += repV2Footer();
  html += REPORT_FIT_SCRIPT;
  html += printDocClose();
  return html;
}


/* ============ Simple SVG bar chart ============ */
function svgBarChart(items){
  const max = Math.max(1, ...items.map(i=>i.value));
  const barH=22, gap=10, maxW=320;
  const height = items.length*(barH+gap);
  const bars = items.map((it,i)=>{
    const w = Math.max(2, Math.round((it.value/max)*maxW));
    const y = i*(barH+gap);
    return `<rect x="0" y="${y}" width="${w}" height="${barH}" rx="4" fill="#8A1F42"></rect>
      <text x="${maxW+10}" y="${y+barH*0.72}" font-size="12" fill="#2a1116">${escapeHtml(it.name)} (${it.value})</text>`;
  }).join('');
  return `<div class="chart-wrap"><svg viewBox="0 0 ${maxW+180} ${height+10}" style="width:100%;max-width:560px;height:auto;">${bars}</svg></div>`;
}
const DONUT_COLORS = ['#8A1F42','#B08D57','#5A142F','#159669','#2F6FA8','#E99B27','#D9A3B4','#8C7D82'];
function svgDonutChart(items){
  const total = items.reduce((s,i)=>s+i.value,0) || 1;
  const cx=90, cy=90, r=70, sw=32;
  let angle=-90;
  const circumference = 2*Math.PI*r;
  const arcs = items.map((it,i)=>{
    const frac = it.value/total;
    const dash = frac*circumference;
    const el = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${DONUT_COLORS[i%DONUT_COLORS.length]}" stroke-width="${sw}"
      stroke-dasharray="${dash} ${circumference-dash}" stroke-dashoffset="${-angle/360*circumference}" transform="rotate(-90 ${cx} ${cy})"></circle>`;
    angle += frac*360;
    return el;
  }).join('');
  const legend = items.map((it,i)=>`<div style="display:flex;align-items:center;gap:6px;font-size:12.5px;margin-bottom:4px;">
    <span style="width:12px;height:12px;border-radius:3px;background:${DONUT_COLORS[i%DONUT_COLORS.length]};display:inline-block;"></span>
    ${escapeHtml(it.name)} — ${it.value} (${total?Math.round(it.value/total*100):0}%)</div>`).join('');
  return `<div class="chart-wrap" style="display:flex;gap:20px;flex-wrap:wrap;align-items:center;">
    <svg width="180" height="180" viewBox="0 0 180 180">${arcs}<text x="90" y="96" text-anchor="middle" font-size="18" font-weight="800" fill="#2a1116">${total}</text></svg>
    <div>${legend}</div>
  </div>`;
}

