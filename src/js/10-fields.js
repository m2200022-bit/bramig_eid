/* ══════════════════════════════════════════════════════════════════
   ربط المجال بالمسارات + أنشطة كل مجال (تظهر في التقارير)
   field.paths = [programTypeId…]   field.activities = ['ورش تدريبية', …]
   ══════════════════════════════════════════════════════════════════ */
const fNorm = s => String(s||'').replace(/[إأآا]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[\s\-–—_/\\،,.()]+/g,'').replace(/^ال/,'').trim();
/* الربط والأنشطة كما اعتمدتها الإدارة — تُطبَّق مرة واحدة على البيانات الحالية */
const FIELD_SEED = [
  ['ثقافي اجتماعي صحي', ['حفظ النعمة'], ['ورش صحية','حملات توعوية','برنامج حفظ النعمة']],
  ['البرامج القيمية الترفيهية', ['مواهب ومسابقات','الفعاليات الحركية'], ['رحلات ومخيمات','مسابقات ترفيهية','الفعاليات الحركية','تحديات وبرامج شبابية']],
  ['البرامج القيمية', ['بقيمي أسمو'], ['محاضرات','ورش تربوية','مبادرات تطوعية']],
  ['ثقافي تنافسي', ['فرسان التحدي'], ['مسابقات ثقافية','دوري ثقافي','تحديات معرفية']],
  ['ثقافي تطوير معرفي', ['لغتي هويتي','رمضاني غير','نبراس الحياة - الإبحار الآمن','جيل المبادرة / التطوع'], ['ورش تدريبية','محاضرات معرفية','نقاش']],
  ['البرامج القيمية - المصلى المتنقل', [], ['توفير المصلى في الفعاليات والمواقع العامة']],
  ['الأنشطة النوعية', [], ['ملتقيات','برامج موسمية','مبادرات','حلقات تعليمية']],
];
function findByNorm(list, name){ const n = fNorm(name); return (list||[]).find(x=>fNorm(x.name)===n); }
function fieldMetaMigrate(){
  if(!state || !Array.isArray(state.fields) || state.fieldMetaV >= 1) return false;
  if(typeof currentRole==='undefined' || !['admin','user'].includes(currentRole)) return false;
  if(!(state.orders||[]).length) return false;           /* لا يُطبَّق قبل تحميل البيانات الحقيقية */
  if(typeof __readFailed!=='undefined' && __readFailed) return false;
  state.programTypes = state.programTypes || [];
  const created = [];
  FIELD_SEED.forEach(([fn, paths, acts])=>{
    let f = findByNorm(state.fields, fn);
    if(!f){ f = {id:uid(), name:fn}; state.fields.push(f); created.push('مجال: '+fn); }
    const ids = paths.map(pn=>{ let p = findByNorm(state.programTypes, pn);
      if(!p){ p = {id:uid(), name:pn}; state.programTypes.push(p); created.push('مسار: '+pn); } return p.id; });
    if(!Array.isArray(f.paths) || !f.paths.length) f.paths = ids;
    if(!Array.isArray(f.activities) || !f.activities.length) f.activities = acts.slice();
  });
  state.fieldMetaV = 1;
  if(created.length) console.info('ربط المجالات — أُضيف:', created);
  return true;
}
const fieldOf = id => (state.fields||[]).find(x=>x.id===id);
/* المسارات الفعلية للمجال — إن لم تُحفظ بعد نستعمل الربط المعتمد بالاسم (بلا إنشاء) */
function fPaths(f){
  if(!f) return [];
  if(Array.isArray(f.paths)) return f.paths;
  const sd = FIELD_SEED.find(x=>fNorm(x[0])===fNorm(f.name)); if(!sd) return [];
  return sd[1].map(n=>findByNorm(state.programTypes,n)).filter(Boolean).map(p=>p.id);
}
function fActs(f){
  if(!f) return [];
  if(Array.isArray(f.activities)) return f.activities;
  const sd = FIELD_SEED.find(x=>fNorm(x[0])===fNorm(f.name)); return sd ? sd[2].slice() : [];
}
const pathName = id => { const p=(state.programTypes||[]).find(x=>x.id===id); return p?p.name:''; };
const fieldsForPath = pid => (state.fields||[]).filter(f=>fPaths(f).includes(pid));

/* ══ الإعدادات: جدول المجالات مع المسارات المرتبطة والأنشطة ══ */
function fieldsMetaTable(){
  const L = state.fields||[];
  if(!L.length) return `<div class="empty-state">لا توجد مجالات</div>`;
  return `<div class="fm-list">${L.map(f=>`<div class="fm-row">
      <div class="fm-n">${escapeHtml(f.name)}</div>
      <div class="fm-c"><span class="fm-lb">المسارات</span>${fPaths(f).map(pathName).filter(Boolean).map(n=>`<span class="fm-chip p">${escapeHtml(n)}</span>`).join('') || '<span class="fm-none">غير مرتبط</span>'}</div>
      <div class="fm-c"><span class="fm-lb">الأنشطة</span>${fActs(f).map(a=>`<span class="fm-chip">${escapeHtml(a)}</span>`).join('') || '<span class="fm-none">—</span>'}</div>
      <div class="fm-a"><button class="icon-btn" title="تعديل المجال وربطه" aria-label="تعديل" onclick="openFieldEditor('${f.id}', window.__fmMgr?'mgr':false)">${icon('edit',12)}</button>
        <button class="icon-btn danger" title="حذف" aria-label="حذف" onclick="deleteField('${f.id}')">${icon('trash',12)}</button></div>
    </div>`).join('')}</div>`;
}
function openFieldEditor(id, fromForm){
  const f = id ? fieldOf(id) : null;
  openModal(f ? 'تعديل المجال: '+f.name : 'إضافة مجال مبادرة جديد', [{name:'name', label:'اسم المجال', required:true}], async v=>{
    const box = document.getElementById('fmEd');
    const paths = Array.from(box.querySelectorAll('input[data-p]:checked')).map(x=>x.dataset.p);
    const newP = box.querySelector('#fmNewP').value.trim();
    if(newP){ let p = findByNorm(state.programTypes, newP); if(!p){ p={id:uid(), name:newP}; state.programTypes.push(p); } if(!paths.includes(p.id)) paths.push(p.id); }
    const acts = box.querySelector('#fmActs').value.split(/\n|،|,/).map(s=>s.trim()).filter(Boolean);
    const item = f || {id:uid()};
    item.name = v.name.trim(); item.paths = paths; item.activities = [...new Set(acts)];
    if(!f) state.fields.push(item);
    await saveState(); toast('تم حفظ المجال');
    if(fromForm==='mgr'){ openFieldsManager(); return; }
    if(fromForm && typeof renderKeepForm==='function'){ renderKeepForm(); setTimeout(()=>{ const s=document.getElementById('f_field'); if(s){ s.value=item.id; s.dispatchEvent(new Event('change',{bubbles:true})); } },0); }
    else render();
  });
  setTimeout(()=>{
    const n = document.getElementById('mf_name'); if(n && f) n.value = f.name;
    const fc = document.getElementById('modalFields'); if(!fc) return;
    const cur = new Set(fPaths(f));
    const box = document.createElement('div'); box.id = 'fmEd'; box.className = 'fm-ed';
    box.innerHTML = `<label>المسارات المرتبطة بهذا المجال</label>
      <div class="fm-checks">${(state.programTypes||[]).map(p=>`<label class="fm-ck"><input type="checkbox" data-p="${p.id}" ${cur.has(p.id)?'checked':''}> ${escapeHtml(p.name)}</label>`).join('')}</div>
      <input id="fmNewP" placeholder="مسار جديد (اختياري) — يُضاف ويُربط تلقائيًا">
      <label style="margin-top:10px;">الأنشطة التي تُقدَّم في هذا المجال <small>(كل نشاط في سطر)</small></label>
      <textarea id="fmActs" rows="5" placeholder="ورش تدريبية&#10;محاضرات معرفية">${escapeHtml(fActs(f).join('\n'))}</textarea>`;
    fc.parentNode.insertBefore(box, fc.nextSibling);
  }, 0);
}
async function deleteField(id){
  const f = fieldOf(id); if(!f) return;
  const n = (state.orders||[]).filter(o=>o.fieldId===id).length;
  if(n){ alert(`لا يمكن حذف المجال «${f.name}» لأنه مستخدم في ${n} فعالية.\nيمكنك تعديل اسمه أو ربطه بدل الحذف، حتى لا تفقد الفعاليات مجالها.`); return; }
  if(!confirm(`حذف المجال «${f.name}»؟`)) return;
  state.fields = state.fields.filter(x=>x.id!==id);
  await saveState(); toast('تم حذف المجال');
  if(window.__fmMgr) openFieldsManager(); else if(typeof renderKeepForm==='function') renderKeepForm(); else render();
}
/* إدارة المجالات من أي مكان (نموذج الطلب) — إضافة وتعديل وحذف */
function openFieldsManager(){
  window.__fmMgr = true;
  openModal('إدارة مجالات المبادرة', [], ()=>{ window.__fmMgr = false; if(typeof renderKeepForm==='function') renderKeepForm(); });
  setTimeout(()=>{
    const fc = document.getElementById('modalFields'); if(!fc) return;
    const mb = document.getElementById('modalBox'); if(mb) mb.style.maxWidth = '980px';
    fc.style.display = 'block';
    fc.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <span class="helper">لكل مجال مساراته وأنشطته. المجال المستخدم في فعاليات لا يُحذف (عدّل اسمه بدلًا من ذلك).</span>
        <button type="button" class="btn btn-primary btn-sm" onclick="openFieldEditor(null,'mgr')">${icon('plus',14)} إضافة مجال</button></div>
      <div style="max-height:60vh;overflow:auto;">${fieldsMetaTable()}</div>`;
    const sv = document.getElementById('modalSave'); if(sv) sv.textContent = 'تم';
  }, 0);
}
/* زر + في نموذج الطلب يفتح المحرّر نفسه */
quickAddField = function(){ openFieldEditor(null, true); };

/* ══ نموذج الطلب: المجال والمسار مترابطان بلا خلط ══
   • اختيار المجال ← تظهر مساراته فقط (ويُختار تلقائيًا إن كان واحدًا)
   • اختيار المسار ← يُختار مجاله تلقائيًا
   • مجال بلا مسارات مرتبطة ← تظهر المسارات غير المرتبطة بأي مجال فقط
   • النشاط لا يُطلب في النموذج — يظهر في التقرير الشهري ضمن محتوى المجال */
function fieldFormEnhance(){
  const fEl = document.getElementById('f_field'), pEl = document.getElementById('f_ptype');
  if(!fEl || !pEl || fEl.dataset.fm) return; fEl.dataset.fm = '1';
  const allP = Array.from(pEl.options).map(o=>({v:o.value, t:o.textContent}));
  const ed = (typeof editingOrderId!=='undefined' && editingOrderId) ? (state.orders||[]).find(o=>o.id===editingOrderId) : null;
  const orig = ed ? ed.programTypeId : '';     /* مسار الطلب المحفوظ (عند التعديل) لا يضيع */
  const linkedAny = new Set((state.fields||[]).flatMap(fPaths));
  const pathsOf = f => (f && fPaths(f).length) ? fPaths(f) : allP.map(o=>o.v).filter(v=>!linkedAny.has(v));
  if(['admin','user'].includes(currentRole)){
    const lb = fEl.parentNode.querySelector('label');
    if(lb && !lb.querySelector('.fm-mg')) lb.insertAdjacentHTML('beforeend', ` <button type="button" class="fm-mg" title="إضافة أو تعديل أو حذف مجالات المبادرة" onclick="openFieldsManager()">${icon('settings',12)} إدارة</button>`);
  }
  /* طلب جديد: يبدأ المجال فارغًا، فتظهر كل المسارات مجمّعة حسب مجالاتها — اختيار المسار يحدّد مجاله */
  if(!ed && !Array.from(fEl.options).some(o=>o.value==='')){
    fEl.insertAdjacentHTML('afterbegin', '<option value="">— اختر المجال أو اسم النشاط —</option>');
    fEl.value = '';
  }
  /* أسماء الأنشطة المعتمدة للأنشطة الطلابية والشبابية بالأخضر */
  const isMin = t=>typeof ACT_GOALS!=='undefined' && ACT_GOALS.some(([ns])=>ns.some(x=>goalNorm(x)===goalNorm(t)));
  const opt = o=>`<option value="${o.v}"${isMin(o.t)?' style="color:#1E6B45;font-weight:700"':''}>${escapeHtml(o.t)}</option>`;
  /* ── الأنشطة الطلابية والشبابية: قائمة أسماء الأنشطة المعتمدة فقط (بترتيبها)، والمجال = مجال الاسم المختار فقط.
        الأنواع الأخرى: لا تظهر فيها أسماء الأنشطة الطلابية ولا مجالاتها ── */
  const allF = Array.from(fEl.options).filter(o=>o.value).map(o=>({v:o.value, t:o.textContent}));
  const tpNow = ()=>((document.getElementById('f_actType')||{}).value || '');
  const minRows = ()=> typeof ACT_GOALS==='undefined' ? [] : ACT_GOALS.map(([ns, fn])=>{
      const o = allP.find(x=>x.v && ns.some(n=>goalNorm(n)===goalNorm(x.t)));
      const fo = allF.find(x=>goalNorm(x.t)===goalNorm(fn));
      return o ? {p:o, f:fo} : null; }).filter(Boolean);
  const syncField = ()=>{
    if(!state.goalsV) return;
    const tp = tpNow(), M = minRows(), curF = fEl.value;
    const minF = new Set(M.map(r=>r.f && r.f.v).filter(Boolean));
    let L;
    if(tp==='student'){ const r = M.find(x=>x.p.v===pEl.value); L = r && r.f ? [r.f] : allF.filter(x=>minF.has(x.v)); }
    else if(tp) L = allF.filter(x=>!minF.has(x.v));
    else L = allF;
    if(ed && ed.fieldId && !L.some(x=>x.v===ed.fieldId) && curF===ed.fieldId){ const o = allF.find(x=>x.v===ed.fieldId); if(o) L = L.concat([o]); }
    fEl.innerHTML = (L.length===1 ? '' : '<option value="">— اختر المجال —</option>') + L.map(o=>`<option value="${o.v}">${escapeHtml(o.t)}</option>`).join('');
    fEl.value = L.some(x=>x.v===curF) ? curF : (L.length===1 ? L[0].v : '');
  };
  const sync = ()=>{
    const f = fieldOf(fEl.value), cur = pEl.value;
    const tp = tpNow();
    if(state.goalsV && tp){
      const M = minRows(), minIds = new Set(M.map(r=>r.p.v));
      if(tp==='student'){
        const L = M.map(r=>r.p).concat(cur && cur===orig && !minIds.has(cur) ? allP.filter(o=>o.v===cur) : []);
        pEl.innerHTML = '<option value="">— اختر اسم النشاط / البرنامج —</option>' + L.map(opt).join('');
      } else {
        const groups = (state.fields||[]).map(fx=>({n:fx.name, L:fPaths(fx).map(id=>allP.find(o=>o.v===id)).filter(o=>o && !minIds.has(o.v))})).filter(g=>g.L.length);
        const rest = allP.filter(o=>o.v && !linkedAny.has(o.v) && !minIds.has(o.v));
        const keep = cur && cur===orig && minIds.has(cur) ? allP.filter(o=>o.v===cur) : [];
        pEl.innerHTML = '<option value="">— اختر اسم النشاط / البرنامج —</option>'
          + groups.map(g=>`<optgroup label="${escapeHtml(g.n)}">${g.L.map(opt).join('')}</optgroup>`).join('')
          + (rest.length ? `<optgroup label="برامج عامة">${rest.map(opt).join('')}</optgroup>` : '') + keep.map(opt).join('');
      }
      desc.set.call(pEl, Array.from(pEl.options).some(o=>o.value===cur) ? cur : '');
      pEl.classList.remove('fm-linked');
      syncField();
      return;
    }
    /* بعد ربط أسماء الأنشطة بمجالات الوزارة: القائمة كاملة دائمًا (مجمّعة حسب المجال) حتى يمكن تغيير الاختيار بحرية */
    if(!f || state.goalsV){
      /* بلا مجال: كل المسارات مجمّعة تحت مجالاتها */
      const groups = (state.fields||[]).map(fx=>({n:fx.name, L:fPaths(fx).map(id=>allP.find(o=>o.v===id)).filter(Boolean)})).filter(g=>g.L.length);
      const rest = allP.filter(o=>!linkedAny.has(o.v));
      pEl.innerHTML = '<option value="">— اختر اسم النشاط / البرنامج —</option>'
        + groups.map(g=>`<optgroup label="${escapeHtml(g.n)}">${g.L.map(opt).join('')}</optgroup>`).join('')
        + (rest.length ? `<optgroup label="برامج عامة">${rest.map(opt).join('')}</optgroup>` : '');
      pEl.value = allP.some(o=>o.v===cur) ? cur : '';
      pEl.classList.remove('fm-linked');
      return;
    }
    const ids = pathsOf(f);
    const list = allP.filter(o=>ids.includes(o.v) || (o.v===orig && o.v===cur));
    pEl.innerHTML = list.map(opt).join('');
    pEl.value = list.some(o=>o.v===cur) ? cur : (list[0]||{}).v || '';
    pEl.classList.toggle('fm-linked', !!fPaths(f).length);
  };
  let mute = false;
  fEl.addEventListener('change', ()=>{ sync(); mute = true; pEl.dispatchEvent(new Event('change',{bubbles:true})); mute = false; });
  /* المسار يحدّد مجاله — يعمل أيضًا عند تعبئة المسار تلقائيًا من العنوان */
  const fromPath = ()=>{
    if(mute) return;
    syncField();
    const fs = fieldsForPath(pEl.value);
    if(fs.length && !fs.some(f=>f.id===fEl.value) && Array.from(fEl.options).some(o=>o.value===fs[0].id)){ fEl.value = fs[0].id; mute = true; fEl.dispatchEvent(new Event('change',{bubbles:true})); mute = false; }
  };
  /* تغيير نوع النشاط يعيد بناء القائمتين */
  { const tS = document.getElementById('f_actType'); if(tS) tS.addEventListener('change', ()=>setTimeout(sync, 0)); }
  pEl.addEventListener('change', fromPath);
  /* لو غُيّرت قيمة المسار برمجيًا (اقتراح من العنوان/الكتالوج) نعيد إظهار كل المسارات لحظة الاختيار */
  const desc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  Object.defineProperty(pEl, 'value', { configurable:true, get(){ return desc.get.call(this); },
    set(v){ if(v && !Array.from(this.options).some(o=>o.value===v)){ const fs = fieldsForPath(v); if(fs.length){ fEl.value = fs[0].id; } const keep = fEl.value; sync(); if(!Array.from(this.options).some(o=>o.value===v)){ const o = allP.find(x=>x.v===v); if(o) this.insertAdjacentHTML('beforeend', `<option value="${o.v}">${escapeHtml(o.t)}</option>`); } }
      desc.set.call(this, v); } });
  sync();
}

/* ══ التقارير: أنشطة كل مجال وعدد البرامج ══ */
function fieldActivitiesBlock(list, forPrint){
  const fs = (state.fields||[]).filter(f=>fActs(f).length || fPaths(f).length || list.some(o=>o.fieldId===f.id));
  if(!fs.length) return '';
  const chip = (t, n, pth) => `<span style="display:inline-block;border:1px solid ${pth?'#E2C4CE':'#E6D7C0'};background:${pth?'#F3E6EA':'#FBF6EE'};color:${pth?'#7A1E3E':'#4A3A10'};border-radius:6px;padding:0 7px;margin:1px;white-space:nowrap;">${escapeHtml(t)}${n!=null?` <b>(${n})</b>`:''}</span>`;
  const rows = fs.map(f=>{
    const ev = list.filter(o=>o.fieldId===f.id);
    const byP = {}; ev.forEach(o=>{ byP[o.programTypeId] = (byP[o.programTypeId]||0)+1; });
    const pids = fPaths(f).slice(); Object.keys(byP).forEach(id=>{ if(!pids.includes(id)) pids.push(id); });
    const paths = pids.map(id=>pathName(id) ? chip(pathName(id), byP[id]||0, true) : '').join(' ') || '—';
    const acts = fActs(f).map(a=>chip(a)).join(' ') || '—';
    return `<tr><td style="text-align:right;font-weight:700;">${escapeHtml(f.name)}</td><td style="text-align:right;">${paths}</td>
      <td style="text-align:right;">${acts}</td><td style="text-align:center;font-weight:800;color:#7A1E3E;">${ev.length}</td></tr>`;
  }).join('');
  return `<div class="fm-rep" style="margin-top:${forPrint?'5mm':'16px'};">
    <div style="font-weight:800;color:#7A1E3E;margin-bottom:6px;font-size:${forPrint?'11pt':'14px'};">محتوى المجالات: المسارات والأنشطة وعدد البرامج</div>
    <table class="rep-tbl" style="width:100%;"><thead><tr><th style="width:${forPrint?'38mm':'18%'}">المجال</th><th style="width:${forPrint?'62mm':'30%'}">المسارات (عدد البرامج)</th><th>الأنشطة التي تُقدَّم</th><th style="width:${forPrint?'18mm':'9%'}">عدد البرامج</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

/* الربط بالواجهة */
(function(){
  if(typeof render!=='function') return;
  const _r = render;
  render = function(){
    try{ if(fieldMetaMigrate()) saveState(); }catch(e){ console.warn('fields migrate', e); }
    const r = _r.apply(this, arguments);
    try{ fieldFormEnhance(); }catch(e){ console.warn('field form', e); }
    return r;
  };
  if(typeof renderKeepForm==='function'){
    const _k = renderKeepForm;
    renderKeepForm = function(){ const r = _k.apply(this, arguments); try{ fieldFormEnhance(); }catch(e){} return r; };
  }
})();
