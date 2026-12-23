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
  box.classList.remove('ev-modal'); box.style.maxWidth = list.length>1 ? '820px' : '620px';
  const many = list.length>1;
  const sumHtml = list.map(o=>`<div class="cc-o"><b>${o.serial?'#'+o.serial+' ':''}${escapeHtml(o.title||'')}</b>
      <span>${icon('users',13)} المستفيدون: <b>${Number(o.participantsCount)||0}</b>${o.gender?` · ${escapeHtml(o.gender)}`:''}</span>
      <span>${icon('user',13)} مقدّمو الفعالية: <b>${escapeHtml(ccTrainerNames(o.trainerIds))}</b></span></div>`).join('');
  box.innerHTML = `<h3>${icon('checkCircle',17)} تأكيد الإنجاز</h3>
    <p class="cc-q">هل عدد المستفيدين ومقدّمو الفعالية كما هم${many?` في ${list.length} فعاليات`:''}؟</p>
    <div class="cc-list">${sumHtml}</div>
    <div class="modal-actions"><button class="btn btn-outline" id="cc_cancel">إلغاء</button><span style="flex:1"></span>
      <button class="btn btn-outline" id="cc_change">${icon('edit',14)} يوجد تغيير</button>
      <button class="btn btn-primary" id="cc_same">${icon('check',14)} كما هو — تأكيد الإنجاز</button></div>`;
  overlay.classList.add('open');
  const finish = ()=>{ overlay.classList.remove('open'); done && done(); };
  box.querySelector('#cc_cancel').onclick = ()=>{ overlay.classList.remove('open'); toast('لم يُسجَّل الإنجاز'); };
  box.querySelector('#cc_same').onclick = finish;
  box.querySelector('#cc_change').onclick = ()=>{
    const trOpts = state.trainers.filter(t=>!t.inactive);
    box.innerHTML = `<h3>${icon('edit',17)} تعديل قبل تأكيد الإنجاز</h3>
      <p class="helper">عدّل ما تغيّر فعليًا في التنفيذ، ثم احفظ ليُسجَّل الإنجاز. التعديل يُحفظ في سجل التعديلات مع القيمة السابقة.</p>
      <div class="cc-edit">${list.map(o=>`<fieldset class="cc-f" data-id="${o.id}"><legend>${o.serial?'#'+o.serial+' ':''}${escapeHtml(o.title||'')}</legend>
        <div class="cc-row">
          <label>عدد المستفيدين (المستهدفين)<input type="number" min="0" inputmode="numeric" class="cc-n" value="${Number(o.participantsCount)||0}"></label>
          <label>الفئة<select class="cc-g">${['','بنين','بنات','مختلط'].map(g=>`<option value="${g}" ${o.gender===g?'selected':''}>${g||'—'}</option>`).join('')}</select></label>
        </div>
        <details class="cc-b" ${o.benef?'open':''}><summary>تفصيل المستفيدين (اختياري — يحسب العدد تلقائيًا)</summary>
          <div class="cc-row">${CC_BENEF.map(([k,l])=>`<label>${l}<input type="number" min="0" inputmode="numeric" class="cc-bf" data-k="${k}" value="${o.benef&&o.benef[k]?o.benef[k]:''}"></label>`).join('')}</div></details>
        ${canTr?`<div class="cc-tl">مقدّمو الفعالية:</div><div class="cc-trs">${trOpts.map(t=>`<label class="cc-tr"><input type="checkbox" value="${t.id}" ${(o.trainerIds||[]).includes(t.id)?'checked':''}><span>${escapeHtml(t.name)}</span></label>`).join('')}</div>`:''}
      </fieldset>`).join('')}</div>
      <div class="modal-actions"><button class="btn btn-outline" id="cc_back">رجوع</button><span style="flex:1"></span>
        <button class="btn btn-primary" id="cc_save">${icon('check',14)} حفظ التعديل وتأكيد الإنجاز</button></div>`;
    /* التفصيل يملأ العدد تلقائيًا */
    box.querySelectorAll('.cc-f').forEach(f=>{ const n = f.querySelector('.cc-n');
      f.querySelectorAll('.cc-bf').forEach(i=>i.addEventListener('input', ()=>{ const s = [...f.querySelectorAll('.cc-bf')].reduce((a,x)=>a+(Number(x.value)||0),0); if(s) n.value = s; })); });
    box.querySelector('#cc_back').onclick = ()=>confirmCompletion(list, done);
    box.querySelector('#cc_save').onclick = ()=>{
      for(const f of box.querySelectorAll('.cc-f')){
        if(canTr && !f.querySelector('.cc-tr input:checked')){ toast('اختر مقدّم فعالية واحدًا على الأقل'); return; }
      }
      box.querySelectorAll('.cc-f').forEach(f=>{
        const o = list.find(x=>x.id===f.dataset.id); if(!o) return;
        const ch = [];
        const n = Math.max(0, Number(f.querySelector('.cc-n').value)||0);
        if(n !== (Number(o.participantsCount)||0)){ ch.push(`المستفيدون ${Number(o.participantsCount)||0} ← ${n}`); if(o.plannedParticipants==null) o.plannedParticipants = Number(o.participantsCount)||0; o.participantsCount = n; }
        const g = f.querySelector('.cc-g').value; if(g !== (o.gender||'')){ ch.push(`الفئة ${o.gender||'—'} ← ${g||'—'}`); o.gender = g; }
        const b = {}; let anyB = false; f.querySelectorAll('.cc-bf').forEach(i=>{ const v = Number(i.value)||0; if(v){ b[i.dataset.k] = v; anyB = true; } });
        if(JSON.stringify(anyB?b:null) !== JSON.stringify(o.benef||null)){ o.benef = anyB ? b : null; if(anyB) ch.push('تفصيل المستفيدين'); }
        if(canTr){ const ids = [...f.querySelectorAll('.cc-tr input:checked')].map(x=>x.value);
          if(ids.slice().sort().join() !== (o.trainerIds||[]).slice().sort().join()){
            ch.push(`المقدّمون: ${ccTrainerNames(o.trainerIds)} ← ${ccTrainerNames(ids)}`);
            if(!o.plannedTrainerIds) o.plannedTrainerIds = (o.trainerIds||[]).slice(); o.trainerIds = ids; } }
        if(ch.length){ o.completionEdits = (o.completionEdits||[]).concat([{at:Date.now(), by:(currentUser&&(currentUser.displayName||currentUser.username))||currentRole, ch}]);
          try{ logAudit('edit', o, 'تعديل عند الإنجاز: '+ch.join(' · ')); }catch(e){} }
      });
      finish();
    };
  };
}
