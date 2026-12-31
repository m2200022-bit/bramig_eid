/* ══════════════════════════════════════════════════════════════════
   التقرير الشهري (عرض PowerPoint) — على نمط ملف العرض المعتمد:
   غلاف ← شريحة لكل مسار (المجال عنوانًا، المسار تحته، جدول التفاصيل)
   ← شرائح الأنشطة القرآنية ← شريحة ختام.
   كل نص قابل للتعديل، مع إضافة صفوف وشرائح، وتُحفظ التعديلات لكل شهر.
   ══════════════════════════════════════════════════════════════════ */
const PPT_M = '#8A1538', PPT_G = '#B08D57', PPT_G2 = '#9C7A45';
function pptMonthLabel(m){ const [y,mo] = m.split('-').map(Number); return { name:new Date(y,mo-1,1).toLocaleDateString('ar-QA-u-nu-latn',{month:'long'}), year:String(y) }; }
const ppt2 = n => (n>0 && n<10) ? '0'+n : String(n);
function pptBuild(m){
  const [y,mo] = m.split('-').map(Number), last = new Date(y,mo,0).getDate();
  const start = `${m}-01`, end = `${m}-${String(last).padStart(2,'0')}`;
  const live = (state.orders||[]).filter(o=>isLiveOrder(o) && o.completionStatus!=='الغيت' && o.date && o.date<=end && orderEnd(o)>=start);
  const clip = o=>{ const a = o.date<start?start:o.date, e = orderEnd(o), b = e>end?end:e; return a<=b ? daysCount(a,b) : 0; };
  const placeOf = o=>{ if(o.venue) return o.venue; const s=(state.schools||[]).find(x=>x.id===o.schoolId); return s?s.name:''; };
  const nm = (arr,id)=>{ const x=(arr||[]).find(z=>z.id===id); return x?x.name:''; };
  const slides = [{kind:'cover', title:'التقرير الشهري', sub:'البرامج المجتمعية'}];
  /* التجميع بقواعد «نوع النشاط»: الطلابية ← شريحة لكل مسار (بعد الدمج)، العامة والنوعية ← شريحة لكل برنامج.
     عنوان القسم = نوع النشاط (لا المجال)، والعنوان = المسار/البرنامج */
  const LOC = typeof actLocate==='function' ? actLocate(live) : null;
  const groups = new Map();
  live.forEach(o=>{
    const a = LOC && LOC.get(o.id);
    const tId = a ? a.type : '', tName = a ? ((ACT_TYPES.find(t=>t.id===a.type)||{}).name || '') : '';
    const title = a ? (a.type==='student' ? a.path : a.prog) : (nm(state.programTypes,o.programTypeId) || 'غير محدد');
    const k = tId + '|' + title;
    if(!groups.has(k)) groups.set(k, {tId, section:tName || 'البرامج', title, L:[]});
    groups.get(k).L.push(o); });
  const tOrd = id=>{ const i = (typeof ACT_TYPES!=='undefined' ? ACT_TYPES : []).findIndex(t=>t.id===id); return i<0 ? 9 : i; };
  /* البرامج = صيغ البرامج المدخلة في الطلبات (وإن لم تُدخل: المقترحة من العنوان) */
  const fmtNames = L=>{ const c = new Map();
    L.forEach(o=>{ let f = typeof fmtsOf==='function' ? fmtsOf(o) : [];
      if(!f.length && typeof actFmtGuess==='function'){ const g = actFmtGuess(o.title); if(g) f = [g]; }
      f.forEach(x=>c.set(x, (c.get(x)||0)+1)); });
    return [...c.entries()].sort((a,b)=>b[1]-a[1]).map(([x])=>x); };
  [...groups.values()].sort((a,b)=>tOrd(a.tId)-tOrd(b.tId) || b.L.length-a.L.length).forEach(G=>{
    const L = G.L;
    const days = L.reduce((s,o)=>s+clip(o),0);
    const hrs = Math.round(L.reduce((s,o)=>s+computeHours(o.timeFrom,o.timeTo,o.date,o.date)*clip(o),0)*10)/10;
    const progs = fmtNames(L);
    /* الطلابية: مجال الوزارة المرتبط باسم النشاط/البرنامج يُثبَّت تحت العنوان */
    let fieldN = '';
    if(G.tId==='student' && typeof fieldsForPath==='function'){
      const ids = [...new Set(L.map(o=>o.programTypeId).filter(Boolean))];
      const fs = [...new Set(ids.flatMap(id=>fieldsForPath(id).map(f=>f.name)))].filter(n=>typeof ACT_GOALS!=='undefined' && ACT_GOALS.some(g=>goalNorm(g[1])===goalNorm(n)));
      fieldN = fs.join('، ');
    }
    slides.push({kind:'data', section:G.section, title:G.title, field:fieldN, rows:[
      [ppt2(days),'أيام'], [ppt2(hrs),'ساعات'],
      [ppt2(progs.length), progs.length ? `برامج ((${progs.join('، ')}))` : 'برامج'],
      [ppt2(trCount(L)), /مصل/.test(actNorm(G.title)) ? 'مشرف ومتطوع' : G.tId==='special' ? 'مشرفين ومدرسين' : 'مدربين'],
      [String(L.reduce((s,o)=>s+(Number(o.participantsCount)||0),0)),'مستفيد'],
      [ppt2(new Set(L.map(placeOf).filter(Boolean)).size),'عدد أماكن التنفيذ'] ],
      inits: [...new Set(L.map(o=>String(o.title||'').trim()).filter(Boolean))].join('، ')});   /* عنوان المبادرة أسفل الشريحة */
  });
  /* روح والرحيق: من تقرير الأنشطة القرآنية للشهر نفسه (بنفس بنوده وطريقة جمعه) */
  const pptQuranSlides = mm=>{ const out = [];
  const qByP = {};
  (state.quranActivities||[]).filter(q=>q.month===mm).forEach(q=>{ (qByP[q.programName||''] = qByP[q.programName||''] || []).push(q); });
  Object.entries(qByP).forEach(([pn, Q])=>{
    const sum = k=>Q.reduce((s,x)=>s+(Number(x[k])||0),0), mx = k=>Math.max(0,...Q.map(x=>Number(x[k])||0));
    const froms = Q.map(x=>x.dateFrom).filter(Boolean).sort(), tos = Q.map(x=>x.dateTo).filter(Boolean).sort();
    const dm = d=>{ const [yy,mm,dd]=d.split('-'); return `${+dd}/${+mm}`; };
    const period = froms.length&&tos.length ? `من ${dm(froms[0])} إلى ${dm(tos[tos.length-1])}` : '';
    const pct = Q.length ? Math.round(sum('completionPct')/Q.length*10)/10 : 0;
    const rows = [];
    if(period) rows.push([period,'الفترة']);
    rows.push([ppt2(sum('execDays')),'أيام التنفيذ'], [[...new Set(Q.map(x=>x.method).filter(Boolean))].join('، ')||'—','آلية التسميع'],
      [ppt2(mx('teachersCount')),'المعلمين'], [String(mx('studentsCount')),'الطلاب'],
      [String(sum('memPages')),'صفحات الحفظ'], [String(sum('memParts')),'الأجزاء المحفوظة'],
      [String(sum('revPages')),'صفحات المراجعة'], [String(sum('revParts')),'الأجزاء المراجعة'],
      [pct+'%','نسبة الإنجاز']);
    { const Ts = Q.map(x=>typeof quranTeacherOf==='function' ? quranTeacherOf(x) : null).filter(Boolean);
      if(Ts.length) rows.push([(Math.round(Ts.reduce((a,b)=>a+b.pct,0)/Ts.length*10)/10)+'%','إنجاز المعلم']); }
    out.push({kind:'data', section:'الأنشطة النوعية', title:pn, rows});
  });
  return out; };
  /* من يناير إلى مايو: روح والرحيق تتكرر كما في تقرير ديسمبر الأخير (النسخة المحفوظة إن وُجدت) */
  const isRR = t=>/روح|رحيق/.test(actNorm(String(t||'')));
  let qs = pptQuranSlides(m);
  if(mo>=1 && mo<=5){
    const src = `${y-1}-12`, saved = (state.pptReports||{})[src];
    const decRR = saved ? saved.filter(s=>s && s.kind==='data' && isRR(s.title))
      : pptBuild(src).filter(s=>s && s.kind==='data' && isRR(s.title));
    if(decRR.length){
      for(let k = slides.length-1; k > 0; k--) if(slides[k].kind==='data' && isRR(slides[k].title)) slides.splice(k,1);
      qs = qs.filter(s=>!isRR(s.title)).concat(JSON.parse(JSON.stringify(decRR)).map(s=>Object.assign(s, {fromDec:src})));
    }
  }
  qs.forEach(s=>slides.push(s));
  slides.push({kind:'end', title:'معًا نبني', sub:'جيل المستقبل'});
  return slides;
}
/* ── شريحة على الشاشة / في الطباعة ── */
function pptSlideHtml(s, i, m, edit){
  const ml = pptMonthLabel(m), org = (state.printHeader||{});
  const ce = edit ? ' contenteditable="true" spellcheck="false"' : '';
  const logo = state.logo ? `<img src="${safeImgSrc(state.logo)}" alt="">` : `<span class="pp-lg">${BRAND_MARK_SVG}</span>`;
  const head = `<div class="ps-top"><div class="ps-org">${logo}<div><b>${escapeHtml(org.line2||'')}</b><small>${escapeHtml(org.line1||'')}</small></div></div>
      <div class="ps-mon">التقرير الشهري | <b>${escapeHtml(ml.name)}</b> | ${ml.year}</div></div>
    <div class="ps-dept">${escapeHtml(org.line3||'البرامج المجتمعية')}</div>`;
  const foot = `<div class="ps-foot"><span>${escapeHtml(org.line2||'')}</span><i></i></div>`;
  let body = '';
  if(s.kind==='cover') body = `<div class="ps-cover"><div class="t"${ce} data-k="title">${escapeHtml(s.title)}</div>
      <div class="m">${escapeHtml(ml.name)}<br>${ml.year}</div><div class="s"${ce} data-k="sub">${escapeHtml(s.sub||'')}</div></div>`;
  else if(s.kind==='end') body = `<div class="ps-end">${state.logo?`<img src="${safeImgSrc(state.logo)}" alt="">`:''}<b>${escapeHtml(org.line2||'')}</b>
      <div class="t"${ce} data-k="title">${escapeHtml(s.title||'')}</div><div class="s"${ce} data-k="sub">${escapeHtml(s.sub||'')}</div></div>`;
  else body = `<div class="ps-sec"${ce} data-k="section">${escapeHtml(s.section||'')}</div>
      <div class="ps-ttl"${ce} data-k="title">${escapeHtml(s.title||'')}</div>
      ${s.field?`<div class="ps-fld"${ce} data-k="field">${escapeHtml(s.field)}</div>`:''}
      <table class="ps-tbl">${(s.rows||[]).map((r,ri)=>`<tr><td class="v"${ce} data-r="${ri}" data-c="0">${escapeHtml(r[0])}</td><td class="l"${ce} data-r="${ri}" data-c="1">${escapeHtml(r[1])}</td>${edit?`<td class="x"><button type="button" data-delrow="${ri}" title="حذف الصف">×</button></td>`:''}</tr>`).join('')}</table>
      ${edit?`<button type="button" class="ps-add" data-addrow="1">${icon('plus',13)} إضافة صف</button>`:''}
      ${s.inits ? `<div class="ps-init"${ce} data-k="inits">${escapeHtml(s.inits||'')}</div>` : ''}`;
  const nr = (s.rows||[]).length;
  const hi = s.kind==='data' && !!s.inits;
  return `<div class="ps${nr>7?' many':''}${nr>9?' xmany':''}${hi?' has-init':''}" data-i="${i}">${head}${body}${foot}</div>`;
}
const PPT_CSS = `
.ps{position:relative;width:100%;aspect-ratio:7.5/10.83;background:#fff;border:1px solid #E6D7C0;border-radius:6px;overflow:hidden;direction:rtl;font-family:'Tajawal','Cairo',Arial,sans-serif;display:flex;flex-direction:column;container-type:inline-size;}
.ps *{box-sizing:border-box;}
.ps-top{display:flex;justify-content:space-between;align-items:flex-start;padding:4cqw 5cqw 0;}
.ps-org{display:flex;align-items:center;gap:2cqw;} .ps-org img,.ps-org .pp-lg{width:9cqw;height:9cqw;object-fit:contain;color:${PPT_M};} .ps-org .pp-lg svg{width:100%;height:100%;}
.ps-org b{display:block;color:${PPT_M};font-size:3.2cqw;} .ps-org small{color:#8A7A7E;font-size:2.4cqw;}
.ps-mon{font-size:2.6cqw;color:#8A7A7E;} .ps-mon b{color:${PPT_M};}
.ps-dept{align-self:flex-start;margin:1cqw 5cqw 0;color:${PPT_M};font-weight:800;font-size:3cqw;border-bottom:.5cqw solid ${PPT_G};}
.ps-sec{margin:7cqw 6cqw 0;text-align:center;font-size:8cqw;font-weight:900;color:${PPT_G}!important;line-height:1.25;}
.ps-ttl{margin:2cqw 6cqw 6cqw;text-align:center;font-size:6.2cqw;font-weight:900;color:${PPT_M}!important;}
.ps.xmany .ps-sec{margin-top:2cqw;font-size:6cqw;} .ps.xmany .ps-ttl{font-size:5cqw;margin:1cqw 6cqw 2cqw;} .ps.xmany .ps-tbl{font-size:2.6cqw;border-spacing:0 .5cqw;} .ps.xmany .ps-tbl td{padding:.8cqw 1.6cqw;}
.ps.many .ps-sec{margin-top:4cqw;font-size:7cqw;} .ps.many .ps-ttl{margin-bottom:3cqw;} .ps.many .ps-tbl{font-size:3cqw;border-spacing:0 .7cqw;} .ps.many .ps-tbl td{padding:1.1cqw 2cqw;}
.ps-tbl{margin:0 auto;width:82%;border-collapse:separate;border-spacing:0 1.2cqw;font-size:3.4cqw;}
.ps-tbl td{padding:1.6cqw 2cqw;text-align:center;font-weight:800;}
.ps-tbl td.v{background:${PPT_G2};color:#fff;width:38%;border-radius:1cqw 0 0 1cqw;}
.ps-tbl td.l{background:#EFEAE4;color:#2B1A1F;border-radius:0 1cqw 1cqw 0;}
.ps-tbl td.x{width:0;padding:0;} .ps-tbl td.x button{all:unset;cursor:pointer;color:#B3261E;font-weight:900;padding:0 1.5cqw;font-size:3cqw;line-height:1;}
.ps-tbl td.v{white-space:nowrap;} .ps-tbl td{line-height:1.35;}
.ps-init{margin:1cqw 9cqw 0;text-align:center;font-size:2.9cqw;font-weight:700;color:${PPT_M};line-height:1.5;}
.ps.has-init .ps-sec{margin-top:4cqw;} .ps.has-init .ps-ttl{margin-bottom:3cqw;} .ps.has-init .ps-tbl{border-spacing:0 .8cqw;} .ps.has-init .ps-tbl td{padding:1.2cqw 2cqw;}
.ps.has-init.many .ps-sec{margin-top:2cqw;font-size:6.4cqw;} .ps.has-init.many .ps-ttl{margin-bottom:1.6cqw;font-size:5.4cqw;}
.ps.xmany .ps-init{margin-top:.6cqw;font-size:2.4cqw;}
.ps-fld{margin:-4cqw 6cqw 4cqw;text-align:center;font-size:3.2cqw;font-weight:800;color:#1E6B45;}
.ps.has-init .ps-fld{margin:-2cqw 6cqw 2.4cqw;} .ps.many .ps-fld{margin:-2cqw 6cqw 2cqw;font-size:2.8cqw;}
.ps-add{all:unset;cursor:pointer;margin:1cqw auto 0;font-size:2.8cqw;color:${PPT_M};border:1px dashed ${PPT_G};border-radius:99px;padding:.6cqw 3cqw;display:inline-flex;align-items:center;gap:1cqw;align-self:center;}
.ps-cover{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3cqw;text-align:center;}
.ps-cover .t{font-size:12cqw;font-weight:900;color:${PPT_M};} .ps-cover .m{font-size:9cqw;font-weight:900;color:${PPT_G};line-height:1.2;}
.ps-cover .s{font-size:6.5cqw;font-weight:900;color:${PPT_G2};}
.ps-end{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2cqw;text-align:center;}
.ps-end img{width:28cqw;} .ps-end b{color:${PPT_M};font-size:5cqw;} .ps-end .t{margin-top:6cqw;font-size:6cqw;color:${PPT_M};} .ps-end .s{font-size:6.5cqw;font-weight:900;color:#2E5E4E;}
.ps-foot{margin-top:auto;height:6cqw;background:${PPT_M};display:flex;align-items:center;justify-content:space-between;padding:0 4cqw;color:#F3D9B0;font-size:2.4cqw;border-top:.6cqw solid ${PPT_G};}
.ps.xmany .ps-sec{margin-top:2cqw;font-size:6cqw;} .ps.xmany .ps-ttl{font-size:5cqw;margin:1cqw 6cqw 2cqw;} .ps.xmany .ps-tbl{font-size:2.6cqw;border-spacing:0 .5cqw;} .ps.xmany .ps-tbl td{padding:.8cqw 1.6cqw;}
.ps [contenteditable]:hover{outline:1px dashed ${PPT_G};} .ps [contenteditable]:focus{outline:2px solid ${PPT_M};background:#FFFDF6;}
`;
function drawPptMonthly(box, back){
  const now = todayStr();
  let m = now.slice(0,7);
  state.pptReports = state.pptReports || {};
  let slides = null;
  box.innerHTML = `<style>${PPT_CSS}
    .pp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;margin-top:12px;}
    .pp-card{display:flex;flex-direction:column;gap:6px;} .pp-bar{display:flex;gap:4px;justify-content:center;flex-wrap:wrap;}
    .pp-bar button{all:unset;cursor:pointer;font-size:11.5px;border:1px solid #E6D7C0;border-radius:8px;padding:2px 8px;background:#FBF6EE;color:#5E1530;display:inline-flex;gap:4px;align-items:center;}
    .pp-bar button:hover{border-color:#8A1538;} .pp-bar .n{font-weight:800;color:#8A7A7E;font-size:11px;align-self:center;}
  </style>
  <div class="card"><h2>${icon('layers',15)} التقرير الشهري — عرض PowerPoint
      <button class="btn btn-outline btn-sm" type="button" id="pp_back">${icon('chevronRight',14)} كل التقارير</button></h2>
    <div class="rp-dates" style="margin-bottom:10px;"><div class="rp-date"><label>الشهر</label><input id="pp_month" type="month" lang="en-GB" value="${m}"></div></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
      <button class="btn btn-primary" id="pp_dl">${icon('download',15)} تنزيل PowerPoint</button>
      <button class="btn btn-outline" id="pp_print">${icon('printer',15)} طباعة / PDF</button>
      <button class="btn btn-outline" id="pp_addSlide">${icon('plus',15)} إضافة شريحة</button>
      <button class="btn btn-outline" id="pp_save">${icon('check',15)} حفظ التعديلات</button>
      <button class="btn btn-outline" id="pp_rebuild" title="إعادة بناء الشرائح من بيانات الشهر (تُفقد التعديلات اليدوية)">${icon('refresh',15)} تحديث من البيانات</button>
      <span class="helper" id="pp_state"></span>
    </div>
    <div class="helper" style="margin-top:8px;">لكل مسار شريحة: نوع النشاط عنوانًا، والمسار أو البرنامج تحته، و«البرامج» من صيغ البرامج المدخلة، والتفاصيل في الجدول. اضغط على أي نص لتعديله، وأضف صفوفًا أو شرائح كما تحتاج، ثم «حفظ التعديلات» لتبقى لهذا الشهر.</div>
    <div class="pp-grid" id="pp_grid"></div></div>`;
  const $ = id=>document.getElementById(id);
  const stateTxt = ()=>{ $('pp_state').textContent = state.pptReports[m] ? 'تعرض نسخة معدّلة محفوظة لهذا الشهر' : 'مبنية تلقائيًا من بيانات الشهر'; };
  /* المصلى المتنقل: «مشرف ومتطوع» بدل «مدربين» — حتى في النسخ المعدّلة المحفوظة سابقًا */
  const fixLabels = L=>{ (L||[]).forEach(sl=>{ if(sl && sl.kind==='data' && /مصل/.test(actNorm(String(sl.title||'') + ' ' + String(sl.section||''))) && Array.isArray(sl.rows))
      sl.rows.forEach(r=>{ if(Array.isArray(r) && /^\s*(مدربين|متدربين|المدربين)\s*$/.test(String(r[1]||''))) r[1] = 'مشرف ومتطوع'; });
    else if(sl && sl.kind==='data' && /الانشطه النوعيه/.test(actNorm(String(sl.section||''))) && Array.isArray(sl.rows))
      sl.rows.forEach(r=>{ if(Array.isArray(r) && /^\s*(مدربين|متدربين|المدربين)\s*$/.test(String(r[1]||''))) r[1] = 'مشرفين ومدرسين'; }); }); return L; };
  const load = ()=>{ slides = fixLabels(state.pptReports[m] ? JSON.parse(JSON.stringify(state.pptReports[m])) : pptBuild(m)); draw(); stateTxt(); };
  const collect = ()=>{ $('pp_grid').querySelectorAll('.ps').forEach(el=>{ const s = slides[+el.dataset.i];
      el.querySelectorAll('[data-k]').forEach(x=>{ s[x.dataset.k] = x.innerText.trim(); });
      el.querySelectorAll('td[data-r]').forEach(x=>{ s.rows[+x.dataset.r][+x.dataset.c] = x.innerText.trim(); }); }); };
  function draw(){
    $('pp_grid').innerHTML = slides.map((s,i)=>`<div class="pp-card">${pptSlideHtml(s,i,m,true)}
      <div class="pp-bar"><span class="n">${i+1}</span><button type="button" data-up="${i}" title="تقديم">▲</button><button type="button" data-dn="${i}" title="تأخير">▼</button>
      <button type="button" data-dup="${i}">${icon('copy',12)} نسخ</button><button type="button" data-del="${i}">${icon('trash',12)} حذف</button></div></div>`).join('');
    const g = $('pp_grid');
    const mut = fn=>e=>{ collect(); fn(e); draw(); };
    g.querySelectorAll('[data-delrow]').forEach(b=>b.onclick = mut(()=>{ const i=+b.closest('.ps').dataset.i; slides[i].rows.splice(+b.dataset.delrow,1); }));
    g.querySelectorAll('[data-addrow]').forEach(b=>b.onclick = mut(()=>{ const i=+b.closest('.ps').dataset.i; slides[i].rows.push(['0','بند جديد']); }));
    g.querySelectorAll('[data-del]').forEach(b=>b.onclick = mut(()=>{ if(confirm('حذف هذه الشريحة؟')) slides.splice(+b.dataset.del,1); }));
    g.querySelectorAll('[data-dup]').forEach(b=>b.onclick = mut(()=>{ const i=+b.dataset.dup; slides.splice(i+1,0,JSON.parse(JSON.stringify(slides[i]))); }));
    g.querySelectorAll('[data-up]').forEach(b=>b.onclick = mut(()=>{ const i=+b.dataset.up; if(i>0) [slides[i-1],slides[i]]=[slides[i],slides[i-1]]; }));
    g.querySelectorAll('[data-dn]').forEach(b=>b.onclick = mut(()=>{ const i=+b.dataset.dn; if(i<slides.length-1) [slides[i+1],slides[i]]=[slides[i],slides[i+1]]; }));
  }
  $('pp_back').onclick = back;
  $('pp_month').onchange = ()=>{ m = $('pp_month').value || m; load(); };
  $('pp_addSlide').onclick = ()=>{ collect(); const at = slides.length && slides[slides.length-1].kind==='end' ? slides.length-1 : slides.length;
    slides.splice(at,0,{kind:'data', section:'عنوان المجال', title:'اسم المسار / البرنامج', rows:[['0','أيام'],['0','ساعات'],['0','مستفيد']]}); draw();
    setTimeout(()=>{ const c=$('pp_grid').children[at]; if(c) c.scrollIntoView({behavior:'smooth',block:'center'}); },50); };
  $('pp_save').onclick = async ()=>{ collect(); state.pptReports[m] = JSON.parse(JSON.stringify(slides)); await saveState(); stateTxt(); toast('حُفظت تعديلات تقرير '+pptMonthLabel(m).name); };
  $('pp_rebuild').onclick = async ()=>{ if(state.pptReports[m] && !confirm('إعادة البناء من البيانات تحذف التعديلات اليدوية المحفوظة لهذا الشهر. متابعة؟')) return;
    if(state.pptReports[m]){ delete state.pptReports[m]; await saveState(); } load(); };
  $('pp_print').onclick = ()=>{ collect();
    let html = printDocOpen(PRINT_THEME).replace('</head>', `<style>${PPT_CSS} .doc{padding:0!important;} .ps{border:none;border-radius:0;width:202mm;margin:0 auto;page-break-after:always;break-after:page;} .ps:last-child{page-break-after:auto;}</style></head>`);
    html += slides.map((s,i)=>pptSlideHtml(s,i,m,false)).join('') + printDocClose();
    doPrintDoc(html, false, 'A4', `التقرير الشهري - ${pptMonthLabel(m).name} ${pptMonthLabel(m).year}`); };
  $('pp_dl').onclick = async ()=>{ collect(); try{ await pptDownload(slides, m); }catch(e){ console.error(e); toast('تعذّر إنشاء ملف PowerPoint: '+(e.message||e)); } };
  load();
}
function loadPptxGen(){
  if(window.PptxGenJS) return Promise.resolve(window.PptxGenJS);
  return new Promise((res,rej)=>{ const sc=document.createElement('script');
    sc.src='https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js';
    sc.onload=()=>res(window.PptxGenJS); sc.onerror=()=>rej(new Error('تعذّر تحميل مكتبة PowerPoint — تحقق من الإنترنت')); document.head.appendChild(sc); });
}
/* علامة اتجاه (من اليمين لليسار) حول النص: تمنع انعكاس الأقواس «(( ))» في PowerPoint كما في ملف PDF */
const RL = t => t ? '\u200F' + String(t).replace(/\)/g, ')\u200F').replace(/\(/g, '\u200F(') + '\u200F' : t;
async function pptDownload(slides, m){
  toast('جارٍ إنشاء ملف PowerPoint…');
  const P = await loadPptxGen(); const p = new P();
  p.defineLayout({name:'A4P', width:7.5, height:10.83}); p.layout = 'A4P'; p.rtlMode = true;
  const ml = pptMonthLabel(m), org = state.printHeader||{}, F = 'Arial';
  const M = PPT_M.slice(1), G = PPT_G.slice(1), G2 = PPT_G2.slice(1);
  const frame = sl=>{
    if(state.logo && /^data:image/.test(state.logo)) sl.addImage({data:state.logo, x:6.45, y:0.3, w:0.75, h:0.75, sizing:{type:'contain',w:0.75,h:0.75}});
    sl.addText([{text:org.line2||'', options:{bold:true, color:M, fontSize:12, breakLine:true}},{text:org.line1||'', options:{color:'8A7A7E', fontSize:8}}],
      {x:3.6, y:0.35, w:2.8, h:0.65, align:'right', rtlMode:true, fontFace:F});
    sl.addText(`التقرير الشهري | ${ml.name} | ${ml.year}`, {x:0.3, y:0.35, w:2.8, h:0.35, fontSize:9, color:'8A7A7E', align:'left', rtlMode:true, fontFace:F});
    sl.addText(org.line3||'البرامج المجتمعية', {x:4.9, y:1.05, w:2.3, h:0.3, fontSize:10, bold:true, color:M, align:'right', rtlMode:true, fontFace:F});
    sl.addShape(p.ShapeType.rect, {x:0, y:10.43, w:7.5, h:0.4, fill:{color:M}, line:{color:M}});
    sl.addShape(p.ShapeType.rect, {x:0, y:10.39, w:7.5, h:0.05, fill:{color:G}, line:{color:G}});
  };
  slides.forEach(s=>{
    const sl = p.addSlide(); sl.background = {color:'FFFFFF'}; frame(sl);
    if(s.kind==='cover'){
      sl.addText(s.title||'', {x:0.5,y:2.6,w:6.5,h:1.1, fontSize:44, bold:true, color:M, align:'center', rtlMode:true, fontFace:F});
      sl.addText(`${ml.name}\n${ml.year}`, {x:0.5,y:3.8,w:6.5,h:1.8, fontSize:36, bold:true, color:G, align:'center', rtlMode:true, fontFace:F});
      sl.addText(s.sub||'', {x:0.5,y:6,w:6.5,h:0.9, fontSize:26, bold:true, color:G2, align:'center', rtlMode:true, fontFace:F});
    } else if(s.kind==='end'){
      if(state.logo && /^data:image/.test(state.logo)) sl.addImage({data:state.logo, x:2.6, y:2.6, w:2.3, h:2.3, sizing:{type:'contain',w:2.3,h:2.3}});
      sl.addText(org.line2||'', {x:0.5,y:5.1,w:6.5,h:0.6, fontSize:20, bold:true, color:M, align:'center', rtlMode:true, fontFace:F});
      sl.addText(s.title||'', {x:0.5,y:6.4,w:6.5,h:0.6, fontSize:22, color:M, align:'center', rtlMode:true, fontFace:F});
      sl.addText(s.sub||'', {x:0.5,y:7.0,w:6.5,h:0.7, fontSize:26, bold:true, color:'2E5E4E', align:'center', rtlMode:true, fontFace:F});
    } else {
      sl.addText(RL(s.section||''), {x:0.4,y:1.5,w:6.7,h:1.1, fontSize:30, bold:true, color:G, align:'center', valign:'middle', rtlMode:true, fontFace:F, fit:'shrink'});
      if(s.field) sl.addText(RL(s.field), {x:0.4,y:3.36,w:6.7,h:0.3, fontSize:13, bold:true, color:'1E6B45', align:'center', rtlMode:true, fontFace:F, fit:'shrink'});
      sl.addText(RL(s.title||''), {x:0.4,y:2.65,w:6.7,h:0.75, fontSize:24, bold:true, color:M, align:'center', rtlMode:true, fontFace:F, fit:'shrink'});
      const rows = (s.rows||[]).map(r=>[
        {text:r[0]||'', options:{fill:{color:G2}, color:'FFFFFF', bold:true, align:'center', valign:'middle'}},
        {text:RL(r[1]||''), options:{fill:{color:'EFEAE4'}, color:'2B1A1F', bold:true, align:'center', valign:'middle', rtlMode:true}} ]);
      if(rows.length) sl.addTable(rows, {x:0.85, y:3.7, w:5.8, colW:[2.2,3.6], fontSize:13, fontFace:F, rowH:0.46,
        border:{type:'solid', pt:3, color:'FFFFFF'}, autoPage:false});
      if(s.inits){ const yy = Math.min(9.4, 3.7 + rows.length*0.46 + 0.04);   /* أسفل الجدول مباشرة، بلا مربع ولا عنوان */
        sl.addText(RL(s.inits), {x:0.85, y:yy, w:5.8, h:0.6, fontSize:12, bold:true, color:M, align:'center', valign:'top', rtlMode:true, fontFace:F, fit:'shrink'}); }
    }
  });
  await p.writeFile({fileName:`التقرير الشهري - ${ml.name} ${ml.year}.pptx`});
  toast('تم تنزيل ملف PowerPoint');
}
