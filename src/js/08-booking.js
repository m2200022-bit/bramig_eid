/* ══════════════════════════════════════════════════════════════════
   الحجوزات: كتالوج البرامج + ساعات عمل المقدّمين + المواعيد المتاحة
   + بوابة حجز للجهات (bookingPublic / bookingRequests) + صندوق الاعتماد
   ══════════════════════════════════════════════════════════════════ */
const WORK_DEFAULT = { days:[0,1,2,3,4], from:'07:30', to:'13:30', max:2, buffer:30 };
const DUR_OPTS = [30,45,60,90,120,150,180,240];
const DAY_AR = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
function tMin(s){ const m = /^(\d{1,2}):(\d{2})/.exec(String(s||'')); return m ? (+m[1])*60 + (+m[2]) : null; }
function tStr(n){ n = Math.max(0, Math.min(1439, n|0)); return String(Math.floor(n/60)).padStart(2,'0') + ':' + String(n%60).padStart(2,'0'); }
function durTxt(m){ m=+m||0; const h=Math.floor(m/60), r=m%60; return (h?`${h} ساعة`:'') + (h&&r?' و':'') + (r?`${r} دقيقة`:'') || '—'; }
function trWork(t){ return Object.assign({}, WORK_DEFAULT, (t&&t.work)||{}); }
function bkCfg(){ return Object.assign({enabled:false, lead:3, horizon:60, note:''}, state.booking||{}); }
function catPrograms(onlyActive){ return (state.programs||[]).filter(p=>!onlyActive || p.active!==false); }
function catProg(id){ return (state.programs||[]).find(p=>p.id===id); }

/* ── فترات انشغال مقدّم في يوم (دقائق)؛ فعالية بلا وقت = اليوم كله ── */
function trBusy(tid, d, excludeId){
  return (state.orders||[]).filter(o=>isLiveOrder(o) && o.date && o.id!==excludeId && (o.trainerIds||[]).includes(tid) && d>=o.date && d<=orderEnd(o))
    .map(o=>{ const a=tMin(o.timeFrom), b=tMin(o.timeTo); return (a==null) ? [0,1440] : [a, b==null||b<=a ? a+60 : b]; });
}
/* ── قلب الحجز: المواعيد المتاحة (يُستخدم في النظام وبنسخة مطابقة في صفحة الحجز) ── */
function slotEngine(day, dur, trainers, busyOf, isLeave, opt){
  opt = opt||{}; const step = opt.step || 30, out = [];
  const dw = new Date(day+'T00:00:00').getDay();
  for(const t of trainers){
    const w = Object.assign({}, WORK_DEFAULT, t.work||{});
    if(!(w.days||[]).includes(dw) || isLeave(t.id, day)) continue;
    const busy = busyOf(t.id, day);
    if(busy.length >= (+w.max||2)) continue;
    const s = tMin(w.from), e = tMin(w.to), buf = +w.buffer||0, starts = [];
    if(s==null || e==null) continue;
    for(let x=s; x+dur<=e; x+=step){
      if(busy.every(([a,b])=> x+dur+buf <= a || x >= b+buf)) starts.push(x);
    }
    if(starts.length) out.push({tid:t.id, name:t.name, starts});
  }
  return out;
}
function slotsFor(day, dur, tids, excludeId){
  const trs = (state.trainers||[]).filter(t=>t && t.name && (!tids || !tids.length || tids.includes(t.id))).map(t=>({id:t.id, name:t.name, work:trWork(t)}));
  return slotEngine(day, dur, trs, (tid,d)=>trBusy(tid,d,excludeId), (tid,d)=>!!trainerLeaveOn(tid,d,d));
}

/* ══════ تعزيز نموذج الطلب: اختيار من الكتالوج + المواعيد المتاحة ══════ */
function catalogEnhanceForm(sub){
  if(!sub || sub.querySelector('#catPick')) return;
  const $ = id=>sub.querySelector('#'+id) || document.getElementById(id);
  const title = $('f_title'); if(!title) return;
  const editing = editingOrderId ? state.orders.find(o=>o.id===editingOrderId) : null;
  const P = catPrograms(true);
  const wrap = document.createElement('div'); wrap.className = 'cat-pick'; wrap.id = 'catPick';
  wrap.innerHTML = `<span class="lb">${icon('layers',15)} من الكتالوج</span>
    <select id="catSel" aria-label="اختيار برنامج من الكتالوج"><option value="">${P.length?'— اختر برنامجًا لتعبئة البيانات تلقائيًا —':'لا توجد برامج في الكتالوج (الإعدادات ← كتالوج البرامج)'}</option>
      ${P.map(p=>`<option value="${p.id}" ${editing&&editing.programId===p.id?'selected':''}>${escapeHtml(p.name)} · ${durTxt(p.dur)}</option>`).join('')}</select>
    <span class="cat-info" id="catInfo"></span>`;
  const anchor = title.closest('.card') || title.closest('table') || title.parentElement;
  anchor.parentElement.insertBefore(wrap, anchor);
  const slotsBox = document.createElement('div'); slotsBox.className = 'cat-slots'; slotsBox.id = 'catSlots'; slotsBox.hidden = true;
  const avail = $('wzDateAvail'); const dateEl = $('f_date');
  (avail || (dateEl && (dateEl.closest('.card')||dateEl.parentElement)))?.insertAdjacentElement('afterend', slotsBox);
  const set = (id, v)=>{ const el=$(id); if(!el || v==null) return; el.value = v; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); };
  const curProg = ()=>catProg($('catSel').value);
  window.__catProgId = editing ? (editing.programId||'') : '';
  function info(){ const p = curProg();
    $('catInfo').innerHTML = p ? `<span>${icon('clock',13)} ${durTxt(p.dur)}</span>${p.audience?`<span>${icon('users',13)} ${escapeHtml(p.audience)}</span>`:''}${p.max?`<span>حتى ${p.max} مستفيد</span>`:''}` : ''; }
  $('catSel').onchange = ()=>{
    const p = curProg(); window.__catProgId = p ? p.id : '';
    if(p){ set('f_title', p.name); if(p.fieldId) set('f_field', p.fieldId); if(p.programTypeId) set('f_ptype', p.programTypeId); }
    info(); slots();
  };
  function slots(){
    const p = curProg(), d = (($('f_date')||{}).value)||'';
    if(!p || !d){ slotsBox.hidden = true; return; }
    const S = slotsFor(d, +p.dur||60, p.trainerIds, editing&&editing.id);
    slotsBox.hidden = false;
    slotsBox.innerHTML = `<div class="h">${icon('clock',14)} المواعيد المتاحة لـ«${escapeHtml(p.name)}» يوم ${escapeHtml(dayNameOf(d))} ${fmtDate(d)} <small>(${durTxt(p.dur)})</small></div>
      ${S.length ? S.map(r=>`<div class="r"><b>${escapeHtml(r.name)}</b><span>${r.starts.map(x=>`<button type="button" data-st="${x}" data-tid="${r.tid}">${tStr(x)}</button>`).join('')}</span></div>`).join('')
        : `<div class="none">${icon('alert',14)} لا توجد مواعيد متاحة في هذا اليوم — جرّب يومًا آخر</div>`}`;
    slotsBox.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{
      const st = +b.dataset.st; set('f_timeFrom', tStr(st)); set('f_timeTo', tStr(st + (+p.dur||60)));
      const cb = Array.from(sub.querySelectorAll('#trainerChipList input')).find(c=>c.value===b.dataset.tid);
      if(cb && !cb.checked) cb.click();
      slotsBox.querySelectorAll('[data-st]').forEach(x=>x.classList.toggle('on', x===b));
      toast(`تم اختيار ${tStr(st)} مع ${r_name(b.dataset.tid)}`);
    });
  }
  const r_name = tid=>{ const t=state.trainers.find(x=>x.id===tid); return t?t.name:''; };
  ['f_date','f_dateTo'].forEach(id=>{ const el=$(id); if(el) el.addEventListener('change', ()=>setTimeout(slots, 50)); });
  const tf = $('f_timeFrom');
  if(tf) tf.addEventListener('change', ()=>{ const p=curProg(), a=tMin(tf.value), to=$('f_timeTo');
    if(p && a!=null && to && !to.value) set('f_timeTo', tStr(a + (+p.dur||60))); });
  info(); slots();
  /* تعبئة من طلب حجز معتمد */
  const pf = window.__prefill; window.__prefill = null;
  if(pf && !editing){
    if(pf.programId && catProg(pf.programId)){ $('catSel').value = pf.programId; $('catSel').dispatchEvent(new Event('change')); }
    if(pf.title) set('f_title', pf.title);
    if(pf.date) set('f_date', pf.date);
    if(pf.timeFrom) set('f_timeFrom', pf.timeFrom); if(pf.timeTo) set('f_timeTo', pf.timeTo);
    if(pf.count) set('f_count', pf.count);
    if(pf.schoolId){ set('f_school', pf.schoolId); }
    if(pf.note) set('f_reqNote', pf.note);
    setTimeout(()=>{ if(pf.trainerId){ const cb = Array.from(sub.querySelectorAll('#trainerChipList input')).find(c=>c.value===pf.trainerId); if(cb && !cb.checked) cb.click(); } }, 150);
    const bar = document.createElement('div'); bar.className = 'bk-from';
    bar.innerHTML = `${icon('inbox',15)} هذا الطلب من بوابة الحجز: <b>${escapeHtml(pf.contact||'')}</b> ${pf.phone?`<span dir="ltr">${escapeHtml(pf.phone)}</span>`:''} — ${escapeHtml(pf.schoolName||'')}. راجع البيانات ثم احفظ لاعتماده.`;
    wrap.parentElement.insertBefore(bar, wrap);
  }
}
(function(){
  if(typeof renderOrderForm !== 'function') return;
  const _rof = renderOrderForm;
  renderOrderForm = function(sub){ const r = _rof.apply(this, arguments); try{ catalogEnhanceForm(sub); }catch(e){ console.warn('catalog form', e); } return r; };
})();

/* ══════ نشر المواعيد للبوابة العامة (بلا أي بيانات داخلية) ══════ */
function bookingSnapshot(){
  const cfg = bkCfg(), today = todayStr(), end = addDaysISO(today, (+cfg.horizon||60) + 1);
  const trs = (state.trainers||[]).filter(t=>t && t.name);
  const busy = [], leaves = [], blocked = [];
  (state.orders||[]).filter(o=>isLiveOrder(o) && o.date && orderEnd(o)>=today && o.date<=end).forEach(o=>{
    (o.trainerIds||[]).forEach(t=>busy.push({t, d1:o.date, d2:orderEnd(o), f:o.timeFrom||'', to:o.timeTo||''})); });
  for(let d=today, g=0; d<=end && g<200; d=addDaysISO(d,1), g++){
    trs.forEach(t=>{ if(trainerLeaveOn(t.id,d,d)) leaves.push({t:t.id, d}); });
    try{ if(checkAcademicDate(d,d).some(x=>x.level==='block')) blocked.push(d); }catch(e){}
  }
  const ptName = id=>{ const f=(state.programTypes||[]).find(x=>x.id===id); return f?f.name:''; };
  const fdName = id=>{ const f=(state.fields||[]).find(x=>x.id===id); return f?f.name:''; };
  return {
    v:1, updatedAt: Date.now(), enabled: !!cfg.enabled, lead:+cfg.lead||0, horizon:+cfg.horizon||60, note: cfg.note||'',
    org: (state.printHeader && state.printHeader.line2) || state.orgName || '',
    programs: catPrograms(true).filter(p=>p.pub!==false).map(p=>({id:p.id, name:p.name, desc:p.desc||'', path:ptName(p.programTypeId), field:fdName(p.fieldId),
      dur:+p.dur||60, aud:p.audience||'', max:+p.max||0, trs:p.trainerIds||[]})),
    trainers: trs.map(t=>({id:t.id, name:t.name, work:trWork(t)})),
    busy, leaves, blocked,
    schools: (state.schools||[]).map(s=>({id:s.id, name:s.name})).sort((a,b)=>a.name.localeCompare(b.name,'ar')),
    placeTypes: (state.placeTypes||[]).map(p=>p.name),
  };
}
let __bkPubT = null;
async function publishBookingSnapshot(force){
  try{
    if(__archMode || !(currentRole==='admin' || currentRole==='user')) return false;
    if(!(firebase.auth && fbAuth().currentUser)) return false;
    if(!force && !(state.booking && state.booking.enabled) && !state.bookingPublishedAt) return false;
    const snap = bookingSnapshot();
    await getDb().collection('bookingPublic').doc('catalog').set({json: JSON.stringify(snap), updatedAt: snap.updatedAt});
    state.bookingPublishedAt = snap.updatedAt;
    return true;
  }catch(e){ console.warn('publish booking', e); return false; }
}
(function(){
  if(typeof saveState !== 'function') return;
  const _ss = saveState;
  saveState = function(){ const r = _ss.apply(this, arguments); clearTimeout(__bkPubT); __bkPubT = setTimeout(()=>publishBookingSnapshot(false), 4000); return r; };
})();

/* ══════ صندوق طلبات الحجز ══════ */
let __bkNew = [], __bkUnsub = null, __bkSeen = -1;
function bookingWatch(){
  if(__bkUnsub || !(currentRole==='admin' || currentRole==='user')) return;
  try{
    __bkUnsub = getDb().collection('bookingRequests').where('status','==','new').onSnapshot(s=>{
      __bkNew = s.docs.map(d=>Object.assign({_id:d.id}, d.data())).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
      document.querySelectorAll('.bk-badge').forEach(b=>{ b.textContent = __bkNew.length; b.hidden = !__bkNew.length; });
      if(__bkSeen>=0 && __bkNew.length > __bkSeen) toast(`${icon('inbox',14)} طلب حجز جديد من بوابة الجهات`);
      if(__bkSeen<0 && __bkNew.length) setTimeout(()=>toast(`لديك ${__bkNew.length} طلب حجز بانتظار الاعتماد`), 2500);
      __bkSeen = __bkNew.length;
    }, e=>{ console.warn('booking watch', e && e.code); __bkUnsub = null; });
  }catch(e){ console.warn(e); }
}
function bookingStop(){ try{ if(__bkUnsub) __bkUnsub(); }catch(e){} __bkUnsub = null; __bkSeen = -1; __bkNew = []; }
async function bookingMarkApproved(reqId, order){
  try{ await getDb().collection('bookingRequests').doc(reqId).update({status:'approved', orderSerial:order.serial, orderId:order.id, decidedAt:Date.now(), decidedBy:curUserName()});
    toast(`اعتُمد طلب الحجز وصدر أمر التكليف رقم ${order.serial}`); }
  catch(e){ console.warn('booking approve', e); toast('حُفظ الطلب، لكن تعذّر تحديث حالة طلب الحجز'); }
}
/* بدء المراقبة بعد الدخول، وإيقافها عند الخروج */
(function(){
  const t = setInterval(()=>{
    if((currentRole==='admin' || currentRole==='user') && !__bkUnsub){ try{ if(firebase.auth && fbAuth().currentUser) bookingWatch(); }catch(e){} }
    if(!currentRole && __bkUnsub) bookingStop();
  }, 3000);
})();



/* ══════ استرجاع كلمة المرور بالبريد ══════ */
const RECOV_DOC = h => getDb().collection('appLogin').doc('u_'+h);
async function readRecoveryEmail(h){ try{ const s = await RECOV_DOC(h).get(); return (s.exists && s.data().email) || ''; }catch(e){ return ''; } }
/* يجرّب البريد/الكلمة بالترتيب: الكلمة المحوّلة ثم الخام (بعد إعادة التعيين من رابط البريد) */
async function signInAny(A, emails, p){
  let last = null;
  for(const em of emails){ if(!em) continue;
    for(const pw of [authPw(p), p]){
      if(pw.length < 6) continue;
      try{ return await A.signInWithEmailAndPassword(em, pw); }
      catch(e){ last = e; if(!/invalid-credential|wrong-password|user-not-found|invalid-email/.test(e.code||'')) throw e; }
    }
  }
  throw last || {code:'auth/invalid-credential'};
}
function maskEmail(e){ const [a,b] = String(e).split('@'); return (a.length<=2 ? a[0]+'*' : a.slice(0,2)+'*'.repeat(Math.min(6,a.length-2))) + '@' + b; }
function openForgotPassword(){
  const pre = ((document.getElementById('lg_user')||{}).value||'').trim();
  showInfoModal(`${icon('mail',17)} نسيت كلمة المرور`, `<div class="fp">
    <p>اكتب اسم المستخدم أو البريد المسجّل، وسنرسل رابط إعادة تعيين كلمة المرور إلى بريدك.</p>
    <label>اسم المستخدم أو البريد<input id="fp_u" value="${escapeHtml(pre)}" autocomplete="username"></label>
    <div class="fp-msg" id="fp_msg"></div>
    <button class="btn btn-primary" id="fp_go">${icon('mail',15)} إرسال رابط إعادة التعيين</button>
    <p class="helper">بعد فتح الرابط اكتب كلمة المرور الجديدة (6 أحرف على الأقل)، ثم ادخل بها إلى النظام. إن لم يكن لحسابك بريد مسجّل فتواصل مع مدير النظام.</p></div>`, box=>{
    box.style.maxWidth = '440px';
    const go = box.querySelector('#fp_go'), msg = box.querySelector('#fp_msg');
    go.onclick = async ()=>{
      const v = box.querySelector('#fp_u').value.trim(); if(!v){ msg.textContent='اكتب اسم المستخدم أو البريد'; return; }
      go.disabled = true; msg.className='fp-msg'; msg.textContent='جارٍ الإرسال…';
      try{
        const em = v.includes('@') ? v : await readRecoveryEmail(await userHash(v));
        if(!em){ msg.className='fp-msg bad'; msg.textContent='لا يوجد بريد مسجّل لهذا الحساب — تواصل مع مدير النظام لإعادة التعيين.'; go.disabled=false; return; }
        try{ fbAuth().languageCode = 'ar'; }catch(e){}
        await fbAuth().sendPasswordResetEmail(em);
        msg.className='fp-msg ok'; msg.innerHTML = `${icon('checkCircle',15)} أُرسل الرابط إلى <b dir="ltr">${escapeHtml(maskEmail(em))}</b> — افحص البريد الوارد ومجلد الرسائل غير المرغوبة.`;
      }catch(e){
        msg.className='fp-msg bad';
        msg.textContent = e && e.code==='auth/user-not-found' ? 'هذا البريد غير مربوط بأي حساب في النظام.' : e && e.code==='auth/too-many-requests' ? 'محاولات كثيرة — انتظر قليلًا ثم أعد المحاولة.' : 'تعذّر الإرسال: '+((e&&e.code)||e);
        go.disabled = false;
      }
    };
  });
}
/* ربط بريد حقيقي بحساب: للمستخدم نفسه (تحقّق عبر البريد) أو للمدير عند وضع كلمة مرور جديدة */
async function linkRecoveryEmail(u, email, newPw){
  email = String(email||'').trim().toLowerCase();
  if(!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('البريد غير صحيح');
  const h = await userHash(u.username);
  const me = fbAuth().currentUser;
  if(newPw){
    /* إنشاء حساب بالبريد الحقيقي وكلمة المرور الجديدة (يحلّ محل الحساب السابق) */
    const A = auxAuth(); let cred;
    try{ cred = await A.createUserWithEmailAndPassword(email, authPw(newPw)); }
    catch(e){ if(e.code==='auth/email-already-in-use') throw new Error('هذا البريد مستخدم لحساب آخر'); throw e; }
    const uid = cred.user.uid; await A.signOut().catch(()=>{});
    await addMember(uid); if(u.authUid && u.authUid!==uid && !(me && me.uid===u.authUid)) await removeMember(u.authUid);
    if(me && me.uid===u.authUid){ /* المستخدم الحالي: نُبقي حسابه القديم عضوًا حتى يخرج */ }
    u.authUid = uid;
  } else if(me && me.uid===u.authUid){
    await me.verifyBeforeUpdateEmail(email);   /* يُرسل رابط تأكيد؛ بعد التأكيد يصبح البريد بريد الدخول */
  } else {
    throw new Error('لربط بريد مستخدم آخر اكتب له كلمة مرور جديدة أيضًا');
  }
  await RECOV_DOC(h).set({email});
  u.email = email;
}


/* ── بدائل مؤقتة: الدوال الحقيقية في حزمة «admin» تُحمَّل عند الحاجة ── */
function openBookingInbox(...a){ return __lazyCall('admin','openBookingInbox',a); }
