/* ══════════════════════════════════════════════════════════════════
   تأكيد الإنجاز: قبل تسجيل «تم» يُسأل المستخدم هل عدد المستفيدين
   ومقدّمو الفعالية كما هم، ويستطيع تعديلهما قبل إتمام الإنجاز.
   ══════════════════════════════════════════════════════════════════ */
const CC_BENEF = [['students','الطلاب'],['teachers','المعلمون'],['parents','أولياء الأمور'],['others','آخرون']];
function ccTrainerNames(ids){ return (ids||[]).map(id=>(state.trainers.find(t=>t.id===id)||{}).name).filter(Boolean).join('، ') || '—'; }
function confirmCompletion(list, done){
  list = (list||[]).filter(Boolean);
  if(!list.length){ done && done(); return; }
  const overlay = document.getElementById('modalOverlay'), box = document.getElementById('modalBox');
  const canTr = currentRole!=='trainer';
  const trOpts = state.trainers.filter(t=>!t.inactive);
  box.classList.remove('ev-modal'); box.style.maxWidth = '860px';
  const N = list.length;
  box.innerHTML = `<h3>${icon('checkCircle',17)} تأكيد إنجاز ${N>1?N+' فعاليات':'الفعالية'}</h3>
    <p class="cc-q">هل أنجزها كما هي (بنفس عدد المستفيدين ومقدّمي الفعالية)؟</p>
    <p class="helper cc-help">${icon('check',12)} المحدَّدة تُنجز كما هي. أزل علامة الصح عن أي فعالية لتعديل عدد مستفيديها أو مقدّميها قبل الإنجاز — وكلها تُسجَّل «تم».</p>
    ${N>1?`<div class="cc-tools"><button type="button" class="btn btn-outline" id="cc_all">تحديد الكل</button><button type="button" class="btn btn-outline" id="cc_none">إزالة التحديد عن الكل</button></div>`:''}
    <div class="cc-list">${list.map(o=>`<div class="cc-it" data-id="${o.id}">
      <label class="cc-head"><input type="checkbox" class="cc-ok" checked aria-label="إنجاز ${escapeHtml(o.title||'')} كما هي">
        <span class="cc-t"><b>${o.serial?'#'+o.serial+' ':''}${escapeHtml(o.title||'')}</b><small>${fmtDate(o.date)}${o.schoolId?' · '+escapeHtml((state.schools.find(x=>x.id===o.schoolId)||{}).name||''):''}</small></span>
        <span class="cc-m">${icon('users',12)} <b>${Number(o.participantsCount)||0}</b></span>
        <span class="cc-m cc-mt">${icon('user',12)} ${escapeHtml(ccTrainerNames(o.trainerIds))}</span></label>
      <div class="cc-ed" hidden>
        <div class="cc-row">
          <label>عدد المستفيدين (المستهدفين)<input type="number" min="0" inputmode="numeric" class="cc-n" value="${Number(o.participantsCount)||0}"></label>
          <label>الفئة<select class="cc-g">${['','بنين','بنات','مختلط'].map(g=>`<option value="${g}" ${o.gender===g?'selected':''}>${g||'—'}</option>`).join('')}</select></label>
        </div>
        <details class="cc-b" ${o.benef?'open':''}><summary>تفصيل المستفيدين (اختياري — يحسب العدد تلقائيًا)</summary>
          <div class="cc-row">${CC_BENEF.map(([k,l])=>`<label>${l}<input type="number" min="0" inputmode="numeric" class="cc-bf" data-k="${k}" value="${o.benef&&o.benef[k]?o.benef[k]:''}"></label>`).join('')}</div></details>
        ${canTr?`<div class="cc-tl">مقدّمو الفعالية:</div><div class="cc-trs">${trOpts.map(t=>`<label class="cc-tr"><input type="checkbox" value="${t.id}" ${(o.trainerIds||[]).includes(t.id)?'checked':''}><span>${escapeHtml(t.name)}</span></label>`).join('')}</div>`:''}
      </div></div>`).join('')}</div>
    <div class="modal-actions"><span class="helper" id="cc_sum" style="flex:1"></span>
      <button class="btn btn-outline" id="cc_cancel">إلغاء</button>
      <button class="btn btn-primary" id="cc_save">${icon('check',14)} تأكيد الإنجاز</button></div>`;
  overlay.classList.add('open');
  const items = [...box.querySelectorAll('.cc-it')];
  const sum = ()=>{ const ed = items.filter(it=>!it.querySelector('.cc-ok').checked).length;
    box.querySelector('#cc_sum').textContent = `${N-ed} كما هي${ed?` · ${ed} بتعديل`:''}`; };
  const toggle = it=>{ const ok = it.querySelector('.cc-ok').checked; it.querySelector('.cc-ed').hidden = ok; it.classList.toggle('editing', !ok);
    if(!ok){ const n = it.querySelector('.cc-n'); setTimeout(()=>{ n.focus(); n.select(); }, 30); } sum(); };
  items.forEach(it=>{
    it.querySelector('.cc-ok').addEventListener('change', ()=>toggle(it));
    const n = it.querySelector('.cc-n');
    it.querySelectorAll('.cc-bf').forEach(i=>i.addEventListener('input', ()=>{ const s = [...it.querySelectorAll('.cc-bf')].reduce((a,x)=>a+(Number(x.value)||0),0); if(s) n.value = s; }));
  });
  const all = box.querySelector('#cc_all'), none = box.querySelector('#cc_none');
  if(all) all.onclick = ()=>items.forEach(it=>{ it.querySelector('.cc-ok').checked = true; toggle(it); });
  if(none) none.onclick = ()=>items.forEach(it=>{ it.querySelector('.cc-ok').checked = false; toggle(it); });
  sum();
  box.querySelector('#cc_cancel').onclick = ()=>{ overlay.classList.remove('open'); toast('لم يُسجَّل الإنجاز'); };
  box.querySelector('#cc_save').onclick = ()=>{
    const edited = items.filter(it=>!it.querySelector('.cc-ok').checked);
    if(canTr) for(const it of edited){ if(!it.querySelector('.cc-tr input:checked')){ toast('اختر مقدّم فعالية واحدًا على الأقل لكل فعالية معدّلة'); it.scrollIntoView({block:'center'}); return; } }
    edited.forEach(it=>{
      const o = list.find(x=>x.id===it.dataset.id); if(!o) return;
      const ch = [];
      const n = Math.max(0, Number(it.querySelector('.cc-n').value)||0);
      if(n !== (Number(o.participantsCount)||0)){ ch.push(`المستفيدون ${Number(o.participantsCount)||0} ← ${n}`); if(o.plannedParticipants==null) o.plannedParticipants = Number(o.participantsCount)||0; o.participantsCount = n; }
      const g = it.querySelector('.cc-g').value; if(g !== (o.gender||'')){ ch.push(`الفئة ${o.gender||'—'} ← ${g||'—'}`); o.gender = g; }
      const b = {}; let anyB = false; it.querySelectorAll('.cc-bf').forEach(i=>{ const v = Number(i.value)||0; if(v){ b[i.dataset.k] = v; anyB = true; } });
      if(JSON.stringify(anyB?b:null) !== JSON.stringify(o.benef||null)){ o.benef = anyB ? b : null; if(anyB) ch.push('تفصيل المستفيدين'); }
      if(canTr){ const ids = [...it.querySelectorAll('.cc-tr input:checked')].map(x=>x.value);
        if(ids.slice().sort().join() !== (o.trainerIds||[]).slice().sort().join()){
          ch.push(`المقدّمون: ${ccTrainerNames(o.trainerIds)} ← ${ccTrainerNames(ids)}`);
          if(!o.plannedTrainerIds) o.plannedTrainerIds = (o.trainerIds||[]).slice(); o.trainerIds = ids; } }
      if(ch.length){ o.completionEdits = (o.completionEdits||[]).concat([{at:Date.now(), by:(currentUser&&(currentUser.displayName||currentUser.username))||currentRole, ch}]);
        try{ logAudit('edit', o, 'تعديل عند الإنجاز: '+ch.join(' · ')); }catch(e){} }
    });
    overlay.classList.remove('open'); done && done();
  };
}
