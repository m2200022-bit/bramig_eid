/* ══════════════════════════════════════════════════════════════════
   المواسم الدراسية — فتح موسم بتاريخين، ثم إغلاقه بتقرير ختامي ونسخة محفوظة
   • داخل الموسم: كل الجهات (مدارس ونوادٍ ومراكز وأماكن عامة).
   • خارج أي موسم: «برامج عامة» — المدارس للمدير فقط بعد تنبيه وموافقة.
   • الموسم المغلق: لا طلبات جديدة بتاريخه ولا تعديل ولا تقييم؛ يعيد المدير فتحه بسبب مسجَّل.
   • إجازات التقويم المدرسي تخص المدارس: غير المدير ممنوع، والمدير بتنبيه وموافقة.
   ══════════════════════════════════════════════════════════════════ */
function seasonsList(){ return Array.isArray(state.seasons) ? state.seasons : (state.seasons = []); }
function seasonOf(d){
  if(!d) return null;
  return seasonsList().find(s=>s.from && s.to && d >= s.from && d <= s.to) || null;
}
function seasonOpen(){ return seasonsList().find(s=>s.status!=='closed') || null; }
function seasonLockedOrder(o){
  if(!o || !o.date) return null;
  const s = seasonOf(o.date); return s && s.status==='closed' ? s : null;
}
/* يُستدعى قبل أي تعديل على طلب قائم (التقييم، الحالة، التعديل) */
function seasonGuard(o){
  const s = seasonLockedOrder(o);
  if(!s) return true;
  toast(`الموسم ${s.name} مغلق — لا يمكن التعديل.${currentRole==='admin'?' أعد فتحه من الإعدادات ← المواسم الدراسية':''}`);
  return false;
}
/* اقتراح موسم من التقويم المدرسي: من دوام الموظفين حتى اليوم السابق لإجازة الصيف */
function seasonSuggest(yearLabel){
  const ev = ACADEMIC_CALENDAR.filter(e=>e.y===yearLabel);
  const st = ev.find(e=>e.kind==='staff'); const hol = ev.filter(e=>e.kind==='holiday').pop();
  if(!st || !hol) return null;
  return {name:yearLabel, from:st.from, to:addDaysISO(hol.from,-1)};
}
function seasonYearsAvail(){ return [...new Set(ACADEMIC_CALENDAR.map(e=>e.y).filter(Boolean))].filter(y=>seasonSuggest(y)); }

/* بوابة حفظ الطلب: ترجع true للمتابعة */
function seasonGate({date, dateTo, schoolId, editing}){
  if(editing && !seasonGuard(editing)) return false;
  if(!date) return true;
  const s = seasonOf(date) || seasonOf(dateTo||date);
  if(s && s.status==='closed'){
    toast(`التاريخ ضمن الموسم ${s.name} المغلق — لا تُضاف إليه طلبات.${currentRole==='admin'?' أعد فتحه من الإعدادات إن لزم.':''}`);
    return false;
  }
  const sch = state.schools.find(x=>x.id===schoolId);
  const unchanged = editing && editing.date===date && editing.schoolId===schoolId;   /* تعديل طلب قديم دون تغيير تاريخه وجهته */
  if(!s && !unchanged && seasonsList().length && sch && isSchoolEntity(sch)){
    if(currentRole!=='admin'){ toast('هذا التاريخ خارج الموسم الدراسي — البرامج فيه عامة ولا تشمل المدارس. يضيفها المدير فقط.'); return false; }
    if(!confirm('⚠️ التاريخ خارج الموسم الدراسي (فترة البرامج العامة)، والجهة مدرسة.\n\nهل تريد إضافتها على أي حال؟')) return false;
  }
  return true;
}
/* شريط النطاق في نموذج الطلب */
function seasonScopeHtml(date){
  if(!seasonsList().length || !date) return '';
  const s = seasonOf(date);
  if(s && s.status==='closed') return `<span class="ssn-chip closed">${icon('alert',12)} ضمن موسم ${escapeHtml(s.name)} المغلق</span>`;
  if(s) return `<span class="ssn-chip in">${icon('calendar',12)} ضمن موسم ${escapeHtml(s.name)}</span>`;
  return `<span class="ssn-chip gen">${icon('activity',12)} برنامج عام — خارج الموسم الدراسي</span>`;
}

/* ── صفحة الإعدادات ── */
function renderSeasonsTab(body){
  const L = seasonsList().slice().sort((a,b)=>(b.from||'').localeCompare(a.from||''));
  const today = todayStr();
  const avail = seasonYearsAvail().filter(y=>!seasonsList().some(s=>s.name===y));
  const cnt = s => state.orders.filter(o=>isLiveOrder(o) && o.date && o.date>=s.from && o.date<=s.to).length;
  body.innerHTML = `<div class="card">
    <h2>${icon('calendar',15)} المواسم الدراسية</h2>
    <p class="helper">داخل الموسم تُقبل كل الجهات، وخارجه تكون البرامج عامة (النوادي والمراكز والأماكن العامة)، والمدارس فيها للمدير فقط بعد تنبيه.
      عند نهاية الموسم: أغلقه ليُصدر التقرير الختامي ونسخة الأرشيف، ويُقفل للتعديل.</p>
    <div class="tbl-scroll"><table class="ssn-tbl">
      <thead><tr><th>الموسم</th><th>من</th><th>إلى</th><th>الطلبات</th><th>الحالة</th><th></th></tr></thead>
      <tbody>${L.map(s=>`<tr>
        <td><b>${escapeHtml(s.name)}</b></td><td>${fmtDate(s.from)}</td><td>${fmtDate(s.to)}</td><td>${cnt(s)}</td>
        <td>${s.status==='closed'?`<span class="ssn-st closed">مغلق ${s.closedAt?'· '+fmtDate(s.closedAt):''}</span>`
              : (s.to < today ? '<span class="ssn-st due">انتهى — بانتظار الإغلاق</span>' : '<span class="ssn-st open">مفتوح</span>')}</td>
        <td class="ssn-acts">${s.status==='closed'
          ? `<button class="btn btn-outline" data-rep="${s.id}">${icon('printer',13)} التقرير</button><button class="btn btn-outline" data-reopen="${s.id}">${icon('refresh',13)} إعادة فتح</button>`
          : `<button class="btn btn-outline" data-edit="${s.id}">${icon('edit',13)} تعديل</button><button class="btn btn-primary" data-close="${s.id}">${icon('flag',13)} إغلاق الموسم</button>`}</td>
      </tr>`).join('') || `<tr><td colspan="6"><div class="empty-state">لا توجد مواسم بعد — أضف الموسم الحالي</div></td></tr>`}</tbody>
    </table></div>
    <div class="ssn-add">
      ${avail.length?`<label>إضافة موسم من تقويم الوزارة: <select id="ssn_y">${avail.map(y=>`<option>${y}</option>`).join('')}</select></label>
        <button class="btn btn-primary" id="ssn_addY">${icon('plus',14)} إضافة</button>`:''}
      <button class="btn btn-outline" id="ssn_addC">${icon('plus',14)} موسم بتاريخين مخصّصين</button>
    </div>
    ${L.some(s=>(s.log||[]).length)?`<details class="ssn-log"><summary>سجل الإغلاق وإعادة الفتح</summary><ul>${
      L.flatMap(s=>(s.log||[]).map(x=>`<li>${fmtDate(x.at)} — <b>${escapeHtml(s.name)}</b>: ${escapeHtml(x.a)}${x.why?` (${escapeHtml(x.why)})`:''} — ${escapeHtml(x.by||'')}</li>`)).join('')}</ul></details>`:''}
  </div>`;
  const rer = ()=>renderSeasonsTab(body);
  const yb = body.querySelector('#ssn_addY'); if(yb) yb.onclick = ()=>{ const g = seasonSuggest(body.querySelector('#ssn_y').value); if(g) seasonEdit(null, g, rer); };
  body.querySelector('#ssn_addC').onclick = ()=>seasonEdit(null, {name:'', from:'', to:''}, rer);
  body.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>seasonEdit(b.dataset.edit, null, rer));
  body.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>seasonCloseWizard(b.dataset.close, rer));
  body.querySelectorAll('[data-rep]').forEach(b=>b.onclick=()=>seasonPrintReport(seasonsList().find(s=>s.id===b.dataset.rep)));
  body.querySelectorAll('[data-reopen]').forEach(b=>b.onclick=async()=>{
    const s = seasonsList().find(x=>x.id===b.dataset.reopen); if(!s) return;
    const why = prompt(`سبب إعادة فتح الموسم ${s.name}؟ (يُسجَّل)`); if(!why || !why.trim()) return;
    s.status = 'open'; (s.log = s.log||[]).push({a:'إعادة فتح', why:why.trim(), at:todayStr(), by:currentUserName()});
    logAudit('season', {id:s.id, serial:'', title:'موسم '+s.name}, 'إعادة فتح: '+why.trim(), true);
    await saveState(); toast('أُعيد فتح الموسم'); rer();
  });
}
function currentUserName(){ return currentUser ? (currentUser.displayName || currentUser.username || '') : ''; }
function seasonEdit(id, preset, after){
  const s = id ? seasonsList().find(x=>x.id===id) : null;
  const v = s || preset || {};
  const overlay=document.getElementById('modalOverlay'); const box=document.getElementById('modalBox');
  box.classList.remove('ev-modal'); box.style.maxWidth='480px';
  box.innerHTML = `<h3>${s?'تعديل الموسم':'موسم دراسي جديد'}</h3>
    <div class="field"><label>اسم الموسم</label><input id="ssn_n" value="${escapeHtml(v.name||'')}" placeholder="مثال: 2026/2027"></div>
    <div class="field-row" style="display:flex;gap:10px;"><div class="field" style="flex:1"><label>من</label><input id="ssn_f" type="date" lang="en-GB" value="${v.from||''}"></div>
      <div class="field" style="flex:1"><label>إلى</label><input id="ssn_t" type="date" lang="en-GB" value="${v.to||''}"></div></div>
    <p class="helper">المقترح من تقويم الوزارة: من بدء دوام الموظفين إلى اليوم السابق لإجازة الصيف.</p>
    <div class="modal-actions"><button class="btn btn-outline" id="modalCancel">إلغاء</button><button class="btn btn-primary" id="modalSave">حفظ</button></div>`;
  overlay.classList.add('open');
  box.querySelector('#modalCancel').onclick=()=>closeModal();
  box.querySelector('#modalSave').onclick=async()=>{
    const name=box.querySelector('#ssn_n').value.trim(), from=box.querySelector('#ssn_f').value, to=box.querySelector('#ssn_t').value;
    if(!name||!from||!to){ toast('أكمل الاسم والتاريخين'); return; }
    if(from>to){ toast('تاريخ البداية بعد النهاية'); return; }
    const clash = seasonsList().find(x=>x!==s && from<=x.to && to>=x.from);
    if(clash){ toast(`يتداخل مع الموسم ${clash.name}`); return; }
    if(!s){
      const op = seasonOpen();
      if(op && op.to >= from){ toast(`الموسم ${op.name} ما زال مفتوحًا — أغلقه أولًا`); return; }
      seasonsList().push({id:uid(), name, from, to, status:'open', createdAt:todayStr(), log:[{a:'فتح الموسم', at:todayStr(), by:currentUserName()}]});
    } else Object.assign(s, {name, from, to});
    await saveState(); closeModal(); toast('تم الحفظ'); after&&after();
  };
}
/* ── التقرير الختامي للموسم ── */
function seasonData(s){
  const list = state.orders.filter(o=>o.date && o.date>=s.from && o.date<=s.to);
  const live = list.filter(isLiveOrder);
  const done = live.filter(o=>o.completionStatus==='تم');
  const days = live.reduce((a,o)=>a+daysCount(o.date, orderEnd(o)),0);
  const people = live.reduce((a,o)=>a+(Number(o.participantsCount)||0),0);
  const by = (key, nameOf) => { const m={}; live.forEach(o=>{ const k=key(o)||'—'; (m[k]=m[k]||{n:0,d:0}); m[k].n++; if(o.completionStatus==='تم') m[k].d++; });
    return Object.entries(m).map(([k,v])=>({name:nameOf(k), ...v})).sort((a,b)=>b.n-a.n); };
  const byField = by(o=>o.fieldId, k=>state.fields.find(f=>f.id===k)?.name||'غير محدد');
  const byPlace = by(o=>o.schoolId, k=>state.schools.find(f=>f.id===k)?.name||'غير محدد');
  const pend = live.filter(o=>o.date<=todayStr() && !o.completionStatus);
  return {list, live, done, days, people, byField, byPlace, pend, cancelled:list.length-live.length};
}
async function seasonPrintReport(s){
  if(!s) return;
  try{ await lazyLoad('reports'); }catch(e){}   /* بنود الإحصائية في حزمة التقارير */
  const D = seasonData(s);
  const items = typeof statItemsCfg==='function' ? statItemsCfg() : [];
  const statRows = items.length ? (()=>{ const c={}; items.forEach(i=>c[i.id]=0); D.live.forEach(o=>{ const it=statClassify(o, items); if(it) c[it.id]++; });
    return items.map(i=>[i.name, i.manual?'—':c[i.id]]); })() : [];
  const rows = [];
  const sec = t => rows.push([`<b style="color:#7D2037">${escapeHtml(t)}</b>`,'','']);
  sec('حسب مجال المبادرة'); D.byField.forEach(r=>rows.push([escapeHtml(r.name), r.n, r.d]));
  sec('حسب الجهة (أعلى 25)'); D.byPlace.slice(0,25).forEach(r=>rows.push([escapeHtml(r.name), r.n, r.d]));
  if(statRows.length){ sec('الإحصائية حسب البنود'); statRows.forEach(r=>rows.push([escapeHtml(r[0]), r[1], ''])); }
  const Q = quranAgg(s.from, s.to);
  if(Q.records){ sec('الأنشطة القرآنية (روح والرحيق) — الطلاب والمعلمون بالعدد الأكبر');
    rows.push(['البرامج: '+escapeHtml(Q.programs.join('، ')), Q.programs.length, '']);
    rows.push(['الطلاب', Q.students, '']); rows.push(['المعلمون', Q.teachers, '']);
    rows.push(['أيام التنفيذ', Q.execDays, '']); rows.push(['صفحات الحفظ', Q.memPages, '']); rows.push(['صفحات المراجعة', Q.revPages, '']); }
  const mus = items.length ? D.live.filter(o=>{ const it=statClassify(o, items); return it && it.id==='st10'; }) : [];
  if(mus.length){ const M = musallaAgg(mus); sec('المصلى المتنقل');
    rows.push(['السلاسل', M.series, '']); rows.push(['أيام الزيارة', M.days, '']); rows.push(['الجهات', M.places, '']); rows.push(['المستفيدون', M.people, '']); }
  doPrintDoc(buildReportDoc({
    titleAr:`التقرير الختامي للموسم الدراسي ${s.name}`,
    subtitle:`من ${fmtDate(s.from)} إلى ${fmtDate(s.to)}${s.status==='closed'?' — موسم مغلق':''}`,
    kpis:[{v:D.live.length,l:'📋 البرامج'},{v:D.done.length,l:'✅ المنجزة'},{v:D.days,l:'📅 أيام النشاط'},{v:D.people,l:'👥 المستفيدون'},{v:quranAgg(s.from,s.to).students,l:'📖 طلاب الحلقات'},{v:D.cancelled,l:'⛔ الملغاة'}],
    headers:['البيان','عدد البرامج','المنجزة'], colWidths:['auto','32mm','32mm'], rows
  }), true, 'A4');
}
function seasonExcel(s){
  const D = seasonData(s);
  exportToExcel(`الموسم_${s.name.replace(/\//g,'-')}_الطلبات.xlsx`,
    ['رقم','العنوان','التاريخ','إلى','الجهة','المجال','المقدّمون','المستفيدون','الإنجاز','الحالة'],
    D.list.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(o=>[o.serial, o.title, o.date, orderEnd(o),
      state.schools.find(x=>x.id===o.schoolId)?.name||'', state.fields.find(x=>x.id===o.fieldId)?.name||'',
      (typeof trainerNames==='function'?trainerNames(o):''), Number(o.participantsCount)||0, o.completionStatus||'', o.status==='cancelled'?'ملغاة':'']),
    `طلبات الموسم الدراسي ${s.name} (${fmtDate(s.from)} — ${fmtDate(s.to)})`);
}
function seasonArchiveFile(s){
  const D = seasonData(s);
  const ids = new Set(D.list.map(o=>o.id));
  const payload = {kind:'season-archive', season:s, exportedAt:new Date().toISOString(),
    orders:D.list, audit:(state.auditLog||[]).filter(a=>ids.has(a.orderId)),
    schools:state.schools, trainers:state.trainers, fields:state.fields, programTypes:state.programTypes};
  const blob = new Blob([JSON.stringify(payload)], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `أرشيف_الموسم_${s.name.replace(/\//g,'-')}.json`; document.body.appendChild(a); a.click();
  setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function seasonCloseWizard(id, after){
  const s = seasonsList().find(x=>x.id===id); if(!s) return;
  const D = seasonData(s);
  const done = {rep:false, xl:false, arc:false};
  const body = `<p class="helper">إغلاق الموسم <b>${escapeHtml(s.name)}</b> (${fmtDate(s.from)} — ${fmtDate(s.to)}): ${D.live.length} برنامجًا، ${D.done.length} منجزة.</p>
    <ol class="ssn-steps">
      <li class="${D.pend.length?'warn':'ok'}"><b>1. المراجعة</b>
        ${D.pend.length?`<span>${D.pend.length} فعالية مضى موعدها بلا تقييم — قيّمها قبل الإغلاق (لن تُعدَّل بعده).</span>
          <details><summary>عرضها</summary><ul>${D.pend.slice(0,40).map(o=>`<li><b>${o.serial}</b> ${escapeHtml(o.title)} — ${fmtDate(o.date)}</li>`).join('')}</ul></details>`
          :'<span>كل الفعاليات المنتهية مقيَّمة.</span>'}</li>
      <li><b>2. التقرير الختامي</b><span>اطبعه أو احفظه PDF.</span><button class="btn btn-outline" id="sc_rep">${icon('printer',13)} التقرير الختامي</button></li>
      <li><b>3. نسخة OneDrive</b><span>نزّل الملفين واحفظهما في مجلد OneDrive على جهازك.</span>
        <span class="ssn-btns"><button class="btn btn-outline" id="sc_xl">${icon('sheet',13)} Excel الطلبات</button>
        <button class="btn btn-outline" id="sc_arc">${icon('download',13)} ملف أرشيف الموسم</button></span></li>
      <li><b>4. الإغلاق</b><span>بعده: لا طلبات جديدة بتاريخ هذا الموسم، ولا تعديل أو تقييم لطلباته. تبقى للعرض والتقارير، ويستطيع المدير إعادة فتحه بسبب مسجَّل.</span></li>
    </ol>
    <div class="modal-actions"><span id="sc_hint" class="helper" style="flex:1"></span><button class="btn btn-primary" id="sc_close">${icon('flag',14)} إغلاق الموسم</button></div>`;
  showInfoModal(`${icon('flag',17)} إغلاق الموسم الدراسي`, body, box=>{
    box.style.maxWidth='640px';
    const hint = box.querySelector('#sc_hint');
    const upd = ()=>{ const miss = [!done.rep&&'التقرير', !done.arc&&'ملف الأرشيف'].filter(Boolean); hint.textContent = miss.length ? 'لم يُنزَّل بعد: '+miss.join('، ') : 'جاهز للإغلاق'; };
    box.querySelector('#sc_rep').onclick=()=>{ seasonPrintReport(s); done.rep=true; upd(); };
    box.querySelector('#sc_xl').onclick=()=>{ seasonExcel(s); done.xl=true; upd(); };
    box.querySelector('#sc_arc').onclick=()=>{ seasonArchiveFile(s); done.arc=true; upd(); };
    upd();
    box.querySelector('#sc_close').onclick=async()=>{
      if((!done.rep || !done.arc) && !confirm('لم تُنزّل التقرير أو ملف الأرشيف بعد. الإغلاق دون نسخة؟')) return;
      if(!confirm(`إغلاق الموسم ${s.name}؟\n\nتُقفل طلباته للتعديل والتقييم، ويمكن للمدير إعادة فتحه لاحقًا بسبب مسجّل.`)) return;
      s.status='closed'; s.closedAt=todayStr(); s.closedBy=currentUserName();
      s.summary = {programs:D.live.length, done:D.done.length, days:D.days, people:D.people};
      (s.log=s.log||[]).push({a:'إغلاق الموسم', at:todayStr(), by:currentUserName()});
      logAudit('season', {id:s.id, serial:'', title:'موسم '+s.name}, 'إغلاق الموسم', true);
      await saveState(); closeModal(); toast(`أُغلق الموسم ${s.name}`); after&&after();
    };
  });
}
/* تذكير في الرئيسية: موسم انتهى ولم يُغلق */
function seasonHomeBanner(){
  if(currentRole!=='admin') return '';
  const t = todayStr();
  const due = seasonsList().find(s=>s.status!=='closed' && s.to < t);
  if(due) return `<div class="ssn-banner">${icon('flag',15)} <span>انتهى الموسم الدراسي <b>${escapeHtml(due.name)}</b> — أغلقه ليُصدر التقرير الختامي ونسخة الأرشيف.</span>
    <button class="btn btn-primary" onclick="settingsTab='seasons';currentPage='settings';render();">إغلاق الموسم</button></div>`;
  if(!seasonsList().length) return `<div class="ssn-banner soft">${icon('calendar',15)} <span>لم يُعرَّف موسم دراسي بعد — عرّف الموسم الحالي من تقويم الوزارة.</span>
    <button class="btn btn-outline" onclick="settingsTab='seasons';currentPage='settings';render();">تعريف الموسم</button></div>`;
  return '';
}

/* ══════════════════════════════════════════════════════════════════
   قاعدة موحّدة لأرقام الأنشطة القرآنية في كل التقارير:
   الطلاب والمعلمون = العدد الأكبر لكل برنامج خلال الفترة (لا مجموع الأشهر)،
   ثم تُجمع البرامج (روح + الرحيق). الصفحات والأجزاء وأيام التنفيذ تُجمع.
   ══════════════════════════════════════════════════════════════════ */
function quranAgg(from, to){
  const recs = (state.quranActivities||[]).filter(x=>{
    const s = x.dateFrom || (x.month ? x.month+'-01' : ''), e = x.dateTo || (x.month ? x.month+'-28' : s);
    if(!s) return false;
    return (!from || e >= from) && (!to || s <= to);
  });
  const by = {};
  recs.forEach(x=>{ const p = x.programName||'—'; const b = by[p] = by[p] || {students:0, teachers:0};
    b.students = Math.max(b.students, Number(x.studentsCount)||0); b.teachers = Math.max(b.teachers, Number(x.teachersCount)||0); });
  const sum = k => recs.reduce((a,x)=>a+(Number(x[k])||0),0);
  return { records:recs.length, programs:Object.keys(by),
    students:Object.values(by).reduce((a,b)=>a+b.students,0), teachers:Object.values(by).reduce((a,b)=>a+b.teachers,0),
    memPages:sum('memPages'), memParts:sum('memParts'), revPages:sum('revPages'), revParts:sum('revParts'), execDays:sum('execDays') };
}
/* المصلى المتنقل يُعرض بسلاسله لا بأوامره */
function musallaAgg(list){
  const live = list.filter(isLiveOrder);
  return { series:new Set(live.map(o=>o.seriesId||o.id)).size,
    days:live.reduce((a,o)=>a+daysCount(o.date, orderEnd(o)),0),
    places:new Set(live.map(o=>o.schoolId).filter(Boolean)).size,
    people:live.reduce((a,o)=>a+(Number(o.participantsCount)||0),0) };
}
