/* ══════════════════════════════════════════════════════════════════
   النسخ السحابية اليومية — مستقلة عن أي جهاز
   • أول دخول في اليوم (مدير أو مستخدم) يحفظ لقطة كاملة من البيانات في
     مستندات مستقلة: appState/bk_<التاريخ>_p<n> + فهرس appState/bkidx
   • تُحفظ آخر 14 لقطة، وتُحذف الأقدم تلقائيًا
   • الاسترجاع من «الإعدادات ← إدارة البيانات ← النسخ السحابية» (للمدير)،
     وتُؤخذ لقطة «قبل الاسترجاع» تلقائيًا قبل أي استرجاع
   لا يحتاج تعديل قواعد Firestore: يقع تحت appState المسموح للأعضاء.
   ══════════════════════════════════════════════════════════════════ */
const CBK_KEEP = 14, CBK_CHUNK = 700000;
const CBK_IDX = () => getDb().collection('appState').doc('bkidx');
async function cbkIndex(){
  try{ const s = await CBK_IDX().get(); return (s.exists && Array.isArray(s.data().list)) ? s.data().list : []; }catch(e){ return null; }
}
function cbkSummary(o){ return { orders:(o.orders||[]).length, schools:(o.schools||[]).length, trainers:(o.trainers||[]).length }; }
async function cbkWrite(id, label){
  const col = getDb().collection('appState');
  const txt = JSON.stringify(state);
  const parts = Math.max(1, Math.ceil(txt.length / CBK_CHUNK));
  for(let i=0;i<parts;i++) await col.doc(`bk_${id}_p${i}`).set({chunk: txt.slice(i*CBK_CHUNK, (i+1)*CBK_CHUNK), i, at: Date.now()});
  const entry = Object.assign({ id, label: label||'', at: Date.now(), parts, bytes: txt.length,
    by: (currentUser && (currentUser.displayName||currentUser.username)) || currentRole || '' }, cbkSummary(state));
  /* تحديث الفهرس داخل Transaction حتى لا يمحو جهازان تحديث بعضهما */
  let drop = [];
  await getDb().runTransaction(async tx=>{
    const s = await tx.get(CBK_IDX());
    let list = (s.exists && Array.isArray(s.data().list)) ? s.data().list.filter(x=>x.id!==id) : [];
    list.push(entry); list.sort((a,b)=>b.at-a.at);
    drop = list.slice(CBK_KEEP); list = list.slice(0, CBK_KEEP);
    tx.set(CBK_IDX(), {list, updatedAt: Date.now()});
  });
  for(const d of drop) for(let i=0;i<(d.parts||1);i++) col.doc(`bk_${d.id}_p${i}`).delete().catch(()=>{});
  return entry;
}
async function cbkRead(entry){
  const col = getDb().collection('appState'); let txt = '';
  for(let i=0;i<entry.parts;i++){ const d = await col.doc(`bk_${entry.id}_p${i}`).get(); txt += (d.data()||{}).chunk || ''; }
  return JSON.parse(txt);
}
/* تُستدعى بعد الدخول: لقطة واحدة في اليوم من أي جهاز */
async function cloudBackupDaily(){
  try{
    if(!(currentRole==='admin' || currentRole==='user')) return;
    if(typeof __archMode!=='undefined' && __archMode) return;
    if(typeof __readFailed!=='undefined' && __readFailed) return;
    if(!state || !Array.isArray(state.orders)) return;
    const today = todayStr();
    try{ if(localStorage.getItem('cbk_day')===today) return; }catch(e){}
    const list = await cbkIndex(); if(list===null) return;
    if(!list.some(x=>x.id===today)) await cbkWrite(today, 'يومية');
    try{ localStorage.setItem('cbk_day', today); }catch(e){}
  }catch(e){ console.warn('cloud backup', e); }
}
function cbkWhen(at){ const d = new Date(at); return `${fmtDate(dateToISO(d))} <bdi dir="ltr">${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}</bdi>`; }
async function openCloudBackups(){
  showInfoModal(`${icon('shield',17)} النسخ السحابية اليومية`, `<div class="cbk"><div class="helper">جارٍ التحميل…</div></div>`, async box=>{
    box.style.maxWidth = '620px';
    const wrap = box.querySelector('.cbk');
    const draw = async ()=>{
      const list = await cbkIndex();
      if(list===null){ wrap.innerHTML = '<div class="pk-empty">تعذّر الاتصال بقاعدة البيانات.</div>'; return; }
      const isAdmin = currentRole==='admin';
      wrap.innerHTML = `<p class="helper" style="line-height:1.9">تُحفظ لقطة كاملة من البيانات تلقائيًا مع أول دخول كل يوم، من أي جهاز، وتبقى آخر ${CBK_KEEP} لقطة.
          ${isAdmin?'قبل أي استرجاع تُحفظ لقطة «قبل الاسترجاع» من البيانات الحالية.':''}</p>
        ${list.length ? `<div class="table-wrap" style="max-height:58vh;overflow:auto"><table><thead><tr><th>التاريخ</th><th>النوع</th><th>الطلبات</th><th>الجهات</th><th>المقدّمون</th><th>الحجم</th><th></th></tr></thead><tbody>
          ${list.map(x=>`<tr><td>${cbkWhen(x.at)}</td><td>${escapeHtml(x.label||'')}${x.by?`<small style="display:block;opacity:.7">${escapeHtml(x.by)}</small>`:''}</td>
            <td>${x.orders}</td><td>${x.schools}</td><td>${x.trainers}</td><td><bdi dir="ltr">${fmtKB(x.bytes)}</bdi></td>
            <td style="white-space:nowrap"><button class="pk-btn" data-dl="${x.id}" title="تنزيل ملف JSON">${icon('download',14)}</button>
              ${isAdmin?`<button class="pk-btn" data-rs="${x.id}">${icon('refresh',14)} استرجاع</button>`:''}</td></tr>`).join('')}
          </tbody></table></div>` : '<div class="pk-empty">لا توجد لقطات بعد — تُحفظ أول لقطة مع الدخول القادم.</div>'}
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px">
          <button class="pk-btn pri" id="cbk_now">${icon('shield',15)} حفظ لقطة الآن</button></div>`;
      wrap.querySelector('#cbk_now').onclick = async ()=>{ toast('جارٍ الحفظ…'); try{ await cbkWrite(todayStr()+'-'+Date.now().toString(36), 'يدوية'); toast('حُفظت اللقطة'); draw(); }catch(e){ toast('تعذّر الحفظ: '+(e.message||e)); } };
      wrap.querySelectorAll('[data-dl]').forEach(b=>b.onclick = async ()=>{
        const x = list.find(y=>y.id===b.dataset.dl); try{
          const data = await cbkRead(x);
          const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
          a.download = `نسخة-سحابية-${x.id}.json`; a.click(); URL.revokeObjectURL(a.href);
        }catch(e){ toast('تعذّر التنزيل: '+(e.message||e)); } });
      wrap.querySelectorAll('[data-rs]').forEach(b=>b.onclick = async ()=>{
        const x = list.find(y=>y.id===b.dataset.rs);
        if(!confirm(`استرجاع لقطة ${x.id} (${x.orders} طلب)؟\nستُستبدل البيانات الحالية بها، وتُحفظ قبلها لقطة «قبل الاسترجاع» يمكنك الرجوع إليها.`)) return;
        try{
          const data = await cbkRead(x);
          if(!data || !Array.isArray(data.orders)){ toast('اللقطة غير صالحة'); return; }
          await cbkWrite(todayStr()+'-pre-'+Date.now().toString(36), 'قبل الاسترجاع');
          state = data; await saveState(); toast('تم الاسترجاع'); closeModal(); render();
        }catch(e){ toast('تعذّر الاسترجاع: '+(e.message||e)); }
      });
    };
    draw();
  });
}
/* تشغيل بعد الدخول دون تعطيل أي شيء */
(function(){
  if(typeof autoOnLogin!=='function') return;
  const _a = autoOnLogin;
  autoOnLogin = async function(){ const r = await _a.apply(this, arguments); setTimeout(cloudBackupDaily, 4000); return r; };
})();
