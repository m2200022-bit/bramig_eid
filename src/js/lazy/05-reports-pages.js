function renderAdminPage(c){
  const today=todayStr();
  c.classList.add('big-inputs');
  c.innerHTML = `
  <div class="card">
    <h2>عرض الفعاليات اليومية</h2>
    <div class="no-date-hint" style="display:flex; gap:10px; flex-wrap:wrap; align-items:flex-end; margin-bottom:10px;">
      <div class="field" style="margin:0;"><label>من تاريخ</label><input id="adm_from" type="date" lang="en-GB" value="${today}" style="width:150px;"></div>
      <div class="field" style="margin:0;"><label>إلى تاريخ</label><input id="adm_to" type="date" lang="en-GB" value="${today}" style="width:150px;"></div>
      <div class="field" style="margin:0;"><label>🔎 أمر التكليف</label><input id="adm_serial" type="number" lang="en" placeholder="1234" style="width:150px;"></div>
    </div>
    <button class="btn btn-primary" id="adm_filter">عرض</button>
    <button class="icon-btn rect" id="adm_print" data-tip="طباعة" title="طباعة" aria-label="طباعة">${icon('printer',17)}</button>
    <button class="icon-btn rect" id="adm_pdf" data-tip="تنزيل PDF" title="تنزيل PDF" aria-label="تنزيل PDF">${icon('download',17)}</button>
    <button class="icon-btn rect" id="adm_excel" data-tip="تنزيل Excel" title="تنزيل Excel" aria-label="تنزيل Excel">${icon('sheet',17)}</button>
    <div class="adm-tools" style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-top:8px; padding-top:8px; border-top:1px dashed var(--line);">
      <select id="adm_reqPick" style="width:auto; min-width:190px;">
        <option value="">— كل الطلبات —</option>
        ${state.adminRequestsList.map(r=>`<option value="${r.id}">${escapeHtml(r.name)} — ${escapeHtml(r.category||'إداري')}</option>`).join('')}
      </select>
      <button class="icon-btn rect" id="adm_reqPrint" data-tip="طباعة هذا الطلب" title="طباعة هذا الطلب" aria-label="طباعة هذا الطلب">${icon('printer',17)}</button>
      <button class="icon-btn rect" id="adm_reqPdf" data-tip="PDF لهذا الطلب" title="PDF لهذا الطلب" aria-label="PDF لهذا الطلب">${icon('download',17)}</button>
      <button class="icon-btn rect" id="adm_reqExcel" data-tip="Excel لهذا الطلب" title="Excel لهذا الطلب" aria-label="Excel لهذا الطلب">${icon('sheet',17)}</button>
    </div>
  </div>
  <div class="card" id="adm_kpis"></div>
  <div class="card" id="adm_results"></div>`;
  function getList(){
    const from=document.getElementById('adm_from').value, to=document.getElementById('adm_to').value;
    const serialQ=document.getElementById('adm_serial').value.trim();
    // البحث برقم أمر التكليف يتجاوز فلتر التاريخ ليجد الفعالية أيًا كان تاريخها
    if(serialQ){
      return {list: state.orders.filter(o=>String(o.serial).includes(serialQ)).sort((a,b)=> (a.date||'').localeCompare(b.date||'')), from, to};
    }
    /* تصفية بالتقاطع: تُعرض الفعالية إذا تداخلت مدتها (من تاريخ البداية إلى تاريخ الانتهاء)
       مع الفترة المطلوبة — وليس فقط إذا كان تاريخ بدايتها داخلها. هذا يضمن ظهور الفعاليات
       متعددة الأيام التي تبدأ قبل الفترة وتمتد داخلها. */
    return {list: state.orders.filter(o=>{
      if(!isLiveOrder(o)) return false;
      const s = o.date || '';
      const e = orderEnd(o);
      if(!s && !e) return false;
      if(from && e && e < from) return false;
      if(to && s && s > to) return false;
      return true;
    }).sort((a,b)=> (a.date||'').localeCompare(b.date||'')), from, to};
  }
  function computeKpis(list){
    const trainerSet = new Set(); list.forEach(o=>(o.trainerIds||[]).forEach(id=>trainerSet.add(id)));
    const schoolSet = new Set(list.map(o=>o.schoolId).filter(Boolean));
    let totalHours=0; list.forEach(o=>{ if(o.timeFrom&&o.timeTo){ const s=parseDT(o.date,o.timeFrom), e=parseDT(o.date,o.timeTo); if(s&&e) totalHours+=Math.max(0,(e-s)/3600000)*daysCount(o.date,o.dateTo); } });
    let totalReqs=0; const reqCounts={};
    list.forEach(o=>(o.adminRequests||[]).forEach(id=>{ totalReqs++; reqCounts[id]=(reqCounts[id]||0)+1; }));
    return {events:list.length, trainers:trainerSet.size, hours:totalHours, schools:schoolSet.size, reqs:totalReqs, reqCounts};
  }
  function reqBreakdownTable(reqCounts){
    const rows = Object.entries(reqCounts).map(([id,count])=>{ const r=state.adminRequestsList.find(x=>x.id===id); return [r?r.name:id, count]; });
    if(!rows.length) return `<div class="empty-state">لا توجد طلبات إدارية ضمن هذه الفترة</div>`;
    return `<table><thead><tr><th>الطلب الإداري</th><th>عدد مرات الطلب</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${escapeHtml(r[0])}</td><td>${r[1]}</td></tr>`).join('')}</tbody></table>`;
  }
  function doFilter(){
    const {list}=getList();
    const k = computeKpis(list);
    document.getElementById('adm_kpis').innerHTML = `<h2>ملخص الفترة</h2>
      <div class="stat-grid">
        ${statBox('📋', k.events, 'عدد الفعاليات')}
        ${statBox('\uD83E\uDDD1\u200D\uD83C\uDFEB', k.trainers, 'عدد المدربين')}
        ${statBox('⏱️', k.hours.toFixed(1), 'إجمالي عدد الساعات')}
        ${statBox('🏫', k.schools, 'عدد المدارس')}
        ${statBox('🗂️', k.reqs, 'عدد الطلبات الإدارية')}
      </div>
      <h3 style="margin-top:16px;font-family:var(--font-head);color:var(--maroon-800);">توزيع الطلبات الإدارية خلال الفترة</h3>
      ${reqBreakdownTable(k.reqCounts)}`;
    const box_adm = document.getElementById('adm_results');
    box_adm.innerHTML = `<h2>النتائج (${list.length})</h2>` + dailyReportTable(list);
    enhanceReportTable(box_adm);
  }
  document.getElementById('adm_filter').onclick=doFilter;
  document.getElementById('adm_serial').addEventListener('input', doFilter);
  /* طباعة/تصدير طلب إداري واحد على حدة */
  function reqFilteredRows(){
    const rid = document.getElementById('adm_reqPick').value;
    const {list, from, to} = getList();
    const req = state.adminRequestsList.find(r=>r.id===rid);
    const filtered = rid ? list.filter(o=>(o.adminRequests||[]).includes(rid)) : list;
    return {rid, req, list:filtered, from, to};
  }
  function reqRowsOf(list){
    return list.map((o,i)=>{
      const school = state.schools.find(s=>s.id===o.schoolId);
      const supervisor = school ? school.supervisors.find(s=>s.id===o.supervisorId) : null;
      return [i+1, o.serial, o.title, fmtDate(o.date), fmtDate(orderEnd(o)),
              fullTimeRange(o.timeFrom,o.timeTo), school?school.name:'',
              supervisor?supervisor.phone||'':'', trainerNames(o), trainerPhones(o)];
    });
  }
  const REQ_HEADERS = ['م','أمر التكليف','عنوان الفعالية','من تاريخ','إلى تاريخ','الوقت','المكان','رقم المشرف','مقدم البرنامج','رقم هاتفه'];
  function reqPrint(){
    const {req, list, from, to} = reqFilteredRows();
    if(!list.length){ toast('لا توجد فعاليات لهذا الطلب ضمن الفترة'); return; }
    doPrintDoc(buildReportDoc({
      titleAr: req ? `الطلب الإداري: ${req.name}` : 'كل الطلبات الإدارية',
      subtitle:`من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'} — عدد الفعاليات: ${list.length}`,
      headers: REQ_HEADERS,
      rows: reqRowsOf(list).map(r=>r.map(v=>escapeHtml(String(v))))
    }), true, 'A4');
  }
  document.getElementById('adm_reqPrint').onclick = reqPrint;
  document.getElementById('adm_reqPdf').onclick = reqPrint;
  document.getElementById('adm_reqExcel').onclick = ()=>{
    const {req, list, from, to} = reqFilteredRows();
    if(!list.length){ toast('لا توجد فعاليات لهذا الطلب ضمن الفترة'); return; }
    const nm = req ? req.name.replace(/[\\/:*?"<>|]/g,'') : 'كل_الطلبات';
    exportToExcel(`طلب_${nm}.xlsx`, REQ_HEADERS, reqRowsOf(list),
      `${req?req.name:'كل الطلبات الإدارية'} (من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'})`);
  };
  document.getElementById('adm_excel').onclick=()=>{
    const {list, from, to}=getList();
    const rows = list.map((o,i)=>{
      const school = state.schools.find(s=>s.id===o.schoolId);
      const supervisor = school ? school.supervisors.find(s=>s.id===o.supervisorId) : null;
      const reqs = (o.adminRequests||[]).map(id=>{const r=state.adminRequestsList.find(x=>x.id===id); return r?r.name:'';}).filter(Boolean).join('، ');
      return [i+1, o.serial, o.title, fmtDate(o.date), fmtDate(orderEnd(o)), fullTimeRange(o.timeFrom,o.timeTo), school?school.name:'', supervisor?supervisor.phone||'':'', o.participantsCount||'', trainerNames(o), trainerPhones(o), reqs||'—'];
    });
    exportToExcel('جدول_الفعاليات.xlsx', ['م','أمر التكليف','عنوان الفعالية','من تاريخ','إلى تاريخ','الوقت','المكان','رقم المشرف','عدد المشاركين','مقدم البرنامج','رقم هاتفه','الطلبات الإدارية للبرنامج'], rows, `جدول الفعاليات خلال فترة (من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'})`);
  };
  document.getElementById('adm_print').onclick=async ()=>{
    const {list, from, to}=getList();
    const k = computeKpis(list);
    const rows = await Promise.all(list.map(async (o,i)=>{
      const school = state.schools.find(s=>s.id===o.schoolId);
      const supervisor = school ? school.supervisors.find(s=>s.id===o.supervisorId) : null;
      const reqs = (o.adminRequests||[]).map(id=>{const r=state.adminRequestsList.find(x=>x.id===id); return r?r.name:'';}).filter(Boolean).join('، ');
      return [i+1, o.serial, escapeHtml(o.title), fmtDate(o.date), fmtDate(orderEnd(o)), escapeHtml(fullTimeRange(o.timeFrom,o.timeTo)), school?escapeHtml(school.name):'', supervisor&&supervisor.phone?phoneLink(supervisor.phone):'', o.participantsCount||'', trainerMiniTable(o), reqs||'—'];
    }));
    const reqRows = Object.entries(k.reqCounts).map(([id,count])=>{ const r=state.adminRequestsList.find(x=>x.id===id); return `<tr><td>${escapeHtml(r?r.name:id)}</td><td>${count}</td></tr>`; }).join('') || '<tr><td colspan="2" style="text-align:center;color:#999;">لا توجد</td></tr>';
    doPrintDoc(buildReportDoc({
      titleAr:'جدول الفعاليات خلال فترة', subtitle:`من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'}`,
      kpis:[{v:k.events,l:'عدد الفعاليات'},{v:k.trainers,l:'عدد المدربين'},{v:k.hours.toFixed(1),l:'إجمالي عدد الساعات'},{v:k.schools,l:'عدد المدارس'},{v:k.reqs,l:'عدد الطلبات الإدارية'}],
      headers:['م','أمر التكليف','عنوان الفعالية','من تاريخ','إلى تاريخ','الوقت','المكان','رقم المشرف','عدد المشاركين','مقدم البرنامج','الطلبات الإدارية للبرنامج'],
      rows,
      extraHtml:`<div class="sec-t">توزيع الطلبات الإدارية خلال الفترة</div><table><thead><tr><th>الطلب الإداري</th><th>عدد مرات الطلب</th></tr></thead><tbody>${reqRows}</tbody></table>`
    }), true, 'A4');
  };
  document.getElementById('adm_pdf').onclick=()=>document.getElementById('adm_print').onclick();
  doFilter();
}

/* ============ Admin Requests Report Page ============ */
function renderAdminRequestsReportPage(c){
  c.innerHTML = `
  <div class="card">
    <h2>تقرير الطلبات الإدارية</h2>
    <div class="grid">
      <div class="field"><label>البحث خلال</label><select id="arq_range"><option value="">فترة مخصصة (من/إلى)</option><option value="week">أسبوع بدءًا من</option><option value="month">شهر بدءًا من</option></select></div>
      <div class="field"><label>من تاريخ / تاريخ البداية</label><input id="arq_from" type="date" lang="en-GB"></div>
      <div class="field" id="arq_toWrap"><label>إلى تاريخ</label><input id="arq_to" type="date" lang="en-GB"></div>
    </div>
    <button class="btn btn-primary" id="arq_go">عرض</button>
    <button class="icon-btn rect" id="arq_print" title="طباعة الكل">🖨️ الكل</button>
    <button class="icon-btn rect" id="arq_excel" title="تنزيل Excel للكل">📊 الكل</button>
    <button class="icon-btn rect" id="arq_pdf" title="تنزيل PDF للكل">📄 الكل</button>
    <span style="margin-inline-start:10px;"></span>
    <button class="icon-btn rect" id="arq_printSel" title="طباعة المحدد فقط">🖨️ المحدد</button>
    <button class="icon-btn rect" id="arq_excelSel" title="تنزيل Excel للمحدد فقط">📊 المحدد</button>
    <button class="icon-btn rect" id="arq_pdfSel" title="تنزيل PDF للمحدد فقط">📄 المحدد</button>
    <span style="margin-inline-start:10px;"></span>
    <button class="btn btn-primary" id="arq_forms" title="ملف Excel بأوراق: تغطية إعلامية، سيارة المركز، طلب مندوب، مرافق — يُملأ تلقائيًا من الطلبات الإدارية (المحدد إن وُجد، وإلا كل الفترة)">${icon('sheet',15)} نماذج الطلبات (Excel)</button>
    <div class="helper" style="margin-top:8px;">«نماذج الطلبات»: تغطية إعلامية (تصوير وتوثيق، مونتاج) · سيارة المركز (توفير سيارة) · طلب مندوب (توفير مندوب لإيصال المدرب) · مرافق (حجز مخيم، حجز استراحة المؤسسة، توفير مقر المركز).</div>
  </div>
  <div class="card" id="arq_result"></div>`;

  document.getElementById('arq_range').addEventListener('change', (e)=>{
    document.getElementById('arq_toWrap').style.display = e.target.value ? 'none' : '';
  });

  function getList(){
    const range = document.getElementById('arq_range').value;
    const fromInput = document.getElementById('arq_from').value;
    let from = fromInput, to = document.getElementById('arq_to').value;
    if(range && fromInput){
      if(range==='week') to = addDaysISO(fromInput, 6);
      else if(range==='month'){
        const d = new Date(fromInput+'T00:00:00'); d.setMonth(d.getMonth()+1);
        const nx = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
        to = addDaysISO(nx, -1);                     // بدون toISOString (يزيح اليوم في توقيت قطر)
      }
    }
    const list = state.orders.filter(o=> isLiveOrder(o) && (o.adminRequests||[]).length>0 && (!from||o.date>=from) && (!to||o.date<=to))
      .sort((a,b)=> (a.date||'').localeCompare(b.date||'') || a.serial-b.serial);
    return {list, from, to};
  }
  function rowsOf(list){
    const rows = [];
    list.forEach(o=>{
      const school = state.schools.find(s=>s.id===o.schoolId);
      const dateStr = o.dateTo && o.dateTo!==o.date ? `${fmtDate(o.date)} — ${fmtDate(o.dateTo)}` : fmtDate(o.date);
      const reqs = (o.adminRequests||[]).map(id=>{ const r=state.adminRequestsList.find(x=>x.id===id); return r?r.name:''; })
        .filter(Boolean).sort((a,b)=>a.localeCompare(b,'ar'));
      if(!reqs.length) return;
      /* أمر التكليف الواحد = صف واحد، وطلباته مجمّعة في مربع واحد */
      rows.push({o, school, dateStr, reqs, reqName: reqs.join('، ')});
    });
    return rows;
  }
  /* المكان + مكان التنفيذ الفعلي بخلفية صفراء للتمييز */
  function placeCell(o){ return repPlacePhone(o); }
  /* الطلبات الإدارية في مربع واحد — كل طلب في سطر */
  function reqsCell(r){
    return r.reqs.map(x=>`<div style="padding:1px 0;white-space:normal;overflow-wrap:anywhere;font-size:.9em;line-height:1.3;text-align:right;">• ${escapeHtml(x)}</div>`).join('');
  }
  function draw(){
    const {list} = getList();
    const rows = rowsOf(list);
    const box = document.getElementById('arq_result');
    const reqTotal = rows.reduce((s,r)=>s+r.reqs.length, 0);
    box.innerHTML = `<h2>النتائج — ${rows.length} ${eventWord(rows.length)} · ${reqTotal} طلب إداري</h2>
      <table><thead><tr><th></th><th>#</th><th>عنوان الفعالية</th><th>التاريخ</th><th>الوقت</th><th>المدة</th><th>المكان / هاتف المشرف</th><th>مقدم الفعالية</th><th>الطلبات الإدارية</th></tr></thead><tbody>
        ${rows.map(r=>`<tr><td><input type="checkbox" class="arq-check" data-id="${r.o.id}"></td><td>${r.o.serial}</td><td style="text-align:right;">${escapeHtml(r.o.title||'')}</td><td>${repPeriodCell(r.o)}</td><td>${escapeHtml(fullTimeRange(r.o.timeFrom,r.o.timeTo))}</td><td>${daysCount(r.o.date,r.o.dateTo)} ي / ${computeHours(r.o.timeFrom,r.o.timeTo,r.o.date,r.o.dateTo)} س</td><td>${placeCell(r.o)}</td><td>${repTrainers(r.o)}</td><td style="text-align:right;">${reqsCell(r)}</td></tr>`).join('') || '<tr><td colspan="9" class="empty-state">لا توجد طلبات إدارية ضمن هذه الفترة</td></tr>'}
      </tbody></table>`;
    enhanceReportTable(box);
  }
  document.getElementById('arq_go').onclick=draw;
  document.getElementById('arq_forms').onclick = ()=>{
    const {list, from, to} = getList();
    const ids = Array.from(document.querySelectorAll('.arq-check:checked')).map(cb=>cb.dataset.id);
    const use = ids.length ? list.filter(o=>ids.includes(o.id)) : list;
    if(!use.length){ toast('لا توجد فعاليات بطلبات إدارية في الفترة'); return; }
    exportRequestForms(use, from, to);
  };

  function selectedRows(){
    const ids = Array.from(document.querySelectorAll('.arq-check:checked')).map(cb=>cb.dataset.id);
    const {list} = getList();
    return rowsOf(list.filter(o=>ids.includes(o.id)));
  }
  function excelRowsOf(rows){
    return rows.map(r=>[r.o.serial, r.o.title||'', r.dateStr, fullTimeRange(r.o.timeFrom,r.o.timeTo), `${daysCount(r.o.date,r.o.dateTo)} يوم / ${computeHours(r.o.timeFrom,r.o.timeTo,r.o.date,r.o.dateTo)} ساعة`,
      (r.school?r.school.name:'') + (r.o.venue ? ` — مكان التنفيذ: ${r.o.venue}` : ''),
      trainerNames(r.o)+(trainerPhones(r.o)?' — '+trainerPhones(r.o):''), r.reqs.join('، ')]);
  }
  const excelHeaders = ['#','عنوان الفعالية','التاريخ','الوقت','المدة','المكان','مقدم المبادرة','الطلبات الإدارية'];

  document.getElementById('arq_excel').onclick=()=>{
    const {list, from, to} = getList();
    exportToExcel('الطلبات_الإدارية.xlsx', excelHeaders, excelRowsOf(rowsOf(list)), `تقرير الطلبات الإدارية (من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'})`);
  };
  document.getElementById('arq_excelSel').onclick=()=>{
    const rows = selectedRows();
    if(!rows.length){ toast('يرجى تحديد فعالية واحدة على الأقل'); return; }
    exportToExcel('الطلبات_الإدارية_محدد.xlsx', excelHeaders, excelRowsOf(rows), 'الطلبات الإدارية — فعاليات محددة');
  };

  function buildPrintRows(rows){
    return rows.map(r=>[r.o.serial, escapeHtml(r.o.title||''), repPeriodCell(r.o), escapeHtml(fullTimeRange(r.o.timeFrom,r.o.timeTo)), `${daysCount(r.o.date,r.o.dateTo)} ي / ${computeHours(r.o.timeFrom,r.o.timeTo,r.o.date,r.o.dateTo)} س`, placeCell(r.o), repTrainers(r.o), reqsCell(r)]);
  }
  async function printIt(){
    const {list, from, to} = getList();
    doPrintDoc(buildReportDoc({
      titleAr:'تقرير الطلبات الإدارية', subtitle:`من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'}`,
      kpis:[{v:rowsOf(list).length,l:'عدد الفعاليات'},{v:rowsOf(list).reduce((s,r)=>s+r.reqs.length,0),l:'عدد الطلبات الإدارية'}],
      headers:excelHeaders,
      rows: buildPrintRows(rowsOf(list))
    }), true, 'A4');
  }
  async function printSelected(){
    const rows = selectedRows();
    if(!rows.length){ toast('يرجى تحديد فعالية واحدة على الأقل'); return; }
    doPrintDoc(buildReportDoc({
      titleAr:'الطلبات الإدارية — فعاليات محددة', subtitle:`عدد الفعاليات المحددة: ${rows.length}`,
      headers:excelHeaders,
      rows: buildPrintRows(rows)
    }), true, 'A4');
  }
  document.getElementById('arq_print').onclick=printIt;
  document.getElementById('arq_pdf').onclick=printIt;
  document.getElementById('arq_printSel').onclick=printSelected;
  document.getElementById('arq_pdfSel').onclick=printSelected;
  draw();
}

/* ============ Quranic Activities Page (روح / الرحيق) ============ */
function renderQuranActivitiesPage(c){
  c.classList.add('big-inputs');
  c.innerHTML = `
  ${pageHeader('quranActivities')}
  <div class="tabs page-tabs-moved" style="display:none;">
    <button class="tab-btn" id="qa_tabEntry">إدخال البيانات</button>
    <button class="tab-btn" id="qa_tabReport">التقارير</button>
  </div>
  <div id="qa_sub"></div>`;
  const sub = document.getElementById('qa_sub');
  bindPageHeader(c, 'quranActivities');
  document.getElementById('qa_tabEntry').onclick=()=>{quranSubTab='entry'; editingQuranId=null; render();};
  document.getElementById('qa_tabReport').onclick=()=>{quranSubTab='report'; render();};
  if(quranSubTab==='report'){ renderQuranReportTab(sub); return; }
  renderQuranEntryForm(sub);
}

function renderQuranEntryForm(sub){
  const editing = editingQuranId ? state.quranActivities.find(x=>x.id===editingQuranId) : null;
  const _v = (k,d)=>editing ? (editing[k]??d) : d;
  const _prog = editing ? editing.programName : 'روح';
  const _meth = editing ? editing.method : 'حضوري';
  sub.innerHTML = `<div class="qa2">
    <div class="pk-card qa2-main">
      <div class="pk-head">
        <h2 class="pk-title">${icon('bookOpen',18)} ${editing?'تعديل سجل شهري':'إدخال بيانات شهرية'}
          <span class="pk-sub">${editing?`${escapeHtml(editing.programName)} — ${escapeHtml(editing.month||'')}`:'اختر البرنامج والشهر ثم أدخل الأرقام'}</span></h2>
      </div>
      <div class="qa2-body">
        <div class="qa2-prog" role="tablist" aria-label="البرنامج">
          ${['روح','الرحيق'].map(p=>`<button type="button" data-prog="${p}" class="${_prog===p?'on':''}">
            <span class="ic">${icon(p==='روح'?'sparkles':'bookOpen',20)}</span><span><b>برنامج ${p}</b><i>${p==='روح'?'8 أيام':'4 أيام'} · الإنجاز من 100</i></span></button>`).join('')}
          <select id="qa_program" hidden><option value="روح" ${_prog==='روح'?'selected':''}>روح</option><option value="الرحيق" ${_prog==='الرحيق'?'selected':''}>الرحيق</option></select>
        </div>

        <div class="qa2-sec"><div class="qa2-t">${icon('calendar',14)} الفترة</div>
          <div class="qa2-row">
            <label class="qa2-f w2"><span>الشهر</span><input id="qa_month" type="month" lang="en-GB" value="${_v('month','')}"></label>
            <label class="qa2-f"><span>من تاريخ</span><input id="qa_from" type="date" lang="en-GB" value="${_v('dateFrom','')}"></label>
            <label class="qa2-f"><span>إلى تاريخ</span><input id="qa_to" type="date" lang="en-GB" value="${_v('dateTo','')}"></label>
            <label class="qa2-f sm"><span>أيام التنفيذ</span><input id="qa_days" type="number" lang="en" min="0" value="${_v('execDays','')}"></label>
            <div class="qa2-f"><span>طريقة التسميع</span>
              <div class="pk-seg qa2-meth">${['حضوري','عن بُعد'].map(m=>`<button type="button" data-meth="${m}" class="${_meth===m?'on':''}">${m}</button>`).join('')}</div>
              <select id="qa_method" hidden><option value="حضوري" ${_meth==='حضوري'?'selected':''}>حضوري</option><option value="عن بُعد" ${_meth==='عن بُعد'?'selected':''}>عن بُعد</option></select>
            </div>
          </div>
        </div>

        <div class="qa2-sec"><div class="qa2-t">${icon('users',14)} المشاركون والإنجاز الشهري</div>
          <div class="qa2-nums">
            <label class="qa2-n"><span class="ic">${icon('user',16)}</span><span class="tx"><i>المعلمون</i><input id="qa_teachers" type="number" lang="en" min="0" placeholder="0" value="${_v('teachersCount','')}"></span></label>
            <label class="qa2-n"><span class="ic">${icon('users',16)}</span><span class="tx"><i>الطلاب</i><input id="qa_students" type="number" lang="en" min="0" placeholder="0" value="${_v('studentsCount','')}"></span></label>
            <label class="qa2-n"><span class="ic">${icon('bookOpen',16)}</span><span class="tx"><i>صفحات الحفظ</i><input id="qa_memPages" type="number" lang="en" min="0" placeholder="0" value="${_v('memPages','')}"></span>
              <em>= <output id="qa_memPartsTx">0</output> جزء</em></label>
            <label class="qa2-n"><span class="ic">${icon('refresh',16)}</span><span class="tx"><i>صفحات المراجعة</i><input id="qa_revPages" type="number" lang="en" min="0" placeholder="0" value="${_v('revPages','')}"></span>
              <em>= <output id="qa_revPartsTx">0</output> جزء</em></label>
          </div>
          <p class="qa2-hint">${icon('info',13)} كل ٢٠ صفحة = جزء واحد، وتُقرّب لأقرب ربع جزء تلقائيًا.</p>
        </div>

        <div class="qa2-acts">
          <button class="pk-btn pri" type="button" id="qa_save">${icon('checkCircle',15)} ${editing?'حفظ التعديلات':'حفظ البيانات'}</button>
          ${editing?`<button class="pk-btn" type="button" id="qa_cancelEdit">${icon('x',14)} إلغاء التعديل</button>`:''}
        </div>
      </div>
    </div>

    <aside class="pk-card qa2-side" aria-label="ملخص الإنجاز">
      <div class="pk-head"><h3 class="pk-title" style="font-size:14px;">${icon('barChart',16)} ملخص الإنجاز</h3></div>
      <div class="qa2-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" class="bg"/><circle cx="50" cy="50" r="42" class="fg" id="qa_ringFg"/></svg>
        <span><b id="qa_pctTx">0%</b><i>نسبة الإنجاز</i></span></div>
      <div class="qa2-kv"><span>الأجزاء المحفوظة</span><input id="qa_memParts" type="number" lang="en" value="${_v('memParts',0)}" readonly tabindex="-1"></div>
      <div class="qa2-kv"><span>الأجزاء المراجعة</span><input id="qa_revParts" type="number" lang="en" value="${_v('revParts',0)}" readonly tabindex="-1"></div>
      <div class="qa2-kv tot"><span>المنجز (أجزاء)</span><input id="qa_achieved" type="number" lang="en" value="${editing?((editing.memParts||0)+(editing.revParts||0)):0}" readonly tabindex="-1"></div>
      <div class="qa2-sc">
        <div class="qa2-sct">${icon('activity',13)} مستهدف الطالب في الشهر (أجزاء)</div>
        <label class="qa2-kv tgt"><span>حفظ لكل طالب</span><input id="qa_tMem" type="number" lang="en" min="0" step="0.25" value="${editing&&editing.memPerStudent!=null?editing.memPerStudent:''}"></label>
        <label class="qa2-kv tgt"><span>مراجعة لكل طالب</span><input id="qa_tRev" type="number" lang="en" min="0" step="0.25" value="${editing&&editing.revPerStudent!=null?editing.revPerStudent:''}"></label>
        <label class="qa2-kv tgt"><span>وزن الحفظ من 100</span><input id="qa_wMem" type="number" lang="en" min="0" max="100" step="5" value="${editing&&editing.wMem!=null?editing.wMem:''}"></label>
        <div class="qa2-brk" id="qa_brk"></div>
      </div>
      <div class="qa2-sc">
        <div class="qa2-sct">${icon('user',13)} إنجاز المعلم</div>
        <label class="qa2-kv tgt"><span>صفحات الطالب في اليوم</span><input id="qa_ppd" type="number" lang="en" min="0" step="1" value="${editing&&editing.pagesPerDay!=null?editing.pagesPerDay:''}"></label>
        <label class="qa2-kv tgt"><span>ساعات اليوم</span><input id="qa_hpd" type="number" lang="en" min="0" step="0.25" value="${editing&&editing.hoursPerDay!=null?editing.hoursPerDay:''}"></label>
        <div class="qa2-brk" id="qa_tbrk"></div>
      </div>
      <input id="qa_target" type="number" lang="en" value="${editing?editing.monthlyTarget||'':''}" hidden>
      <input id="qa_pct" type="number" lang="en" value="${_v('completionPct',0)}" readonly hidden>
    </aside>
  </div>`;
  sub.querySelectorAll('[data-prog]').forEach(b=>b.onclick = ()=>{
    const sel = document.getElementById('qa_program'); sel.value = b.dataset.prog;
    sub.querySelectorAll('[data-prog]').forEach(x=>x.classList.toggle('on', x===b));
    sel.dispatchEvent(new Event('change'));
  });
  sub.querySelectorAll('[data-meth]').forEach(b=>b.onclick = ()=>{
    document.getElementById('qa_method').value = b.dataset.meth;
    sub.querySelectorAll('[data-meth]').forEach(x=>x.classList.toggle('on', x===b));
  });

  /* اختيار الشهر يملأ من/إلى تاريخ بأول وآخر يوم فيه */
  const _qm = document.getElementById('qa_month');
  if(_qm) ['input','change'].forEach(ev=>_qm.addEventListener(ev, ()=>{
    const v = _qm.value;                       // YYYY-MM
    if(!/^\d{4}-\d{2}$/.test(v)) return;
    const [y,m] = v.split('-').map(Number);
    const last  = new Date(y, m, 0).getDate();  // آخر يوم في الشهر
    const pad   = n => String(n).padStart(2,'0');
    const f = document.getElementById('qa_from'), t = document.getElementById('qa_to');
    if(f){ f.value = `${y}-${pad(m)}-01`;    refreshDateView(f); }
    if(t){ t.value = `${y}-${pad(m)}-${pad(last)}`; refreshDateView(t); }
    /* أيام التنفيذ تتبع البرنامج لا عدد أيام الشهر */
  }));

  /* أيام التنفيذ الافتراضية لكل برنامج */
  const defaultDays = {'روح':8, 'الرحيق':4};
  function applyProgramDays(){
    const p = document.getElementById('qa_program').value;
    const d = document.getElementById('qa_days');
    if(d && defaultDays[p] !== undefined) d.value = defaultDays[p];
  }
  if(!editing) applyProgramDays();          // عند الإدخال الجديد فقط

  /* إعدادات الحساب لكل برنامج تُحفظ وتُستعمل افتراضيًا في الأشهر التالية */
  state.quranScoring = state.quranScoring || {};
  const scDef = p => Object.assign({mem:1, rev:1, wMem:60, ppd:10, hpd:p==='الرحيق'?2:1.5}, state.quranScoring[p]||{});
  function applyScoring(force){
    const d = scDef(document.getElementById('qa_program').value);
    [['qa_tMem','mem'],['qa_tRev','rev'],['qa_wMem','wMem'],['qa_ppd','ppd'],['qa_hpd','hpd']].forEach(([id,k])=>{ const e=document.getElementById(id); if(force || e.value==='') e.value = d[k]; });
  }
  applyScoring(false);
  document.getElementById('qa_program').addEventListener('change', ()=>{ applyProgramDays(); if(!editing) applyScoring(true); recalc(); });

  function partsFromPages(pages){
    // كل 20 صفحة = جزء، مع احتساب حتى الربع والنصف جزء (تقريب لأقرب 0.25)
    return Math.round((pages/20)*4)/4;
  }
  function recalc(){
    const memPages = Number(document.getElementById('qa_memPages').value)||0;
    const revPages = Number(document.getElementById('qa_revPages').value)||0;
    const memParts = partsFromPages(memPages);
    const revParts = partsFromPages(revPages);
    document.getElementById('qa_memParts').value = String(memParts);
    document.getElementById('qa_revParts').value = String(revParts);
    const achieved = memParts + revParts;
    document.getElementById('qa_achieved').value = String(achieved);
    /* الإنجاز من 100 = (نسبة الحفظ × وزنه) + (نسبة المراجعة × وزنها)، وكل نسبة حدّها الأعلى 100% */
    const stu = Number(document.getElementById('qa_students').value)||0;
    const tM = Number(document.getElementById('qa_tMem').value)||0, tR = Number(document.getElementById('qa_tRev').value)||0;
    let wM = Number(document.getElementById('qa_wMem').value); if(!(wM>=0)) wM = 60; wM = Math.min(100, wM); const wR = 100 - wM;
    const goalM = stu*tM, goalR = stu*tR;
    const rM = goalM>0 ? Math.min(1, memParts/goalM) : (wM ? 0 : 1);
    const rR = goalR>0 ? Math.min(1, revParts/goalR) : (wR ? 0 : 1);
    const pct = stu>0 ? Math.round((rM*wM + rR*wR)*10)/10 : 0;
    document.getElementById('qa_target').value = String(goalM + goalR);
    const r1 = x=>Math.round(x*10)/10;
    const brk = document.getElementById('qa_brk');
    if(brk) brk.innerHTML = stu>0 ? `<div><span>الحفظ: ${memParts} من ${goalM} = ${r1(rM*100)}% × ${wM}</span><b>${r1(rM*wM)}</b></div>
        <div><span>المراجعة: ${revParts} من ${goalR} = ${r1(rR*100)}% × ${wR}</span><b>${r1(rR*wR)}</b></div>
        <div class="t"><span>الإنجاز من 100</span><b>${pct}</b></div>
        ${Number(document.getElementById('qa_teachers').value)>0?`<div class="m"><span>لكل معلم: ${r1(achieved/Number(document.getElementById('qa_teachers').value))} جزء · ${r1(stu/Number(document.getElementById('qa_teachers').value))} طالب</span></div>`:''}`
      : `<div class="m"><span>أدخل عدد الطلاب ليُحسب الإنجاز.</span></div>`;
    document.getElementById('qa_pct').value = String(pct);
    /* إنجاز المعلم: ما سمّعه كل معلم ÷ ما كان يُفترض أن يسمّعه في الوقت المتاح */
    { const T = quranTeacherOf({studentsCount:stu, teachersCount:Number(document.getElementById('qa_teachers').value)||0, memPages, revPages,
        execDays:Number(document.getElementById('qa_days').value)||0, pagesPerDay:Number(document.getElementById('qa_ppd').value)||0, hoursPerDay:Number(document.getElementById('qa_hpd').value)||0});
      const tb = document.getElementById('qa_tbrk');
      if(tb) tb.innerHTML = T ? `<div><span>مستهدف الطالب: ${T.ppd} × ${T.days} يوم</span><b>${T.perStu} ص</b></div>
          <div><span>طلاب كل معلم</span><b>${r1(T.spt)}</b></div>
          <div><span>مستهدف المعلم: ${r1(T.spt)} × ${T.perStu}</span><b>${r1(T.target)} ص</b></div>
          <div><span>سمّعه كل معلم (حفظ + مراجعة)</span><b>${r1(T.done)} ص</b></div>
          <div class="t"><span>إنجاز المعلم</span><b>${T.pct}%</b></div>
          ${T.pph!=null?`<div class="m"><span>معدل التسميع: ${T.pph} صفحة/ساعة (المطلوب ${T.needPph})</span></div>`:''}`
        : `<div class="m"><span>أدخل المعلمين والطلاب وأيام التنفيذ وصفحات الطالب في اليوم.</span></div>`; }
    const tx = (id,v)=>{ const e = document.getElementById(id); if(e) e.textContent = v; };
    tx('qa_memPartsTx', memParts); tx('qa_revPartsTx', revParts); tx('qa_pctTx', pct+'%');
    const fg = document.getElementById('qa_ringFg');
    if(fg){ const C = 2*Math.PI*42; fg.style.strokeDasharray = C; fg.style.strokeDashoffset = C*(1-Math.min(pct,100)/100);
      fg.style.stroke = pct>=100 ? 'var(--ds-ok)' : pct>=60 ? 'var(--ds-teal)' : 'var(--ds-gold)'; }
  }
  ['qa_memPages','qa_revPages','qa_students','qa_teachers','qa_tMem','qa_tRev','qa_wMem','qa_ppd','qa_hpd','qa_days'].forEach(id=>document.getElementById(id).addEventListener('input', recalc));
  recalc();

  if(editing) document.getElementById('qa_cancelEdit').onclick=()=>{editingQuranId=null; render();};

  document.getElementById('qa_save').onclick=async ()=>{
    const programName=document.getElementById('qa_program').value;
    const month=document.getElementById('qa_month').value;
    if(!month){ toast('يرجى تحديد الشهر'); return; }
    recalc();
    const data = {
      programName, month,
      dateFrom:document.getElementById('qa_from').value,
      dateTo:document.getElementById('qa_to').value,
      execDays:Number(document.getElementById('qa_days').value)||0,
      method:document.getElementById('qa_method').value,
      teachersCount:Number(document.getElementById('qa_teachers').value)||0,
      studentsCount:Number(document.getElementById('qa_students').value)||0,
      memPages:Number(document.getElementById('qa_memPages').value)||0,
      memParts:Number(document.getElementById('qa_memParts').value)||0,
      revPages:Number(document.getElementById('qa_revPages').value)||0,
      revParts:Number(document.getElementById('qa_revParts').value)||0,
      monthlyTarget:Number(document.getElementById('qa_target').value)||0,
      completionPct:Number(document.getElementById('qa_pct').value)||0,
      memPerStudent:Number(document.getElementById('qa_tMem').value)||0,
      revPerStudent:Number(document.getElementById('qa_tRev').value)||0,
      wMem:Math.min(100, Number(document.getElementById('qa_wMem').value)||0),
      pagesPerDay:Number(document.getElementById('qa_ppd').value)||0,
      hoursPerDay:Number(document.getElementById('qa_hpd').value)||0,
      scoreMode:'weighted',
    };
    state.quranScoring = state.quranScoring || {};
    state.quranScoring[programName] = {mem:data.memPerStudent, rev:data.revPerStudent, wMem:data.wMem, ppd:data.pagesPerDay, hpd:data.hoursPerDay};
    { const T = quranTeacherOf(data); data.teacherPct = T ? T.pct : 0; }
    if(editing){
      Object.assign(editing, data);
      await saveState(); toast('تم حفظ التعديلات'); editingQuranId=null; render();
      return;
    }
    const dup = state.quranActivities.find(x=>x.programName===programName && x.month===month);
    if(dup){
      const ok = confirm(`يوجد سجل مسبق لبرنامج "${programName}" لشهر ${month}. هل تريد استبدال بياناته؟`);
      if(!ok) return;
      Object.assign(dup, data);
      await saveState(); toast('تم تحديث السجل الموجود'); render();
      return;
    }
    state.quranActivities.push({id:uid(), ...data, createdAt:Date.now()});
    await saveState(); toast('تم حفظ البيانات'); render();
  };
}

function renderQuranReportTab(sub){
  sub.innerHTML = `<div class="card">
    <h2>تقرير الأنشطة القرآنية</h2>
    <div class="fgrid">
      <div class="fbox"><label>${icon('bookOpen',13)} البرنامج</label>
        <select id="qr_program"><option value="">الكل</option><option value="روح">روح</option><option value="الرحيق">الرحيق</option></select></div>
      <div class="fbox"><label>${icon('calendar',13)} نوع التصفية</label>
        <select id="qr_mode">
          <option value="">الكل</option>
          <option value="month">شهر محدد</option>
          <option value="range">من شهر إلى شهر</option>
          <option value="dates">من تاريخ إلى تاريخ</option>
        </select></div>
      <div class="fbox" id="qr_monthBox" style="display:none;"><label>${icon('calendar',13)} الشهر</label>
        <input id="qr_month" type="month" lang="en-GB"></div>
      <div class="fbox" id="qr_fromBox" style="display:none;"><label>${icon('calendar',13)} من شهر</label>
        <input id="qr_from" type="month" lang="en-GB"></div>
      <div class="fbox" id="qr_toBox" style="display:none;"><label>${icon('calendar',13)} إلى شهر</label>
        <input id="qr_to" type="month" lang="en-GB"></div>
      <div class="fbox" id="qr_dFromBox" style="display:none;"><label>${icon('calendar',13)} من تاريخ</label>
        <input id="qr_dFrom" type="date" lang="en-GB"></div>
      <div class="fbox" id="qr_dToBox" style="display:none;"><label>${icon('calendar',13)} إلى تاريخ</label>
        <input id="qr_dTo" type="date" lang="en-GB"></div>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:nowrap;align-items:center;">
      <button class="btn btn-primary" id="qr_go" style="font-size:11.5px;padding:7px 13px;">${icon('barChart',14)} عرض</button>
      <button class="icon-btn" id="qr_print" title="طباعة" aria-label="طباعة" style="width:28px;height:28px;padding:0;">${icon('printer',14)}</button>
      <button class="icon-btn" id="qr_pdf" title="تنزيل PDF" aria-label="تنزيل PDF" style="width:28px;height:28px;padding:0;">${icon('download',14)}</button>
      <button class="icon-btn" id="qr_excel" title="تنزيل Excel" aria-label="تنزيل Excel" style="width:28px;height:28px;padding:0;">${icon('sheet',14)}</button>
    </div>
  </div>`;
  /* الخيارات والنتيجة جنبًا إلى جنب */
  const _wrap = document.createElement('div'); _wrap.className='rep-split';
  const _opts = sub.firstElementChild;
  const _res  = document.createElement('div'); _res.className='card'; _res.id='qr_result';
  sub.innerHTML=''; _wrap.appendChild(_opts); _wrap.appendChild(_res); sub.appendChild(_wrap);

  /* إظهار حقول التصفية حسب النوع المختار فقط */
  const qrMode = document.getElementById('qr_mode');
  function syncQrMode(){
    const v = qrMode.value;
    const show = (id, on)=>{ const el=document.getElementById(id); if(el) el.style.display = on ? '' : 'none'; };
    show('qr_monthBox', v==='month');
    show('qr_fromBox',  v==='range');
    show('qr_toBox',    v==='range');
    show('qr_dFromBox', v==='dates');
    show('qr_dToBox',   v==='dates');
    if(v!=='month')  document.getElementById('qr_month').value='';
    if(v!=='range'){ document.getElementById('qr_from').value=''; document.getElementById('qr_to').value=''; }
    if(v!=='dates'){ document.getElementById('qr_dFrom').value=''; document.getElementById('qr_dTo').value=''; }
  }
  qrMode.addEventListener('change', ()=>{ syncQrMode(); document.getElementById('qr_go').click(); });
  syncQrMode();
  function getList(){
    const program=document.getElementById('qr_program').value;
    const month=document.getElementById('qr_month').value;
    const from=document.getElementById('qr_from').value;
    const to=document.getElementById('qr_to').value;
    const dFrom=document.getElementById('qr_dFrom').value;
    const dTo=document.getElementById('qr_dTo').value;
    return state.quranActivities.filter(x=>{
        if(program && x.programName!==program) return false;
        if(month && x.month!==month) return false;
        if(from && (x.month||'')<from) return false;
        if(to && (x.month||'')>to) return false;
        // تصفية بالتاريخ: يُقبل السجل إذا تقاطعت فترته مع الفترة المطلوبة
        if(dFrom || dTo){
          const s = x.dateFrom || x.dateTo || '';
          const e = x.dateTo || x.dateFrom || '';
          if(!s && !e) return false;
          if(dFrom && e && e < dFrom) return false;
          if(dTo && s && s > dTo) return false;
        }
        return true;
      })
      .sort((a,b)=> a.month.localeCompare(b.month) || a.programName.localeCompare(b.programName));
  }
  function totalsOf(list){
    const t = list.reduce((t,x)=>({
      memPages:t.memPages+x.memPages, memParts:t.memParts+x.memParts,
      revPages:t.revPages+x.revPages, revParts:t.revParts+x.revParts,
      execDays:t.execDays+x.execDays, pctSum:t.pctSum+x.completionPct
    }), {memPages:0,memParts:0,revPages:0,revParts:0,execDays:0,pctSum:0});

    /* المعلمون والطلاب أشخاص يتكررون كل شهر، فجمعهم شهريًا يضاعف نفس الأشخاص.
       نحتسب بدلاً من ذلك أعلى عدد سُجّل لكل برنامج خلال الفترة (يمثّل حجم المجموعة
       الفعلي دون تأثّر بغياب شهر معيّن)، ثم نجمع البرامج المختلفة معًا. */
    const maxByProgram = {};
    list.forEach(x=>{
      const p = x.programName || '';
      if(!maxByProgram[p]) maxByProgram[p] = {teachers:0, students:0};
      maxByProgram[p].teachers = Math.max(maxByProgram[p].teachers, x.teachersCount||0);
      maxByProgram[p].students = Math.max(maxByProgram[p].students, x.studentsCount||0);
    });
    t.teachersCount = Object.values(maxByProgram).reduce((s,v)=>s+v.teachers, 0);
    t.studentsCount = Object.values(maxByProgram).reduce((s,v)=>s+v.students, 0);
    return t;
  }
  function draw(){
    const list = getList();
    const box = document.getElementById('qr_result');
    const adm = currentRole==='admin';
    /* كل برنامج في مربع مستقل بإجماليه */
    const progs = ['روح','الرحيق'].concat([...new Set(list.map(x=>x.programName))].filter(p=>!['روح','الرحيق'].includes(p)));
    const tAvg = L=>{ const v = L.map(quranTeacherOf).filter(Boolean); return v.length ? (Math.round(v.reduce((a,b)=>a+b.pct,0)/v.length*10)/10)+'%' : '—'; };
    const tbl = (L, p)=>{ const t = totalsOf(L), avg = L.length ? (t.pctSum/L.length).toFixed(1) : '0';
      return `<div class="qr-prog"><h3>${icon(p==='روح'?'sparkles':'bookOpen',16)} برنامج ${escapeHtml(p)} <small>(${L.length} ${L.length===1?'شهر':'أشهر'})</small></h3>
      <table><thead><tr><th>الشهر</th><th>الفترة</th><th>أيام التنفيذ</th><th>آلية التسميع</th><th>المعلمين</th><th>الطلاب</th><th>صفحات الحفظ</th><th>الأجزاء المحفوظة</th><th>صفحات المراجعة</th><th>الأجزاء المراجعة</th><th>نسبة الإنجاز %</th><th>إنجاز المعلم %</th><th>صفحة/ساعة</th>${adm?'<th>إجراءات</th>':''}</tr></thead><tbody>
        ${L.map(x=>{ const T = quranTeacherOf(x); return `<tr><td>${monthNameAr(x.month)}</td><td>${fmtDate(x.dateFrom)} — ${fmtDate(x.dateTo)}</td><td>${x.execDays}</td><td>${escapeHtml(x.method)}</td><td>${x.teachersCount}</td><td>${x.studentsCount}</td><td>${x.memPages}</td><td>${x.memParts}</td><td>${x.revPages}</td><td>${x.revParts}</td><td>${x.completionPct}%</td><td>${T?T.pct+'%':'—'}</td><td>${T&&T.pph!=null?T.pph:'—'}</td>${adm?`<td><button class="icon-btn" title="تعديل" aria-label="تعديل" onclick="editQuranRecord('${x.id}')">${icon('edit',16)}</button> <button class="icon-btn" title="استنساخ لشهر آخر" aria-label="استنساخ لشهر آخر" onclick="cloneQuranRecord('${x.id}')">${icon('copy',16)}</button> <button class="icon-btn" title="حذف" aria-label="حذف" onclick="deleteQuranRecord('${x.id}')">${icon('trash',16)}</button></td>`:''}</tr>`; }).join('')}
      </tbody>
      <tfoot><tr style="font-weight:700;background:#F8F5F3;"><td colspan="2">إجمالي ${escapeHtml(p)}</td><td>${t.execDays}</td><td></td><td>${t.teachersCount}</td><td>${t.studentsCount}</td><td>${t.memPages}</td><td>${t.memParts}</td><td>${t.revPages}</td><td>${t.revParts}</td><td>${avg}%</td><td>${tAvg(L)}</td><td></td>${adm?'<td></td>':''}</tr></tfoot>
      </table></div>`; };
    const parts = progs.map(p=>[p, list.filter(x=>x.programName===p)]).filter(([,L])=>L.length);
    box.innerHTML = `<div class="qr-head"><h2>النتائج (${list.length})</h2>${adm && list.length?`<button class="pk-btn" type="button" id="qr_recalc" title="يعيد حساب نسبة الإنجاز للسجلات المعروضة بطريقة الحساب الحالية">${icon('refresh',14)} إعادة احتساب الإنجاز</button>`:''}</div>`
      + (parts.map(([p,L])=>tbl(L,p)).join('') || `<div class="empty-state">لا توجد سجلات مطابقة</div>`);
    const rc = document.getElementById('qr_recalc');
    if(rc) rc.onclick = async ()=>{ if(!confirm(`إعادة احتساب نسبة الإنجاز لـ ${list.length} سجلًا بطريقة الحساب الحالية (الحفظ والمراجعة مقابل مستهدف الطالب)؟`)) return;
      let n = 0; list.forEach(x=>{ const v = quranPctOf(x); if(v!==x.completionPct){ x.completionPct = v; n++; } });
      await saveState(); toast(n ? `حُدّثت نسبة الإنجاز في ${n} سجلًا` : 'كل النسب صحيحة'); draw(); };
    enhanceReportTable(box);
  }
  document.getElementById('qr_go').onclick=draw;

  function periodLabel(){
    const m=document.getElementById('qr_month').value;
    const f=document.getElementById('qr_from').value, t=document.getElementById('qr_to').value;
    const df=document.getElementById('qr_dFrom').value, dt=document.getElementById('qr_dTo').value;
    if(df||dt) return `من ${df?fmtDate(df):'البداية'} إلى ${dt?fmtDate(dt):'النهاية'}`;
    if(m) return monthNameAr(m);
    if(f||t) return `من ${f?monthOnlyAr(f):'البداية'} إلى ${t?monthOnlyAr(t):'النهاية'}`;
    return 'كل الأشهر';
  }
  document.getElementById('qr_excel').onclick=()=>{
    const list=getList();
    const rows=list.map(x=>[x.programName,monthNameAr(x.month),fmtDate(x.dateFrom),fmtDate(x.dateTo),x.execDays,x.method,x.teachersCount,x.studentsCount,x.memPages,x.memParts,x.revPages,x.revParts,x.completionPct]);
    exportToExcel('تقرير_الأنشطة_القرآنية.xlsx', ['اسم البرنامج','الشهر','من','إلى','أيام التنفيذ','آلية التسميع','المعلمين','الطلاب','صفحات الحفظ','الأجزاء المحفوظة','صفحات المراجعة','الأجزاء المراجعة','نسبة الإنجاز %'], rows, `تقرير الأنشطة القرآنية (${periodLabel()})`);
  };
  function printIt(){
    const list=getList();
    const t=totalsOf(list);
    const avgPct = list.length ? (t.pctSum/list.length).toFixed(1) : '0';
    /* كل برنامج مجموعة مستقلة يليها إجماليه */
    const rows = [];
    [...new Set(['روح','الرحيق'].concat(list.map(x=>x.programName)))].forEach(p=>{ const L = list.filter(x=>x.programName===p); if(!L.length) return;
      L.forEach(x=>rows.push([escapeHtml(x.programName),monthNameAr(x.month),`${fmtDate(x.dateFrom)} — ${fmtDate(x.dateTo)}`,x.execDays,escapeHtml(x.method),x.teachersCount,x.studentsCount,x.memPages,x.memParts,x.revPages,x.revParts,x.completionPct+'%']));
      const st = totalsOf(L), av = (st.pctSum/L.length).toFixed(1);
      rows.push(`<tr style="font-weight:700;background:#F3ECE6;"><td colspan="3">إجمالي ${escapeHtml(p)}</td><td>${st.execDays}</td><td></td><td>${st.teachersCount}</td><td>${st.studentsCount}</td><td>${st.memPages}</td><td>${st.memParts}</td><td>${st.revPages}</td><td>${st.revParts}</td><td>${av}%</td></tr>`); });
    doPrintDoc(buildReportDoc({
      titleAr:'تقرير الأنشطة القرآنية — روح والرحيق', subtitle:`${periodLabel()} — عدد السجلات: ${list.length}`, subtitleNumFont:true,
      kpis:[{v:t.teachersCount,l:'\uD83E\uDDD1\u200D\uD83C\uDFEB إجمالي المعلمين'},{v:t.studentsCount,l:'👥 إجمالي الطلاب'},{v:t.memPages,l:'📖 إجمالي صفحات الحفظ'},{v:t.revPages,l:'🔁 إجمالي صفحات المراجعة'},{v:avgPct+'%',l:'📊 متوسط نسبة الإنجاز'}],
      headers:['اسم البرنامج','الشهر','الفترة','أيام التنفيذ','آلية التسميع','المعلمين','الطلاب','صفحات الحفظ','الأجزاء المحفوظة','صفحات المراجعة','الأجزاء المراجعة','نسبة الإنجاز'],
      rows
    }), true, 'A4');
  }
  document.getElementById('qr_print').onclick=printIt;
  document.getElementById('qr_pdf').onclick=printIt;
  draw();
}
/* نسبة الإنجاز من 100 = (الحفظ ÷ مستهدفه) × وزن الحفظ + (المراجعة ÷ مستهدفها) × وزن المراجعة، وكل نسبة حدّها 100% */
/* إنجاز المعلم: مستهدف الطالب = صفحات اليوم × أيام التنفيذ؛ مستهدف المعلم = طلابه × مستهدف الطالب؛
   المنجز = (صفحات الحفظ + المراجعة) ÷ عدد المعلمين؛ ومعدل التسميع = المنجز ÷ ساعات المعلم في الشهر */
function quranTeacherOf(x){
  const d = Object.assign({ppd:10, hpd:x.programName==='الرحيق'?2:1.5}, (state.quranScoring||{})[x.programName]||{});
  const ppd = Number(x.pagesPerDay)||Number(d.ppd)||0, hpd = Number(x.hoursPerDay)||Number(d.hpd)||0;
  const tch = Number(x.teachersCount)||0, stu = Number(x.studentsCount)||0, days = Number(x.execDays)||0;
  if(!tch || !stu || !days || !ppd) return null;
  const r1 = v=>Math.round(v*10)/10;
  const perStu = ppd*days, spt = stu/tch, target = spt*perStu, done = ((Number(x.memPages)||0)+(Number(x.revPages)||0))/tch;
  const hrs = days*hpd;
  return {ppd, days, perStu, spt, target, done, pct:r1(target ? done/target*100 : 0),
    pph: hrs ? r1(done/hrs) : null, needPph: hrs ? r1(target/hrs) : null};
}
function quranPctOf(x){
  const d = Object.assign({mem:1, rev:1, wMem:60}, (state.quranScoring||{})[x.programName]||{});
  const tM = x.memPerStudent!=null && x.memPerStudent!=='' ? Number(x.memPerStudent) : d.mem;
  const tR = x.revPerStudent!=null && x.revPerStudent!=='' ? Number(x.revPerStudent) : d.rev;
  let wM = x.wMem!=null && x.wMem!=='' ? Number(x.wMem) : d.wMem; wM = Math.min(100, Math.max(0, wM||0)); const wR = 100 - wM;
  const stu = Number(x.studentsCount)||0; if(!stu) return 0;
  const parts = p=>Math.round(((Number(p)||0)/20)*4)/4;
  const mP = x.memParts!=null ? Number(x.memParts)||0 : parts(x.memPages), rP = x.revParts!=null ? Number(x.revParts)||0 : parts(x.revPages);
  const gM = stu*tM, gR = stu*tR;
  const rM = gM>0 ? Math.min(1, mP/gM) : (wM ? 0 : 1), rR = gR>0 ? Math.min(1, rP/gR) : (wR ? 0 : 1);
  return Math.round((rM*wM + rR*wR)*10)/10;
}
function editQuranRecord(id){ editingQuranId=id; quranSubTab='entry'; render(); }
/* استنساخ سجل نشاط قرآني بنفس بياناته مع تغيير الشهر فقط */
function cloneQuranRecord(id){
  const src = state.quranActivities.find(x=>x.id===id);
  if(!src){ toast('السجل غير موجود'); return; }
  /* الشهر التالي كقيمة مقترحة */
  let suggest = src.month || '';
  if(/^\d{4}-\d{2}$/.test(suggest)){
    const [y,m] = suggest.split('-').map(Number);
    const d = new Date(y, m, 1);   // m هنا يعني الشهر التالي (0-based)
    suggest = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  }
  openModal(`استنساخ سجل: ${src.programName}`, [
    {name:'month', label:'الشهر الجديد', type:'month', placeholder:'YYYY-MM'},
    {name:'dateFrom', label:'من تاريخ (اختياري)', type:'date'},
    {name:'dateTo', label:'إلى تاريخ (اختياري)', type:'date'},
  ], async v=>{
    const mo = (v.month||'').trim();
    if(!/^\d{4}-\d{2}$/.test(mo)){ toast('أدخل الشهر بصيغة صحيحة'); return false; }
    if(state.quranActivities.some(x=>x.programName===src.programName && x.month===mo)){
      if(!confirm(`يوجد سجل لبرنامج "${src.programName}" في ${monthNameAr(mo)}.\nهل تريد إضافة سجل آخر؟`)) return false;
    }
    const copy = Object.assign({}, src, {
      id: uid(),
      month: mo,
      dateFrom: v.dateFrom || '',
      dateTo: v.dateTo || '',
      createdAt: Date.now()
    });
    state.quranActivities.push(copy);
    await saveState();
    toast(`تم استنساخ السجل إلى ${monthNameAr(mo)}`);
    render();
  });
  const mEl = document.getElementById('mf_month'); if(mEl && suggest) mEl.value = suggest;
}
async function deleteQuranRecord(id){
  if(!confirm('هل تريد حذف هذا السجل؟')) return;
  state.quranActivities = state.quranActivities.filter(x=>x.id!==id);
  await saveState(); renderKeepForm();
}

/* ============ Reports Page ============ */
const REPORT_GROUPS = [
  { t:'تقارير دورية', icon:'calendar', items:[
    ['compre','التقرير الشامل','layers','ملخّص ثم توزيع ثم تفاصيل بالنقر، مع المقارنة والأنشطة القرآنية والمصلى المتنقل والقوالب المحفوظة', true],
    ['monthly','التقرير الشهري','calendar','المسار والمجال والأيام والمدربون والمستفيدون والأماكن', true],
    ['statsTop','الإحصائيات وأكثر البرامج طلبًا','barChart','مؤشرات عامة ورسوم بيانية، والمجال والمسار والعناوين المتشابهة'] ]},
  { t:'حسب الشخص والمكان', icon:'users', items:[
    ['school','تقرير فعاليات حسب النوع','school','نوع الجهة والمرحلة الدراسية، ومكان التنفيذ الفعلي'] ]},
  { t:'حسب التصنيف', icon:'layers', items:[
    ['fieldSum','ملخّص مجال المبادرة','layers','إجماليات كل مجال، والإحصائية الدورية، وقائمة الفعاليات حسب المسار / المجال'],
    ['bypath','حسب المسار / المجال','activity','قائمة الفعاليات مصنّفة', false, true] ]},
  { t:'الإنجاز والمتابعة', icon:'checkCircle', items:[
    ['eval','النتائج والإنجازات','checkCircle','تقييمات وإنجاز الفعاليات'],
    ['adminReq','الطلبات الإدارية','clipboard','الطلبات المرتبطة بالفعاليات'],
    ['quran','الأنشطة القرآنية','bookOpen','برنامجا روح والرحيق'] ]},
];
/* «الأكثر استخدامًا» ثابتة */
/* ══ تقرير فعاليات حسب النوع: نوع الجهة + المرحلة + قراءة التصنيف من الاسم ══ */
function rpNameClass(s){
  const n = _pnz((s&&s.name)||'');
  if(/نادي|نادى/.test(n)) return 'نادي';
  if(/مدرس|روضه|رياض الاطفال|رياض اطفال|ابتدا|اعداد|ثانو|نموذج|للبنين|للبنات/.test(n)) return 'مدرسة';
  if(/مركز/.test(n)) return 'مركز';
  if(/جامعه|كليه|معهد/.test(n)) return 'جامعة';
  if(/استراحه/.test(n)) return 'استراحة';
  if(/جمعيه|مؤسسه|وزاره|هيئه|دار |مسجد|جامع /.test(n+' ')) return 'جهة / مؤسسة';
  return '';
}
function rpEntType(s){
  const t = entityTypeOf(s);
  if(t==='مكان عام'){ const nc = rpNameClass(s); if(['مدرسة','نادي','مركز','جامعة','استراحة'].includes(nc)) return nc; }
  return t;
}
function rpClassLabel(s){
  const et = rpEntType(s);
  if(et==='مدرسة'){ const st = schoolTypeOf(s); if(st!=='أخرى') return st;
    const nc = rpNameClass(s); return nc && nc!=='مدرسة' ? `أخرى — ${nc}` : 'أخرى'; }
  if(et==='مكان عام'){ const nc = rpNameClass(s); return nc ? `أخرى — ${nc}` : 'مكان عام'; }
  return et;
}
function rpTypeOpts(groups, from, to){
  const et = window.__rpEtype || '', st = window.__rpStage || '';
  /* تصنيف طلب الفعاليات حسب المرحلة (للمدارس) أو حسب النوع (للجميع) */
  const keyOf = g => et==='مدرسة' ? rpClassLabel(g.school) : rpEntType(g.school);
  const agg = {};
  groups.forEach(g=>{ const k = keyOf(g); const a = agg[k] || (agg[k] = {k, ents:0, ev:0, hrs:0, ppl:0});
    a.ents++; a.ev += g.list.length; g.list.forEach(o=>{ a.hrs += computeHours(o.timeFrom,o.timeTo,o.date,o.dateTo); a.ppl += Number(o.participantsCount)||0; }); });
  const rows = Object.values(agg).sort((a,b)=>b.ev-a.ev);
  const R = x => Math.round(x*10)/10;
  const pre = rows.length ? frxFrame(et==='مدرسة' ? 'تصنيف طلب الفعاليات حسب المرحلة' : 'تصنيف طلب الفعاليات حسب نوع الجهة',
    `<table class="frx-g"><thead><tr><th>${et==='مدرسة'?'المرحلة':'نوع الجهة'}</th><th>عدد الجهات</th><th>عدد الفعاليات</th><th>الساعات</th><th>المستهدفون</th></tr></thead><tbody>
      ${rows.map(a=>`<tr><td><b>${escapeHtml(a.k)}</b></td><td>${a.ents}</td><td>${a.ev}</td><td>${R(a.hrs)}</td><td>${a.ppl}</td></tr>`).join('')}
      <tr class="tot"><td>الإجمالي</td><td>${rows.reduce((n,a)=>n+a.ents,0)}</td><td>${rows.reduce((n,a)=>n+a.ev,0)}</td><td>${R(rows.reduce((n,a)=>n+a.hrs,0))}</td><td>${rows.reduce((n,a)=>n+a.ppl,0)}</td></tr>
    </tbody></table>`, '') : '';
  const sub = [et||'جميع الأنواع', et==='مدرسة' ? (st||'جميع المراحل') : ''].filter(Boolean).join(' · ');
  return { title:'تقرير فعاليات حسب النوع', from, to, preHtml: pre,
    sections: groups.map(g=>({ name: `${g.school.name} (${rpClassLabel(g.school)})`, list: g.list })),
    countWord: 'عدد الفعاليات', subtitle: sub };
}
const REP_FEATURED = ['adminReq','monthly','eval','statsTop'];

function renderReportsPage(c){
  c.innerHTML = `
  <div class="tabs" style="display:none;">
    <button class="tab-btn active" id="rt_start" style="display:none;">ابدأ تقريرًا</button>
    <button class="tab-btn" id="rt_trainer" style="display:none;">تقرير مقدم فعالية</button>
    <button class="tab-btn" id="rt_school" style="display:none;">تقرير فعاليات مدرسة خلال فترة</button>
    <button class="tab-btn" id="rt_hours" style="display:none;">تقرير ساعات مقدمي الفعالية</button>
    <button class="tab-btn" id="rt_eval" style="display:none;">النتائج والإنجازات</button>
    <button class="tab-btn" id="rt_general" style="display:none;">تقرير عام</button>
    <button class="tab-btn" id="rt_bypath" style="display:none;">تقرير حسب اسم النشاط / البرنامج</button>
    <button class="tab-btn" id="rt_stats" style="display:none;">الإحصائيات</button>
  </div>
  <div class="rp5"><aside class="rp5-side" id="rpSide"></aside><div class="rp5-pane" id="reportContent"></div></div>`;
  let mode='start';
  const tabs = {start:'rt_start', trainer:'rt_trainer', school:'rt_school', hours:'rt_hours', eval:'rt_eval', general:'rt_general', bypath:'rt_bypath', stats:'rt_stats'};
  function setActive(){ Object.entries(tabs).forEach(([k,id])=>{ const el=document.getElementById(id); if(el) el.classList.toggle('active', mode===k); }); }
  /* ══════ مركز التقارير: فترة سريعة + ملخّص + رسوم مختصرة + وصول سريع + تصنيفات ══════ */
  function repPresetRange(k){
    const t = todayStr(), y = Number(t.slice(0,4)), m = Number(t.slice(5,7));
    const mEnd = (yy,mm)=>`${yy}-${String(mm).padStart(2,'0')}-${String(new Date(yy,mm,0).getDate()).padStart(2,'0')}`;
    const mStart = (yy,mm)=>`${yy}-${String(mm).padStart(2,'0')}-01`;
    if(k==='today') return {from:t, to:t};
    if(k==='week'){ const d = new Date(t+'T00:00:00'); const st = addDaysISO(t, -d.getDay()); return {from:st, to:addDaysISO(st, 6)}; }
    if(k==='month') return {from:mStart(y,m), to:mEnd(y,m)};
    if(k==='prev'){ const d = new Date(y, m-2, 1); return {from:mStart(d.getFullYear(), d.getMonth()+1), to:mEnd(d.getFullYear(), d.getMonth()+1)}; }
    if(k==='quarter'){ const q0 = Math.floor((m-1)/3)*3+1; return {from:mStart(y,q0), to:mEnd(y,q0+2)}; }
    if(k==='year') return {from:`${y}-01-01`, to:`${y}-12-31`};
    if(k==='acad'){ const cs = typeof seasonOf==='function' ? (seasonOf(t)||seasonOpen()) : null; if(cs) return {from:cs.from, to:cs.to};
      const r = acadYearRange(acadYearOf(t)); return {from:r.start, to:r.end}; }
    if(k.startsWith('ssn:')){ const s = seasonsList().find(x=>x.id===k.slice(4)); return s ? {from:s.from, to:s.to} : null; }
    return null;
  }
  const REP_PRESETS = [['today','اليوم'],['week','الأسبوع'],['month','الشهر'],['prev','الشهر الماضي'],['quarter','الربع'],['year','السنة'],['acad','الموسم الدراسي الحالي'],
    ...(typeof seasonsList==='function' ? seasonsList().slice().sort((a,b)=>(b.from||'').localeCompare(a.from||'')).map(s=>['ssn:'+s.id, 'موسم '+s.name+(s.status==='closed'?' (مغلق)':'')]) : []),
    ['custom','مخصّصة']];
  const repUsage = ()=>{ try{ return JSON.parse(localStorage.getItem('rep_usage')||'{}')||{}; }catch(e){ return {}; } };
  const repItemOf = k=>{ for(const g of REPORT_GROUPS){ const it = g.items.find(x=>x[0]===k); if(it) return it; } return null; };
  function repTrack(k){ try{ const u = repUsage(); u[k] = {n:((u[k]||{}).n||0)+1, t:Date.now()}; localStorage.setItem('rep_usage', JSON.stringify(u)); }catch(e){} }
  function drawStart(){
    /* الشكل ٢: القائمة الجانبية ثابتة، والتقرير يُفتح بجانبها في #reportContent */
    const box=document.getElementById('rpSide');
    const pane=document.getElementById('reportContent');
    if(pane) pane.innerHTML = `<div class="rp5-empty">${icon('barChart',34)}<b>اختر تقريرًا من القائمة</b><span>يُفتح التقرير هنا مباشرة بالفترة المحددة</span></div>`;
    let preset = 'acad'; try{ preset = localStorage.getItem('rep_preset') || 'acad'; }catch(e){}
    let rng = repPresetRange(preset);
    if(!rng){ try{ rng = JSON.parse(localStorage.getItem('rep_custom')||'null'); }catch(e){} }
    if(!rng) rng = repPresetRange('acad');
    const cats = [['all','كل التقارير','layers'], ...REPORT_GROUPS.map((g,i)=>[String(i), g.t, g.icon])];
    const curCat = window.__repCat = window.__repCat || 'all';
    window.__repCat = 'all';
    box.innerHTML = `
      <div class="rp3 rp5-nav">
        <h2>${icon('barChart',20)} التقارير</h2>
        <label class="rp3-q">${icon('search',15)}<input id="rl_search" placeholder="ابحث عن تقرير..." autocomplete="off" aria-label="ابحث عن تقرير"></label>
        <div class="rp5-per">
          <label class="rp5-pl"><span>${icon('calendar',14)} الفترة</span>
            <select id="rl_preset" aria-label="الفترة">${REP_PRESETS.map(p=>`<option value="${p[0]}" ${preset===p[0]?'selected':''}>${p[1]}</option>`).join('')}</select></label>
          <span class="rp3-dates">
            <label><span>من</span><input id="rl_from" type="date" lang="en-GB" value="${rng.from}"></label>
            <label><span>إلى</span><input id="rl_to" type="date" lang="en-GB" value="${rng.to}"></label>
          </span>
        </div>
        <div id="rl_summary" hidden></div><div id="rl_feat" hidden></div>
        <nav class="rp5-list" id="rl_list" aria-label="قائمة التقارير">
          ${REPORT_GROUPS.map((g,gi)=>`<div class="rt-grp rp5-grp" data-grp="${gi}">
            <div class="rp5-gt">${escapeHtml(g.t)}</div>
            ${g.items.filter(t=>!t[5]).map(t=>`<button type="button" class="rt-item rp5-it${window.__repCur===t[0]||(t[0]==='fieldSum'&&window.__repCur==='bypath')?' on':''}" data-rt="${t[0]}" title="${escapeHtml(t[3])}"
                data-find="${escapeHtml((t[1]+' '+t[3]+' '+g.t).toLowerCase())}">
              <span class="rt-ic">${icon(t[2],16)}</span><span class="tx">${escapeHtml(t[1])}</span><small data-cnt="${t[0]}"></small>
            </button>`).join('')}
          </div>`).join('')}
        </nav>
        <div class="pk-empty" id="rl_none" style="display:none;">لا يوجد تقرير مطابق</div>
        <select id="rl_type" style="display:none;"><option value=""></option>
          ${REPORT_GROUPS.flatMap(g=>g.items.map(t=>t[0])).map(v=>`<option value="${v}">${v}</option>`).join('')}
        </select>
      </div>`;
    const fEl = document.getElementById('rl_from'), tEl = document.getElementById('rl_to');
    const setPreset = k=>{
      preset = k; try{ localStorage.setItem('rep_preset', k); }catch(e){}
      const ps = document.getElementById('rl_preset'); if(ps) ps.value = k;
      const r = repPresetRange(k);
      if(r){ fEl.value = r.from; tEl.value = r.to; try{ refreshDateView(fEl); refreshDateView(tEl); }catch(e){} }
      drawSummary(); reopenCur();
    };
    /* تغيير الفترة يعيد فتح التقرير المعروض بالفترة الجديدة */
    function reopenCur(){ const k = window.__repCur; if(!k || ['adminReq','quran'].includes(k)) return; const sel = document.getElementById('rl_type'); if(sel){ sel.value = k; sel.onchange(); } }
    document.getElementById('rl_preset').onchange = e=>setPreset(e.target.value);
    [fEl,tEl].forEach(el=>el.addEventListener('change', ()=>{
      /* اختيار «من» مع فترة يوم/أسبوع/شهر/سنة يحسب «إلى» تلقائيًا (شهر: 1 يناير ← 31 يناير؛ سنة: ← 31 ديسمبر) */
      const g = PER_GRAN[preset];
      if(el===fEl && g && fEl.value){ tEl.value = perAutoTo(g, fEl.value); try{ refreshDateView(tEl); }catch(e){}
        try{ localStorage.setItem('rep_custom', JSON.stringify({from:fEl.value, to:tEl.value})); }catch(e){}
        drawSummary(); reopenCur(); return; }
      if(fEl.value && tEl.value && fEl.value > tEl.value){ const x = fEl.value; fEl.value = tEl.value; tEl.value = x; }
      preset = 'custom'; try{ localStorage.setItem('rep_preset','custom'); localStorage.setItem('rep_custom', JSON.stringify({from:fEl.value, to:tEl.value})); }catch(e){}
      document.getElementById('rl_preset').value = 'custom';
      drawSummary(); reopenCur();
    }));

    /* الملخّص والرسوم — حساب واحد خفيف لكل تغيير فترة */
    function drawSummary(){
      const F = fEl.value, T = tEl.value, td = todayStr();
      const L = (state.orders||[]).filter(o=>isLiveOrder(o) && o.date && (!T || o.date<=T) && (!F || orderEnd(o)>=F));
      const done = L.filter(o=>o.completionStatus==='تم');
      const benef = L.reduce((s,o)=>s+(Number(o.participantsCount)||0),0);
      const hrs = Math.round(L.reduce((s,o)=>s+(Number(computeHours(o.timeFrom,o.timeTo,o.date,o.dateTo))||0),0)*10)/10;
      const places = new Set(L.map(o=>o.venue || o.schoolId).filter(Boolean)).size;
      const trs = trCount(L);
      const pct = L.length ? Math.round(done.length/L.length*100) : 0;
      const K = [
        {k:'monthly', l:'الفعاليات', v:L.length, s:'الملغاة لا تُحتسب', ic:'clipboard', ...PK_KC.all, t:'فتح: الفعاليات حسب الفترة'},
        {k:'eval', l:'المكتملة', v:done.length, s:`${pct}% نسبة الإنجاز`, ic:'checkCircle', ...PK_KC.done, t:'فتح: النتائج والإنجازات'},
        {k:'monthly', l:'المستفيدون', v:benef.toLocaleString('en'), s:'مجموع المستهدفين', ic:'users', ...PK_KC.new, t:'فتح: التقرير الشهري'},
        {k:'statsTop', l:'الساعات', v:hrs, s:`${trs} مقدّم مبادرة`, ic:'clock', ...PK_KC.gold, t:'فتح: تقرير مقدم الفعالية'},
        {k:'venue', l:'الجهات والأماكن', v:places, s:'أماكن تنفيذ مختلفة', ic:'school', ...PK_KC.run, t:'فتح: مكان التنفيذ الفعلي'},
      ];
      /* الرسم 1: الفعاليات شهريًا (حتى ١٢ شهرًا) */
      const months = [];
      if(F && T){ let y = Number(F.slice(0,4)), m = Number(F.slice(5,7)); const ey = Number(T.slice(0,4)), em = Number(T.slice(5,7));
        while((y<ey || (y===ey && m<=em)) && months.length<24){ months.push(`${y}-${String(m).padStart(2,'0')}`); m++; if(m>12){ m=1; y++; } } }
      const MN = ['ينا','فبر','مار','أبر','ماي','يون','يول','أغس','سبت','أكت','نوف','ديس'];
      const mm = months.slice(-12).map(k=>({k, l:MN[Number(k.slice(5,7))-1], n:L.filter(o=>o.date.slice(0,7)===k).length,
        d:L.filter(o=>o.date.slice(0,7)===k && o.completionStatus==='تم').length, now:k===td.slice(0,7)}));
      const mx = Math.max(1, ...mm.map(x=>x.n));
      /* الرسم 2: حالة الإنجاز */
      const wait = L.filter(o=>!o.completionStatus && orderEnd(o)<td).length;
      const up = L.filter(o=>!o.completionStatus && orderEnd(o)>=td).length;
      const other = L.length - done.length - wait - up;
      const ST = [['مكتملة',done.length,'var(--ds-ok)'],['قادمة',up,'var(--ds-info)'],['بانتظار التقييم',wait,'var(--ds-dan)'],['لم تُنجز / أخرى',other,'var(--ds-ink-3)']];
      /* أكثر المسارات */
      const byP = {}; L.forEach(o=>{ const p = state.programTypes.find(x=>x.id===o.programTypeId); const n = p?p.name:'غير محدد'; byP[n]=(byP[n]||0)+1; });
      const topP = Object.entries(byP).sort((a,b)=>b[1]-a[1]).slice(0,5); const tpx = Math.max(1, ...topP.map(x=>x[1]));
      document.getElementById('rl_summary').innerHTML = `
        ${pkKpisHtml(K, '__none', 'data-kopen')}
        <div class="rp-charts" hidden>
          <div class="pk-card rp-ch">
            <div class="pk-head"><h3 class="pk-title" style="font-size:14px;">${icon('barChart',16)} الفعاليات حسب الشهر</h3>
              <span class="sp rp-lg"><i style="background:var(--ds-teal)"></i>الكل <i style="background:var(--ds-ok)"></i>المكتملة</span></div>
            <div class="rp-bars">${mm.length ? mm.map(x=>`<div class="b${x.now?' now':''}" title="${x.k}: ${x.n} فعالية، ${x.d} مكتملة">
                <u>${x.n||''}</u><span class="col" style="height:${x.n?Math.max(6,Math.round(x.n/mx*100)):2}%"><span class="dn" style="height:${x.n?Math.round(x.d/x.n*100):0}%"></span></span><em>${x.l}</em></div>`).join('')
              : `<div class="pk-empty">حدّد الفترة لعرض الرسم</div>`}</div>
          </div>
          <div class="pk-card rp-ch">
            <div class="pk-head"><h3 class="pk-title" style="font-size:14px;">${icon('pieChart',16)} حالة الإنجاز</h3><span class="sp pk-sub">${L.length} ${eventWord(L.length)}</span></div>
            <div style="padding:14px 18px;">
              <div class="rp-stack">${ST.filter(x=>x[1]).map(x=>`<i style="flex:${x[1]};background:${x[2]}" title="${x[0]}: ${x[1]}"></i>`).join('') || '<i style="flex:1;background:var(--ds-line)"></i>'}</div>
              <div class="rp-leg">${ST.map(x=>`<span><i style="background:${x[2]}"></i>${x[0]} <b>${x[1]}</b></span>`).join('')}</div>
              <div class="rp-top-t">أكثر المسارات طلبًا</div>
              ${topP.length ? topP.map(([n,v])=>`<div class="rp-hb"><span class="n">${escapeHtml(n)}</span><span class="t"><i style="width:${Math.round(v/tpx*100)}%"></i></span><b>${v}</b></div>`).join('') : '<div class="helper">لا توجد بيانات في الفترة</div>'}
            </div>
          </div>
        </div>`;
      document.querySelectorAll('#rl_summary [data-kopen]').forEach(b=>b.onclick = ()=>openRep(b.dataset.kopen));
      /* بطاقات «الأكثر استخدامًا» مع رقم حيّ للفترة */
      const schoolsN = new Set(L.map(o=>o.schoolId).filter(Boolean)).size;
      const STAT = { monthly:[L.length,'فعالية'], school:[schoolsN,'جهة'], venue:[places,'مكان'], eval:[done.length,'مكتملة'],
        statsTop:[L.length,'فعالية'], adminReq:[L.filter(o=>(o.adminRequests||[]).length).length,'فعالية بطلبات'],
        bypath:[Object.keys(byP).length,'مسار'], fieldSum:[new Set(L.map(o=>o.fieldId).filter(Boolean)).size,'مجال'],
        stageType:[schoolsN,'جهة'], quran:[(state.quranActivities||[]).length,'سجل'], schoolStages:[(state.schools||[]).length,'مدرسة'] };
      document.querySelectorAll('[data-cnt]').forEach(el=>{ const st = STAT[el.dataset.cnt]; el.textContent = st ? String(st[0]) : ''; el.title = st ? `${st[0]} ${st[1]}` : ''; });
      const fb = document.getElementById('rl_feat');
      if(fb){ fb.innerHTML = REP_FEATURED.map(k=>{ const it = repItemOf(k); if(!it) return ''; const st = STAT[k] || [L.length,'فعالية'];
          return `<button type="button" class="rp3-fc" data-fopen="${k}"><span class="rt-ic">${icon(it[2],20)}</span>
            <span class="tx"><b>${escapeHtml(it[1])}</b><span class="v">${st[0]} <small>${st[1]}</small></span><i>${escapeHtml(it[3])}</i></span>
            <span class="rt-go">${icon('chevronLeft',15)}</span></button>`; }).join('');
        fb.querySelectorAll('[data-fopen]').forEach(b=>b.onclick = ()=>openRep(b.dataset.fopen)); }
    }
    /* الوصول السريع: الأخيرة والأكثر استخدامًا */
    function drawQuick(){
      const u = repUsage();
      const ent = Object.entries(u).filter(([k])=>repItemOf(k));
      const box2 = document.getElementById('rl_quick');
      if(!ent.length){ box2.innerHTML = ''; return; }
      const recent = ent.slice().sort((a,b)=>b[1].t-a[1].t).slice(0,4);
      const most = ent.slice().sort((a,b)=>b[1].n-a[1].n).slice(0,4);
      const chip = ([k,v], sub)=>{ const it = repItemOf(k); return `<button type="button" class="rp-q" data-qopen="${k}">
        <span class="rt-ic">${icon(it[2],15)}</span><span><b>${escapeHtml(it[1])}</b><i>${sub(v)}</i></span></button>`; };
      const ago = t=>{ const d = Math.round((Date.now()-t)/60000); return d<1?'الآن':d<60?`قبل ${d} دقيقة`:d<1440?`قبل ${Math.round(d/60)} ساعة`:`قبل ${Math.round(d/1440)} يوم`; };
      box2.innerHTML = `<div class="rp-quick">
        <div class="pk-card"><div class="pk-head"><h3 class="pk-title" style="font-size:14px;">${icon('history',16)} التقارير الأخيرة</h3></div>
          <div class="rp-qgrid">${recent.map(e=>chip(e, v=>ago(v.t))).join('')}</div></div>
        <div class="pk-card"><div class="pk-head"><h3 class="pk-title" style="font-size:14px;">${icon('star',16)} الأكثر استخدامًا</h3></div>
          <div class="rp-qgrid">${most.map(e=>chip(e, v=>`${v.n} ${v.n===1?'مرة':'مرات'}`)).join('')}</div></div>
      </div>`;
      box2.querySelectorAll('[data-qopen]').forEach(b=>b.onclick = ()=>openRep(b.dataset.qopen));
    }
    function openRep(k){ const sel = document.getElementById('rl_type'); sel.value = k; sel.onchange(); }
    /* التصنيفات والبحث */
    const items = Array.from(document.querySelectorAll('#rl_list .rt-item'));
    const q = document.getElementById('rl_search'), none = document.getElementById('rl_none');
    const upd = ()=>{
      const v = (q.value||'').trim().toLowerCase(), cat = window.__repCat || 'all';
      let n = 0;
      document.querySelectorAll('#rl_list .rt-grp').forEach(g=>{
        const inCat = cat==='all' || g.dataset.grp===cat || !!v;
        let k = 0;
        g.querySelectorAll('.rt-item').forEach(b=>{ const ok = inCat && (!v || (b.dataset.find||'').includes(v)); b.style.display = ok?'':'none'; if(ok){ k++; n++; } });
        g.style.display = k ? '' : 'none';
      });
      none.style.display = n ? 'none' : 'block';
      const fw = document.getElementById('rl_featWrap'); if(fw) fw.style.display = (cat==='all' && !v) ? '' : 'none';
    };
    q.addEventListener('input', upd);
    box.querySelectorAll('[data-cat]').forEach(b=>b.onclick = ()=>{
      window.__repCat = b.dataset.cat; box.querySelectorAll('[data-cat]').forEach(x=>x.classList.toggle('on', x===b)); upd(); });
    items.forEach(b=>{ b.onclick = ()=>openRep(b.dataset.rt); });
    upd(); drawSummary();
    document.getElementById('rl_type').onchange=()=>{
      if(!document.getElementById('rl_type').value) return;
      let from = document.getElementById('rl_from').value, to = document.getElementById('rl_to').value;
      const type = document.getElementById('rl_type').value;
      repTrack(type);
      window.__repCur = type;
      document.querySelectorAll('#rpSide .rp5-it').forEach(x=>x.classList.toggle('on', x.dataset.rt===type));
      try{ const pn = document.getElementById('reportContent'); if(window.innerWidth<900 && pn) pn.scrollIntoView({behavior:'smooth', block:'start'}); }catch(e){}
      window.__repRange = {from, to};
      if(type==='statsTop'){ mode='statsTop'; setActive(); drawStatsTop(from, to); return; }
      if(type==='compre'){ mode='compre'; setActive(); drawComprehensive(document.getElementById('reportContent'), from, to); return; }
      if(type==='monthly' && !['month','prev','custom'].includes(preset)) from = '';
      if(type==='monthly'){ mode='monthly'; drawMonthly(from); setActive(); }
      else if(type==='schoolStages'){ mode='schoolStages'; setActive(); drawSchoolStagesReport(document.getElementById('reportContent'), ()=>{ mode='start'; drawStart(); setActive(); }); }
      else if(type==='stageType'){ mode='stageType'; setActive();
        const now = todayStr(); const F0 = from || (now.slice(0,7)+'-01'), T0 = to || addDaysISO(addDaysISO(now.slice(0,7)+'-01', 32).slice(0,7)+'-01', -1);
        const box = document.getElementById('reportContent');
        box.innerHTML = `<div class="card" id="stgCard">${stageReportShell('الفعاليات حسب نوع المدرسة', true, F0, T0)}</div>`;
        const card = box.querySelector('#stgCard');
        card.querySelector('h2').insertAdjacentHTML('beforeend', `<button class="btn btn-outline btn-sm" type="button" id="stg_back">${icon('chevronRight',14)} كل التقارير</button>`);
        card.querySelector('#stg_back').onclick = ()=>{ mode='start'; drawStart(); setActive(); };
        const rng = ()=>[card.querySelector('.stg-from').value, card.querySelector('.stg-to').value];
        const ords = ()=>{ const [a,b] = rng(); return state.orders.filter(o=>isLiveOrder(o) && o.date && (!a || orderEnd(o)>=a) && (!b || o.date<=b)); };
        bindStageReport(card, ords, rng, {});
        card.querySelectorAll('.stg-from,.stg-to').forEach(i=>i.addEventListener('change', ()=>card.__stageDraw()));
      }
      else if(type==='school'){ mode='school'; drawSchool(); setActive(); if(from) document.getElementById('rp_from2').value=from; if(to) document.getElementById('rp_to2').value=to; }
      else if(type==='venue'){ mode='venue'; drawVenues(); setActive(); if(from) document.getElementById('vn_from').value=from; if(to) document.getElementById('vn_to').value=to; document.getElementById('vn_go').click(); }
      else if(type==='bypath'){ mode='bypath'; drawByPath(); fsSwitchWire(); setActive(); if(from) document.getElementById('bp_from').value=from; if(to) document.getElementById('bp_to').value=to; }
      else if(type==='fieldSum'){ mode='fieldSum'; drawFieldSummary(); fsSwitchWire(); setActive(); if(from) document.getElementById('fs_from').value=from; if(to) document.getElementById('fs_to').value=to; document.getElementById('fs_go').click(); }
      else if(type==='quran'){ currentPage='quranActivities'; quranSubTab='report'; render(); }
      else if(type==='topPrograms'){ mode='topPrograms'; drawTopPrograms(); setActive(); if(from) document.getElementById('tp_from').value=from; if(to) document.getElementById('tp_to').value=to; document.getElementById('tp_go').click(); }
      else if(type==='stats'){ mode='stats'; renderStatsPage(document.getElementById('reportContent')); setActive(); }
      else if(type==='eval'){ mode='eval'; drawEval(); setActive(); if(from) document.getElementById('ev_from').value=from; if(to) document.getElementById('ev_to').value=to; }
      else if(type==='adminReq'){ currentPage='distributions'; distSubTab='adminReq'; render(); }
    };
  }
  /* ══════ الإحصائيات وأكثر البرامج طلبًا: بطاقة واحدة ثم اختيار ══════ */
  function drawStatsTop(from, to){
    const box = document.getElementById('reportContent');
    const back = ()=>{ mode='start'; drawStart(); setActive(); };
    box.innerHTML = `<div class="rp3 rp3-pick">
      <div class="rp3-hero"><span class="rp3-hic">${icon('barChart',22)}</span>
        <div><h2>الإحصائيات وأكثر البرامج طلبًا</h2><p>اختر التقرير</p></div>
        <button type="button" class="rp3-back" id="stp_back">${icon('chevronRight',14)} كل التقارير</button></div>
      <div class="rp3-feat rp3-two">
        <button type="button" class="rp3-fc" data-pick="stats"><span class="rt-ic">${icon('barChart',20)}</span>
          <span class="tx"><b>الإحصائيات</b><i>مؤشرات عامة ورسوم بيانية</i></span><span class="rt-go">${icon('chevronLeft',15)}</span></button>
        <button type="button" class="rp3-fc" data-pick="topPrograms"><span class="rt-ic">${icon('trendingUp',20)}</span>
          <span class="tx"><b>أكثر البرامج طلبًا</b><i>المجال والمسار والعناوين المتشابهة</i></span><span class="rt-go">${icon('chevronLeft',15)}</span></button>
      </div></div>`;
    document.getElementById('stp_back').onclick = back;
    box.querySelectorAll('[data-pick]').forEach(b=>b.onclick = ()=>{
      if(b.dataset.pick==='stats'){ mode='stats'; renderStatsPage(box); setActive(); return; }
      mode='topPrograms'; drawTopPrograms(); setActive();
      if(from) document.getElementById('tp_from').value=from; if(to) document.getElementById('tp_to').value=to; document.getElementById('tp_go').click();
    });
  }
  bindPageHeader(c, 'reports');
  document.getElementById('rt_start').onclick=()=>{mode='start'; drawStart(); setActive();};
  document.getElementById('rt_trainer').onclick=()=>{mode='trainer'; drawTrainer(); setActive();};
  document.getElementById('rt_school').onclick=()=>{mode='school'; drawSchool(); setActive();};
  document.getElementById('rt_hours').onclick=()=>{mode='hours'; drawHours(); setActive();};
  document.getElementById('rt_eval').onclick=()=>{mode='eval'; drawEval(); setActive();};
  document.getElementById('rt_general').onclick=()=>{mode='general'; drawGeneral(); setActive();};
  document.getElementById('rt_bypath').onclick=()=>{mode='bypath'; drawByPath(); setActive();};
  document.getElementById('rt_stats').onclick=()=>{mode='stats'; renderStatsPage(document.getElementById('reportContent')); setActive();};


  /* ══════════════════════════════════════════════════════════════════
     التقرير الشهري — المسار، المجال، الأيام، الساعات، المدربون، المستفيدون، الأماكن
     + مقارنة بالشهر السابق أو بنفس الشهر من العام الماضي
     ══════════════════════════════════════════════════════════════════ */
  function drawMonthly(fromHint){
    const box = document.getElementById('reportContent');
    const now = new Date();
    const defMonth = fromHint ? fromHint.slice(0,7) : `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
    box.innerHTML = `<div class="card">
      <h2>${icon('calendar',15)} التقرير الشهري
        <button class="btn btn-outline btn-sm" type="button" id="mr_back">${icon('chevronRight',14)} كل التقارير</button></h2>
      <div class="rp-dates" style="margin-bottom:12px;">
        <div class="rp-date"><label>الشهر</label><input id="mr_month" type="month" lang="en-GB" value="${defMonth}"></div>
        <div class="rp-date"><label>التجميع</label>
          <select id="mr_group">
            <option value="pathField" selected>المسار ثم المجال</option>
            <option value="path">المسار فقط</option>
            <option value="field">المجال فقط</option>
          </select></div>
        <div class="rp-date"><label>المقارنة</label>
          <select id="mr_cmp">
            <option value="prev" selected>بالشهر السابق</option>
            <option value="year">بنفس الشهر من العام الماضي</option>
            <option value="">بلا مقارنة</option>
          </select></div>
      </div>
      <div class="fs-flags">
        <label class="pill-opt"><input type="checkbox" id="mr_done" checked><span class="dot">${icon('check',12)}</span><span>المنجزة</span></label>
        <label class="pill-opt"><input type="checkbox" id="mr_notDone" checked><span class="dot">${icon('check',12)}</span><span>غير المنجزة</span></label>
      </div>
      <div class="mr-one">
        <details class="mr-menu" id="mr_menu">
          <summary class="btn btn-primary">${icon('fileText',16)} عرض / طباعة / PowerPoint ${icon('chevronDown',14)}</summary>
          <div class="mr-pop" role="menu">
            <button type="button" role="menuitem" id="mr_go">${icon('eye',15)} عرض</button>
            <button type="button" role="menuitem" id="mr_print">${icon('printer',15)} طباعة</button>
            <button type="button" role="menuitem" id="mr_pdf">${icon('download',15)} تنزيل PDF</button>
            <button type="button" role="menuitem" id="mr_excel">${icon('sheet',15)} تنزيل Excel</button>
            <button type="button" role="menuitem" id="mr_ppt">${icon('layers',15)} عرض PowerPoint</button>
          </div>
        </details>
      </div>
      <div class="helper" style="margin-top:8px;">الفعاليات الملغاة لا تُحتسب. الفعالية الممتدة على شهرين تُحسب أيامها وساعاتها داخل الشهر المختار فقط.
        المكان = مكان التنفيذ الفعلي إن وُجد، وإلا الجهة الطالبة. <span class="mr-rep-key">المكان المكرر</span> = تكرر أكثر من مرة في نفس الصف.
        في سطر «إجمالي المسار» تُجمع الفعاليات والأيام والساعات والمستفيدون، أما المدربون والأماكن فتُعدّ بلا تكرار.</div>
      <div id="mr_result" style="margin-top:14px;"></div>
    </div>`;
    document.getElementById('mr_back').onclick = ()=>{ mode='start'; drawStart(); setActive(); };
    document.getElementById('mr_ppt').onclick = ()=>{ mode='pptMonthly'; drawPptMonthly(box, ()=>{ mode='monthly'; drawMonthly(fromHint); setActive(); }); };
    box.querySelectorAll('#mr_menu .mr-pop button').forEach(b=>b.addEventListener('click', ()=>{ const d=document.getElementById('mr_menu'); if(d) d.open=false; }));

    const placeOf = o => { if(o.venue) return o.venue; const sc = state.schools.find(x=>x.id===o.schoolId); return sc ? sc.name : ''; };
    const nameOf = (arr,id) => { const x=(arr||[]).find(y=>y.id===id); return x ? x.name : 'غير محدد'; };
    const REP_STYLE = 'background:#FFF1A8;border-color:#E8D46A;color:#5C4A00;font-weight:700;';
    function monthBounds(m){
      const [y,mo] = m.split('-').map(Number);
      const last = new Date(y, mo, 0).getDate();
      return {m, start:`${m}-01`, end:`${m}-${String(last).padStart(2,'0')}`,
        label: new Date(y, mo-1, 1).toLocaleDateString('ar-QA-u-nu-latn',{month:'long', year:'numeric'}),
        short: new Date(y, mo-1, 1).toLocaleDateString('ar-QA-u-nu-latn',{month:'short'})};
    }
    function shiftMonth(m, k){
      const [y,mo] = m.split('-').map(Number);
      const d = new Date(y, mo-1+k, 1);
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    }
    function filterMonth(mb){
      const wDone = document.getElementById('mr_done').checked, wNot = document.getElementById('mr_notDone').checked;
      return state.orders.filter(o=>{
        if(o.status==='cancelled' || o.completionStatus==='الغيت') return false;
        if(!isLiveOrder(o)) return false;
        const isDone = o.completionStatus==='تم';
        if(isDone && !wDone) return false;
        if(!isDone && !wNot) return false;
        const s0 = o.date||'', e0 = orderEnd(o);
        return s0 && s0 <= mb.end && e0 >= mb.start;
      });
    }
    function clipDays(o, mb){
      const a = (o.date||'') < mb.start ? mb.start : o.date;
      const e = orderEnd(o), b = e > mb.end ? mb.end : e;
      return a && b && a<=b ? daysCount(a,b) : 0;
    }
    function agg(list, mb){
      const places = {};
      list.forEach(o=>{ const p = placeOf(o); if(p) places[p] = (places[p]||0)+1; });
      const pe = Object.entries(places).sort((a,b)=>b[1]-a[1]);
      const hrs = list.reduce((s,o)=>{
        const d = clipDays(o, mb); if(!d) return s;
        const per = computeHours(o.timeFrom, o.timeTo, o.date, o.date);   /* ساعات اليوم الواحد */
        return s + per*d; },0);
      return {
        events: list.length,
        days: list.reduce((s,o)=>s+clipDays(o,mb),0),
        hours: Math.round(hrs*10)/10,
        trainers: trCount(list),
        people: list.reduce((s,o)=>s+(Number(o.participantsCount)||0),0),
        placesN: pe.length,
        repeated: pe.filter(([,c])=>c>1).length,
        placesTxt: pe.length ? pe.map(([n,c])=>c>1?`${n} (${c})`:n).join('، ') : '—',
        placesHtml: pe.length ? pe.map(([n,c])=>`<span class="mr-chip${c>1?' rep':''}" style="display:inline-block;border:1px solid #E2D4D9;border-radius:5px;padding:0 6px;margin:1px;white-space:nowrap;${c>1?REP_STYLE:''}">${escapeHtml(n)}${c>1?` ×${c}`:''}</span>`).join(' ') : '—',
      };
    }
    const keyOf = r => `${r.path}¦${r.field}`;
    function buildRows(base, mb, g){
      const rows = [];
      const byKey = (list, fn) => { const mm = new Map(); list.forEach(o=>{ const k=fn(o); if(!mm.has(k)) mm.set(k,[]); mm.get(k).push(o); }); return mm; };
      if(g==='field'){
        byKey(base, o=>nameOf(state.fields,o.fieldId)).forEach((l,k)=>rows.push({path:'', field:k, ...agg(l,mb)}));
        rows.sort((a,b)=>b.events-a.events);
      } else {
        const paths = Array.from(byKey(base, o=>nameOf(state.programTypes,o.programTypeId)).entries())
          .sort((a,b)=>b[1].length-a[1].length);
        paths.forEach(([pn,pl])=>{
          if(g==='path'){ rows.push({path:pn, field:'', ...agg(pl,mb)}); return; }
          const fs = Array.from(byKey(pl, o=>nameOf(state.fields,o.fieldId)).entries()).sort((a,b)=>b[1].length-a[1].length);
          fs.forEach(([fn,fl])=>rows.push({path:pn, field:fn, ...agg(fl,mb)}));
          /* إجمالي المسار يظهر دائمًا ويجمع كل برامجه */
          rows.push({path:pn, field:'إجمالي المسار', sub:true, ...agg(pl,mb)});
        });
      }
      return rows;
    }
    function gen(){
      const m = document.getElementById('mr_month').value;
      if(!m) return null;
      const mb = monthBounds(m);
      const g  = document.getElementById('mr_group').value;
      const cmp = document.getElementById('mr_cmp').value;
      const base = filterMonth(mb);
      const rows = buildRows(base, mb, g);
      const tot = {path:'الإجمالي', field:'', total:true, ...agg(base,mb)};
      let prev = null;
      if(cmp){
        const pmb = monthBounds(cmp==='year' ? shiftMonth(m,-12) : shiftMonth(m,-1));
        const pbase = filterMonth(pmb);
        const pmap = new Map(buildRows(pbase, pmb, g).map(r=>[keyOf(r), r]));
        prev = { mb:pmb, map:pmap, tot:{...agg(pbase,pmb)} };
      }
      /* اتجاه آخر 6 أشهر */
      const trend = [];
      for(let k=-5;k<=0;k++){ const tmb = monthBounds(shiftMonth(m,k)); const a = agg(filterMonth(tmb), tmb);
        trend.push({label:tmb.short, full:tmb.label, events:a.events, people:a.people, cur:k===0}); }
      return {rows, tot, mb, g, prev, trend};
    }
    const NUMK = ['events','days','hours','trainers','people','placesN'];
    const NUMC = ['الفعاليات','عدد الأيام','عدد الساعات','عدد المدربين','المستفيدون','عدد الأماكن','الأماكن'];
    const colsFor = g => g==='path' ? ['اسم النشاط / البرنامج',...NUMC] : g==='field' ? ['المجال',...NUMC] : ['اسم النشاط / البرنامج','المجال',...NUMC];
    const NUMW = ['19mm','19mm','19mm','21mm','22mm','20mm','auto'];
    const widthsFor = g => g==='pathField' ? ['30mm','38mm',...NUMW] : ['46mm',...NUMW];
    /* الشاشة والطباعة: بلا ذكر الأماكن — في الشاشة أيقونة نسخ بدلها، وفي الطباعة يُحذف العمود */
    const scrCols = g => colsFor(g).slice(0,-1).concat(['نسخ الأماكن']);
    const scrW = g => widthsFor(g).slice(0,-1).concat(['16mm']);
    const prnCols = g => colsFor(g).slice(0,-1);
    const prnW = g => widthsFor(g).slice(0,-2).concat(['auto']);
    const copyBtn = r => r.placesN ? `<button type="button" class="mr-cp" data-cp="${escapeHtml(r.placesTxt.split('، ').join('\n'))}" title="نسخ الأماكن (${r.placesN})" aria-label="نسخ الأماكن">${icon('copy',15)}</button>` : '—';
    /* رأس الجدول يتكرّر فوق كل مسار */
    const hdrRow = cols => `<tr class="mr-hrow">${cols.map(c=>`<th style="background:#7A1E3E;color:#fff;font-weight:700;text-align:center;">${escapeHtml(c)}</th>`).join('')}</tr>`;
    const withHeaders = (rows, d, cols, mk) => { const out = []; let last = null;
      d.rows.forEach((r,i)=>{ if(d.g==='pathField' && r.path!==last){ if(last!==null) out.push(hdrRow(cols)); last = r.path; } out.push(mk(r,i)); });
      return out; };
    function pct(cur, old){
      if(old===undefined || old===null) return null;
      if(!old && !cur) return {t:'—', c:'flat'};
      if(!old) return {t:'جديد', c:'up'};
      const p = Math.round((cur-old)/old*100);
      return {t:(p>0?'▲ ':p<0?'▼ ':'')+Math.abs(p)+'%', c:p>0?'up':p<0?'down':'flat'};
    }
    const DELTA_STYLE = {up:'color:#159669;', down:'color:#D94A4A;', flat:'color:#8C7D82;'};
    function deltaHtml(cur, old){
      const d = pct(cur, old); if(!d) return '';
      return `<span class="mr-d ${d.c}" title="السابق: ${old===undefined?0:old}" style="display:block;font-size:.78em;font-weight:700;${DELTA_STYLE[d.c]}"><span dir="ltr" style="unicode-bidi:isolate;">${d.t}</span></span>`;
    }
    function lead(r, g, html){
      const P = html ? escapeHtml(r.path) : r.path, F = html ? escapeHtml(r.field) : r.field;
      if(g==='path') return [P];
      if(g==='field') return [r.total ? 'الإجمالي' : F];
      return [r.total ? P : (html && r.sub ? '' : P), F];
    }
    function prevOf(d, r){
      if(!d.prev) return null;
      if(r.total) return d.prev.tot;
      return d.prev.map.get(keyOf(r)) || {};
    }
    const asArr  = (r,g) => [...lead(r,g,false), ...NUMK.map(k=>r[k]), r.placesTxt];
    function asHtml(r, d){
      const p = prevOf(d, r);
      return [...lead(r,d.g,true), ...NUMK.map(k=>String(r[k]) + (p ? deltaHtml(r[k], p[k]||0) : '')), r.placesHtml];
    }
    function tableHtml(d){
      if(!d.rows.length) return `<div class="empty-state">لا توجد فعاليات في ${escapeHtml(d.mb.label)}</div>`;
      const scr = r => { const a = asHtml(r,d); a[a.length-1] = copyBtn(r); return a; };
      const body = withHeaders(null, d, scrCols(d.g), r=>({ cells:scr(r),
        rowAttr: r.sub ? ' class="mr-sub"' : '',
        tdAttr:{0:' style="text-align:right;font-weight:700;"', 1:' style="text-align:right;"'} }));
      body.push({ cells:scr(d.tot), rowAttr:' class="mr-tot"', tdAttr:{0:' style="text-align:right;"'} });
      return repTableHtml(scrCols(d.g), body, {colWidths:scrW(d.g)});
    }
    /* رسمان صغيران منفصلان (لا محور مزدوج): الفعاليات، والمستفيدون — الشهر المختار بلون أغمق */
    function trendSvg(trend, key, title){
      const W=300, H=104, padB=20, padT=16, bw=30, gap=(W-6*bw)/7;
      const max = Math.max(1, ...trend.map(t=>t[key]));
      const bars = trend.map((t,i)=>{
        const h = Math.max(t[key]?3:0, Math.round((t[key]/max)*(H-padB-padT)));
        const x = W - (gap + i*(bw+gap)) - bw;           /* من اليمين لليسار */
        const y = H-padB-h;
        return `<g><title>${escapeHtml(t.full)}: ${t[key]}</title>
          <path d="M${x},${H-padB} V${y+4} Q${x},${y} ${x+4},${y} H${x+bw-4} Q${x+bw},${y} ${x+bw},${y+4} V${H-padB} Z" fill="${t.cur?'#8A1F42':'#E3BFCB'}"/>
          <text x="${x+bw/2}" y="${y-4}" text-anchor="middle" font-size="10" font-weight="700" fill="#5A142F">${t[key]}</text>
          <text x="${x+bw/2}" y="${H-5}" text-anchor="middle" font-size="9.5" fill="#5E4E54">${escapeHtml(t.label)}</text></g>`;
      }).join('');
      return `<div class="mr-trend"><div class="mr-trend-t">${escapeHtml(title)} — آخر 6 أشهر</div>
        <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:340px;height:auto;display:block;" role="img" aria-label="${escapeHtml(title)}">
        <line x1="0" x2="${W}" y1="${H-padB}" y2="${H-padB}" stroke="#EDE4E7"/>${bars}</svg></div>`;
    }
    function trendBlock(d){
      return `<div class="mr-trends">${trendSvg(d.trend,'events','الفعاليات')}${trendSvg(d.trend,'people','المستفيدون')}</div>`;
    }
    function kpiDelta(k){
      return d=>{ if(!d.prev) return ''; const x = pct(d.tot[k], d.prev.tot[k]); return x ? x.t : ''; };
    }
    const KPIS = [['fileText','الفعاليات','events'],['calendar','الأيام','days'],['clock','الساعات','hours'],
                  ['users','المدربون','trainers'],['users','المستفيدون','people'],['school','الأماكن','placesN']];
    function show(){
      const d = gen(); const b = document.getElementById('mr_result');
      if(!d){ b.innerHTML=''; return; }
      b.innerHTML = `${d.prev?`<div class="helper" style="margin-bottom:8px;">${icon('trendingUp',14)} مقارنة <b>${escapeHtml(d.mb.label)}</b> مع <b>${escapeHtml(d.prev.mb.label)}</b></div>`:''}
        <div class="mr-kpis">
          ${KPIS.map(k=>{ const x = d.prev ? pct(d.tot[k[2]], d.prev.tot[k[2]]) : null;
            return `<div class="mr-kpi"><span>${icon(k[0],15)}</span><b>${d.tot[k[2]]}</b>
              <i>${k[1]}${x?` <em class="${x.c}" dir="ltr" title="${escapeHtml(d.prev.mb.label)}: ${d.prev.tot[k[2]]}">${x.t}</em>`:''}</i></div>`; }).join('')}
        </div>
        ${trendBlock(d)}` + tableHtml(d) + fieldActivitiesBlock(filterMonth(d.mb)) + benefBlock(filterMonth(d.mb));
      enhanceReportTable(b);
      b.querySelectorAll('.mr-cp').forEach(btn=>btn.onclick = async ()=>{
        const t = btn.dataset.cp;
        try{ await navigator.clipboard.writeText(t); }
        catch(e){ const ta=document.createElement('textarea'); ta.value=t; ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); }catch(_){} ta.remove(); }
        btn.classList.add('ok'); setTimeout(()=>btn.classList.remove('ok'), 1200);
        toast(`نُسخت ${t.split('\n').length} أماكن — الصقها في أي ملف`);
      });
    }
    function printIt(){
      const d = gen();
      if(!d || !d.rows.length){ toast('لا توجد فعاليات في هذا الشهر'); return; }
      doPrintDoc(buildReportDoc({
        titleAr: 'التقرير الشهري',
        subtitle: d.mb.label + (d.prev ? ` — مقارنة مع ${d.prev.mb.label}` : ''),
        kpis: [['📋','events'],['🗓️','days'],['⏱️','hours'],['👥','trainers'],['👥','people'],['🏫','placesN']].map((e,i)=>({
          v:d.tot[e[1]], l:`${e[0]} ${KPIS[i][1]}${d.prev?' '+kpiDelta(e[1])(d):''}` })),
        headers: prnCols(d.g), colWidths: prnW(d.g),
        rows: withHeaders(null, d, prnCols(d.g), r=>{ const a = asHtml(r,d).slice(0,-1); return r.sub ? a.map(v=>`<b>${v}</b>`) : a; })
              .concat([asHtml(d.tot,d).slice(0,-1).map(v=>`<b>${v}</b>`)]),
        extraHtml: fieldActivitiesBlock(filterMonth(d.mb), true) + benefBlock(filterMonth(d.mb), true) + `<div style="display:flex;gap:10mm;justify-content:center;margin-top:5mm;">${trendSvg(d.trend,'events','الفعاليات')}${trendSvg(d.trend,'people','المستفيدون')}</div>`
      }), true, 'A4');
    }
    document.getElementById('mr_go').onclick = show;
    document.getElementById('mr_print').onclick = printIt;
    document.getElementById('mr_pdf').onclick = printIt;
    document.getElementById('mr_excel').onclick = ()=>{
      const d = gen();
      if(!d || !d.rows.length){ toast('لا توجد فعاليات في هذا الشهر'); return; }
      let cols = colsFor(d.g), rows = d.rows.map(r=>asArr(r,d.g)).concat([asArr(d.tot,d.g)]);
      if(d.prev){
        const lbl = d.prev.mb.label;
        cols = cols.concat([`الفعاليات (${lbl})`,'التغيّر',`الساعات (${lbl})`,'التغيّر',`المستفيدون (${lbl})`,'التغيّر']);
        const all = d.rows.concat([d.tot]);
        rows = rows.map((row,i)=>{ const r = all[i], p = prevOf(d,r) || {};
          const c = k => { const x = pct(r[k], p[k]||0); return x ? x.t : ''; };
          return row.concat([p.events||0, c('events'), p.hours||0, c('hours'), p.people||0, c('people')]); });
      }
      exportToExcel(`التقرير_الشهري_${d.mb.m}.xlsx`, cols, rows,
        `التقرير الشهري — ${d.mb.label}${d.prev?` (مقارنة مع ${d.prev.mb.label})`:''}`);
    };
    ['mr_month','mr_group','mr_cmp','mr_done','mr_notDone'].forEach(id=>document.getElementById(id).addEventListener('change', show));
    show();
  }

  /* ══════════════════════════════════════════════════════════════════
     أكثر البرامج طلبًا — حسب المجال والمسار والعناوين
     العناوين تُجمَّع بتشابه دلالي (تطبيع عربي + تجذيع خفيف + Jaccard)
     ══════════════════════════════════════════════════════════════════ */
  function arNorm(s){
    return String(s||'')
      .replace(/[\u064B-\u0652\u0670\u0640]/g,'')          // تشكيل وتطويل
      .replace(/[أإآا]/g,'ا').replace(/[ىي]/g,'ي')
      .replace(/ة/g,'ه').replace(/[ؤئء]/g,'ء')
      .replace(/[^\u0600-\u06FF0-9a-zA-Z ]/g,' ')
      .replace(/\s+/g,' ').trim().toLowerCase();
  }
  function arStem(w){
    w = w.replace(/^(وال|بال|كال|فال|ال|و|ف|ب|ك|ل)/,'');
    w = w.replace(/(اتها|اتهم|تها|هما|كما|ونها|انها|ات|ون|ين|ان|ها|هم|كم|نا|ية|ي|ه|ا)$/,'');
    return w;
  }
  const AR_STOP = new Set(['في','من','علي','عن','الي','مع','و','هذا','هذه','التي','الذي','ما',
    'برنامج','فعاليه','مبادره','دوره','ورشه','يوم','حول','بين','كل']);
  function titleTokens(s){
    return [...new Set(arNorm(s).split(' ').map(arStem).filter(w=>w.length>2 && !AR_STOP.has(w)))];
  }
  function simRatio(a,b){
    const A=new Set(titleTokens(a)), B=new Set(titleTokens(b));
    if(!A.size || !B.size) return 0;
    let inter=0; A.forEach(x=>{ if(B.has(x)) inter++; });
    return inter/(A.size + B.size - inter);
  }
  function drawTopPrograms(){
    const box = document.getElementById('reportContent');
    box.innerHTML = `<div class="card">
      <h2>أكثر البرامج طلبًا</h2>
      <div class="rp-dates" style="margin-bottom:12px;">
        <div class="rp-date"><label>من تاريخ</label><input id="tp_from" type="date" lang="en-GB"></div>
        <div class="rp-date"><label>إلى تاريخ</label><input id="tp_to" type="date" lang="en-GB"></div>
        <div class="rp-date"><label>حساسية تجميع العناوين</label>
          <select id="tp_sim">
            <option value="0.75">دقيق (تشابه عالٍ)</option>
            <option value="0.55" selected>متوازن</option>
            <option value="0.40">واسع (يجمع أكثر)</option>
          </select></div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <button class="btn btn-primary" id="tp_go">${icon('barChart',14)} عرض</button>
        <button class="icon-btn" id="tp_print" title="طباعة" aria-label="طباعة" style="width:28px;height:28px;padding:0;">${icon('printer',14)}</button>
        <button class="icon-btn" id="tp_pdf" title="تنزيل PDF" aria-label="تنزيل PDF" style="width:28px;height:28px;padding:0;">${icon('download',14)}</button>
        <button class="icon-btn" id="tp_excel" title="تنزيل Excel" aria-label="تنزيل Excel" style="width:28px;height:28px;padding:0;">${icon('sheet',14)}</button>
      </div>
      <div id="tp_result" style="margin-top:14px;"></div>
    </div>`;

    function gather(){
      const from = document.getElementById('tp_from').value;
      const to   = document.getElementById('tp_to').value;
      const TH   = parseFloat(document.getElementById('tp_sim').value);
      const list = (state.orders||[]).filter(o=>{
        if(isCancelledOrder(o)) return false;
        const s=o.date||'', e=orderEnd(o);
        if(from && e && e<from) return false;
        if(to && s && s>to) return false;
        return !!s;
      });
      const total = list.length;
      /* حسب المجال */
      const byField = (state.fields||[]).map(f=>({
        name:f.name, n:list.filter(o=>o.fieldId===f.id).length
      })).filter(x=>x.n).sort((a,b)=>b.n-a.n);
      /* حسب المسار */
      const byPath = (state.programTypes||[]).map(p=>({
        name:p.name, n:list.filter(o=>o.programTypeId===p.id).length
      })).filter(x=>x.n).sort((a,b)=>b.n-a.n);
      /* تجميع العناوين المتشابهة */
      const groups = [];
      list.forEach(o=>{
        const t = (o.title||'').trim(); if(!t) return;
        let g = groups.find(x => simRatio(x.rep, t) >= TH);
        if(!g){ g = {rep:t, items:[], variants:new Set()}; groups.push(g); }
        g.items.push(o); g.variants.add(t);
        /* العنوان الممثِّل = الأكثر تكرارًا */
        if(t.length < g.rep.length) g.rep = t;
      });
      groups.forEach(g=>{
        g.n = g.items.length;
        g.variantList = Array.from(g.variants);
        g.schools = new Set(g.items.map(x=>x.schoolId).filter(Boolean)).size;
        g.hours = Math.round(g.items.reduce((s,x)=>s+computeHours(x.timeFrom,x.timeTo,x.date,x.dateTo),0)*10)/10;
        g.people = g.items.reduce((s,x)=>s+(Number(x.participantsCount)||0),0);
        const fd = state.fields.find(f=>f.id===g.items[0].fieldId);
        g.field = fd ? fd.name : '—';
      });
      groups.sort((a,b)=>b.n-a.n);
      return {list, total, byField, byPath, groups, from, to, TH};
    }

    function barRow(name, n, max, total){
      const pct = total ? Math.round(n/total*1000)/10 : 0;
      return `<tr>
        <td style="text-align:right;">${escapeHtml(name)}</td>
        <td style="width:40%;"><div style="height:8px;background:var(--sand-200);border-radius:999px;overflow:hidden;">
          <div style="width:${max?Math.round(n/max*100):0}%;height:100%;background:var(--gold);border-radius:999px;"></div></div></td>
        <td style="width:60px;">${n}</td>
        <td style="width:64px;direction:ltr;">${pct}%</td>
      </tr>`;
    }
    function render(){
      const d = gather();
      const el = document.getElementById('tp_result');
      if(!d.total){ el.innerHTML = `<div class="empty-state">لا توجد فعاليات ضمن هذه الفترة</div>`; return; }
      const maxF = Math.max(...d.byField.map(x=>x.n), 1);
      const maxP = Math.max(...d.byPath.map(x=>x.n), 1);
      const maxT = Math.max(...d.groups.map(x=>x.n), 1);
      el.innerHTML = `
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;margin:0 0 14px;">
          <div class="card"><h2>حسب مجال المبادرة</h2>
            <table style="font-size:12.5px;"><thead><tr><th style="text-align:right;">المجال</th><th>النسبة</th><th>العدد</th><th>%</th></tr></thead>
            <tbody>${d.byField.map(x=>barRow(x.name,x.n,maxF,d.total)).join('')}</tbody></table></div>
          <div class="card"><h2>حسب اسم النشاط / البرنامج</h2>
            <table style="font-size:12.5px;"><thead><tr><th style="text-align:right;">اسم النشاط / البرنامج</th><th>النسبة</th><th>العدد</th><th>%</th></tr></thead>
            <tbody>${d.byPath.map(x=>barRow(x.name,x.n,maxP,d.total)).join('')}</tbody></table></div>
        </div>
        <div class="card"><h2>أكثر العناوين طلبًا — بعد دمج المتشابهة</h2>
          <div class="helper" style="margin-bottom:9px;">
            ${d.total} فعالية · ${d.groups.length} عنوان بعد الدمج
            ${d.total>d.groups.length?` · دُمج ${d.total-d.groups.length} عنوانًا متشابهًا`:''}
          </div>
          <table style="font-size:12.5px;"><thead><tr>
            <th style="width:40px;">#</th><th style="text-align:right;">العنوان</th><th>المجال</th>
            <th>الطلبات</th><th>الجهات</th><th>الساعات</th><th>المستهدفون</th><th>الصيغ</th>
          </tr></thead><tbody>
            ${d.groups.slice(0,40).map((g,i)=>`<tr>
              <td>${i+1}</td>
              <td style="text-align:right;">${escapeHtml(g.rep)}
                ${g.variantList.length>1?`<div class="helper" style="font-size:10.5px;">${
                  escapeHtml(g.variantList.filter(v=>v!==g.rep).slice(0,3).join(' · '))}</div>`:''}</td>
              <td>${escapeHtml(g.field)}</td>
              <td><b>${g.n}</b></td>
              <td>${g.schools}</td>
              <td>${g.hours}</td>
              <td>${g.people}</td>
              <td>${g.variantList.length}</td>
            </tr>`).join('')}
          </tbody></table>
          ${d.groups.length>40?`<div class="helper" style="margin-top:6px;">تُعرض أعلى 40 عنوانًا من ${d.groups.length}</div>`:''}
        </div>`;
      enhanceReportTable(el);
    }
    document.getElementById('tp_go').onclick = render;
    ['tp_from','tp_to','tp_sim'].forEach(id=>document.getElementById(id).addEventListener('change', render));

    const HDR = ['#','العنوان','المجال','الطلبات','الجهات','الساعات','المستهدفون','عدد الصيغ'];
    function rowsOf(d){ return d.groups.map((g,i)=>[i+1,g.rep,g.field,g.n,g.schools,g.hours,g.people,g.variantList.length]); }
    function printIt(){
      const d = gather();
      if(!d.total){ toast('لا توجد بيانات ضمن هذه الفترة'); return; }
      doPrintDoc(buildReportDoc({
        titleAr:'أكثر البرامج طلبًا',
        subtitle:`من ${d.from?fmtDate(d.from):'—'} إلى ${d.to?fmtDate(d.to):'—'}`,
        kpis:[
          {v:d.total,l:'📋 إجمالي الطلبات'}, {v:d.groups.length,l:'📄 عناوين بعد الدمج'},
          {v:d.byField.length,l:'🗂️ المجالات'}, {v:d.byPath.length,l:'📈 المسارات'},
        ],
        headers:HDR,
        rows: rowsOf(d).map(r=>r.map(v=>escapeHtml(String(v))))
      }), true, 'A4');
    }
    document.getElementById('tp_print').onclick = printIt;
    document.getElementById('tp_pdf').onclick   = printIt;
    document.getElementById('tp_excel').onclick = ()=>{
      const d = gather();
      if(!d.total){ toast('لا توجد بيانات ضمن هذه الفترة'); return; }
      exportToExcel('أكثر_البرامج_طلبا.xlsx', HDR, rowsOf(d),
        `أكثر البرامج طلبًا (من ${d.from?fmtDate(d.from):'—'} إلى ${d.to?fmtDate(d.to):'—'})`);
    };
    render();
  }

  /* ══ تقرير مجال المبادرة (ملخّص): صف لكل مجال بإجمالياته ══ */
  /* ══════════════════════════════════════════════════════════════════
     تقرير الفعاليات حسب مكان التنفيذ الفعلي خلال فترة
     ──────────────────────────────────────────────────────────────────
     «مكان التنفيذ الفعلي» حقل اختياري يُملأ حين يختلف موضع التنفيذ عن
     مقر الجهة الطالبة (مركز عيد الثقافي، مخيم أم العمد، عزبة سمسمة…).
     يجمع هذا التقرير فعاليات كل مكان خلال فترة: ملخّصًا وتفصيلًا.
     ══════════════════════════════════════════════════════════════════ */
  function drawVenues(){
    const box = document.getElementById('reportContent');
    /* الأماكن المعرَّفة في الإعدادات + أي مكان ورد في طلب سابق ولو حُذف لاحقًا */
    const venues = (state.venues||[]).map(v=>v.name)
      .concat((state.orders||[]).map(o=>o.venue).filter(Boolean))
      .filter((v,i,a)=>v && a.indexOf(v)===i)
      .sort((a,b)=>String(a).localeCompare(String(b),'ar'));

    box.innerHTML = `<div class="card">
      <h2>${icon('home',16)} فعاليات مكان التنفيذ الفعلي</h2>
      <div class="rp-dates" style="margin-bottom:12px;">
        <div class="rp-date"><label>من تاريخ</label><input id="vn_from" type="date" lang="en-GB"></div>
        <div class="rp-date"><label>إلى تاريخ</label><input id="vn_to" type="date" lang="en-GB"></div>
      </div>

      <div class="vn-lbl">أماكن التنفيذ</div>
      <div class="vn-picks" id="vn_picks">
        <label class="pill-opt"><input type="checkbox" id="vn_all" checked>
          <span class="dot">${icon('check',12)}</span><span>كل الأماكن</span></label>
        ${venues.map(v=>`<label class="pill-opt"><input type="checkbox" class="vn-chk" value="${escapeHtml(v)}">
          <span class="dot">${icon('check',12)}</span><span>${escapeHtml(v)}</span></label>`).join('')
          || '<span class="helper">لم تُسجَّل أماكن تنفيذ بعد</span>'}
      </div>

      <div class="fs-flags" style="margin-top:10px;">
        <label class="pill-opt"><input type="checkbox" id="vn_summary" checked>
          <span class="dot">${icon('check',12)}</span><span>ملخّص الأماكن</span></label>
        <label class="pill-opt"><input type="checkbox" id="vn_detail" checked>
          <span class="dot">${icon('check',12)}</span><span>تفصيل الفعاليات</span></label>
        <label class="pill-opt"><input type="checkbox" id="vn_host">
          <span class="dot">${icon('check',12)}</span><span>تضمين ما نُفِّذ في مقر الجهة الطالبة</span></label>
        <label class="pill-opt"><input type="checkbox" id="vn_cancel">
          <span class="dot">${icon('check',12)}</span><span>تضمين الملغاة</span></label>
      </div>

      <div class="vn-acts">
        <button class="btn btn-primary" id="vn_go">عرض</button>
        <button class="icon-btn rect" id="vn_print" data-tip="طباعة" title="طباعة" aria-label="طباعة">${icon('printer',17)}</button>
        <button class="icon-btn rect" id="vn_pdf" data-tip="تنزيل PDF" title="تنزيل PDF" aria-label="تنزيل PDF">${icon('download',17)}</button>
        <button class="icon-btn rect" id="vn_excel" data-tip="تنزيل Excel" title="تنزيل Excel" aria-label="تنزيل Excel">${icon('sheet',17)}</button>
      </div>
      <div id="vn_result" style="margin-top:14px;"></div>
    </div>`;

    const HOST = 'في مقر الجهة الطالبة';
    const SUM_COLS = ['مكان التنفيذ','الفعاليات','الأيام','الساعات','المستهدفون','عدد الجهات','عدد المقدّمين'];
    /* عرض صريح لاسم المكان — وإلا ابتلع كل المساحة المتبقية تحت
       table-layout:fixed وضاقت أعمدة الأرقام بلا داعٍ */
    const SUM_W    = ['70mm','22mm','15mm','19mm','19mm','20mm','23mm'];
    const DET_COLS = ['#','الفعالية','التاريخ','الوقت','الجهة الطالبة','مقدم المبادرة','المستهدفون','الإنجاز'];

    const picked = ()=>[...box.querySelectorAll('.vn-chk:checked')].map(x=>x.value);

    function gen(){
      const from = document.getElementById('vn_from').value;
      const to   = document.getElementById('vn_to').value;
      const withHost   = document.getElementById('vn_host').checked;
      const withCancel = document.getElementById('vn_cancel').checked;
      const sel = picked();
      /* التقاطع مع الفترة — حتى تُحتسب الفعالية الممتدة على عدة أيام */
      const base = (state.orders||[]).filter(o=>{
        if(!withCancel && isCancelledOrder(o)) return false;
        const s=o.date||'', e=orderEnd(o);
        if(!s && !e) return false;
        if(from && e && e<from) return false;
        if(to && s && s>to) return false;
        if(!o.venue) return withHost;        /* نُفِّذت في مقر الجهة الطالبة */
        if(sel.length && !sel.includes(o.venue)) return false;
        return true;
      }).sort((a,b)=>String(a.date||'').localeCompare(String(b.date||''))
                  || String(a.timeFrom||'').localeCompare(String(b.timeFrom||'')));

      /* التجميع حسب مكان التنفيذ */
      const map = new Map();
      base.forEach(o=>{
        const k = o.venue || HOST;
        if(!map.has(k)) map.set(k, []);
        map.get(k).push(o);
      });
      const groups = [...map.entries()]
        .map(([venue, list])=>({ venue, list,
          events: list.length,
          days:   list.reduce((s,o)=>s+daysCount(o.date,o.dateTo),0),
          hours:  Math.round(list.reduce((s,o)=>s+computeHours(o.timeFrom,o.timeTo,o.date,o.dateTo),0)*10)/10,
          people: list.reduce((s,o)=>s+(Number(o.participantsCount)||0),0),
          schools:new Set(list.map(o=>o.schoolId).filter(Boolean)).size,
          trainers:trCount(list) }))
        /* مقر الجهة الطالبة في الذيل دائمًا — ليس مكانًا من أماكن المؤسسة */
        .sort((a,b)=> (a.venue===HOST)-(b.venue===HOST) || b.events-a.events);

      const tot = { venue:'الإجمالي', events:base.length,
        days:   groups.reduce((s,g)=>s+g.days,0),
        hours:  Math.round(groups.reduce((s,g)=>s+g.hours,0)*10)/10,
        people: groups.reduce((s,g)=>s+g.people,0),
        schools:new Set(base.map(o=>o.schoolId).filter(Boolean)).size,
        trainers:trCount(base) };

      return { groups, tot, base, from, to };
    }

    const sumRow = g => [g.venue, g.events, g.days, g.hours, g.people, g.schools, g.trainers].map(String);
    const detRow = o => {
      const sc = (state.schools||[]).find(x=>x.id===o.schoolId);
      return [ String(o.serial||'—'), escapeHtml(o.title||''), repPeriodCell(o),
        escapeHtml(fullTimeRange(o.timeFrom,o.timeTo)||'—'),
        sc?escapeHtml(sc.name):'—', repTrainers(o),
        String(o.participantsCount||'—'),
        (o.status||'active')==='cancelled' ? '<span class="vn-cx">ملغاة</span>'
          : escapeHtml(o.completionStatus||'لم تنجز') ];
    };
    const detRowTxt = o => {
      const sc = (state.schools||[]).find(x=>x.id===o.schoolId);
      return [ o.serial||'', o.title||'',
        fmtDate(o.date) + (orderEnd(o)!==o.date ? ' — '+fmtDate(orderEnd(o)) : ''),
        fullTimeRange(o.timeFrom,o.timeTo)||'', sc?sc.name:'', trainerNames(o),
        o.participantsCount||'',
        (o.status||'active')==='cancelled' ? 'ملغاة' : (o.completionStatus||'لم تنجز') ];
    };

    function sumTable(groups, tot){
      const body = groups.map(g=>({ cells:sumRow(g), tdAttr:{0:' style="text-align:right;font-weight:700;"'} }));
      body.push({ cells:sumRow(tot), rowAttr:' style="background:#FAF9F7;font-weight:700;"',
        tdAttr:{0:' style="text-align:right;"'} });
      return repTableHtml(SUM_COLS, body, {colWidths:SUM_W});
    }
    const gHead = g => `${escapeHtml(g.venue)} <span class="vn-gn">— ${g.events} ${eventWord(g.events)}`
      + ` · ${g.days} ${dayWord(g.days)} · ${g.people} مستهدف</span>`;

    function bodyHtml(groups, tot){
      const wantSum = document.getElementById('vn_summary').checked;
      const wantDet = document.getElementById('vn_detail').checked;
      /* إن أُلغي الخياران معًا نعرض الملخّص — التقرير الفارغ بلا معنى */
      const sum = wantSum || !wantDet;
      return (sum ? `<div class="sec-t">ملخّص أماكن التنفيذ</div>` + sumTable(groups, tot) : '')
        + (wantDet ? groups.map(g=>`<div class="sec-t vn-sec">${gHead(g)}</div>`
            + repTableHtml(DET_COLS, g.list.map(detRow))).join('') : '');
    }

    const EMPTY = 'لا توجد فعاليات بمكان تنفيذ فعلي ضمن هذه الفترة';
    document.getElementById('vn_go').onclick=()=>{
      const {groups, tot} = gen();
      const b = document.getElementById('vn_result');
      if(!groups.length){ b.innerHTML = `<div class="empty-state">${EMPTY}</div>`; return; }
      b.innerHTML = bodyHtml(groups, tot);
      enhanceReportTable(b);
    };

    function printIt(){
      const {groups, tot, from, to} = gen();
      if(!groups.length){ toast(EMPTY); return; }
      const wantSum = document.getElementById('vn_summary').checked, wantDet = document.getElementById('vn_detail').checked;
      const pre = (wantSum || !wantDet) ? frxFrame('ملخّص أماكن التنفيذ', sumTable(groups, tot).replace('<table','<table class="frx-g"'), '') : '';
      printFrameReport({ title:'فعاليات مكان التنفيذ الفعلي', from, to, preHtml: pre,
        sections: wantDet ? groups.map(g=>({name:g.venue, list:g.list})) : [], sumLabel:'', countWord:'عدد الفعاليات' },
        'فعاليات مكان التنفيذ الفعلي '+(from?fmtDate(from):'')+(to?' - '+fmtDate(to):''));
    }
    document.getElementById('vn_print').onclick = printIt;
    document.getElementById('vn_pdf').onclick   = printIt;

    document.getElementById('vn_excel').onclick=()=>{
      const {groups, tot, from, to} = gen();
      if(!groups.length){ toast(EMPTY); return; }
      /* ورقة للملخّص وورقة لكل مكان — أسماء الأوراق في Excel ٣١ حرفًا بحد أقصى */
      const used = new Set();
      const sheetName = v=>{
        let n = String(v).replace(/[\\\/\?\*\[\]:]/g,' ').trim().slice(0,28) || 'مكان';
        let i=2, base=n; while(used.has(n)){ n = base.slice(0,26)+' '+i; i++; }
        used.add(n); return n;
      };
      used.add('ملخّص الأماكن');
      const sheets = [{ name:'ملخّص الأماكن', headers:SUM_COLS,
          rows: groups.map(sumRow).concat([sumRow(tot)]) }]
        .concat(groups.map(g=>({ name:sheetName(g.venue),
          headers:DET_COLS, rows:g.list.map(detRowTxt) })));
      exportToExcelMultiSheet('فعاليات_مكان_التنفيذ.xlsx', sheets,
        `فعاليات مكان التنفيذ الفعلي (من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'})`);
    };

    /* «كل الأماكن» والتحديد المفرد يتنافيان */
    const allChk = document.getElementById('vn_all');
    const chks = [...box.querySelectorAll('.vn-chk')];
    const refresh = ()=>document.getElementById('vn_go').click();
    if(allChk) allChk.onchange = ()=>{
      if(allChk.checked) chks.forEach(x=>{ x.checked=false; });
      else if(!picked().length) allChk.checked = true;   /* لا بد من مرجع واحد */
      refresh();
    };
    chks.forEach(x=>{ x.onchange = ()=>{
      if(allChk) allChk.checked = !picked().length;
      refresh();
    }; });
    ['vn_from','vn_to','vn_detail','vn_summary','vn_host','vn_cancel']
      .forEach(id=>{ const el=document.getElementById(id); if(el) el.addEventListener('change', refresh); });
    refresh();
  }
  /* «حسب المسار / المجال» مدمج في «ملخّص مجال المبادرة» — شريط تبديل بين العرضين (المحتوى كما هو) */
  function fsSwitchHtml(cur){
    /* ثلاثة تبويبات: نوع النشاط | مجال المبادرة | الإحصائية الدورية (قائمة المسار تُفتح من تبويب المجال) */
    const t = cur==='bypath' ? 'field' : (window.__fsTab||'act');
    const T = [['act','layoutGrid','نوع النشاط'],['field','layers','مجال المبادرة'],['stat','barChart','الإحصائية الدورية']];
    return `<div class="fs-sw" role="tablist" aria-label="ملخّص مجال المبادرة">${T.map(([k,ic,l])=>`<button type="button" role="tab" data-fst="${k}" class="${t===k?'on':''}" aria-selected="${t===k}">${icon(ic,14)} ${l}</button>`).join('')}</div>`;
  }
  function fsShowTab(k){
    window.__fsTab = k;
    document.querySelectorAll('[data-fst]').forEach(b=>{ const on=b.dataset.fst===k; b.classList.toggle('on',on); b.setAttribute('aria-selected',on); });
    const m = {act:'fs_secAct', field:'fs_secField', stat:'st_card'};
    Object.entries(m).forEach(([kk,id])=>{ const el=document.getElementById(id); if(el) el.hidden = kk!==k; });
  }
  function fsSwitchWire(){
    const onFS = !!document.getElementById('fs_secAct');
    document.querySelectorAll('[data-fst]').forEach(b=>b.onclick=()=>{
      if(onFS) return fsShowTab(b.dataset.fst);
      window.__fsTab = b.dataset.fst; const sel=document.getElementById('rl_type'); if(sel){ sel.value='fieldSum'; sel.onchange(); } });
    const bp = document.getElementById('fs_toBypath');
    if(bp) bp.onclick = ()=>{ const sel=document.getElementById('rl_type'); if(sel){ sel.value='bypath'; sel.onchange(); } };
    if(onFS) fsShowTab(window.__fsTab||'act');
    setTimeout(()=>document.querySelectorAll('.rp5-it').forEach(x=>x.classList.toggle('on', x.dataset.rt==='fieldSum')), 0);
  }
  function drawFieldSummary(){
    try{ if(typeof actMigrateOnce==='function') actMigrateOnce(); }catch(e){}
    const box=document.getElementById('reportContent');
    box.innerHTML = `${fsSwitchHtml('fieldSum')}<div class="card fs-period">
      <div class="rp-dates">
        <div class="rp-date"><label>من تاريخ</label><input id="fs_from" type="date" lang="en-GB"></div>
        <div class="rp-date"><label>إلى تاريخ</label><input id="fs_to" type="date" lang="en-GB"></div>
      </div>
      <div class="fs-flags">
        <label class="pill-opt"><input type="checkbox" id="fs_done" checked><span class="dot">${icon('check',12)}</span><span>المنجزة</span></label>
        <label class="pill-opt"><input type="checkbox" id="fs_notDone" checked><span class="dot">${icon('check',12)}</span><span>غير المنجزة</span></label>
      </div>
      <button class="btn btn-primary" id="fs_go">عرض</button>
    </div>
    <div class="card" id="fs_secAct">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <h2 style="margin:0;flex:1;">تقرير نوع النشاط <span class="helper" id="act_period" style="font-weight:500;"></span></h2>
        <button class="icon-btn rect" id="act_print" title="طباعة / PDF" aria-label="طباعة تقرير نوع النشاط">${icon('printer',16)}</button>
        <button class="icon-btn rect" id="act_excel" title="تنزيل Excel" aria-label="تنزيل تقرير نوع النشاط Excel">${icon('sheet',16)}</button>
      </div>
      <p class="helper" style="margin:6px 0 10px;">الأنشطة الثلاثة وبرامجها. الأنشطة النوعية تشمل سجلات روح والرحيق من صفحة الأنشطة القرآنية (الطلاب والمعلمون بالعدد الأكبر).</p>
      <div id="act_result"></div>
    </div>
    <div class="card" id="fs_secField">
      <h2>تقرير مجال المبادرة</h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-outline" id="fs_toBypath" style="min-height:34px;">${icon('activity',14)} قائمة الفعاليات حسب المسار / المجال</button>
        <button class="icon-btn rect" id="fs_print" data-tip="طباعة" title="طباعة" aria-label="طباعة">${icon('printer',17)}</button>
        <button class="icon-btn rect" id="fs_pdf" data-tip="تنزيل PDF" title="تنزيل PDF" aria-label="تنزيل PDF">${icon('download',17)}</button>
        <button class="icon-btn rect" id="fs_excel" data-tip="تنزيل Excel" title="تنزيل Excel" aria-label="تنزيل Excel">${icon('sheet',17)}</button>
      </div>
      <div id="fs_result" style="margin-top:14px;"></div>
    </div>
    <div class="card" id="st_card">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <h2 style="margin:0;flex:1;">الإحصائية الدورية للبرامج المقدَّمة <span class="helper" id="st_period" style="font-weight:500;"></span></h2>
        ${currentRole==='admin'?`<button class="btn btn-outline" id="st_cfg" style="min-height:32px;font-size:12px;">${icon('settings',13)} تخصيص التصنيف</button>`:''}
        <button class="icon-btn rect" id="st_print" title="طباعة / PDF" aria-label="طباعة الإحصائية">${icon('printer',16)}</button>
        <button class="icon-btn rect" id="st_excel" title="تنزيل Excel" aria-label="تنزيل الإحصائية Excel">${icon('sheet',16)}</button>
      </div>
      <p class="helper" style="margin:6px 0 10px;">تُحسب من الفترة والخيارات أعلاه. الأعداد قابلة للتعديل يدويًا قبل الطباعة (لا تُحفظ).</p>
      <div id="st_result"></div>
    </div>`;

    const COLS = ['مجال المبادرة','الأيام','الساعات','الفعاليات','المنفّذون','المستهدفون','الأماكن','أماكن التنفيذ الفعلية'];
    const FS_W = ['42mm','15mm','19mm','20mm','20mm','24mm','18mm','auto'];
    function gen(){
      const from=document.getElementById('fs_from').value, to=document.getElementById('fs_to').value;
      const wDone=document.getElementById('fs_done').checked;
      const wNot=document.getElementById('fs_notDone').checked;
      /* التقاطع مع الفترة حتى تُحتسب الفعاليات متعددة الأيام */
      const base = state.orders.filter(o=>{
        if(!isLiveOrder(o)) return false;
        const isDone = o.completionStatus==='تم';
        if(isDone && !wDone) return false;
        if(!isDone && !wNot) return false;
        const s=o.date||'', e=orderEnd(o);
        if(!s && !e) return false;
        if(from && e && e<from) return false;
        if(to && s && s>to) return false;
        return true;
      });
      const rows = (state.fields||[]).map(f=>{
        const list = base.filter(o=>o.fieldId===f.id);
        return {
          name: f.name,
          days: list.reduce((s,o)=>s+daysCount(o.date,o.dateTo),0),
          hours: Math.round(list.reduce((s,o)=>s+computeHours(o.timeFrom,o.timeTo,o.date,o.dateTo),0)*10)/10,
          events: list.length,
          trainers: trCount(list),
          people: list.reduce((s,o)=>s+(Number(o.participantsCount)||0),0),
          places: new Set(list.map(o=>o.schoolId).filter(Boolean)).size,
          venues: venuesSummary(list), venuesTxt: venuesSummaryText(list),
        };
      }).filter(r=>r.events>0).sort((a,b)=>b.events-a.events);
      const tot = {
        name:'الإجمالي',
        days: rows.reduce((s,r)=>s+r.days,0),
        hours: Math.round(rows.reduce((s,r)=>s+r.hours,0)*10)/10,
        events: rows.reduce((s,r)=>s+r.events,0),
        trainers: trCount(base),
        people: rows.reduce((s,r)=>s+r.people,0),
        places: new Set(base.map(o=>o.schoolId).filter(Boolean)).size,
        venues: venuesSummary(base), venuesTxt: venuesSummaryText(base),
      };
      return {rows, tot, from, to};
    }
    const asArr = r => [r.name, r.days, r.hours, r.events, r.trainers, r.people, r.places, r.venuesTxt];
    /* نسخة HTML: آخر عمود شارات صفراء */
    const asHtml = r => [escapeHtml(String(r.name)), r.days, r.hours, r.events, r.trainers, r.people, r.places, r.venues].map(String);
    function tableHtml(rows, tot){
      if(!rows.length) return `<div class="empty-state">لا توجد فعاليات ضمن هذه الفترة</div>`;
      const body = rows.map(r=>({ cells:asHtml(r),
        tdAttr:{0:' style="text-align:right;font-weight:700;"'} }));
      body.push({ cells:asHtml(tot), rowAttr:' style="background:#FAF9F7;font-weight:700;"',
        tdAttr:{0:' style="text-align:right;"'} });
      /* بلا عرض صريح تسحق قاعدة :first-child العامة عمود «مجال المبادرة»
         إلى 34px فتُكسر «الإجمالي» في منتصفها — colgroup يغلب تلك القاعدة */
      return repTableHtml(COLS, body, {colWidths:FS_W});
    }
    document.getElementById('fs_go').onclick=()=>{
      const {rows,tot}=gen();
      const b=document.getElementById('fs_result');
      b.innerHTML = tableHtml(rows,tot); enhanceReportTable(b);
      drawStats(); drawAct();
    };
    /* ── تقرير نوع النشاط ── */
    const ACT_COLS = ['نوع النشاط / النشاط / المجال / المسار','الفعاليات','الأيام','الساعات','المنفّذون','المستهدفون','الأماكن'];
    function actRows(){
      const {list, from, to} = statBase();
      const D = actReportData(list, from, to);
      const all = {events:0, days:0, hours:0, people:0}; D.forEach(g=>{ all.events+=g.tot.events; all.days+=g.tot.days; all.hours+=g.tot.hours; all.people+=g.tot.people; });
      all.hours = Math.round(all.hours*10)/10; all.trainers = trCount(list); const _sp = D.find(g=>g.id==='special'); if(_sp) _sp.progs.forEach(p=>{ if(p.quran) all.trainers += p.quran.teachers; }); all.places = new Set(list.map(o=>o.schoolId).filter(Boolean)).size;
      return {D, all, from, to};
    }
    const actCells = r => [r.events, r.days, r.hours, r.trainers, r.people, r.places];
    const ACT_LV = ['نوع النشاط','النشاط','المجال','اسم النشاط / البرنامج'];
    function drawAct(){
      const box=document.getElementById('act_result'); if(!box) return;
      const {D, all, from, to} = actRows();
      document.getElementById('act_period').textContent = `(${from?fmtDate(from):'—'} — ${to?fmtDate(to):'—'})`;
      const R = actFlatRows(D);
      box.innerHTML = `<p class="act-legend">${ACT_LV.map((l,i)=>`<span class="act-lv act-lv${i}">${l}</span>`).join(' ← ')}</p>
        <div class="tbl-scroll"><table class="act-tbl"><thead><tr>${ACT_COLS.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${
        R.map(x=>`<tr class="act-r${x.lv}${x.lv===0?' act-g act-g-'+x.id:''}"><td class="act-n" style="--lv:${x.lv}">${x.kind?`<small class="act-k">${x.kind}</small> `:''}${escapeHtml(x.name)}${x.quran?` <span class="act-q" title="من سجلات الأنشطة القرآنية">${x.quran.students} طالب · ${x.quran.teachers} معلم (الأكبر)</span>`:''}</td>${actCells(x.r).map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody>
        <tfoot><tr><td>الإجمالي</td>${actCells(all).map(v=>`<td>${v}</td>`).join('')}</tr></tfoot></table></div>`;
    }
    document.getElementById('act_print').onclick=()=>{
      const {D, all, from, to} = actRows();
      const st = ['font-weight:800;color:#7D2037;','font-weight:700;','font-size:.95em;','font-size:.9em;color:#555;'];
      const rows = actFlatRows(D).map(x=>[`<span style="padding-inline-start:${x.lv*12}px;${st[x.lv]}">${x.lv?'↳ ':''}${x.kind?x.kind+': ':''}${escapeHtml(x.name)}${x.quran?` <small>(${x.quran.students} طالب · ${x.quran.teachers} معلم — العدد الأكبر)</small>`:''}</span>`]
        .concat(actCells(x.r).map(v=>x.lv===0?`<b>${v}</b>`:v)));
      rows.push(['<b>الإجمالي</b>'].concat(actCells(all).map(v=>`<b>${v}</b>`)));
      doPrintDoc(buildReportDoc({ titleAr:'تقرير نوع النشاط', subtitle:`من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'} — نوع النشاط ← النشاط ← المجال ← المسار`,
        kpis:[{v:all.events,l:'📋 الفعاليات'},{v:all.days,l:'🗓️ الأيام'},{v:all.hours,l:'⏱️ الساعات'},{v:all.people,l:'👥 المستهدفون'}],
        headers:ACT_COLS, colWidths:['auto','20mm','18mm','20mm','22mm','24mm','20mm'], rows }), true, 'A4');
    };
    document.getElementById('act_excel').onclick=()=>{
      const {D, all, from, to} = actRows(); const rows = [];
      actFlatRows(D).forEach(x=>rows.push(['    '.repeat(x.lv)+(x.kind?x.kind+': ':'')+x.name].concat(actCells(x.r))));
      rows.push(['الإجمالي'].concat(actCells(all)));
      exportToExcel('تقرير_نوع_النشاط.xlsx', ACT_COLS, rows, `تقرير نوع النشاط (من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'})`);
    };
    /* ── الإحصائية الدورية: 15 بندًا ── */
    function statBase(){
      const from=document.getElementById('fs_from').value, to=document.getElementById('fs_to').value;
      const wDone=document.getElementById('fs_done').checked, wNot=document.getElementById('fs_notDone').checked;
      const list = state.orders.filter(o=>{
        if(!isLiveOrder(o)) return false;
        const isDone=o.completionStatus==='تم';
        if(isDone && !wDone) return false; if(!isDone && !wNot) return false;
        const st=o.date||'', e=orderEnd(o); if(!st && !e) return false;
        if(from && e && e<from) return false; if(to && st && st>to) return false;
        return true;
      });
      return {list, from, to};
    }
    function statRows(){
      const {list, from, to} = statBase();
      const items = statItemsCfg();
      const sch = list.map(o=>state.schools.find(x=>x.id===o.schoolId)).filter(Boolean);
      const schoolsN = new Set(sch.filter(isSchoolEntity).map(x=>x.id)).size;
      const sups = new Set(list.map(o=>o.supervisorId).filter(Boolean));
      const trs = {size: trCount(list)};   /* يشمل المقدّمين من خارج الكادر */
      const counts = {}, byItem = {}; const unk = [];
      items.forEach(it=>{ counts[it.id]=0; byItem[it.id]=[]; });
      list.forEach(o=>{ const it = statClassify(o, items); if(it){ counts[it.id]++; byItem[it.id].push(o); } else unk.push(o); });
      /* الأنشطة القرآنية: الطلاب والمعلمون بالعدد الأكبر لكل برنامج (لا مجموع الأشهر) */
      const Q = quranAgg(from, to);
      const stu = list.reduce((a,o)=>a+(Number(o.participantsCount)||0),0);
      const rows = [
        {name:'الطلاب', v:stu + Q.students, hint:`مستهدفو البرامج ${stu}${Q.students?` + طلاب الحلقات القرآنية ${Q.students}`:''}`},
      ];
      if(Q.students) rows.push({sub:true, name:`منهم طلاب الحلقات القرآنية (${Q.programs.join('، ')}) — العدد الأكبر لا المجموع`, v:Q.students});
      rows.push({name:'المدارس', v:schoolsN, hint:'المدارس المختلفة التي نُفِّذت فيها برامج'});
      rows.push({name:'المشرفين والمدربين', v:sups.size+trs.size+Q.teachers, hint:`${sups.size} مشرف · ${trs.size} مقدّم${Q.teachers?` · ${Q.teachers} معلم قرآن`:''}`});
      if(Q.teachers) rows.push({sub:true, name:'منهم معلمو الحلقات القرآنية — العدد الأكبر لا المجموع', v:Q.teachers});
      items.forEach(it=>{
        const isQ = it.id==='st13';
        rows.push({name:it.name, v:it.manual?'':counts[it.id] + (isQ?Q.programs.length:0), manual:!!it.manual, hint: it.manual?'إدخال يدوي':'عدد البرامج'});
        if(isQ && Q.records) rows.push({sub:true, name:`منها الحلقات القرآنية: ${Q.programs.length} برنامج · ${Q.execDays} يوم تنفيذ · حفظ ${Q.memPages} صفحة · مراجعة ${Q.revPages} صفحة`, v:''});
        if(it.id==='st10' && byItem[it.id].length){ const M = musallaAgg(byItem[it.id]);
          rows.push({sub:true, name:`تفاصيل المصلى المتنقل: ${M.series} سلسلة · ${M.days} يوم زيارة · ${M.places} جهة · ${M.people} مستفيد`, v:''}); }
      });
      return {rows, unk, total:list.length, from, to, Q};
    }
    function drawStats(){
      const box=document.getElementById('st_result'); if(!box) return;
      const {rows, unk, total, from, to} = statRows();
      document.getElementById('st_period').textContent = `(${from?fmtDate(from):'—'} — ${to?fmtDate(to):'—'})`;
      let n = 0;
      box.innerHTML = `<div class="tbl-scroll"><table class="st-tbl">
        <thead><tr><th style="width:44px;">م</th><th>البيان</th><th style="width:120px;">العدد</th></tr></thead>
        <tbody>${rows.map((r,i)=> r.sub
          ? `<tr class="st-sub"><td></td><td>${escapeHtml(r.name)}</td><td>${r.v===''?'':`<b>${r.v}</b>`}</td></tr>`
          : `<tr><td>${++n}</td><td title="${escapeHtml(r.hint||'')}">${escapeHtml(r.name)}</td>
          <td><input class="st-v" data-i="${i}" type="number" min="0" inputmode="numeric" value="${r.v}" aria-label="عدد ${escapeHtml(r.name)}" ${r.manual?'placeholder="أدخل"':''}></td></tr>`).join('')}</tbody>
        <tfoot><tr><td></td><td>إجمالي البرامج المقدَّمة خلال الفترة</td><td><b>${total}</b></td></tr></tfoot>
      </table></div>
      ${unk.length?`<details class="st-unk"><summary>${icon('alert',13)} ${unk.length} برنامج لم يُطابق أي بند — لم يُحتسب في البنود (4–15)</summary>
        <ul>${unk.slice(0,60).map(o=>`<li><b>${o.serial||''}</b> ${escapeHtml(o.title||'')} <span class="helper">${escapeHtml(state.programTypes.find(p=>p.id===o.programTypeId)?.name||'')}</span></li>`).join('')}</ul>
        ${currentRole==='admin'?'<p class="helper">أضف كلمات من عناوينها أو اربط مساراتها ببند عبر «تخصيص التصنيف».</p>':''}</details>`:''}`;
    }
    function statCurrent(){
      const r = statRows();
      document.querySelectorAll('#st_result .st-v').forEach(inp=>{ const x = r.rows[Number(inp.dataset.i)]; if(x) x.v = inp.value; });
      return r;
    }
    const statNumbered = rows => { let n=0; return rows.map(r=>({...r, no: r.sub ? '' : String(++n)})); };
    document.getElementById('st_print').onclick=()=>{
      const {rows,total,from,to}=statCurrent();
      const R = statNumbered(rows);
      const main = R.filter(r=>!r.sub);
      doPrintDoc(buildReportDoc({
        titleAr:'الإحصائية الدورية للبرامج المقدَّمة',
        subtitle:`من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'}`,
        kpis:[{v:total,l:'📋 البرامج المقدَّمة'},{v:main[0].v||0,l:'👥 الطلاب'},{v:main[1].v||0,l:'🏫 المدارس'}],
        headers:['م','البيان','العدد'], colWidths:['14mm','auto','34mm'],
        rows: R.map(r=> r.sub ? ['', `<span style="font-size:.9em;color:#6B5B60;padding-inline-start:12px;">↳ ${escapeHtml(r.name)}</span>`, r.v===''?'':escapeHtml(String(r.v))]
                               : [r.no, escapeHtml(r.name), escapeHtml(String(r.v===''?'—':r.v))])
              .concat([['', '<b>إجمالي البرامج المقدَّمة خلال الفترة</b>', `<b>${total}</b>`]])
      }), true, 'A4');
    };
    document.getElementById('st_excel').onclick=()=>{
      const {rows,total,from,to}=statCurrent();
      exportToExcel('الإحصائية_الدورية.xlsx', ['م','البيان','العدد'],
        statNumbered(rows).map(r=>[r.no, r.sub?'  ↳ '+r.name:r.name, r.v===''?'':Number(r.v)]).concat([['','إجمالي البرامج المقدَّمة خلال الفترة',total]]),
        `الإحصائية الدورية للبرامج المقدَّمة (من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'})`);
    };
    const stCfg=document.getElementById('st_cfg'); if(stCfg) stCfg.onclick=()=>openStatCfg(drawStats);
    function printIt(){
      const {rows,tot,from,to}=gen();
      if(!rows.length){ toast('لا توجد بيانات ضمن هذه الفترة'); return; }
      doPrintDoc(buildReportDoc({
        titleAr:'تقرير مجال المبادرة',
        subtitle:`من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'}`,
        kpis:[
          {v:tot.events,l:'📋 الفعاليات'}, {v:tot.days,l:'🗓️ الأيام'},
          {v:tot.hours,l:'⏱️ الساعات'}, {v:tot.people,l:'👥 المستهدفون'},
        ],
        headers: COLS, colWidths: FS_W,
        rows: rows.map(r=>asHtml(r))
              .concat([asHtml(tot).map((v,i)=>i===7?v:`<b>${v}</b>`)])
      }), true, 'A4');
    }
    document.getElementById('fs_print').onclick=printIt;
    document.getElementById('fs_pdf').onclick=printIt;
    document.getElementById('fs_excel').onclick=()=>{
      const {rows,tot,from,to}=gen();
      if(!rows.length){ toast('لا توجد بيانات ضمن هذه الفترة'); return; }
      exportToExcel('تقرير_مجال_المبادرة.xlsx', COLS, rows.map(asArr).concat([asArr(tot)]),
        `تقرير مجال المبادرة (من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'})`);
    };
    ['fs_from','fs_to'].forEach(id=>document.getElementById(id).addEventListener('change',()=>document.getElementById('fs_go').click()));
    ['fs_done','fs_notDone'].forEach(id=>document.getElementById(id).addEventListener('change',()=>document.getElementById('fs_go').click()));
    document.getElementById('fs_go').click();
  }

  function drawByPath(){
    const box=document.getElementById('reportContent');
    box.innerHTML = `${fsSwitchHtml('bypath')}<div class="card"><h2>تقرير حسب مسار / مجال المبادرة</h2>
      <div class="grid">
        <div class="field"><label>من تاريخ</label><input id="bp_from" type="date" lang="en-GB" value="${acadYearRange(acadYearOf(todayStr())).start}"></div>
        <div class="field"><label>إلى تاريخ</label><input id="bp_to" type="date" lang="en-GB" value="${acadYearRange(acadYearOf(todayStr())).end}"></div>
      </div>
      <div class="bp-search">
        <span class="bp-sic">${icon('search',16)}</span>
        <input id="bp_q" list="bp_qList" autocomplete="off" placeholder="ابحث باسم المسار أو المجال أو عنوان المبادرة… (مثال: مواهب ومسابقات، التنمر)">
        <button type="button" class="bp-clear" id="bp_qClear" title="مسح البحث" aria-label="مسح البحث">${icon('x',14)}</button>
        <datalist id="bp_qList">
          ${state.programTypes.map(p=>`<option value="${escapeHtml(p.name)}">مسار</option>`).join('')}
          ${state.fields.map(f=>`<option value="${escapeHtml(f.name)}">مجال</option>`).join('')}
          ${Array.from(new Set(state.orders.map(o=>(o.title||'').trim()).filter(Boolean))).sort((a,b)=>a.localeCompare(b,'ar')).slice(0,400).map(t=>`<option value="${escapeHtml(t)}">عنوان</option>`).join('')}
        </datalist>
      </div>
      <div style="display:flex;gap:14px;flex-wrap:wrap;margin-bottom:10px;align-items:center;">
        <label class="checkbox-chip"><input type="checkbox" id="bp_doneOnly" checked> المنجزة فقط</label>
        <span class="helper" id="bp_qHint"></span>
      </div>
      <div style="display:flex;gap:14px;flex-wrap:wrap;margin-bottom:10px;">
        <label class="checkbox-chip"><input type="checkbox" id="bp_byPath" checked> اسم النشاط / البرنامج</label>
        <label class="checkbox-chip"><input type="checkbox" id="bp_byField"> مجال المبادرة</label>
      </div>
      <div id="bp_modeWrap" style="display:none;margin-bottom:10px;">
        <div class="helper" style="margin-bottom:6px;">اخترت المسار والمجال معًا — كيف تريد عرض التقرير؟</div>
        <label class="checkbox-chip"><input type="radio" name="bp_mode" value="separate" checked> كل تصنيف في تقرير منفصل</label>
        <label class="checkbox-chip"><input type="radio" name="bp_mode" value="combined"> الكل في تقرير واحد (المسار والمجال كأعمدة)</label>
      </div>
      <button class="btn btn-primary" id="bp_go">عرض</button>
      <button class="icon-btn rect" id="bp_print" title="طباعة">🖨️ طباعة</button>
      <button class="icon-btn rect" id="bp_pdf" title="تنزيل PDF">📄 تنزيل PDF</button>
      <button class="btn btn-outline" id="bp_excel">📊 استخراج إكسل</button>
      <div id="bp_result" style="margin-top:16px;"></div>
    </div>`;
    function syncModeVisibility(){
      const both = document.getElementById('bp_byPath').checked && document.getElementById('bp_byField').checked;
      document.getElementById('bp_modeWrap').style.display = both ? 'block' : 'none';
    }
    document.getElementById('bp_byPath').addEventListener('change', syncModeVisibility);
    document.getElementById('bp_byField').addEventListener('change', syncModeVisibility);

    const baseCols = ['#','الفعالية','التاريخ','الوقت','المكان / هاتف المشرف','مقدم الفعالية'];
    function rowOf(o, extraCols){
      const school = state.schools.find(s=>s.id===o.schoolId);
      const supervisor = school ? school.supervisors.find(s=>s.id===o.supervisorId) : null;
      const done = o.completionStatus==='تم';
      const mark = done
        ? `<b class="bp-done" title="منجزة" style="color:#15803d;font-size:17px;font-weight:900;line-height:1;flex:none">✓</b>`
        : `<b class="bp-notdone" title="لم تنجز" style="color:#94a3b8;font-weight:700;letter-spacing:1px;line-height:1;flex:none">---</b>`;
      const trCell = `<span style="display:inline-flex;align-items:center;gap:8px;justify-content:center">${repTrainers(o)}${mark}</span>`;
      const base = [o.serial, o.title, repPeriodCell(o), fullTimeRange(o.timeFrom,o.timeTo), repPlacePhone(o), trCell];
      const extra = (extraCols||[]).map(c=>{
        if(c==='اسم النشاط / البرنامج'){ const pt=state.programTypes.find(p=>p.id===o.programTypeId); return pt?pt.name:''; }
        if(c==='مجال المبادرة'){ const f=state.fields.find(x=>x.id===o.fieldId); return f?f.name:''; }
        return '';
      });
      return [...base, ...extra];
    }
    function gen(){
      const from=document.getElementById('bp_from').value, to=document.getElementById('bp_to').value;
      const byPath = document.getElementById('bp_byPath').checked;
      const byField = document.getElementById('bp_byField').checked;
      const mode = document.querySelector('input[name="bp_mode"]:checked')?.value || 'separate';
      const doneOnly = document.getElementById('bp_doneOnly').checked;
      const q = _pnz((document.getElementById('bp_q').value||'').trim()).replace(/\s+/g,' ');
      const nm = (arr,id)=>{ const x=(arr||[]).find(y=>y.id===id); return x?x.name:''; };
      const baseList = state.orders.filter(o=>(doneOnly ? o.completionStatus==='تم' : isLiveOrder(o)) && (!from||o.date>=from) && (!to||o.date<=to)
        && (!q || [o.title, nm(state.programTypes,o.programTypeId), nm(state.fields,o.fieldId)].some(t=>_pnz(t||'').replace(/\s+/g,' ').includes(q))));

      if(byPath && byField && mode==='combined'){
        return { mode:'combined', columns:[...baseCols,'اسم النشاط / البرنامج','مجال المبادرة'], list: baseList.sort((a,b)=>(a.date||'').localeCompare(b.date||'')) };
      }
      // منفصل: نجمّع حسب المسار و/أو المجال كأقسام مستقلة
      let groups = [];
      if(byPath){
        groups = groups.concat(state.programTypes.map(pt=>({
          label:'مسار: '+pt.name,
          list: baseList.filter(o=>o.programTypeId===pt.id).sort((a,b)=>(a.date||'').localeCompare(b.date||''))
        })));
      }
      if(byField){
        groups = groups.concat(state.fields.map(f=>({
          label:'مجال: '+f.name,
          list: baseList.filter(o=>o.fieldId===f.id).sort((a,b)=>(a.date||'').localeCompare(b.date||''))
        })));
      }
      groups = groups.filter(g=>g.list.length>0).sort((a,b)=>b.list.length-a.list.length);
      return { mode:'separate', columns:baseCols, groups };
    }
    { const qi = document.getElementById('bp_q');
      const run = ()=>document.getElementById('bp_go').click();
      qi.addEventListener('keydown', e=>{ if(e.key==='Enter'){ e.preventDefault(); run(); } });
      qi.addEventListener('change', run);
      qi.addEventListener('input', ()=>{ clearTimeout(qi.__t); qi.__t = setTimeout(run, 450); });
      document.getElementById('bp_qClear').onclick = ()=>{ qi.value=''; run(); qi.focus(); };
      ['bp_from','bp_to','bp_doneOnly','bp_byPath','bp_byField'].forEach(id=>document.getElementById(id).addEventListener('change', run));
      document.querySelectorAll('input[name="bp_mode"]').forEach(r=>r.addEventListener('change', run)); }
    document.getElementById('bp_go').onclick=()=>{
      const data = gen();
      const box = document.getElementById('bp_result');
      { const qv = (document.getElementById('bp_q').value||'').trim();
        const n = data.mode==='combined' ? data.list.length : new Set(data.groups.flatMap(g=>g.list.map(o=>o.id))).size;
        document.getElementById('bp_qHint').innerHTML = qv ? `نتائج البحث عن «${escapeHtml(qv)}»: <b>${n}</b> ${eventWord(n)}` : `${n} ${eventWord(n)} في الفترة`; }
      box.innerHTML = frameReportHtml(bpFrameOpts(data));
    };
    document.getElementById('bp_excel').onclick=()=>{
      const data = gen();
      const from=document.getElementById('bp_from').value, to=document.getElementById('bp_to').value;
      if(data.mode==='combined'){
        if(!data.list.length){ toast('لا توجد بيانات لتصديرها'); return; }
        exportToExcel('تقرير_حسب_المسار_والمجال.xlsx', data.columns, data.list.map(o=>rowOf(o,['اسم النشاط / البرنامج','مجال المبادرة'])), `تقرير حسب المسار والمجال (من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'})`);
      } else {
        if(!data.groups.length){ toast('لا توجد بيانات لتصديرها'); return; }
        const qv = (document.getElementById('bp_q').value||'').trim();
        const sheets = data.groups.map(g=>({name:g.label.replace(/[\\\/\?\*\[\]:]/g,' ').slice(0,30), headers:data.columns, rows:g.list.map(o=>rowOf(o))}));
        exportToExcelMultiSheet('تقرير_حسب_مسار_المبادرة.xlsx', sheets, `تقرير حسب مسار/مجال المبادرة (من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'})${qv?` — البحث: ${qv}`:''}`);
      }
    };
    /* الشكل الموحّد (18-frame-report.js): إطار لكل مسار/مجال */
    function bpFrameOpts(data){
      const from=document.getElementById('bp_from').value, to=document.getElementById('bp_to').value;
      const doneOnly = document.getElementById('bp_doneOnly').checked;
      const sections = data.mode==='combined' ? (data.list.length?[{name:'', list:data.list}]:[])
        : data.groups.map(g=>{ const m = g.label.match(/^(مسار|مجال):\s*(.*)$/); return {name: m?m[2]:g.label, kind: m?m[1]:'', list:g.list}; });
      const kinds = new Set(sections.map(x=>x.kind));
      return { title:'تقرير حسب مسار / مجال المبادرة', from, to, sections,
        sumLabel: kinds.size===1 ? [...kinds][0] : '', countWord: doneOnly ? 'عدد الفعاليات المنجزة' : 'عدد الفعاليات' };
    }
    function printIt(){
      const data = gen();
      const from=document.getElementById('bp_from').value, to=document.getElementById('bp_to').value;
      if(!(data.mode==='combined' ? data.list.length : data.groups.length)){ toast('لا توجد فعاليات مطابقة'); return; }
      printFrameReport(bpFrameOpts(data), 'تقرير حسب اسم النشاط / البرنامج '+(from?fmtDate(from):'')+(to?' - '+fmtDate(to):''));
    }
    document.getElementById('bp_print').onclick=printIt;
    document.getElementById('bp_pdf').onclick=printIt;
  }

  function drawGeneral(){
    const box=document.getElementById('reportContent');
    box.innerHTML = `<div class="card"><h2>تقرير عام</h2>
      <div class="grid">
        <div class="field"><label>البيانات</label><select id="gn_type">
          <option value="orders">كل طلبات الفعاليات والمبادرات</option>
          <option value="schools">المدارس</option>
          <option value="trainers">مقدمو الفعاليات</option>
          <option value="tasks">المهام</option>
        </select></div>
        <div class="field"><label>من تاريخ</label><input id="gn_from" type="date" lang="en-GB"></div>
        <div class="field"><label>إلى تاريخ</label><input id="gn_to" type="date" lang="en-GB"></div>
      </div>
      <button class="btn btn-primary" id="gn_go">عرض</button>
      <button class="icon-btn rect" id="gn_print" title="طباعة">🖨️ طباعة</button>
      <button class="icon-btn rect" id="gn_pdf" title="تنزيل PDF">📄 تنزيل PDF</button>
      <button class="btn btn-outline" id="gn_excel">📊 استخراج إكسل</button>
      <div id="gn_result" style="margin-top:16px;"></div>
    </div>`;
    function gen(){
      const type=document.getElementById('gn_type').value, from=document.getElementById('gn_from').value, to=document.getElementById('gn_to').value;
      if(type==='orders'){
        const list = state.orders.filter(o=>isLiveOrder(o)&&(!from||o.date>=from)&&(!to||o.date<=to));
        return {headers:['م','العنوان','التاريخ (من — إلى)','المدرسة','مقدم المبادرة','الإنجاز'],
          rows:list.map(o=>{const s=state.schools.find(x=>x.id===o.schoolId); return [o.serial, o.title, dateRangeStr(o), s?s.name:'', trainerNames(o), o.completionStatus||'لم تنجز'];})};
      }
      if(type==='schools'){
        return {headers:['اسم المدرسة','المرحلة','عدد المشرفين'], rows:state.schools.map(s=>[s.name, s.level, s.supervisors.length])};
      }
      if(type==='trainers'){
        return {headers:['الاسم','الجوال','عدد الفعاليات'], rows:state.trainers.map(t=>[t.name, t.phone||'', state.orders.filter(o=>isLiveOrder(o)&&(o.trainerIds||[]).includes(t.id)).length])};
      }
      const list = state.tasks.filter(t=>(!from||(t.due&&t.due>=from))&&(!to||(t.due&&t.due<=to)));
      return {headers:['المهمة','البدء','الاستحقاق','الأولوية','الحالة'], rows:list.map(t=>[t.title, t.start||'', t.due||'', t.priority||'', t.status||''])};
    }
    function tableOf(headers, rows){
      return repTableHtml(headers, rows.map(r=>r.map(c=>escapeHtml(String(c)))));
    }
    document.getElementById('gn_go').onclick=()=>{ const {headers,rows}=gen(); const box=document.getElementById('gn_result'); box.innerHTML = tableOf(headers,rows); enhanceReportTable(box); };
    document.getElementById('gn_print').onclick=()=>{
      const {headers,rows}=gen(); const from=document.getElementById('gn_from').value, to=document.getElementById('gn_to').value;
      doPrintDoc(buildReportDoc({titleAr:'تقرير عام', subtitle:`من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'}`, headers, rows:rows.map(r=>r.map(escapeHtml))}), true, 'A4');
    };
    document.getElementById('gn_pdf').onclick=()=>document.getElementById('gn_print').onclick();
    document.getElementById('gn_excel').onclick=()=>{ const {headers,rows}=gen(); exportToExcel('تقرير_عام.xlsx', headers, rows, 'تقرير عام'); };
  }

  function drawEval(){
    const box=document.getElementById('reportContent');
    box.innerHTML = `<div class="card"><h2>النتائج والإنجازات</h2>
      <div class="grid"><div class="field"><label>من تاريخ</label><input id="ev_from" type="date" lang="en-GB"></div><div class="field"><label>إلى تاريخ</label><input id="ev_to" type="date" lang="en-GB"></div></div>
      <button class="btn btn-primary" id="ev_go">عرض</button>
      <button class="icon-btn rect" id="ev_print" title="طباعة">🖨️ طباعة</button>
      <button class="icon-btn rect" id="ev_pdf" title="تنزيل PDF">📄 تنزيل PDF</button>
      <button class="btn btn-outline" id="ev_excel">📊 تنزيل Excel</button>
      <div id="ev_result" style="margin-top:16px;"></div>
    </div>`;
    function gen(){
      const from=document.getElementById('ev_from').value, to=document.getElementById('ev_to').value;
      const today=todayStr();
      const executed = state.orders.filter(o=>isLiveOrder(o) && o.date && o.date<today && (!from||o.date>=from) && (!to||o.date<=to));
      const evaluated = executed.filter(o=>o.completionStatus);
      const notEvaluated = executed.filter(o=>!o.completionStatus);
      return {evaluated, notEvaluated, from, to};
    }
    const headers = ['أمر التكليف','عنوان الفعالية','التاريخ (من — إلى)','الوقت','المكان','مقدم المبادرة','رقم الهاتف','الإنجاز'];
    function rowOf(o){
      const school = state.schools.find(s=>s.id===o.schoolId);
      return [o.serial, escapeHtml(o.title), dateRangeStr(o), escapeHtml(fullTimeRange(o.timeFrom,o.timeTo)), (school?escapeHtml(school.name):'') + venueBadge(o), escapeHtml(trainerNames(o))||'—', escapeHtml(trainerPhones(o)), o.completionStatus||'لم تنجز'];
    }
    function tableOf(list){
      return repTableHtml(headers, list.map(o=>rowOf(o)));
    }
    document.getElementById('ev_go').onclick=()=>{
      const {evaluated, notEvaluated} = gen();
      const box = document.getElementById('ev_result');
      box.innerHTML = `
        <h3 style="font-family:var(--font-head);color:var(--maroon-800);margin-bottom:8px;">✅ فعاليات مقيَّمة (${evaluated.length})</h3>
        ${tableOf(evaluated)}
        <div class="divider"></div>
        <h3 style="font-family:var(--font-head);color:var(--maroon-800);margin-bottom:8px;">⏳ فعاليات غير مقيَّمة (${notEvaluated.length})</h3>
        ${tableOf(notEvaluated)}`;
      enhanceReportTable(box);
    };
    document.getElementById('ev_excel').onclick=()=>{
      const {evaluated, notEvaluated, from, to} = gen();
      exportToExcelMultiSheet('النتائج_والإنجازات.xlsx', [
        {name:'مقيَّمة', headers, rows:evaluated.map(rowOf)},
        {name:'غير مقيَّمة', headers, rows:notEvaluated.map(rowOf)},
      ], `النتائج والإنجازات (من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'})`);
    };
    document.getElementById('ev_print').onclick=()=>{
      const {evaluated, notEvaluated, from, to} = gen();
      doPrintDoc(buildReportDoc({
        titleAr:'النتائج والإنجازات', subtitle:`من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'}`,
        kpis:[{v:evaluated.length,l:'فعاليات مقيَّمة'},{v:notEvaluated.length,l:'بانتظار التقييم'}],
        headers,
        rows:evaluated.map(rowOf),
        extraHtml:`<div class="sec-t">فعاليات غير مقيَّمة</div>`
          + repTableHtml(headers, notEvaluated.map(o=>rowOf(o)))
      }), true, 'A4');
    };
    document.getElementById('ev_pdf').onclick=()=>document.getElementById('ev_print').onclick();
  }

  function drawTrainer(){
    const box=document.getElementById('reportContent');
    const tCounts = {};
    (state.orders||[]).filter(isLiveOrder).forEach(o=>(o.trainerIds||[]).forEach(id=>{ tCounts[id]=(tCounts[id]||0)+1; }));
    box.innerHTML = `<div class="split-rep">
      <aside class="sp-side">
        <div class="sp-head">مقدمو الفعاليات</div>
        <input id="rp_tSearch" placeholder="🔎 بحث..." style="width:100%;margin-bottom:8px;">
        <label class="sp-all"><input type="checkbox" id="rp_trainerAll"> تحديد الكل</label>
        <div id="rp_trainerChecks" class="sp-list">
          ${state.trainers.map(t=>`<label class="sp-row" data-name="${escapeHtml(t.name)}">
            <input type="checkbox" class="rp_trainerChk" value="${t.id}">
            <span class="sp-nm">${escapeHtml(t.name)}</span>
            <span class="sp-ct">${tCounts[t.id]||0}</span>
          </label>`).join('') || '<span class="helper">لا يوجد مقدمو فعاليات</span>'}
        </div>
      </aside>
      <section class="sp-main">
        <div class="card" style="margin-bottom:12px;">
          <h2>تقرير مقدم الفعالية</h2>
          <div class="rp-dates" style="margin-bottom:12px;">
            <div class="rp-date"><label>من تاريخ</label><input id="rp_from" type="date" lang="en-GB"></div>
            <div class="rp-date"><label>إلى تاريخ</label><input id="rp_to" type="date" lang="en-GB"></div>
          </div>
          <div style="font-size:13px;font-weight:700;color:var(--maroon-800);margin-bottom:6px;">نوع البيانات المطلوبة</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
            <label class="sp-mode"><input type="checkbox" class="rp_modeChk" value="events" checked> الفعاليات</label>
            <label class="sp-mode"><input type="checkbox" class="rp_modeChk" value="hours"> الفعاليات والساعات</label>
            <label class="sp-mode"><input type="checkbox" class="rp_modeChk" value="eval"> التقييمات</label>
            <label class="sp-mode" style="border:none;background:transparent;"><input type="checkbox" id="rp_modeAll"> الكل</label>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary" id="rp_go">عرض</button>
            <button class="icon-btn rect" id="rp_print" data-tip="طباعة" title="طباعة" aria-label="طباعة">${icon('printer',17)}</button>
            <button class="icon-btn rect" id="rp_pdf" data-tip="تنزيل PDF" title="تنزيل PDF" aria-label="تنزيل PDF">${icon('download',17)}</button>
            <button class="icon-btn rect" id="rp_excel" data-tip="تنزيل Excel" title="تنزيل Excel" aria-label="تنزيل Excel">${icon('sheet',17)}</button>
          </div>
        </div>
        <div id="rp_result"></div>
      </section>
    </div>`;
    document.getElementById('rp_tSearch').addEventListener('input', e=>{
      const q=e.target.value.trim();
      box.querySelectorAll('.sp-row').forEach(r=>{ r.style.display = !q || r.dataset.name.includes(q) ? '' : 'none'; });
    });
    /* النقر على أي مقدّم يعرض تقريره فورًا */
    box.querySelectorAll('.rp_trainerChk').forEach(cb=>{
      cb.addEventListener('change', ()=>{
        cb.closest('.sp-row').classList.toggle('on', cb.checked);
        document.getElementById('rp_go').click();
      });
    });
    document.getElementById('rp_trainerAll').addEventListener('change', (e)=>{
      document.querySelectorAll('.rp_trainerChk').forEach(cb=>{
        if(cb.closest('.sp-row').style.display==='none') return;   // يحترم نتيجة البحث
        cb.checked=e.target.checked;
        cb.closest('.sp-row').classList.toggle('on', cb.checked);
      });
      document.getElementById('rp_go').click();
    });
    document.getElementById('rp_modeAll').addEventListener('change', (e)=>{
      document.querySelectorAll('.rp_modeChk').forEach(cb=>cb.checked=e.target.checked);
      document.getElementById('rp_go').click();
    });
    ['rp_from','rp_to'].forEach(id=>document.getElementById(id).addEventListener('change', ()=>document.getElementById('rp_go').click()));
    document.querySelectorAll('.rp_modeChk').forEach(cb=>cb.addEventListener('change', ()=>document.getElementById('rp_go').click()));
    function selectedTrainerIds(){ return Array.from(document.querySelectorAll('.rp_trainerChk:checked')).map(cb=>cb.value); }
    function selectedModes(){ return Array.from(document.querySelectorAll('.rp_modeChk:checked')).map(cb=>cb.value); }
    function columnsFor(modes){
      // الأعمدة الأساسية موجودة دائمًا، ثم تُضاف أعمدة إضافية حسب الأنماط المختارة
      const base = ['#','الفعالية','التاريخ','الوقت','المكان / هاتف المشرف','مقدم الفعالية'];
      const extra = [];
      if(modes.includes('hours')) extra.push('المدة','عدد الساعات');
      if(modes.includes('eval')) extra.push('تقييم المشرف','تقييم المدرسة','تقييم الطلاب');
      return [...base, ...extra];
    }
    function rowOf(o, columns){
      const school = state.schools.find(s=>s.id===o.schoolId);
      const supervisor = school ? school.supervisors.find(s=>s.id===o.supervisorId) : null;
      const map = {
        '#': o.serial,
        'الفعالية': o.title,
        'التاريخ': repPeriodCell(o),
        'الوقت': fullTimeRange(o.timeFrom,o.timeTo),
        'المكان / هاتف المشرف': repPlacePhone(o),
        'مقدم الفعالية': repTrainers(o),
        'المدة': daysCount(o.date,o.dateTo),
        'عدد الأيام': daysCount(o.date,o.dateTo),
        'عدد الساعات': computeHours(o.timeFrom,o.timeTo,o.date,o.dateTo),
        'الإنجاز': o.completionStatus||'لم تنجز',
        'تقييم المشرف': o.supervisorRating||'',
        'تقييم المدرسة': o.schoolRating||'',
        'تقييم الطلاب': o.studentsRating||'',
      };
      return columns.map(c=>map[c]);
    }
    function gen(){
      const from=document.getElementById('rp_from').value, to=document.getElementById('rp_to').value;
      const tIds = selectedTrainerIds();
      const modes = selectedModes().length?selectedModes():['events'];
      const columns = columnsFor(modes);
      const groups = (tIds.length?tIds:state.trainers.map(t=>t.id)).map(tId=>{
        const trainer = state.trainers.find(t=>t.id===tId);
        const list = state.orders.filter(o=>isLiveOrder(o) && (o.trainerIds||[]).includes(tId) && (!from||o.date>=from) && (!to||o.date<=to)).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
        return {trainer, list};
      }).filter(g=>g.list.length>0 && g.trainer);
      return {groups, columns, from, to};
    }
    document.getElementById('rp_go').onclick=()=>{
      const {groups, columns} = gen();
      const box = document.getElementById('rp_result');
      box.innerHTML = groups.length ? groups.map(({trainer,list})=>`
        <h3 style="font-family:var(--font-head);color:var(--maroon-800);margin:14px 0 8px;">${escapeHtml(trainer.name)} <span class="badge">${list.length} ${eventWord(list.length)}</span></h3>
        ${repTableHtml(columns.map(cellHtml), list.map(o=>rowOf(o,columns).map(cellHtml)))}
        `).join('') : `<div class="empty-state">لا توجد فعاليات ضمن هذا الاختيار</div>`;
      enhanceReportTable(box);
    };
    document.getElementById('rp_excel').onclick=()=>{
      const {groups, columns, from, to} = gen();
      if(!groups.length){ toast('لا توجد بيانات لتصديرها'); return; }
      const sheets = groups.map(({trainer,list})=>({name:trainer.name.slice(0,30), headers:columns, rows:list.map(o=>rowOf(o,columns))}));
      exportToExcelMultiSheet('تقرير_مقدم_فعالية.xlsx', sheets, `تقرير مقدم فعالية (من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'})`);
    };
    function printIt(){
      const {groups, columns, from, to} = gen();
      const extraHtml = groups.map(({trainer,list})=>`
        <div class="sec-t">${escapeHtml(trainer.name)} (${list.length} ${eventWord(list.length)})</div>
        ${repTableHtml(columns.map(cellHtml), list.map(o=>rowOf(o,columns).map(cellHtml)))}
        `).join('');
      doPrintDoc(buildReportDoc({
        titleAr:'تقرير مقدم فعالية', subtitle:`من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'}`,
        kpis:(function(){
          const all = groups.flatMap(g=>g.list);
          return [
            {v:all.length, l:'📋 إجمالي الفعاليات'},
            (function(){ const d=all.reduce((s,o)=>s+daysCount(o.date,o.dateTo),0); return {v:d, l:'🗓️ المدة ('+dayWord(d)+')'}; })(),
            {v:Math.round(all.reduce((s,o)=>s+computeHours(o.timeFrom,o.timeTo,o.date,o.dateTo),0)*10)/10, l:'⏱️ عدد الساعات'},
            {v:all.reduce((s,o)=>s+(Number(o.participantsCount)||0),0), l:'👥 المستهدفون'},
          ];
        })(),
        extraHtml
      }), true, 'A4');
    }
    document.getElementById('rp_print').onclick=printIt;
    document.getElementById('rp_pdf').onclick=printIt;
  }
  function drawSchool(){
    const box=document.getElementById('reportContent');
    const sCounts = {};
    (state.orders||[]).filter(isLiveOrder).forEach(o=>{ if(o.schoolId) sCounts[o.schoolId]=(sCounts[o.schoolId]||0)+1; });
    const ETYPES = ['مدرسة','نادي','مركز','جامعة','استراحة','مكان عام'];
    const prevT = window.__rpEtype || '', prevS = window.__rpStage || '';
    box.innerHTML = `<div class="split-rep">
      <aside class="sp-side">
        <div class="sp-head">الجهات <small id="rp_sideN" style="font-weight:400;opacity:.75"></small></div>
        <input id="rp_schoolSearch" placeholder="بحث باسم الجهة..." style="width:100%;margin-bottom:8px;">
        <label class="sp-all"><input type="checkbox" id="rp_schoolAll"> تحديد الكل</label>
        <div id="rp_schoolChecks" class="sp-list">
          ${state.schools.map(s=>{ const et = rpEntType(s), st = et==='مدرسة' ? schoolTypeOf(s) : ''; return `<label class="sp-row rp_schoolRow" data-name="${escapeHtml(s.name)}" data-et="${escapeHtml(et)}" data-st="${escapeHtml(st)}">
            <input type="checkbox" class="rp_schoolChk" value="${s.id}">
            <span class="sp-nm">${escapeHtml(s.name)}<small style="display:block;font-size:11px;opacity:.7">${escapeHtml(rpClassLabel(s))}</small></span>
            <span class="sp-ct">${sCounts[s.id]||0}</span>
          </label>`; }).join('') || '<span class="helper">لا توجد جهات</span>'}
        </div>
      </aside>
      <section class="sp-main">
        <div class="card" style="margin-bottom:12px;">
          <h2>تقرير فعاليات حسب النوع</h2>
          <div class="grid" style="margin-bottom:10px;">
            <div class="field"><label>نوع الجهة</label><select id="rp_etype">
              <option value="">الجميع</option>${ETYPES.map(t=>`<option value="${t}" ${prevT===t?'selected':''}>${t}</option>`).join('')}
              <option value="__venue" ${prevT==='__venue'?'selected':''}>مكان التنفيذ الفعلي</option></select></div>
            <div class="field" id="rp_stageWrap"><label>المرحلة الدراسية</label><select id="rp_stage">
              <option value="">الجميع</option>${SCHOOL_TYPES.map(t=>`<option value="${t}" ${prevS===t?'selected':''}>${t}</option>`).join('')}</select></div>
          </div>
          <div class="rp-dates" style="margin-bottom:12px;">
            <div class="rp-date"><label>من تاريخ</label><input id="rp_from2" type="date" lang="en-GB"></div>
            <div class="rp-date"><label>إلى تاريخ</label><input id="rp_to2" type="date" lang="en-GB"></div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary" id="rp_go2">عرض</button>
            <button class="icon-btn rect" id="rp_print2" data-tip="طباعة" title="طباعة" aria-label="طباعة">${icon('printer',17)}</button>
            <button class="icon-btn rect" id="rp_pdf2" data-tip="تنزيل PDF" title="تنزيل PDF" aria-label="تنزيل PDF">${icon('download',17)}</button>
            <button class="icon-btn rect" id="rp_excel2" data-tip="تنزيل Excel" title="تنزيل Excel" aria-label="تنزيل Excel">${icon('sheet',17)}</button>
          </div>
        </div>
        <div id="rp_result2"></div>
      </section>
    </div>`;
    /* تصفية قائمة الجهات حسب النوع والمرحلة */
    function filterSide(){
      const et = document.getElementById('rp_etype').value, st = document.getElementById('rp_stage').value;
      window.__rpEtype = et; window.__rpStage = st;
      document.getElementById('rp_stageWrap').style.display = et==='مدرسة' ? '' : 'none';
      const q = (document.getElementById('rp_schoolSearch').value||'').trim();
      let n = 0;
      document.querySelectorAll('.rp_schoolRow').forEach(row=>{
        const ok = (!et || row.dataset.et===et) && (et!=='مدرسة' || !st || row.dataset.st===st) && (!q || row.dataset.name.includes(q));
        row.style.display = ok ? '' : 'none';
        if(!ok){ const c=row.querySelector('input'); if(c.checked){ c.checked=false; row.classList.remove('on'); } } else n++;
      });
      document.getElementById('rp_sideN').textContent = `(${n})`;
    }
    ['rp_etype','rp_stage'].forEach(id=>document.getElementById(id).addEventListener('change', ()=>{
      if(document.getElementById('rp_etype').value==='__venue'){
        const f=document.getElementById('rp_from2').value, t=document.getElementById('rp_to2').value;
        mode='venue'; drawVenues(); setActive();
        if(f) document.getElementById('vn_from').value=f; if(t) document.getElementById('vn_to').value=t; document.getElementById('vn_go').click(); return;
      }
      filterSide(); document.getElementById('rp_go2').click(); }));
    box.querySelectorAll('.rp_schoolChk').forEach(cb=>{
      cb.addEventListener('change', ()=>{
        cb.closest('.sp-row').classList.toggle('on', cb.checked);
        document.getElementById('rp_go2').click();
      });
    });
    ['rp_from2','rp_to2'].forEach(id=>document.getElementById(id).addEventListener('change', ()=>document.getElementById('rp_go2').click()));
    document.getElementById('rp_schoolAll').addEventListener('change', (e)=>{
      document.querySelectorAll('.rp_schoolChk').forEach(cb=>{
        if(cb.closest('.rp_schoolRow').style.display==='none') return;
        cb.checked=e.target.checked;
        cb.closest('.sp-row').classList.toggle('on', cb.checked);
      });
      document.getElementById('rp_go2').click();
    });
    document.getElementById('rp_schoolSearch').addEventListener('input', ()=>filterSide());
    filterSide();
    // حُذف عمود "المكان" (اسم المدرسة مذكور في عنوان كل قسم)، والتاريخ صار عمودين
    // عمود واحد للفترة بدل عمودين — يوفّر مساحة لبقية البيانات
    /* اسم المشرف بجوار اسم المدرسة في العنوان — فاستُبعد عمود المكان/الهاتف */
    const columns = ['#','الفعالية','التاريخ','الوقت','مقدم الفعالية'];
    function rowOf(o){
      return [o.serial, titleWithVenue(o), repPeriodCell(o), fullTimeRange(o.timeFrom,o.timeTo), repTrainers(o)];
    }
    /* مشرفو المدرسة المرتبطون بفعاليات الفترة */
    function supsOf(school, list){
      const ids = [...new Set(list.map(o=>o.supervisorId).filter(Boolean))];
      const names = ids.map(id=>{
        const s = (school.supervisors||[]).find(x=>x.id===id);
        return s ? (s.phone ? `${s.name} — ${s.phone}` : s.name) : '';
      }).filter(Boolean);
      return names.join(' · ');
    }
    function gen(){
      const from=document.getElementById('rp_from2').value, to=document.getElementById('rp_to2').value;
      const sIds = Array.from(document.querySelectorAll('.rp_schoolChk:checked')).map(cb=>cb.value);
      const visIds = Array.from(document.querySelectorAll('.rp_schoolRow')).filter(r=>r.style.display!=='none').map(r=>r.querySelector('input').value);
      const groups = (sIds.length?sIds:visIds).map(sId=>{
        const school = state.schools.find(s=>s.id===sId);
        const list = state.orders.filter(o=>isLiveOrder(o) && o.schoolId===sId && (!from||o.date>=from) && (!to||o.date<=to)).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
        return {school, list};
      }).filter(g=>g.list.length>0 && g.school);
      return {groups, from, to};
    }
    document.getElementById('rp_go2').onclick=()=>{
      const {groups, from, to} = gen();
      /* التصميم المعتمد لتقرير المدرسة (16-school-report.js) */
      document.getElementById('rp_result2').innerHTML = frameReportHtml(rpTypeOpts(groups, from, to));
    };
    document.getElementById('rp_excel2').onclick=()=>{
      const {groups, from, to} = gen();
      if(!groups.length){ toast('لا توجد بيانات لتصديرها'); return; }
      const sheets = groups.map(({school,list})=>({name:school.name.slice(0,30), headers:columns, rows:list.map(rowOf), note: supsOf(school,list)?('المشرف: '+supsOf(school,list)):''}));
      exportToExcelMultiSheet('تقرير_فعاليات_حسب_النوع.xlsx', sheets, `تقرير فعاليات حسب النوع (من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'})`);
    };
    function printIt(){
      const {groups, from, to} = gen();
      if(!groups.length){ toast('لا توجد فعاليات ضمن هذا الاختيار'); return; }
      printFrameReport(rpTypeOpts(groups, from, to),
        'تقرير فعاليات حسب النوع '+(groups.length===1?groups[0].school.name+' ':'')+(from?fmtDate(from):'')+(to?' - '+fmtDate(to):''));
    }
    document.getElementById('rp_print2').onclick=printIt;
    document.getElementById('rp_pdf2').onclick=printIt;
  }
  function drawHours(){
    const box=document.getElementById('reportContent');
    box.innerHTML = `<div class="card"><h2>تقرير ساعات مقدمي الفعالية</h2>
      <div class="grid">
        <div class="field"><label>مقدم الفعالية</label><select id="hr_trainer">${state.trainers.map(t=>`<option value="${t.id}">${escapeHtml(t.name)}</option>`).join('')}</select></div>
        <div class="field"><label>من تاريخ</label><input id="hr_from" type="date" lang="en-GB"></div>
        <div class="field"><label>إلى تاريخ</label><input id="hr_to" type="date" lang="en-GB"></div>
      </div>
      <button class="btn btn-primary" id="hr_go">احتساب الساعات</button>
      <button class="icon-btn rect" id="hr_print" title="طباعة">🖨️ طباعة</button>
      <button class="icon-btn rect" id="hr_pdf" title="تنزيل PDF">📄 تنزيل PDF</button>
      <button class="btn btn-outline" id="hr_excel">📊 تنزيل Excel</button>
      <div id="hr_result" style="margin-top:16px;"></div>
    </div>`;
    function gen(){
      const tId=document.getElementById('hr_trainer').value;
      const from=document.getElementById('hr_from').value, to=document.getElementById('hr_to').value;
      const list = state.orders.filter(o=>isLiveOrder(o) && (o.trainerIds||[]).includes(tId) && (!from||o.date>=from) && (!to||o.date<=to)).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
      let totalHours=0;
      const rows = list.map(o=>{ let hrs=0; if(o.timeFrom && o.timeTo){ const s=parseDT(o.date,o.timeFrom), e=parseDT(o.date,o.timeTo); hrs = Math.max(0,(e-s)/3600000)*daysCount(o.date,o.dateTo); } totalHours+=hrs; return {o,hrs}; });
      const trainer=state.trainers.find(t=>t.id===tId);
      const table = `<table class="print-table"><thead><tr><th>م</th><th>عنوان الفعالية</th><th>التاريخ</th><th>الوقت</th><th>عدد الساعات</th></tr></thead><tbody>
        ${rows.map(r=>`<tr><td>${r.o.serial}</td><td>${escapeHtml(r.o.title)}</td><td>${fmtDate(r.o.date)}</td><td>${r.o.timeFrom||''}-${r.o.timeTo||''}</td><td>${r.hrs.toFixed(1)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty-state">لا توجد بيانات</td></tr>'}
        </tbody></table><div style="margin-top:10px;font-weight:700;color:var(--maroon-800);">إجمالي الساعات: ${totalHours.toFixed(1)} ساعة</div>`;
      return {table, title:`تقرير ساعات مقدم الفعالية: ${trainer?trainer.name:''}`, from, to};
    }
    document.getElementById('hr_go').onclick=()=>{ const box=document.getElementById('hr_result'); box.innerHTML = gen().table; enhanceReportTable(box); };
    document.getElementById('hr_excel').onclick=()=>{
      const tId=document.getElementById('hr_trainer').value;
      const from=document.getElementById('hr_from').value, to=document.getElementById('hr_to').value;
      const list = state.orders.filter(o=>isLiveOrder(o) && (o.trainerIds||[]).includes(tId) && (!from||o.date>=from) && (!to||o.date<=to)).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
      const trainer=state.trainers.find(t=>t.id===tId);
      let totalHours=0;
      const rows = list.map(o=>{ let hrs=0; if(o.timeFrom && o.timeTo){ const s=parseDT(o.date,o.timeFrom), e=parseDT(o.date,o.timeTo); hrs=Math.max(0,(e-s)/3600000)*daysCount(o.date,o.dateTo); } totalHours+=hrs; return [o.serial, o.title, dateRangeStr(o), fullTimeRange(o.timeFrom,o.timeTo), hrs.toFixed(1)]; });
      rows.push(['', '', '', 'الإجمالي', totalHours.toFixed(1)]);
      exportToExcel('تقرير_ساعات.xlsx', ['م','عنوان الفعالية','التاريخ (من — إلى)','الوقت','عدد الساعات'], rows, `تقرير ساعات مقدم الفعالية: ${trainer?trainer.name:''} (من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'})`);
    };
    document.getElementById('hr_print').onclick=()=>{
      const tId=document.getElementById('hr_trainer').value;
      const from=document.getElementById('hr_from').value, to=document.getElementById('hr_to').value;
      const list = state.orders.filter(o=>isLiveOrder(o) && (o.trainerIds||[]).includes(tId) && (!from||o.date>=from) && (!to||o.date<=to)).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
      const trainer=state.trainers.find(t=>t.id===tId);
      let totalHours=0;
      const rows = list.map(o=>{ let hrs=0; if(o.timeFrom && o.timeTo){ const s=parseDT(o.date,o.timeFrom), e=parseDT(o.date,o.timeTo); hrs = Math.max(0,(e-s)/3600000)*daysCount(o.date,o.dateTo); } totalHours+=hrs;
        return [o.serial, escapeHtml(o.title), dateRangeStr(o), (o.timeFrom||'')+'-'+(o.timeTo||''), hrs.toFixed(1)]; });
      doPrintDoc(buildReportDoc({ titleAr:`تقرير ساعات مقدم الفعالية: ${trainer?trainer.name:''}`, subtitle:`من ${from?fmtDate(from):'—'} إلى ${to?fmtDate(to):'—'}`,
        kpis:[{v:list.length,l:'عدد الفعاليات'},{v:totalHours.toFixed(1),l:'إجمالي الساعات'}],
        headers:['م','عنوان الفعالية','التاريخ (من — إلى)','الوقت','عدد الساعات'], rows }), true, 'A4');
    };
    document.getElementById('hr_pdf').onclick=()=>document.getElementById('hr_print').onclick();
  }
  if(window.__openRep==='trainer'){
    /* تقرير مقدم الفعالية: يُفتح من «جدول المقدّمين» فقط */
    window.__openRep = null; drawStart(); window.__repCur=''; mode='trainer'; drawTrainer(); setActive();
    const rr = window.__repRange || {}; if(rr.from) document.getElementById('rp_from').value=rr.from; if(rr.to) document.getElementById('rp_to').value=rr.to;
    const h = document.querySelector('#reportContent .sp-main h2');
    if(h){ h.insertAdjacentHTML('beforeend', ` <button class="btn btn-outline btn-sm" type="button" id="tr_backSc">${icon('chevronRight',14)} جدول المقدّمين</button>`);
      document.getElementById('tr_backSc').onclick = ()=>{ currentPage='schedule'; render(); }; }
  } else {
    drawStart();
    /* يُفتح آخر تقرير مستخدم (أو التقرير الشهري) بجانب القائمة مباشرة */
    let k = window.__repCur;
    if(!k){ const u = repUsage(); k = Object.keys(u).filter(x=>repItemOf(x) && !['adminReq','quran'].includes(x)).sort((a,b)=>(u[b].t||0)-(u[a].t||0))[0] || 'monthly'; }
    if(['adminReq','quran'].includes(k) || !repItemOf(k)) k = 'monthly';
    const sel = document.getElementById('rl_type'); if(sel){ sel.value = k; sel.onchange(); }
  }
}

/* ══════════════════════════════════════════════════════════════════
   الإحصائية الدورية للبرامج المقدَّمة — بنود التصنيف (4–15)
   كل برنامج يُحتسب في بند واحد فقط: أول بند يطابقه بالترتيب أدناه
   (المسارات/المجالات المربوطة أولًا، ثم الكلمات في العنوان والمسار).
   ══════════════════════════════════════════════════════════════════ */
const STAT_DEFAULTS = [
  {id:'st4',  ord:4,  name:'اللقاءات التربوية', kw:'لقاء،لقاءات،تربوي،تربوية'},
  {id:'st5',  ord:5,  name:'الورش المهارية', kw:'ورشة،ورش،مهارة،مهارات،مهاري،مهارية'},
  {id:'st6',  ord:6,  name:'المحاضرات التوعوية', kw:'محاضرة،محاضرات،توعوي،توعوية،توعية،ندوة'},
  {id:'st7',  ord:7,  name:'ورش وفعاليات التعلم باللعب', kw:'باللعب،التعلم باللعب،ألعاب،العاب،الفعاليات الحركية،فعاليات حركية'},
  {id:'st8',  ord:8,  name:'مهرجانات وملتقيات', kw:'مهرجان،مهرجانات،ملتقى،ملتقيات'},
  {id:'st9',  ord:9,  name:'الرحلات', kw:'رحلة،رحلات'},
  {id:'st10', ord:10, name:'المصلى المتنقل', kw:'المصلى المتنقل،مصلى'},
  {id:'st11', ord:11, name:'زيارات ميدانية', kw:'زيارة،زيارات،ميدانية'},
  {id:'st12', ord:12, name:'مسابقات وبرامج ثقافية', kw:'مسابقة،مسابقات،ثقافي،ثقافية،تنافسي،تحدي'},
  {id:'st13', ord:13, name:'الدورات والجلسات القرآنية', kw:'قرآن،قران،قرآني،قرآنية،تحفيظ،تلاوة،تجويد'},
  {id:'st14', ord:14, name:'جوائز مقدمة', kw:'', manual:true},
  {id:'st15', ord:15, name:'منصة رواحل', kw:'رواحل'},
];
/* أولوية المطابقة: البنود الأدق أولًا حتى لا تبتلع «ورشة» أو «ثقافي» غيرها */
const STAT_PRIORITY = ['st10','st15','st13','st7','st9','st11','st8','st6','st12','st5','st4','st14'];
function statItemsCfg(){
  const saved = Array.isArray(state.statItems) ? state.statItems : [];
  return STAT_DEFAULTS.map(d=>{ const s=saved.find(x=>x.id===d.id)||{};
    return {...d, ...s, pathIds:s.pathIds||[], fieldIds:s.fieldIds||[]}; });
}
function statNorm(t){ return String(t||'').replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ًٌٍَُِّْـ]/g,'').toLowerCase(); }
function statClassify(o, items){
  const byId = Object.fromEntries(items.map(i=>[i.id,i]));
  const order = STAT_PRIORITY.map(id=>byId[id]).filter(Boolean);
  for(const it of order){ if(it.manual) continue;
    if(it.pathIds.includes(o.programTypeId) || it.fieldIds.includes(o.fieldId)) return it; }
  const pt = state.programTypes.find(p=>p.id===o.programTypeId)?.name||'';
  /* الكلمات تُطابق العنوان والمسار والأنشطة فقط؛ المجال يُربط صراحةً (أسماء المجالات عامة مثل «ثقافي …») */
  const hay = statNorm([o.title, pt, o.activities].filter(Boolean).join(' '));
  for(const it of order){ if(it.manual) continue;
    const kws = String(it.kw||'').split(/[،,\n]+/).map(k=>statNorm(k.trim())).filter(Boolean);
    if(kws.some(k=>hay.includes(k))) return it; }
  return null;
}
function openStatCfg(after){
  const overlay=document.getElementById('modalOverlay'); const box=document.getElementById('modalBox');
  box.classList.remove('ev-modal'); box.style.maxWidth='760px';
  const items = statItemsCfg();
  const chips = (arr, sel, key, itId) => arr.map(x=>`<label class="st-chip"><input type="checkbox" data-it="${itId}" data-k="${key}" value="${x.id}" ${sel.includes(x.id)?'checked':''}><span>${escapeHtml(x.name)}</span></label>`).join('');
  box.innerHTML = `<h3>تخصيص تصنيف بنود الإحصائية</h3>
    <p class="helper">يُحتسب كل برنامج في بند واحد: المسار أو المجال المربوط بالبند أولًا، ثم الكلمات الموجودة في عنوان البرنامج أو مساره. افصل الكلمات بفاصلة.</p>
    <div class="st-cfg">${items.map(it=>`<details class="st-cfg-it"${it.pathIds.length||it.fieldIds.length?' open':''}>
      <summary><b>${it.ord}.</b> <input class="st-nm" data-it="${it.id}" value="${escapeHtml(it.name)}" aria-label="اسم البند ${it.ord}" onclick="event.stopPropagation()">
        <label class="st-man" onclick="event.stopPropagation()"><input type="checkbox" data-it="${it.id}" data-k="manual" ${it.manual?'checked':''}> إدخال يدوي</label></summary>
      <div class="field"><label>كلمات المطابقة</label><input class="st-kw" data-it="${it.id}" value="${escapeHtml(it.kw||'')}"></div>
      <div class="st-sub">المسارات</div><div class="st-chips">${chips(state.programTypes, it.pathIds, 'pathIds', it.id)}</div>
      <div class="st-sub">المجالات</div><div class="st-chips">${chips(state.fields, it.fieldIds, 'fieldIds', it.id)}</div>
    </details>`).join('')}</div>
    <div class="modal-actions"><button class="btn btn-outline" id="stReset">استرجاع الافتراضي</button><span style="flex:1"></span>
      <button class="btn btn-outline" id="modalCancel">إلغاء</button><button class="btn btn-primary" id="modalSave">حفظ</button></div>`;
  overlay.classList.add('open');
  box.querySelector('#modalCancel').onclick=()=>closeModal();
  box.querySelector('#stReset').onclick=async()=>{ if(!confirm('استرجاع التصنيف الافتراضي لكل البنود؟')) return;
    state.statItems=[]; await saveState(); closeModal(); toast('تم الاسترجاع'); after&&after(); };
  box.querySelector('#modalSave').onclick=async()=>{
    state.statItems = items.map(it=>({ id:it.id,
      name:(box.querySelector(`.st-nm[data-it="${it.id}"]`).value||it.name).trim(),
      kw:box.querySelector(`.st-kw[data-it="${it.id}"]`).value.trim(),
      manual:box.querySelector(`[data-it="${it.id}"][data-k="manual"]`).checked,
      pathIds:[...box.querySelectorAll(`[data-it="${it.id}"][data-k="pathIds"]:checked`)].map(x=>x.value),
      fieldIds:[...box.querySelectorAll(`[data-it="${it.id}"][data-k="fieldIds"]:checked`)].map(x=>x.value) }));
    await saveState(); closeModal(); toast('تم حفظ التصنيف'); after&&after();
  };
}


/* ══════════════════════════════════════════════════════════════════
   التقرير الشامل — ثلاث طبقات:
   1) ملخّص: مؤشرات (كل رقم يُنقر فتظهر تفاصيله)
   2) توزيع: حسب ما تختار (مجال/مسار/جهة/مقدّم/شهر/بنود الإحصائية) + مقارنة بفترة أخرى
   3) تفاصيل: قائمة الفعاليات خلف الرقم المنقور
   + النطاق (الموسم/البرامج العامة/الكل) + الأنشطة القرآنية + المصلى المتنقل + قوالب محفوظة
   ══════════════════════════════════════════════════════════════════ */
const CR_GROUPS = [['fmt','صيغة البرنامج'],['actfmt','نوع النشاط ← صيغة البرنامج'],['acttype','نوع النشاط'],['actprog','نوع النشاط ← النشاط'],['actfield','نوع النشاط ← المجال'],['actpath','نوع النشاط ← اسم النشاط / البرنامج'],['field','المجال (كما في الطلب)'],['path','اسم النشاط / البرنامج (كما في الطلب)'],['place','الجهة'],['ptype','نوع الجهة'],['trainer','مقدّم الفعالية'],['month','الشهر'],['item','بنود الإحصائية (15)']];
const CR_CMP = [['none','بلا مقارنة'],['prev','الفترة السابقة المماثلة'],['lastYear','نفس الفترة من العام الماضي']];
function crShiftYear(d, n){ if(!d) return d; const y = Number(d.slice(0,4))+n; let r = y+d.slice(4); if(r.slice(5)==='02-29') r = y+'-02-28'; return r; }
function crOrders(from, to, scope){
  return state.orders.filter(o=>{
    if(!isLiveOrder(o) || !o.date) return false;
    if(from && orderEnd(o) < from) return false; if(to && o.date > to) return false;
    if(scope==='season') return !!(typeof seasonOf==='function' && seasonOf(o.date));
    if(scope==='general') return !(typeof seasonOf==='function' && seasonOf(o.date));
    return true;
  });
}
function crKeysOf(o, g, items, loc){
  const nm = (arr,id)=> (arr.find(x=>x.id===id)||{}).name;
  if(g==='fmt') return actFmtOf(o);
  if(/^act/.test(g)){ const a = loc && loc.get(o.id); if(!a) return ['غير محدد'];
    if(g==='actfmt'){ const tn0 = (ACT_TYPES.find(t=>t.id===a.type)||{}).name || a.type; return actFmtOf(o).map(f=>tn0 + ' › ' + f); }
    const tn = (ACT_TYPES.find(t=>t.id===a.type)||{}).name || a.type;
    if(g==='acttype') return [tn];
    return [tn + ' › ' + (g==='actprog' ? a.prog : g==='actfield' ? a.field : a.path)]; }
  if(g==='field') return [nm(state.fields,o.fieldId)||'غير محدد'];
  if(g==='path') return [nm(state.programTypes,o.programTypeId)||'غير محدد'];
  if(g==='place') return [nm(state.schools,o.schoolId)||'غير محدد'];
  if(g==='ptype'){ const sc = state.schools.find(x=>x.id===o.schoolId); return [sc ? (entityTypeOf(sc)||'أخرى') : 'غير محدد']; }
  if(g==='trainer'){ const t = (o.trainerIds||[]).map(id=>nm(state.trainers,id)).filter(Boolean); return t.length ? t : ['بلا مقدّم']; }
  if(g==='month') return [o.date.slice(0,7)];
  if(g==='item'){ const it = statClassify(o, items); return [it ? it.name : 'غير مصنّف']; }
  return ['—'];
}
function crGroup(list, g){
  const items = statItemsCfg(); const m = new Map();
  /* مواضع نوع النشاط/المجال/المسار بنفس قواعد تقرير «نوع النشاط» (على كل الطلبات حتى تثبت المواضع) */
  const loc = /^act/.test(g) && typeof actLocate==='function' ? actLocate(state.orders.filter(isLiveOrder)) : null;
  list.forEach(o=>crKeysOf(o, g, items, loc).forEach(k=>{
    const r = m.get(k) || {k, n:0, done:0, days:0, people:0, ids:[]};
    r.n++; if(o.completionStatus==='تم') r.done++; r.days += daysCount(o.date, orderEnd(o)); r.people += Number(o.participantsCount)||0; r.ids.push(o.id);
    m.set(k, r); }));
  const arr = [...m.values()];
  if(g==='month'){ arr.sort((a,b)=>a.k.localeCompare(b.k)); arr.forEach(r=>{ r.label = monthNameAr(r.k); }); }
  else arr.sort((a,b)=>b.n-a.n);
  return arr;
}
/* جدول التوزيع لتجميع واحد — مشترك بين الشاشة والطباعة والإكسل.
   توزيعات «نوع النشاط ← …»: عمود لنوع النشاط (مدموج لكل نوع) وعمود للنشاط/المجال/المسار، مرتبة حسب النوع */
function crTable(list, g, Blist){
  const gl = (CR_GROUPS.find(x=>x[0]===g)||[])[1] || '';
  let G = crGroup(list, g);
  const GB = Blist ? new Map(crGroup(Blist, g).map(r=>[r.k, r])) : null;
  const split = /^act(prog|field|path|fmt)$/.test(g);
  const subL = {actprog:'النشاط', actfield:'المجال', actpath:'اسم النشاط / البرنامج', actfmt:'صيغة البرنامج'}[g];
  if(split){
    const tOrd = n => { const i = ACT_TYPES.findIndex(t=>t.name===n); return i<0 ? 99 : i; };
    G.forEach(r=>{ const i = r.k.indexOf(' › '); r.t = i<0 ? r.k : r.k.slice(0,i); r.s = i<0 ? '—' : r.k.slice(i+3); });
    G = G.slice().sort((a,b)=> tOrd(a.t)-tOrd(b.t) || b.n-a.n);
  }
  const cmp = r => GB ? [(GB.get(r.k)||{n:0}).n] : [];
  const headers = (split ? ['نوع النشاط', subL] : [gl]).concat(['البرامج','المنجزة','الأيام','المستفيدون'], GB ? ['البرامج (المقارنة)'] : []);
  const rows = G.map((r,i)=>{
    const nums = [r.n, r.done, r.days, r.people].concat(cmp(r));
    if(!split) return {r, i, label:[r.label||r.k], nums};
    const first = !i || G[i-1].t !== r.t, span = first ? G.filter(x=>x.t===r.t).length : 0;
    return {r, i, label:[r.t, r.s], nums, first, span};
  });
  return {g, gl, G, GB, split, headers, rows};
}
function crTableHtml(T, B){   /* الشاشة */
  const n = T.headers.length;
  return `<div class="tbl-scroll"><table class="cr-tbl${T.split?' cr-split':''}"><thead><tr>${T.headers.map((h,i)=>`<th${i<(T.split?2:1)?'':' class="cr-num"'}>${h}</th>`).join('')}</tr></thead>
    <tbody>${T.rows.map(x=>`<tr data-drill="grp:${x.i}" tabindex="0">${T.split ? (x.first ? `<td class="cr-type" rowspan="${x.span}">${escapeHtml(x.label[0])}</td>` : '') + `<td class="cr-lab">${escapeHtml(x.label[1])}</td>` : `<td>${escapeHtml(x.label[0])}</td>`}
      <td class="cr-num"><b>${x.nums[0]}</b></td><td class="cr-num">${x.nums[1]}</td><td class="cr-num">${x.nums[2]}</td><td class="cr-num">${x.nums[3]}</td>${B?`<td class="cr-num">${crDelta(x.r.n, T.GB ? (T.GB.get(x.r.k)||{n:0}).n : 0)}</td>`:''}</tr>`).join('')
      || `<tr><td colspan="${n}"><div class="empty-state">لا توجد فعاليات في هذه الفترة والنطاق</div></td></tr>`}</tbody></table></div>`;
}
function crTablePrint(T){      /* الطباعة: نفس أعمدة الشاشة، نوع النشاط مدموج لكل نوع */
  const W = (T.split ? ['36mm',''] : ['']).concat(['20mm','20mm','18mm','24mm'], T.GB ? ['26mm'] : []);
  const nc = T.split ? 2 : 1;
  return `<table class="cr-ptbl"><colgroup>${W.map(w=>`<col${w?` style="width:${w}"`:''}>`).join('')}</colgroup>
    <thead><tr>${T.headers.map(h=>`<th>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${T.rows.map(x=>`<tr>${
      T.split ? (x.first ? `<td class="cr-ptype" rowspan="${x.span}">${escapeHtml(x.label[0])}</td>` : '') + `<td class="cr-plab">${escapeHtml(x.label[1])}</td>` : `<td class="cr-plab">${escapeHtml(x.label[0])}</td>`
    }${x.nums.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${T.headers.length}">لا توجد بيانات</td></tr>`}</tbody></table>`;
}
function crMetrics(list, from, to, opt){
  const items = statItemsCfg();
  const mus = list.filter(o=>{ const it = statClassify(o, items); return it && it.id==='st10'; });
  const M = musallaAgg(mus), Q = quranAgg(from, to);
  return { list, mus, M, Q,
    n:list.length, done:list.filter(o=>o.completionStatus==='تم').length,
    days:list.reduce((a,o)=>a+daysCount(o.date, orderEnd(o)),0),
    people:list.reduce((a,o)=>a+(Number(o.participantsCount)||0),0),
    places:new Set(list.map(o=>o.schoolId).filter(Boolean)).size,
    trainers:trCount(list) };
}
function crDelta(a, b){
  if(b==null) return '';
  const d = a-b; if(!d) return `<span class="cr-d eq">= ${b}</span>`;
  const pct = b ? Math.round(Math.abs(d)/b*100) : null;
  return `<span class="cr-d ${d>0?'up':'dn'}" title="الفترة المقارنة: ${b}">${d>0?'▲':'▼'} ${Math.abs(d)}${pct!=null?` (${pct}%)`:''}</span>`;
}
function drawComprehensive(box, from, to){
  if(!from || !to){ const t = todayStr(); const s = (typeof seasonOf==='function' && (seasonOf(t)||seasonOpen())) || null;
    if(s){ from = from||s.from; to = to||s.to; } else { const r = acadYearRange(acadYearOf(t)); from = from||r.start; to = to||r.end; } }
  const st = window.__crOpt = Object.assign({scope:'all', quran:true, musalla:true, group:'field', cmp:'none'}, window.__crOpt||{});
  const tpls = Array.isArray(state.reportTemplates) ? state.reportTemplates : [];
  const sel = (id, arr, v) => `<select id="${id}">${arr.map(([k,l])=>`<option value="${k}" ${k===v?'selected':''}>${l}</option>`).join('')}</select>`;
  box.innerHTML = `<div class="card cr">
    <div class="cr-head"><h2>${icon('layers',16)} التقرير الشامل</h2>
      <span class="cr-acts"><button class="icon-btn rect" id="cr_print" title="طباعة / PDF" aria-label="طباعة">${icon('printer',16)}</button>
      <button class="icon-btn rect" id="cr_xl" title="تنزيل Excel" aria-label="Excel">${icon('sheet',16)}</button></span></div>
    <div class="cr-ctl">
      <label>من <input id="cr_from" type="date" lang="en-GB" value="${from}"></label>
      <label>إلى <input id="cr_to" type="date" lang="en-GB" value="${to}"></label>
      <label>النطاق ${sel('cr_scope', [['all','الكل'],['season','برامج الموسم الدراسي'],['general','البرامج العامة']], st.scope)}</label>
      <label>التوزيع حسب ${sel('cr_group', CR_GROUPS, st.group)}</label>
      <label>المقارنة ${sel('cr_cmp', CR_CMP, st.cmp)}</label>
      <label class="cr-ck"><input type="checkbox" id="cr_q" ${st.quran?'checked':''}> الأنشطة القرآنية</label>
      <label class="cr-ck"><input type="checkbox" id="cr_m" ${st.musalla?'checked':''}> المصلى المتنقل</label>
    </div>
    <div class="cr-tpl">${icon('layers',13)} القوالب:
      ${tpls.map(t=>`<span class="cr-tp"><button type="button" data-tpl="${t.id}" title="تطبيق القالب">${escapeHtml(t.name)}</button>${currentRole==='admin'?`<button type="button" class="x" data-tdel="${t.id}" aria-label="حذف القالب ${escapeHtml(t.name)}">×</button>`:''}</span>`).join('') || '<span class="helper">لا قوالب بعد</span>'}
      <button type="button" class="btn btn-outline" id="cr_save" style="min-height:28px;font-size:11.5px;">${icon('plus',12)} حفظ الإعداد كقالب</button>
    </div>
    <div id="cr_out"></div>
  </div>`;
  const $ = id => box.querySelector('#'+id);
  const read = ()=>{ Object.assign(st, {scope:$('cr_scope').value, group:$('cr_group').value, cmp:$('cr_cmp').value, quran:$('cr_q').checked, musalla:$('cr_m').checked}); };
  let cur = null;
  const draw = ()=>{
    read(); const F = $('cr_from').value, T = $('cr_to').value;
    const A = crMetrics(crOrders(F, T, st.scope), F, T, st);
    let B = null, cf = '', ct = '';
    if(st.cmp!=='none' && F && T){
      if(st.cmp==='prev'){ const len = daysCount(F, T); ct = addDaysISO(F, -1); cf = addDaysISO(F, -len); }
      else { cf = crShiftYear(F, -1); ct = crShiftYear(T, -1); }
      B = crMetrics(crOrders(cf, ct, st.scope), cf, ct, st);
    }
    const TB = crTable(A.list, st.group, B && B.list), G = TB.rows.map(x=>x.r);
    const kp = [
      ['all','البرامج', A.n, B&&B.n, 'clipboard'], ['done','المنجزة', A.done, B&&B.done, 'checkCircle'],
      ['days','أيام النشاط', A.days, B&&B.days, 'calendar'], ['people','المستفيدون', A.people, B&&B.people, 'users'],
      ['places','الجهات', A.places, B&&B.places, 'school'], ['trainers','المقدّمون', A.trainers, B&&B.trainers, 'user'],
    ];
    if(st.quran) kp.push(['quran','طلاب الحلقات القرآنية', A.Q.students, B&&B.Q.students, 'bookOpen']);
    if(st.musalla) kp.push(['musalla','أيام المصلى المتنقل', A.M.days, B&&B.M.days, 'mapPin']);
    cur = {A, B, G, kp, F, T, cf, ct};
    const gl = (CR_GROUPS.find(x=>x[0]===st.group)||[])[1];
    $('cr_out').innerHTML = `
      ${B?`<p class="helper cr-cmpnote">المقارنة مع: ${fmtDate(cf)} — ${fmtDate(ct)}</p>`:''}
      <div class="cr-kpis">${kp.map(([k,l,v,b,ic])=>`<button type="button" class="cr-kpi" data-drill="kpi:${k}" title="اعرض التفاصيل">
        <i>${icon(ic,14)}</i><b>${v}</b><em>${l}</em>${B?crDelta(v,b):''}</button>`).join('')}</div>
      ${st.quran && A.Q.records?`<div class="cr-sub">${icon('bookOpen',13)} الأنشطة القرآنية (${escapeHtml(A.Q.programs.join('، '))}): ${A.Q.students} طالب · ${A.Q.teachers} معلم — بالعدد الأكبر لكل برنامج · ${A.Q.execDays} يوم تنفيذ · حفظ ${A.Q.memPages} صفحة · مراجعة ${A.Q.revPages} صفحة</div>`:''}
      ${st.musalla && A.mus.length?`<div class="cr-sub">${icon('mapPin',13)} المصلى المتنقل: ${A.M.series} سلسلة · ${A.M.days} يوم زيارة · ${A.M.places} جهة · ${A.M.people} مستفيد</div>`:''}
      <h3 class="cr-h3">التوزيع حسب ${gl} <small>(انقر أي صف لعرض فعالياته)</small></h3>
      ${crTableHtml(TB, B)}
      <div id="cr_drill"></div>`;
    $('cr_out').querySelectorAll('[data-drill]').forEach(el=>{ const go = ()=>drill(el.dataset.drill);
      el.onclick = go; el.onkeydown = e=>{ if(e.key==='Enter'){ e.preventDefault(); go(); } }; });
  };
  const drill = key=>{
    const {A, G} = cur; let title = '', list = null, qrecs = null;
    const [t, v] = key.split(':');
    if(t==='grp'){ const r = G[Number(v)]; title = r.label||r.k; const ids = new Set(r.ids); list = A.list.filter(o=>ids.has(o.id)); }
    else if(v==='done'){ title='المنجزة'; list = A.list.filter(o=>o.completionStatus==='تم'); }
    else if(v==='musalla'){ title='المصلى المتنقل'; list = A.mus; }
    else if(v==='quran'){ title='الأنشطة القرآنية'; qrecs = (state.quranActivities||[]).filter(x=>{ const s=x.dateFrom||(x.month+'-01'), e=x.dateTo||s; return e>=cur.F && s<=cur.T; }); }
    else { title = (cur.kp.find(x=>x[0]===v)||[])[1] || 'البرامج'; list = A.list; }
    const box2 = $('cr_drill');
    box2.innerHTML = `<div class="cr-drill"><div class="cr-dh"><b>${icon('list',14)} التفاصيل: ${escapeHtml(title)}</b> <span class="helper">${list?list.length+' فعالية':qrecs.length+' سجل'}</span>
      <button type="button" class="icon-btn" id="cr_dx" aria-label="إغلاق التفاصيل">${icon('x',14)}</button></div>
      <div class="tbl-scroll"><table class="cr-tbl">${list ? `<thead><tr><th>رقم</th><th>الفعالية</th><th>التاريخ</th><th>الجهة</th><th>المقدّم</th><th>المستفيدون</th><th>الإنجاز</th></tr></thead><tbody>${
        list.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(o=>`<tr data-oid="${o.id}" tabindex="0" title="فتح الطلب"><td>${o.serial||''}</td><td>${escapeHtml(o.title||'')}</td><td>${fmtDate(o.date)}${orderEnd(o)!==o.date?' — '+fmtDate(orderEnd(o)):''}</td>
          <td>${escapeHtml((state.schools.find(x=>x.id===o.schoolId)||{}).name||'')}</td><td>${escapeHtml(trainerNames(o)||'')}</td><td>${Number(o.participantsCount)||0}</td><td>${escapeHtml(o.completionStatus||'—')}</td></tr>`).join('')}</tbody>`
        : `<thead><tr><th>البرنامج</th><th>الشهر</th><th>الطلاب</th><th>المعلمون</th><th>أيام التنفيذ</th><th>حفظ (صفحة)</th><th>مراجعة (صفحة)</th></tr></thead><tbody>${
        qrecs.map(x=>`<tr><td>${escapeHtml(x.programName||'')}</td><td>${escapeHtml(x.month||'')}</td><td>${x.studentsCount||0}</td><td>${x.teachersCount||0}</td><td>${x.execDays||0}</td><td>${x.memPages||0}</td><td>${x.revPages||0}</td></tr>`).join('')}</tbody>`}</table></div></div>`;
    box2.querySelector('#cr_dx').onclick = ()=>{ box2.innerHTML=''; };
    box2.querySelectorAll('[data-oid]').forEach(tr=>{ const go=()=>{ openOrderDrawer(tr.dataset.oid); };
      tr.onclick = go; tr.onkeydown = e=>{ if(e.key==='Enter') go(); }; });
    box2.scrollIntoView({behavior:'smooth', block:'nearest'});
  };
  ['cr_from','cr_to','cr_scope','cr_group','cr_cmp','cr_q','cr_m'].forEach(id=>$(id).addEventListener('change', draw));
  /* الطباعة والإكسل: اختيار توزيع واحد أو أكثر في ملف واحد */
  const pickGroups = (kind)=>{
    const overlay = document.getElementById('modalOverlay'), mb = document.getElementById('modalBox');
    mb.classList.remove('ev-modal'); mb.style.maxWidth = '520px';
    const prev = (window.__crPick && window.__crPick.length) ? window.__crPick : [st.group];
    mb.innerHTML = `<h3 style="margin:0 0 6px;">${icon(kind==='xl'?'sheet':'printer',16)} ${kind==='xl'?'تنزيل Excel':'طباعة التقرير الشامل'}</h3>
      <p class="helper" style="margin:0 0 10px;">اختر التوزيعات المطلوبة — يظهر كل توزيع في جدول مستقل${kind==='xl'?' (ورقة مستقلة)':''}.</p>
      <div class="cr-pick">${CR_GROUPS.map(([k,l])=>`<label><input type="checkbox" value="${k}" ${prev.includes(k)?'checked':''}> ${l}</label>`).join('')}</div>
      <div style="display:flex;gap:8px;justify-content:flex-start;margin-top:14px;">
        <button class="btn" id="crp_go">${icon(kind==='xl'?'sheet':'printer',14)} ${kind==='xl'?'تنزيل':'طباعة'}</button>
        <button class="btn btn-outline" id="crp_x">إلغاء</button></div>`;
    overlay.classList.add('open');
    mb.querySelector('#crp_x').onclick = closeModal;
    mb.querySelector('#crp_go').onclick = ()=>{
      const gs = [...mb.querySelectorAll('.cr-pick input:checked')].map(x=>x.value);
      if(!gs.length){ toast('اختر توزيعًا واحدًا على الأقل'); return; }
      window.__crPick = gs; closeModal(); (kind==='xl' ? doXl : doPrint)(gs);
    };
  };
  const doPrint = gs=>{
    const {A, B, kp, F, T, cf, ct} = cur;
    const scopeL = {all:'الكل', season:'برامج الموسم الدراسي', general:'البرامج العامة'}[st.scope];
    const Ts = gs.map(g=>crTable(A.list, g, B && B.list));
    let body = Ts.map(t=>`<div class="sec-t">التوزيع حسب ${t.gl}</div>` + crTablePrint(t)).join('');
    const ex = [];
    if(st.quran && A.Q.records) ex.push([`الأنشطة القرآنية (${escapeHtml(A.Q.programs.join('، '))}) — ${A.Q.teachers} معلم (العدد الأكبر)`, A.Q.programs.length, A.Q.execDays, A.Q.students]);
    if(st.musalla && A.mus.length) ex.push([`المصلى المتنقل — ${A.M.series} سلسلة · ${A.M.places} جهة`, A.mus.length, A.M.days, A.M.people]);
    if(ex.length) body += `<div class="sec-t">الأنشطة القرآنية والمصلى المتنقل</div><table class="cr-ptbl"><colgroup><col><col style="width:20mm"><col style="width:18mm"><col style="width:24mm"></colgroup>
      <thead><tr><th>البيان</th><th>البرامج</th><th>الأيام</th><th>المستفيدون</th></tr></thead><tbody>${ex.map(r=>`<tr><td class="cr-plab">${r[0]}</td>${r.slice(1).map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const css = `<style>.rep-doc.v2 table.cr-ptbl{table-layout:fixed;width:100%;margin-bottom:5mm}
      .rep-doc.v2 table.cr-ptbl td,.rep-doc.v2 table.cr-ptbl th{text-align:center;vertical-align:middle;white-space:normal;overflow-wrap:anywhere}
      .rep-doc.v2 table.cr-ptbl td.cr-plab{text-align:right}
      .rep-doc.v2 table.cr-ptbl td.cr-ptype{font-weight:700}
      .rep-doc.v2 table.cr-ptbl td.cr-ptype{background:#f7f1f3}</style>`;
    doPrintDoc(buildReportDoc({
      titleAr:'التقرير الشامل',
      subtitle:`من ${fmtDate(F)} إلى ${fmtDate(T)} — النطاق: ${scopeL} — التوزيع حسب ${Ts.map(t=>t.gl).join('، ')}${B?` — مقارنة مع ${fmtDate(cf)} – ${fmtDate(ct)}`:''}`,
      kpis: kp.slice(0,6).map(([k,l,v])=>({v, l})),
      extraHtml: body + css
    }), true, 'A4');
  };
  const doXl = gs=>{
    const {A, B, F, T} = cur;
    const sheets = gs.map(g=>{ const t = crTable(A.list, g, B && B.list);
      return {name:t.gl.replace(/[\\\/?*\[\]:]/g,' ').replace(/←/g,'-').slice(0,30), headers:t.headers, rows:t.rows.map(x=>x.label.concat(x.nums))}; });
    if(gs.length===1) exportToExcel(`التقرير_الشامل_${F}_${T}.xlsx`, sheets[0].headers, sheets[0].rows, `التقرير الشامل (${fmtDate(F)} — ${fmtDate(T)}) حسب ${crTable(A.list, gs[0]).gl}`);
    else exportToExcelMultiSheet(`التقرير_الشامل_${F}_${T}.xlsx`, sheets, `التقرير الشامل (${fmtDate(F)} — ${fmtDate(T)})`);
  };
  $('cr_print').onclick = ()=>pickGroups('print');
  $('cr_xl').onclick = ()=>pickGroups('xl');
  $('cr_save').onclick = async ()=>{
    read(); const name = prompt('اسم القالب (مثال: تقرير الموسم حسب المجال مع القرآن):'); if(!name || !name.trim()) return;
    state.reportTemplates = (Array.isArray(state.reportTemplates)?state.reportTemplates:[]).concat([{id:uid(), name:name.trim(), scope:st.scope, group:st.group, cmp:st.cmp, quran:st.quran, musalla:st.musalla}]);
    await saveState(); toast('حُفظ القالب'); drawComprehensive(box, $('cr_from').value, $('cr_to').value);
  };
  box.querySelectorAll('[data-tpl]').forEach(b=>b.onclick=()=>{ const t = tpls.find(x=>x.id===b.dataset.tpl); if(!t) return;
    window.__crOpt = {scope:t.scope, group:t.group, cmp:t.cmp, quran:t.quran, musalla:t.musalla}; drawComprehensive(box, $('cr_from').value, $('cr_to').value); });
  box.querySelectorAll('[data-tdel]').forEach(b=>b.onclick=async()=>{ if(!confirm('حذف هذا القالب؟')) return;
    state.reportTemplates = tpls.filter(x=>x.id!==b.dataset.tdel); await saveState(); drawComprehensive(box, $('cr_from').value, $('cr_to').value); });
  draw();
}
