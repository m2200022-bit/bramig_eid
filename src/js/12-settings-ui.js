/* ══════════════════════════════════════════════════════════════════
   الإعدادات — «جدول مع تبويبات الدفتر» (واجهة فقط)
   مكوّنات قابلة لإعادة الاستخدام:
     setNotebookHtml()  تبويبات المجموعات + لوح الصفحات + بحث الأقسام
     setPageHeadHtml()  رأس الصفحة (عنوان + بحث + إضافة)
     setListPage()      جدول (# | الاسم | التصنيف | الحالة | إجراءات) + لوحة تعديل جانبية
   البيانات والحفظ والحذف والصلاحيات كما هي.
   ══════════════════════════════════════════════════════════════════ */
const SN_LS = 'bramig.settings.nb';
const REQ_CATS = [['إداري','adm'],['إعلامي','med'],['ضيافة','hos']];
const catCls = c => (REQ_CATS.find(x=>x[0]===c)||REQ_CATS[0])[1];
/* تعريف صفحات القوائم البسيطة — كلها تعمل على مصفوفاتها الحالية في state */
const SET_LISTS = {
  admreq: { key:'adminRequestsList', title:'الطلبات الإدارية', one:'الطلب', cats:true,
    tag: r=>[[r.category||'إداري', catCls(r.category||'إداري')]] },
  fields: { key:'fields', title:'مجالات المبادرة', one:'المجال', fieldMeta:true,
    tag: f=>(typeof fPaths==='function'?fPaths(f):[]).map(id=>[(state.programTypes||[]).find(p=>p.id===id)?.name||'', 'nt']).filter(t=>t[0]),
    tagHead:'المسارات المرتبطة', del: id=>deleteField(id) },
  paths: { key:'programTypes', title:'مسارات المبادرة', one:'المسار',
    tag: p=>(typeof fieldsForPath==='function'?fieldsForPath(p.id):[]).map(f=>[f.name,'adm']), tagHead:'المجال',
    extra: ()=>`<button type="button" class="sn-btn ghost" onclick="openPathFixer()">${icon('sparkles',15)} تصحيح المسارات من العناوين</button>` },
  venues: { key:'venues', title:'أماكن التنفيذ الفعلية', one:'المكان', tag: ()=>[], tagHead:'التصنيف' },
  resources: { key:'resources', title:'الموارد التي تُحجز', one:'المورد', tag: ()=>[], tagHead:'التصنيف' },
};
function snSave(){ try{ localStorage.setItem(SN_LS, JSON.stringify({s:settingsTab})); }catch(e){} }
function snRestore(){
  if(window.__snRestored) return; window.__snRestored = true;
  try{ const v = JSON.parse(localStorage.getItem(SN_LS)||'null'); if(v && v.s && SET_GROUPS.some(g=>g.subs.some(x=>x[0]===v.s))) settingsTab = v.s; }catch(e){}
}
/* ── مكوّن: تبويبات الدفتر ── */
function setNotebookHtml(grp, cur, pending){
  return `<div class="sn-nb">
    <div class="sn-tabs" role="tablist">
      <div class="sn-title">${icon('settings',22)}<span>الإعدادات</span></div>
      ${SET_GROUPS.map(g=>`<button type="button" role="tab" class="sn-tab${g===grp?' on':''}" aria-selected="${g===grp}" data-grp="${g.id}">${escapeHtml(g.l)}${g.id==='people'&&pending?` <em>${pending}</em>`:''}</button>`).join('')}
    </div>
    <div class="sn-board">
      <div class="sn-pages" id="snPages">${grp.subs.map(x=>`<button type="button" class="sn-page${x[0]===cur?' on':''}${x[0]==='danger'?' warn':''}" data-hub="${x[0]}">${icon(x[2],15)}<span>${escapeHtml(x[1])}</span>${x[0]==='approvals'&&pending?`<em>${pending}</em>`:''}</button>`).join('')}</div>
      <label class="sn-find"><span class="sr-only">ابحث عن قسم</span>${icon('search',15)}<input id="snFind" type="search" placeholder="ابحث عن قسم…" autocomplete="off"></label>
    </div></div>`;
}
/* ── مكوّن: رأس الصفحة ── */
function setPageHeadHtml(title, o={}){
  return `<div class="sn-head"><h1 class="sn-h1">${escapeHtml(title)}</h1>
    <div class="sn-tools">${o.extra||''}
      ${o.search!==false?`<label class="sn-search"><span class="sr-only">بحث</span>${icon('search',15)}<input id="snQ" type="search" placeholder="بحث…" autocomplete="off"></label>`:''}
      ${o.add?`<button type="button" class="sn-btn primary" id="snAdd">${icon('plus',16)} إضافة</button>`:''}</div></div>`;
}
/* ── مكوّن: جدول + لوحة تعديل ── */
function setListPage(body, id){
  const D = SET_LISTS[id]; const arr = ()=>(state[D.key] = state[D.key] || []);
  let selId = null, q = '';
  body.innerHTML = setPageHeadHtml(D.title, {add:true, extra: D.extra ? D.extra() : ''}) + `
    <div class="sn-split"><div class="sn-tblwrap"><table class="sn-tbl"><thead><tr><th style="width:48px">#</th><th>الاسم</th><th>${escapeHtml(D.tagHead||'التصنيف')}</th><th style="width:110px">الحالة</th><th style="width:150px">إجراءات</th></tr></thead><tbody id="snRows"></tbody></table></div>
    <aside class="sn-panel" id="snPanel" aria-live="polite"></aside></div>`;
  const rowsEl = body.querySelector('#snRows'), panel = body.querySelector('#snPanel');
  function rows(){
    const L = arr().map((x,i)=>({x,i})).filter(({x})=>!q || (x.name||'').includes(q) || (D.tag(x)||[]).some(t=>t[0].includes(q)));
    rowsEl.innerHTML = L.map(({x,i})=>`<tr class="${x.id===selId?'sel':''}" data-id="${x.id}"><td class="n">${i+1}</td>
        <td class="nm">${escapeHtml(x.name||'')}${x.note?`<small>${escapeHtml(x.note)}</small>`:''}</td>
        <td>${(D.tag(x)||[]).map(t=>`<span class="sn-tag ${t[1]}">${escapeHtml(t[0])}</span>`).join(' ') || '<span class="sn-mute">—</span>'}</td>
        <td>${x.inactive?'<span class="sn-st off">موقوف</span>':'<span class="sn-st on">مفعّل</span>'}</td>
        <td class="act"><button type="button" class="sn-btn line sm" data-ed="${x.id}">${icon('edit',14)} تعديل</button>
          <button type="button" class="sn-btn del sm" data-del="${x.id}" title="حذف" aria-label="حذف ${escapeHtml(x.name||'')}">${icon('trash',16)}</button></td></tr>`).join('')
      || `<tr><td colspan="5" class="sn-empty">${q?'لا نتائج مطابقة':'لا توجد عناصر — اضغط «إضافة»'}</td></tr>`;
    rowsEl.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>edit(b.dataset.ed));
    rowsEl.querySelectorAll('[data-del]').forEach(b=>b.onclick=async ()=>{
      if(D.del){ await D.del(b.dataset.del); return; }
      const it = arr().find(x=>x.id===b.dataset.del);
      if(!confirm(`حذف «${it?it.name:''}»؟ لا يمكن التراجع.`)) return;
      state[D.key] = arr().filter(x=>x.id!==b.dataset.del); await saveState(); toast('تم الحذف');
      if(selId===b.dataset.del) selId=null; rows(); edit(selId);
    });
  }
  function edit(eid){
    selId = eid || null; const it = eid ? arr().find(x=>x.id===eid) : null;
    rowsEl.querySelectorAll('tr').forEach(tr=>tr.classList.toggle('sel', tr.dataset.id===selId));
    const cat = it ? (it.category||'إداري') : 'إداري';
    const fP = D.fieldMeta ? new Set(it && typeof fPaths==='function' ? fPaths(it) : []) : null;
    panel.innerHTML = `<div class="sn-ph"><b>${it?`تعديل ${D.one}`:`إضافة ${D.one}`}</b><span>${it?escapeHtml(it.name||''):'عنصر جديد'}</span></div>
      <form id="snForm" class="sn-form" novalidate>
        <label class="sn-l" for="snName">الاسم</label><input id="snName" class="sn-in" required value="${escapeHtml(it?it.name||'':'')}">
        ${D.cats?`<span class="sn-l">التصنيف</span><div class="sn-seg" role="radiogroup">${REQ_CATS.map(([c,k])=>`<button type="button" role="radio" aria-checked="${c===cat}" class="${k}${c===cat?' on':''}" data-cat="${c}">${c}</button>`).join('')}</div>`:''}
        ${D.fieldMeta?`<span class="sn-l">المسارات المرتبطة</span><div class="sn-checks">${(state.programTypes||[]).map(p=>`<label><input type="checkbox" data-p="${p.id}" ${fP.has(p.id)?'checked':''}> ${escapeHtml(p.name)}</label>`).join('')}</div>
          <label class="sn-l" for="snActs">الأنشطة التي تُقدَّم (كل نشاط في سطر)</label><textarea id="snActs" class="sn-in" rows="4">${escapeHtml((it && typeof fActs==='function' ? fActs(it) : []).join('\n'))}</textarea>`:''}
        <label class="sn-l" for="snNote">ملاحظة <small>(اختياري)</small></label><textarea id="snNote" class="sn-in" rows="2">${escapeHtml(it?it.note||'':'')}</textarea>
        <label class="sn-ck"><input type="checkbox" id="snAct" ${!it||!it.inactive?'checked':''}> متاح للاختيار في نموذج الفعالية</label>
        <div class="sn-fbtn"><button type="submit" class="sn-btn primary">${icon('check',16)} حفظ</button><button type="button" class="sn-btn line" id="snCancel">إلغاء</button></div>
      </form>`;
    panel.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>panel.querySelectorAll('[data-cat]').forEach(x=>{ x.classList.toggle('on',x===b); x.setAttribute('aria-checked', x===b); }));
    panel.querySelector('#snCancel').onclick = ()=>edit(null);
    panel.querySelector('#snForm').onsubmit = async e=>{
      e.preventDefault();
      const name = panel.querySelector('#snName').value.trim();
      if(!name){ toast('أدخل الاسم'); panel.querySelector('#snName').focus(); return; }
      if(arr().some(x=>x.id!==selId && (x.name||'').trim()===name)){ toast('الاسم موجود مسبقًا'); return; }
      const t = it || {id:uid()};
      const old = t.name;
      t.name = name;
      const note = panel.querySelector('#snNote').value.trim(); if(note) t.note = note; else delete t.note;
      if(panel.querySelector('#snAct').checked) delete t.inactive; else t.inactive = true;
      if(D.cats){ const c = panel.querySelector('[data-cat].on'); t.category = c ? c.dataset.cat : 'إداري'; }
      if(D.fieldMeta){ t.paths = Array.from(panel.querySelectorAll('[data-p]:checked')).map(x=>x.dataset.p);
        t.activities = [...new Set(panel.querySelector('#snActs').value.split(/\n|،|,/).map(s=>s.trim()).filter(Boolean))]; }
      if(!it) arr().push(t);
      /* المكان يُحفظ في الطلبات بالاسم: تحديث الطلبات عند إعادة التسمية حتى لا تنفصل */
      if(it && D.key==='venues' && old && old!==name) (state.orders||[]).forEach(o=>{ if(o.venue===old) o.venue = name; });
      await saveState(); toast(it?'تم حفظ التعديل':'تمت الإضافة');
      selId = t.id; rows(); edit(selId);
    };
  }
  const qi = body.querySelector('#snQ'); if(qi) qi.oninput = ()=>{ q = qi.value.trim(); rows(); };
  body.querySelector('#snAdd').onclick = ()=>{ edit(null); panel.querySelector('#snName').focus(); };
  rows(); edit(null);
}
/* صفحات غير القوائم: المحتوى الحالي كما هو تحت رأس موحّد، والبحث يصفّي صفوف جداولها */
const SET_ADD = { schools:'quickAddSchool', trainers:'quickAddTrainer', users:'quickAddUser' };
function setWrapPage(body, id, title){
  const host = document.createElement('div'); host.className = 'sn-content';
  const addFn = SET_ADD[id] && typeof window[SET_ADD[id]]==='function' ? SET_ADD[id] : null;
  body.innerHTML = setPageHeadHtml(title, {add:!!addFn});
  body.appendChild(host);
  setRenderSub(host, id);
  if(addFn) body.querySelector('#snAdd').onclick = ()=>window[addFn]();
  /* إن كان للصفحة بحثها الخاص (مثل المدارس) لا نكرّره */
  if(host.querySelector('input[type=search], input[placeholder*="بحث"], #schSearch')){ const s = body.querySelector('.sn-search'); if(s) s.remove(); }
  const qi = body.querySelector('#snQ');
  if(qi) qi.oninput = ()=>{ const v = qi.value.trim();
    host.querySelectorAll('table tbody tr').forEach(tr=>{ tr.style.display = !v || tr.textContent.includes(v) ? '' : 'none'; });
    host.querySelectorAll('.fm-row').forEach(r=>{ r.style.display = !v || r.textContent.includes(v) ? '' : 'none'; }); };
}
/* ── الصفحة ── */
(function(){
  if(typeof renderSettingsHub!=='function') return;
  const _hub = renderSettingsHub;
  renderSettingsHub = function(c){
    if(currentRole!=='admin') return _hub.apply(this, arguments);
    snRestore();
    if(settingsTab==='lists') settingsTab = 'schools';
    let grp = SET_GROUPS.find(g=>g.subs.some(x=>x[0]===settingsTab));
    if(!grp){ grp = SET_GROUPS[0]; settingsTab = grp.subs[0][0]; }
    const pending = (state.trainerRequests||[]).filter(r=>r.status==='pending').length;
    const cur = grp.subs.find(x=>x[0]===settingsTab);
    c.innerHTML = `<div class="sn">${setNotebookHtml(grp, settingsTab, pending)}<section class="sn-main" id="hubBody"></section></div>`;
    const body = c.querySelector('#hubBody');
    if(SET_LISTS[settingsTab]) setListPage(body, settingsTab); else setWrapPage(body, settingsTab, cur ? cur[1] : '');
    snSave();
    c.querySelectorAll('[data-grp]').forEach(b=>b.onclick=()=>{ const g=SET_GROUPS.find(x=>x.id===b.dataset.grp); settingsTab=g.subs[0][0]; snSave(); render(); });
    const bindPages = ()=>c.querySelectorAll('#snPages [data-hub]').forEach(b=>b.onclick=()=>{ settingsTab=b.dataset.hub; snSave(); render(); });
    bindPages();
    const f = c.querySelector('#snFind'), pages = c.querySelector('#snPages'), orig = pages.innerHTML;
    f.oninput = ()=>{ const v = f.value.trim();
      if(!v){ pages.innerHTML = orig; bindPages(); return; }
      const hits = SET_GROUPS.flatMap(g=>g.subs.map(x=>({g,x}))).filter(({x})=>x[1].includes(v));
      pages.innerHTML = hits.map(({g,x})=>`<button type="button" class="sn-page${x[0]===settingsTab?' on':''}" data-hub="${x[0]}">${icon(x[2],15)}<span>${escapeHtml(x[1])}</span><small>${escapeHtml(g.l)}</small></button>`).join('') || '<span class="sn-none">لا يوجد قسم بهذا الاسم</span>';
      bindPages(); };
    f.onkeydown = e=>{ if(e.key==='Enter'){ const b = pages.querySelector('[data-hub]'); if(b) b.click(); } };
  };
})();
