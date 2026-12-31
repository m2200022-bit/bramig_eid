/* صندوق طلبات الحجز وكتالوج البرامج — حزمة admin */


/* ══════ الإعدادات ← الكتالوج والمواعيد ══════ */
function renderCatalogTab(c){
  const P = catPrograms(false), cfg = bkCfg();
  const fName = id=>{ const f=(state.fields||[]).find(x=>x.id===id); return f?f.name:'—'; };
  const pName = id=>{ const f=(state.programTypes||[]).find(x=>x.id===id); return f?f.name:'—'; };
  const link = location.origin + location.pathname.replace(/[^/]*$/, '') + 'book.html';
  c.innerHTML = `
  <div class="card bk-set">
    <div class="bk-h"><h2>${icon('layers',17)} كتالوج البرامج</h2>
      <span class="sp"><button class="btn btn-outline btn-sm" id="cat_import">${icon('download',14)} استيراد من الفعاليات السابقة</button>
      <button class="btn btn-primary btn-sm" id="cat_add">${icon('plus',14)} برنامج جديد</button></span></div>
    <p class="helper">كل برنامج له مدة وفئة مستهدفة ومقدّمون مؤهلون. يُستخدم في «طلب فعالية جديد» لتعبئة البيانات واقتراح المواعيد المتاحة، ويظهر للجهات في بوابة الحجز.</p>
    ${P.length ? `<div class="bk-scroll"><table class="bk-tbl"><thead><tr><th>البرنامج</th><th>المجال / المسار</th><th>المدة</th><th>الفئة</th><th>المقدّمون</th><th>في البوابة</th><th></th></tr></thead><tbody>
      ${P.map(p=>`<tr class="${p.active===false?'off':''}"><td><b>${escapeHtml(p.name)}</b>${p.desc?`<small>${escapeHtml(p.desc)}</small>`:''}</td>
        <td>${escapeHtml(fName(p.fieldId))}<small>${escapeHtml(pName(p.programTypeId))}</small></td>
        <td class="nw">${durTxt(p.dur)}</td><td>${escapeHtml(p.audience||'—')}${p.max?`<small>حتى ${p.max} مستفيد</small>`:''}</td>
        <td>${(p.trainerIds||[]).length ? (p.trainerIds||[]).map(id=>{const t=state.trainers.find(x=>x.id===id);return t?`<span class="bk-chip">${escapeHtml(t.name)}</span>`:'';}).join('') : '<small>كل المقدّمين</small>'}</td>
        <td>${p.active===false?'<span class="badge">موقوف</span>':p.pub===false?'<span class="badge">داخلي</span>':'<span class="badge ok">ظاهر</span>'}</td>
        <td class="nw"><button class="btn btn-outline btn-sm" data-ed="${p.id}">${icon('edit',13)} تعديل</button></td></tr>`).join('')}
    </tbody></table></div>` : `<div class="pk-empty">${icon('layers',28)}<div>لا توجد برامج بعد — أضف برنامجًا أو استورد من الفعاليات السابقة</div></div>`}
  </div>

  <div class="card bk-set">
    <div class="bk-h"><h2>${icon('clock',17)} ساعات عمل المقدّمين</h2>
      <span class="sp"><button class="btn btn-primary btn-sm" id="wk_save">${icon('save',14)} حفظ الساعات</button></span></div>
    <p class="helper">تُحسب المواعيد المتاحة من هذه الساعات، مع الحد الأقصى للفعاليات في اليوم ووقت التنقّل بين فعاليتين.</p>
    <div class="bk-scroll"><table class="bk-tbl wk"><thead><tr><th>المقدّم</th><th>أيام العمل</th><th>من</th><th>إلى</th><th>أقصى/يوم</th><th>تنقّل (دقيقة)</th></tr></thead><tbody>
      ${(state.trainers||[]).filter(t=>t&&t.name).map(t=>{ const w=trWork(t); return `<tr data-tw="${t.id}"><td><b>${escapeHtml(t.name)}</b></td>
        <td><span class="wk-days">${DAY_AR.map((d,i)=>`<label class="${w.days.includes(i)?'on':''}"><input type="checkbox" value="${i}" ${w.days.includes(i)?'checked':''}>${d.replace('ال','').slice(0,3)}</label>`).join('')}</span></td>
        <td><input type="time" class="wk-f" value="${w.from}"></td><td><input type="time" class="wk-t" value="${w.to}"></td>
        <td><input type="number" class="wk-m" min="1" max="8" value="${w.max}"></td><td><input type="number" class="wk-b" min="0" max="180" step="5" value="${w.buffer}"></td></tr>`; }).join('')}
    </tbody></table></div>
  </div>

  <div class="card bk-set">
    <div class="bk-h"><h2>${icon('globe',17)} بوابة الحجز للجهات</h2>
      <span class="sp"><label class="bk-sw"><input type="checkbox" id="bk_on" ${cfg.enabled?'checked':''}> <b>${cfg.enabled?'مفعّلة':'متوقفة'}</b></label></span></div>
    <p class="helper">تختار الجهة البرنامج وترى المواعيد المتاحة فقط وترسل طلبها، فيصلك في «طلبات الحجز» لتعتمده بضغطة فيتحول إلى أمر تكليف. لا تظهر في البوابة أي بيانات داخلية — فقط البرامج وأسماء المقدّمين والأوقات المتاحة.</p>
    <div class="bk-grid">
      <label>أقل مدة قبل الموعد (أيام)<input type="number" id="bk_lead" min="0" max="30" value="${cfg.lead}"></label>
      <label>أقصى مدة للحجز مقدّمًا (أيام)<input type="number" id="bk_hor" min="7" max="180" value="${cfg.horizon}"></label>
      <label class="w">ملاحظة تظهر للجهات<input id="bk_note" value="${escapeHtml(cfg.note||'')}" placeholder="مثال: يُرجى الحجز قبل أسبوع على الأقل"></label>
    </div>
    <div class="bk-link"><span dir="ltr">${escapeHtml(link)}</span>
      <button class="btn btn-outline btn-sm" id="bk_copy">${icon('copy',14)} نسخ الرابط</button>
      <a class="btn btn-outline btn-sm" href="${escapeHtml(link)}" target="_blank" rel="noopener">${icon('eye',14)} فتح البوابة</a>
      <button class="btn btn-primary btn-sm" id="bk_save">${icon('refresh',14)} حفظ ونشر المواعيد</button></div>
    <div class="helper" id="bk_st">${state.bookingPublishedAt?`آخر نشر للمواعيد: ${new Date(state.bookingPublishedAt).toLocaleString('en-GB')}`:'لم تُنشر المواعيد بعد'} — تُحدَّث تلقائيًا بعد كل حفظ في النظام.</div>
  </div>`;
  c.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>openProgramModal(b.dataset.ed));
  c.querySelector('#cat_add').onclick = ()=>openProgramModal(null);
  c.querySelector('#cat_import').onclick = importProgramsFromOrders;
  c.querySelectorAll('.wk-days input').forEach(i=>i.onchange=()=>i.parentElement.classList.toggle('on', i.checked));
  c.querySelector('#wk_save').onclick = async ()=>{
    c.querySelectorAll('[data-tw]').forEach(r=>{ const t=state.trainers.find(x=>x.id===r.dataset.tw); if(!t) return;
      t.work = { days:[...r.querySelectorAll('.wk-days input:checked')].map(i=>+i.value), from:r.querySelector('.wk-f').value||WORK_DEFAULT.from,
        to:r.querySelector('.wk-t').value||WORK_DEFAULT.to, max:+r.querySelector('.wk-m').value||2, buffer:+r.querySelector('.wk-b').value||0 }; });
    await saveState(); toast('تم حفظ ساعات العمل');
  };
  c.querySelector('#bk_on').onchange = e=>{ e.target.nextElementSibling.textContent = e.target.checked?'مفعّلة':'متوقفة'; };
  c.querySelector('#bk_copy').onclick = ()=>navigator.clipboard.writeText(link).then(()=>toast('تم نسخ رابط البوابة'));
  c.querySelector('#bk_save').onclick = async ()=>{
    state.booking = { enabled:c.querySelector('#bk_on').checked, lead:+c.querySelector('#bk_lead').value||0, horizon:+c.querySelector('#bk_hor').value||60, note:c.querySelector('#bk_note').value.trim() };
    await saveState(); const ok = await publishBookingSnapshot(true);
    toast(ok ? 'تم الحفظ ونشر المواعيد في البوابة' : 'تم الحفظ — تعذّر النشر الآن'); render();
  };
}
function openProgramModal(id){
  const p = id ? catProg(id) : {id:uid(), name:'', desc:'', fieldId:'', programTypeId:'', dur:60, audience:'', max:0, trainerIds:[], pub:true, active:true};
  const isNew = !id;
  showInfoModal(`${icon('layers',17)} ${isNew?'برنامج جديد':'تعديل برنامج'}`, `<div class="bk-form">
    <label class="w">اسم البرنامج *<input id="pm_name" value="${escapeHtml(p.name)}" placeholder="مثال: ورشة القيم"></label>
    <label class="w">وصف مختصر (يظهر للجهات)<input id="pm_desc" value="${escapeHtml(p.desc||'')}"></label>
    <label>المجال<select id="pm_field"><option value="">—</option>${(state.fields||[]).map(f=>`<option value="${f.id}" ${f.id===p.fieldId?'selected':''}>${escapeHtml(f.name)}</option>`).join('')}</select></label>
    <label>اسم النشاط / البرنامج<select id="pm_pt"><option value="">—</option>${(state.programTypes||[]).map(f=>`<option value="${f.id}" ${f.id===p.programTypeId?'selected':''}>${escapeHtml(f.name)}</option>`).join('')}</select></label>
    <label>المدة<select id="pm_dur">${DUR_OPTS.map(d=>`<option value="${d}" ${+p.dur===d?'selected':''}>${durTxt(d)}</option>`).join('')}</select></label>
    <label>الفئة المستهدفة<input id="pm_aud" value="${escapeHtml(p.audience||'')}" placeholder="مثال: طلاب المرحلة الإعدادية"></label>
    <label>أقصى عدد مستفيدين<input id="pm_max" type="number" min="0" value="${p.max||''}" placeholder="بلا حد"></label>
    <div class="w"><span class="lb">المقدّمون المؤهلون (بلا اختيار = الكل)</span><div class="bk-checks">
      ${(state.trainers||[]).filter(t=>t&&t.name).map(t=>`<label class="${(p.trainerIds||[]).includes(t.id)?'on':''}"><input type="checkbox" value="${t.id}" ${(p.trainerIds||[]).includes(t.id)?'checked':''}>${escapeHtml(t.name)}</label>`).join('')}</div></div>
    <label class="ck"><input type="checkbox" id="pm_pub" ${p.pub!==false?'checked':''}> يظهر في بوابة الحجز للجهات</label>
    <label class="ck"><input type="checkbox" id="pm_act" ${p.active!==false?'checked':''}> البرنامج فعّال</label>
    <div class="w acts"><button class="btn btn-primary" id="pm_save">${icon('save',15)} حفظ</button>
      ${isNew?'':`<button class="btn btn-outline" id="pm_del">${icon('trash',15)} حذف البرنامج من الكتالوج</button>`}</div></div>`, box=>{
    box.style.maxWidth = '640px';
    box.querySelectorAll('.bk-checks input').forEach(i=>i.onchange=()=>i.parentElement.classList.toggle('on', i.checked));
    box.querySelector('#pm_save').onclick = async ()=>{
      const name = box.querySelector('#pm_name').value.trim(); if(!name){ toast('اكتب اسم البرنامج'); return; }
      Object.assign(p, { name, desc:box.querySelector('#pm_desc').value.trim(), fieldId:box.querySelector('#pm_field').value, programTypeId:box.querySelector('#pm_pt').value,
        dur:+box.querySelector('#pm_dur').value, audience:box.querySelector('#pm_aud').value.trim(), max:+box.querySelector('#pm_max').value||0,
        trainerIds:[...box.querySelectorAll('.bk-checks input:checked')].map(i=>i.value), pub:box.querySelector('#pm_pub').checked, active:box.querySelector('#pm_act').checked });
      if(isNew) state.programs = (state.programs||[]).concat([p]);
      await saveState(); closeModal(); toast('تم حفظ البرنامج'); render();
    };
    const del = box.querySelector('#pm_del');
    if(del) del.onclick = async ()=>{ if(!confirm('حذف البرنامج من الكتالوج؟ (لا يؤثر على الفعاليات المسجّلة)')) return;
      state.programs = (state.programs||[]).filter(x=>x.id!==p.id); await saveState(); closeModal(); render(); };
  });
}
async function importProgramsFromOrders(){
  const have = new Set(catPrograms(false).map(p=>_pnz(p.name)));
  const g = {};
  (state.orders||[]).filter(o=>isLiveOrder(o) && o.title).forEach(o=>{
    const k = _pnz(o.title); if(have.has(k)) return;
    const a=tMin(o.timeFrom), b=tMin(o.timeTo);
    (g[k] = g[k] || {name:o.title.trim(), n:0, fields:{}, pts:{}, durs:{}, trs:{}}).n++;
    g[k].fields[o.fieldId]=(g[k].fields[o.fieldId]||0)+1; g[k].pts[o.programTypeId]=(g[k].pts[o.programTypeId]||0)+1;
    if(a!=null && b!=null && b>a){ const d = Math.round((b-a)/15)*15; g[k].durs[d]=(g[k].durs[d]||0)+1; }
    (o.trainerIds||[]).forEach(t=>g[k].trs[t]=(g[k].trs[t]||0)+1);
  });
  const top = o => Object.entries(o).sort((x,y)=>y[1]-x[1])[0];
  const list = Object.values(g).filter(x=>x.n>=2).sort((a,b)=>b.n-a.n).slice(0,40);
  if(!list.length){ toast('لا توجد فعاليات متكررة جديدة للاستيراد'); return; }
  if(!confirm(`سيُضاف ${list.length} برنامجًا إلى الكتالوج من عناوين الفعاليات المتكررة (مرتين فأكثر)، مع المجال والمسار والمدة والمقدّمين الأكثر استخدامًا.\nيمكنك تعديلها أو حذفها بعد ذلك. متابعة؟`)) return;
  state.programs = (state.programs||[]).concat(list.map(x=>({ id:uid(), name:x.name, desc:'', fieldId:(top(x.fields)||[''])[0]||'', programTypeId:(top(x.pts)||[''])[0]||'',
    dur:+((top(x.durs)||[60])[0])||60, audience:'', max:0, trainerIds:Object.keys(x.trs).filter(t=>state.trainers.some(y=>y.id===t)), pub:true, active:true })));
  await saveState(); toast(`أُضيف ${list.length} برنامجًا`); render();
}
async function openBookingInbox(tab){
  tab = tab || 'new';
  let list = __bkNew;
  if(tab!=='new'){
    try{ const s = await getDb().collection('bookingRequests').where('status','==',tab).limit(60).get();
      list = s.docs.map(d=>Object.assign({_id:d.id}, d.data())).sort((a,b)=>(b.decidedAt||b.createdAt||0)-(a.decidedAt||a.createdAt||0)); }
    catch(e){ list = []; toast('تعذّر تحميل الطلبات'); }
  }
  const prog = r=>{ const p=catProg(r.programId); return p ? p.name : (r.programName||'—'); };
  const sch = r=>{ const s=(state.schools||[]).find(x=>x.id===r.schoolId); return s ? s.name : (r.schoolName||'—'); };
  const trn = id=>{ const t=(state.trainers||[]).find(x=>x.id===id); return t?t.name:''; };
  showInfoModal(`${icon('inbox',17)} طلبات الحجز من الجهات`, `<div class="bki">
    <div class="pk-seg bki-tabs">${[['new','بانتظار الاعتماد'],['approved','معتمدة'],['rejected','مرفوضة']].map(t=>`<button type="button" data-tab="${t[0]}" class="${tab===t[0]?'on':''}">${t[1]}${t[0]==='new'?` (${__bkNew.length})`:''}</button>`).join('')}</div>
    ${!list.length ? `<div class="pk-empty">${icon('inbox',28)}<div>لا توجد طلبات هنا</div></div>` : list.map(r=>`<div class="bki-c">
      <div class="t"><b>${escapeHtml(prog(r))}</b><span class="when">${icon('calendar',13)} ${escapeHtml(dayNameOf(r.date||''))} ${fmtDate(r.date||'')} · <span dir="ltr">${escapeHtml(r.timeFrom||'')}${r.timeTo?'–'+escapeHtml(r.timeTo):''}</span></span></div>
      <div class="g"><span>${icon('school',13)} ${escapeHtml(sch(r))}</span><span>${icon('user',13)} ${escapeHtml(r.contact||'—')}</span>
        ${r.phone?`<span>${evPhone(r.phone)}</span>`:''}${r.count?`<span>${icon('users',13)} ${escapeHtml(String(r.count))} مستفيد</span>`:''}
        ${r.trainerId?`<span>${icon('user',13)} المقدّم المفضّل: ${escapeHtml(trn(r.trainerId)||'—')}</span>`:''}
        ${r.alt?`<span>${icon('clock',13)} موعد بديل: ${escapeHtml(r.alt)}</span>`:''}</div>
      ${r.note?`<div class="n">${escapeHtml(r.note)}</div>`:''}
      <div class="m">أُرسل ${r.createdAt?new Date(r.createdAt).toLocaleString('en-GB'):''}${r.status==='approved'?` · اعتُمد أمر التكليف رقم <b>${escapeHtml(String(r.orderSerial||''))}</b>`:''}${r.status==='rejected'?` · سبب الرفض: ${escapeHtml(r.reason||'—')}`:''}${r.decidedBy?` · بواسطة ${escapeHtml(r.decidedBy)}`:''}</div>
      ${r.status==='new'?`<div class="a"><button class="btn btn-primary btn-sm" data-ok="${r._id}">${icon('checkCircle',14)} اعتماد وإنشاء أمر تكليف</button>
        <button class="btn btn-outline btn-sm" data-no="${r._id}">${icon('x',14)} رفض</button></div>`:''}
    </div>`).join('')}</div>`, box=>{
    box.style.maxWidth = '720px';
    box.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{ closeModal(); openBookingInbox(b.dataset.tab); });
    box.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>{
      const r = list.find(x=>x._id===b.dataset.ok); if(!r) return;
      const p = catProg(r.programId);
      window.__prefill = { programId:r.programId, title:p?p.name:r.programName, date:r.date, timeFrom:r.timeFrom, timeTo:r.timeTo, count:r.count,
        schoolId:(state.schools||[]).some(s=>s.id===r.schoolId)?r.schoolId:'', schoolName:sch(r), trainerId:r.trainerId, contact:r.contact, phone:r.phone,
        note:[r.note, `طلب من بوابة الحجز — ${r.contact||''} ${r.phone||''}${r.schoolId?'':' — الجهة: '+(r.schoolName||'')}`].filter(Boolean).join('\n') };
      window.__bookingReqId = r._id;
      closeModal(); editingOrderId = null; currentPage = 'newOrder'; render();
    });
    box.querySelectorAll('[data-no]').forEach(b=>b.onclick=async ()=>{
      const why = prompt('سبب الرفض (يظهر للجهة عند متابعة طلبها):', 'الموعد غير متاح، يُرجى اختيار موعد آخر'); if(why===null) return;
      try{ await getDb().collection('bookingRequests').doc(b.dataset.no).update({status:'rejected', reason:why.trim(), decidedAt:Date.now(), decidedBy:curUserName()});
        logAudit('booking', null, `رفض طلب حجز: ${why}`, true); toast('تم رفض الطلب'); closeModal(); openBookingInbox('new'); }
      catch(e){ toast('تعذّر التحديث: '+(e.code||e.message)); }
    });
  });
}