/* ══════════════════════════════════════════════════════════════════
   ربط المجال بالمسارات + أنشطة كل مجال (تظهر في التقارير)
   field.paths = [programTypeId…]   field.activities = ['ورش تدريبية', …]
   ══════════════════════════════════════════════════════════════════ */
const fNorm = s => String(s||'').replace(/[إأآا]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[\s\-–—_/\\،,.()]+/g,'').replace(/^ال/,'').trim();
/* الربط والأنشطة كما اعتمدتها الإدارة — تُطبَّق مرة واحدة على البيانات الحالية */
const FIELD_SEED = [
  ['ثقافي اجتماعي صحي', ['حفظ النعمة'], ['ورش صحية','حملات توعوية','برنامج حفظ النعمة']],
  ['البرامج القيمية الترفيهية', ['مواهب ومسابقات','التعلم باللعب'], ['رحلات ومخيمات','مسابقات ترفيهية','التعلم باللعب','تحديات وبرامج شبابية']],
  ['البرامج القيمية', ['بقيمي أسمو'], ['محاضرات','ورش تربوية','مبادرات تطوعية']],
  ['ثقافي تنافسي', ['فرسان التحدي'], ['مسابقات ثقافية','دوري ثقافي','تحديات معرفية']],
  ['ثقافي تطوير معرفي', ['لغتي هويتي','رمضاني غير','نبراس الحياة - الإبحار الآمن','جيل المبادرة / التطوع'], ['ورش تدريبية','محاضرات معرفية','نقاش']],
  ['البرامج القيمية - المصلى المتنقل', [], ['توفير المصلى في الفعاليات والمواقع العامة']],
  ['الأنشطة النوعية', [], ['ملتقيات','برامج موسمية','مبادرات','حلقات تعليمية']],
];
function findByNorm(list, name){ const n = fNorm(name); return (list||[]).find(x=>fNorm(x.name)===n); }
function fieldMetaMigrate(){
  if(!state || !Array.isArray(state.fields) || state.fieldMetaV >= 1) return false;
  if(typeof currentRole==='undefined' || currentRole!=='admin') return false;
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
const pathName = id => { const p=(state.programTypes||[]).find(x=>x.id===id); return p?p.name:''; };
const fieldsForPath = pid => (state.fields||[]).filter(f=>(f.paths||[]).includes(pid));

/* ══ الإعدادات: جدول المجالات مع المسارات المرتبطة والأنشطة ══ */
function fieldsMetaTable(){
  const L = state.fields||[];
  if(!L.length) return `<div class="empty-state">لا توجد مجالات</div>`;
  return `<div class="fm-list">${L.map(f=>`<div class="fm-row">
      <div class="fm-n">${escapeHtml(f.name)}</div>
      <div class="fm-c"><span class="fm-lb">المسارات</span>${(f.paths||[]).map(pathName).filter(Boolean).map(n=>`<span class="fm-chip p">${escapeHtml(n)}</span>`).join('') || '<span class="fm-none">غير مرتبط</span>'}</div>
      <div class="fm-c"><span class="fm-lb">الأنشطة</span>${(f.activities||[]).map(a=>`<span class="fm-chip">${escapeHtml(a)}</span>`).join('') || '<span class="fm-none">—</span>'}</div>
      <div class="fm-a"><button class="icon-btn" title="تعديل المجال وربطه" aria-label="تعديل" onclick="openFieldEditor('${f.id}')">${icon('edit',12)}</button>
        <button class="icon-btn danger" title="حذف" aria-label="حذف" onclick="deleteFromList('fields','${f.id}')">${icon('trash',12)}</button></div>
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
    if(fromForm && typeof renderKeepForm==='function'){ renderKeepForm(); setTimeout(()=>{ const s=document.getElementById('f_field'); if(s){ s.value=item.id; s.dispatchEvent(new Event('change',{bubbles:true})); } },0); }
    else render();
  });
  setTimeout(()=>{
    const n = document.getElementById('mf_name'); if(n && f) n.value = f.name;
    const fc = document.getElementById('modalFields'); if(!fc) return;
    const cur = new Set((f&&f.paths)||[]);
    const box = document.createElement('div'); box.id = 'fmEd'; box.className = 'fm-ed';
    box.innerHTML = `<label>المسارات المرتبطة بهذا المجال</label>
      <div class="fm-checks">${(state.programTypes||[]).map(p=>`<label class="fm-ck"><input type="checkbox" data-p="${p.id}" ${cur.has(p.id)?'checked':''}> ${escapeHtml(p.name)}</label>`).join('')}</div>
      <input id="fmNewP" placeholder="مسار جديد (اختياري) — يُضاف ويُربط تلقائيًا">
      <label style="margin-top:10px;">الأنشطة التي تُقدَّم في هذا المجال <small>(كل نشاط في سطر)</small></label>
      <textarea id="fmActs" rows="5" placeholder="ورش تدريبية&#10;محاضرات معرفية">${escapeHtml(((f&&f.activities)||[]).join('\n'))}</textarea>`;
    fc.parentNode.insertBefore(box, fc.nextSibling);
  }, 0);
}
/* زر + في نموذج الطلب يفتح المحرّر نفسه */
quickAddField = function(){ openFieldEditor(null, true); };

/* ══ نموذج الطلب: المسار حسب المجال + اختيار النشاط ══ */
function fieldFormEnhance(){
  const fEl = document.getElementById('f_field'), pEl = document.getElementById('f_ptype');
  if(!fEl || !pEl || fEl.dataset.fm) return; fEl.dataset.fm = '1';
  const editing = (typeof editingOrderId!=='undefined' && editingOrderId) ? state.orders.find(o=>o.id===editingOrderId) : null;
  /* النشاط */
  const host = pEl.parentNode;
  const wrap = document.createElement('div'); wrap.className = 'fm-act'; wrap.id = 'f_activityWrap';
  wrap.innerHTML = `<label for="f_activity">النشاط</label><select id="f_activity"></select>`;
  host.appendChild(wrap);
  const aEl = wrap.querySelector('#f_activity');
  const allP = Array.from(pEl.options).map(o=>({v:o.value, t:o.textContent}));
  const sync = (keepPath)=>{
    const f = fieldOf(fEl.value);
    /* المسارات: المرتبطة بالمجال أولًا (أو كلها إن لم يُربط) */
    const linked = f && (f.paths||[]).length ? f.paths : null;
    const curP = pEl.value;
    const opt = o=>`<option value="${o.v}">${escapeHtml(o.t)}</option>`;
    if(linked){
      const inL = linked.map(id=>allP.find(o=>o.v===id)).filter(Boolean), rest = allP.filter(o=>!linked.includes(o.v));
      pEl.innerHTML = `<optgroup label="مسارات ${escapeHtml(f.name)}">${inL.map(opt).join('')}</optgroup>`
        + (rest.length ? `<optgroup label="مسارات أخرى">${rest.map(opt).join('')}</optgroup>` : '');
      pEl.value = (keepPath && curP) || (linked.includes(curP) ? curP : (inL[0]||{}).v || curP);
    } else { pEl.innerHTML = allP.map(opt).join(''); pEl.value = curP; }
    pEl.classList.toggle('fm-linked', !!linked);
    /* الأنشطة */
    const acts = (f && f.activities) || [];
    const curA = aEl.value || (editing && editing.activity) || '';
    aEl.innerHTML = `<option value="">— اختر النشاط —</option>` + acts.map(a=>`<option>${escapeHtml(a)}</option>`).join('')
      + (curA && !acts.includes(curA) ? `<option>${escapeHtml(curA)}</option>` : '');
    aEl.value = curA;
    wrap.style.display = acts.length || curA ? '' : 'none';
  };
  let mute = false;
  fEl.addEventListener('change', ()=>{ aEl.value=''; sync(false); mute = true; pEl.dispatchEvent(new Event('change',{bubbles:true})); mute = false; });
  pEl.addEventListener('change', ()=>{
    if(mute) return;
    const f = fieldOf(fEl.value);
    if(f && (f.paths||[]).includes(pEl.value)) return;
    const fs = fieldsForPath(pEl.value);
    if(fs.length===1 && fs[0].id!==fEl.value){ fEl.value = fs[0].id; sync(true); }
  });
  sync(true);
}

/* ══ التقارير: أنشطة كل مجال وعدد البرامج ══ */
function fieldActivitiesBlock(list, forPrint){
  const fs = (state.fields||[]).filter(f=>(f.activities||[]).length || list.some(o=>o.fieldId===f.id));
  if(!fs.length) return '';
  const rows = fs.map(f=>{
    const ev = list.filter(o=>o.fieldId===f.id);
    const by = {}; ev.forEach(o=>{ if(o.activity) by[o.activity] = (by[o.activity]||0)+1; });
    const acts = (f.activities||[]).slice(); Object.keys(by).forEach(a=>{ if(!acts.includes(a)) acts.push(a); });
    const chips = acts.map(a=>`<span style="display:inline-block;border:1px solid #E6D7C0;background:#FBF6EE;border-radius:6px;padding:0 7px;margin:1px;white-space:nowrap;">${escapeHtml(a)}${by[a]?` <b style="color:#7A1E3E;">(${by[a]})</b>`:''}</span>`).join(' ') || '—';
    const paths = (f.paths||[]).map(pathName).filter(Boolean).join('، ') || '—';
    return `<tr><td style="text-align:right;font-weight:700;">${escapeHtml(f.name)}</td><td style="text-align:right;">${escapeHtml(paths)}</td>
      <td style="text-align:center;font-weight:700;">${acts.length}</td><td style="text-align:right;">${chips}</td><td style="text-align:center;font-weight:800;color:#7A1E3E;">${ev.length}</td></tr>`;
  }).join('');
  return `<div class="fm-rep" style="margin-top:${forPrint?'5mm':'16px'};">
    <div style="font-weight:800;color:#7A1E3E;margin-bottom:6px;font-size:${forPrint?'11pt':'14px'};">أنشطة المجالات وعدد البرامج</div>
    <table class="rep-tbl" style="width:100%;"><thead><tr><th style="width:${forPrint?'38mm':'18%'}">المجال</th><th style="width:${forPrint?'40mm':'20%'}">المسارات</th><th style="width:${forPrint?'16mm':'8%'}">عدد الأنشطة</th><th>الأنشطة المقدَّمة (عدد البرامج)</th><th style="width:${forPrint?'18mm':'9%'}">عدد البرامج</th></tr></thead>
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
