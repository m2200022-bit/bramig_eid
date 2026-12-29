/* مركز الإعدادات — يُحمَّل عند فتحه (حزمة admin) */


function renderSettingsHub(c){
  const pending = state.trainerRequests.filter(r=>r.status==='pending').length;
  if(currentRole!=='admin'){
    const tabs = [['portal','بوابة مقدّم الفعالية','users'],['occasions','تقويم المناسبات','calendar']];
    if(!tabs.find(t=>t[0]===settingsTab)) settingsTab = tabs[0][0];
    c.innerHTML = `<div class="hub-tabs" role="tablist">${tabs.map(t=>`<button type="button" role="tab" class="hub-tab${t[0]===settingsTab?' on':''}" data-hub="${t[0]}">${icon(t[2],16)}<span>${escapeHtml(t[1])}</span></button>`).join('')}</div><div id="hubBody"></div>`;
    setRenderSub(c.querySelector('#hubBody'), settingsTab);
    c.querySelectorAll('[data-hub]').forEach(b=>b.onclick=()=>{ settingsTab=b.dataset.hub; render(); });
    return;
  }
  if(settingsTab==='lists') settingsTab = 'schools';
  let grp = SET_GROUPS.find(g=>g.subs.some(x=>x[0]===settingsTab));
  if(!grp){ grp = SET_GROUPS[0]; settingsTab = grp.subs[0][0]; }
  const badge = id => id==='approvals' && pending ? `<em>${pending}</em>` : '';
  const cur = grp.subs.find(x=>x[0]===settingsTab);
  c.innerHTML = `<div class="set-wrap">
      <aside class="set-nav" aria-label="أقسام الإعدادات">
        <div class="set-nav-hd">${icon('settings',16)} الإعدادات</div>
        <input class="set-find" id="setFind" placeholder="ابحث عن قسم…" autocomplete="off">
        ${SET_GROUPS.map(g=>`<div class="set-g" data-g="${g.id}"><div class="set-gh">${escapeHtml(g.l)}</div>
          ${g.subs.map(x=>`<button type="button" class="set-it${x[0]===settingsTab?' on':''}${x[0]==='danger'?' warn':''}" data-hub="${x[0]}">${icon(x[2],15)}<span>${escapeHtml(x[1])}</span>${badge(x[0])}</button>`).join('')}</div>`).join('')}
      </aside>
      <section class="set-main">
        <div class="set-crumb"><span>${escapeHtml(grp.l)}</span>${icon('chevronLeft',13)}<b>${escapeHtml(cur?cur[1]:'')}</b></div>
        <div id="hubBody"></div>
      </section></div>`;
  setRenderSub(c.querySelector('#hubBody'), settingsTab);
  c.querySelectorAll('[data-hub]').forEach(b=>b.onclick=()=>{ settingsTab=b.dataset.hub; render(); });
  const f = c.querySelector('#setFind');
  f.oninput = ()=>{ const v=f.value.trim();
    c.querySelectorAll('.set-it').forEach(b=>b.style.display = !v || b.textContent.includes(v) ? '' : 'none');
    c.querySelectorAll('.set-g').forEach(g=>g.style.display = Array.from(g.querySelectorAll('.set-it')).some(b=>b.style.display!=='none') ? '' : 'none'); };
  f.onkeydown = e=>{ if(e.key==='Enter'){ const b=Array.from(c.querySelectorAll('.set-it')).find(x=>x.style.display!=='none'); if(b) b.click(); } };
}
function setRenderSub(body, id){
  /* أقسام مدمجة: المستهدفات داخل المواسم، والعمليات الحساسة داخل الأمان */
  if(id==='targets') id = 'seasons';
  if(id==='danger') id = 'security';
  if(id==='seasons' && !body.__merged){
    const a = document.createElement('div'), b = document.createElement('div'); body.innerHTML=''; body.append(a, b);
    renderSeasonsTab(a); b.__merged = true; renderTargetsEditor(b); return;
  }
  if(id==='security' && !body.__merged){
    const a = document.createElement('div'), b = document.createElement('div'); body.innerHTML=''; body.append(a, b);
    renderSecurityTab(a); b.__merged = true; setRenderSub(b, '__danger'); return;
  }
  if(id==='__danger') id = 'danger';
  if(id==='approvals') return renderApprovalsPage(body);
  if(id==='portal') return renderTrainerPortalPage(body);
  if(id==='audit'){ body.innerHTML = auditCardHtml(); return; }
  if(id==='targets') return renderTargetsEditor(body);
  if(id==='seasons') return renderSeasonsTab(body);
  if(id==='security') return renderSecurityTab(body);
  if(id==='catalog') return renderCatalogTab(body);
  if(id==='formats') return renderFmtTab(body);
  if(id==='occasions') return renderOccasionsTab(body);
  /* أقسام صفحة القوائم: تُرسم الصفحة كاملة (لتبقى كل الوظائف مربوطة) ويُعرض القسم المطلوب فقط */
  renderSettingsPage(body);
  const cards = Array.from(body.querySelectorAll(':scope > .card'));
  const title = el => { const h = el.querySelector('h2'); return h ? h.textContent.replace(/\s+/g,' ').trim() : ''; };
  const dataCard = cards.find(x=>title(x).startsWith(SET_CARD.data));
  if(id==='danger' && dataCard){
    /* العمليات الحساسة: الاسترجاع والأرشفة وحذف المكرر — تُنقل (بأزرارها وروابطها) إلى بطاقة تحذيرية */
    const dz = document.createElement('div'); dz.className = 'card set-danger';
    dz.innerHTML = `<h2>${icon('alert',15)} عمليات تؤثر على البيانات</h2><div class="helper" style="margin-bottom:10px;">تأكّد من أخذ نسخة احتياطية قبل أي عملية هنا.</div><div class="set-dz"></div>`;
    const dzb = dz.querySelector('.set-dz');
    Array.from(dataCard.querySelectorAll('button, input[type=file]')).forEach(b=>{
      const t = (b.textContent||'') + ' ' + (b.getAttribute('onclick')||'') + ' ' + (b.id||'');
      if(/استيراد نسخة|dm_restoreFile|أرشفة سنة|openArchiveModal|حذف المكرر|dm_dedupe/.test(t)) dzb.appendChild(b);
    });
    body.insertBefore(dz, body.firstChild);
  } else if(id==='data' && dataCard){
    Array.from(dataCard.querySelectorAll('button, input[type=file]')).forEach(b=>{
      const t = (b.textContent||'') + ' ' + (b.getAttribute('onclick')||'') + ' ' + (b.id||'');
      if(/استيراد نسخة|dm_restoreFile|أرشفة سنة|openArchiveModal|حذف المكرر|dm_dedupe/.test(t)) b.style.display='none';
    });
    const n = document.createElement('div'); n.className = 'helper'; n.style.marginTop = '8px';
    n.innerHTML = `الاسترجاع والأرشفة وحذف المكرر في قسم <a href="#" onclick="settingsTab='security';render();return false;">الأمان والعمليات الحساسة</a>.`;
    dataCard.appendChild(n);
  }
  const want = SET_CARD[id];
  cards.forEach(x=>{ if(!(want && title(x).startsWith(want)) && !(id==='danger' && title(x).startsWith(SET_CARD.danger))) x.style.display='none'; });
  /* عدّاد وبحث للقوائم الطويلة */
  cards.filter(x=>x.style.display!=='none').forEach(x=>{
    const rows = x.querySelectorAll('table tbody tr'); const h = x.querySelector('h2');
    const real = Array.from(rows).filter(r=>!r.querySelector('.empty-state'));
    if(h && real.length && !h.querySelector('.set-n')){ const e=document.createElement('span'); e.className='set-n'; e.textContent=real.length; const tn = Array.from(h.childNodes).find(n=>n.nodeType===3 && n.textContent.trim());
      if(tn){ const w=document.createElement('span'); w.className='set-tt'; tn.replaceWith(w); w.append(document.createTextNode(tn.textContent.trim()+' '), e); } else h.appendChild(e); }
    if(real.length > 8 && !x.querySelector('#schSearch')){
      const q = document.createElement('input'); q.className = 'set-q'; q.placeholder = 'بحث في القائمة…'; q.autocomplete='off';
      const tb = x.querySelector('table'); tb.parentNode.insertBefore(q, tb);
      q.oninput = ()=>{ const v = q.value.trim(); real.forEach(r=>r.style.display = !v || r.textContent.includes(v) ? '' : 'none'); };
    }
  });
}
function yearOptions(sel){
  const set = new Set([acadYearOf(todayStr())]);
  state.orders.forEach(o=>{ if(o.date) set.add(acadYearOf(o.date)); });
  (state.targets||[]).forEach(t=>set.add(t.year));
  const cur = acadYearOf(todayStr()); const [a] = cur.split('-').map(Number); set.add(`${a+1}-${a+2}`);
  return Array.from(set).filter(Boolean).sort().reverse().map(y=>`<option value="${y}" ${y===sel?'selected':''}>${acadYearLabel(y)}${y===cur?' (الحالية)':''}</option>`).join('');
}
function renderTargetsEditor(c){
  if(!targetsYear) targetsYear = acadYearOf(todayStr());
  const rows = targetsProgress(targetsYear);
  c.innerHTML = `<div class="card">
    <h2>${icon('flag',15)} المستهدفات السنوية لكل مجال
      <select id="tg_year" style="width:auto;">${yearOptions(targetsYear)}</select></h2>
    <div class="helper" style="margin-bottom:10px;">حدّد عدد الفعاليات المستهدف لكل مجال في السنة الدراسية (من أغسطس إلى يوليو). يُحسب المنجز من الفعاليات المقيّمة «تم»، ويظهر المجدول بلون أفتح. يظهر التقدّم في الصفحة الرئيسية وفي تقرير «المستهدفات السنوية».</div>
    <table class="set-table tg-tbl"><thead><tr><th style="text-align:right;">المجال</th><th style="width:120px;">المستهدف</th><th>المنجزة</th><th>المجدولة</th><th style="width:34%;">التقدّم</th><th>النسبة</th></tr></thead>
    <tbody>${rows.map(r=>`<tr><td style="text-align:right;font-weight:700;">${escapeHtml(r.name)}</td>
      <td><input type="number" min="0" lang="en" class="num tg-in" data-f="${r.id}" value="${r.target||''}" style="width:90px;text-align:center;"></td>
      <td>${r.done}</td><td>${r.planned}</td><td>${progressBarHtml(r)}</td>
      <td><b class="tg-pct ${r.pct===null?'':r.pct>=100?'ok':r.pct>=60?'mid':'low'}">${r.pct===null?'—':r.pct+'%'}</b></td></tr>`).join('')}</tbody></table>
    <div style="margin-top:12px;"><button class="btn btn-primary" id="tg_save">${icon('save',15)} حفظ المستهدفات</button></div>
  </div>`;
  c.querySelector('#tg_year').onchange = e=>{ targetsYear = e.target.value; renderTargetsEditor(c); };
  c.querySelector('#tg_save').onclick = async ()=>{
    state.targets = state.targets || [];
    c.querySelectorAll('.tg-in').forEach(inp=>{
      const id = `${targetsYear}|${inp.dataset.f}`, v = Number(inp.value)||0;
      const ex = state.targets.find(x=>x.id===id);
      if(v){ if(ex) ex.target = v; else state.targets.push({id, year:targetsYear, fieldId:inp.dataset.f, target:v}); }
      else if(ex) state.targets = state.targets.filter(x=>x.id!==id);
    });
    await saveState(); toast('حُفظت المستهدفات'); renderTargetsEditor(c);
  };
}





function authMigratedAll(){ return (state.users||[]).every(u=>u.authUid); }

/* ══ لوحة الأمان (الإعدادات ← الأمان) ══ */
function renderSecurityTab(c){
  const users = state.users||[];
  const done = users.filter(u=>u.authUid).length;
  const locked = state.authMode==='firebase';
  const rules = securityRulesText();
  c.innerHTML = `<div class="card sec">
    <h2>${icon('shield',17)} أمان الدخول والبيانات</h2>
    <ol class="sec-steps">
      <li class="${done===users.length?'ok':''}"><b>ترحيل الحسابات إلى Firebase</b> — ${done} من ${users.length} مستخدم
        ${done<users.length?`<div><button class="btn btn-primary btn-sm" id="sec_migrate">${icon('refresh',14)} ترحيل كل الحسابات الآن</button></div>`:''}</li>
      <li class="${locked?'ok':''}"><b>مسح كلمات المرور من قاعدة البيانات</b>
        ${locked?' — تم':`<div><button class="btn btn-outline btn-sm" id="sec_strip" ${done<users.length?'disabled':''}>${icon('trash',14)} مسح كلمات المرور</button>
        <span class="helper">يتاح بعد ترحيل الجميع. بعده لا تُحفظ أي كلمة مرور في النظام.</span></div>`}</li>
      <li class="ok"><b>قواعد الحماية في Firebase</b> — منشورة ومطابقة لهذا النص (تحقق 18/12/2026). يُستخدم عند الحاجة لإعادة قسم نظام الفعاليات في Firestore ← Rules دون المساس بأقسام الأنظمة الأخرى:
        <pre class="sec-rules" dir="ltr">${escapeHtml(rules)}</pre>
        <button class="btn btn-outline btn-sm" id="sec_copy">${icon('copy',14)} نسخ القواعد</button></li>
    </ol>
    <table class="audit-tbl"><thead><tr><th>المستخدم</th><th>الدور</th><th>حساب Firebase</th></tr></thead><tbody>
      ${users.map(u=>`<tr><td>${escapeHtml(u.displayName||u.username)} <small dir="ltr">(${escapeHtml(u.username)})</small></td><td>${u.role==='admin'?'مدير نظام':u.role==='user'?'مستخدم':'مقدم فعالية'}</td>
        <td>${u.authUid?'<span class="badge ok">مُرحَّل</span>':'<span class="badge bad">لم يُرحَّل</span>'}</td></tr>`).join('')}
    </tbody></table></div>`;
  const mg = c.querySelector('#sec_migrate');
  if(mg) mg.onclick = async ()=>{
    mg.disabled = true; let ok=0, bad=[];
    for(const u of users){
      if(u.authUid) continue;
      if(!u.password){ bad.push(u.username+' (بلا كلمة مرور)'); continue; }
      mg.textContent = `جارٍ ترحيل ${u.username}…`;
      try{ u.authUid = await provisionAuthUser(u, u.password, 1); u.authGen = 1; await addMember(u.authUid); ok++; }
      catch(e){ bad.push(`${u.username} (${e.code||e.message})`); }
    }
    /* المستخدم الحالي ضمن الأعضاء أيضًا */
    try{ const cu = fbAuth().currentUser; if(cu) await addMember(cu.uid); }catch(e){}
    await saveState();
    alert(`تم ترحيل ${ok} حساب.` + (bad.length?`\n\nتعذّر:\n${bad.join('\n')}`:''));
    render();
  };
  const st = c.querySelector('#sec_strip');
  if(st) st.onclick = async ()=>{
    if(!authMigratedAll()){ toast('رحّل كل الحسابات أولًا'); return; }
    if(!fbAuth().currentUser){ alert('سجّل الخروج ثم ادخل من جديد أولًا، ليتأكد النظام أن دخولك عبر Firebase يعمل.'); return; }
    if(!confirm('سيتم حذف كلمات المرور من قاعدة البيانات نهائيًا، ويصبح الدخول عبر Firebase فقط.\nتأكد أنك تعرف كلمات مرور المستخدمين (لن تظهر بعد الآن).\nمتابعة؟')) return;
    state.authMode = 'firebase'; stripPasswordsIfLocked();
    await saveState(); toast('تم مسح كلمات المرور — الدخول الآن عبر Firebase فقط'); render();
  };
  c.querySelector('#sec_copy').onclick = ()=>{ navigator.clipboard.writeText(rules).then(()=>toast('تم نسخ القواعد')); };
}
function securityRulesText(){
  /* مطابق للقواعد المنشورة في Firebase (آخر نشر 1 ديسمبر 2026) — تحقق 18 ديسمبر */
  return `    // نظام طلبات الفعاليات والبرامج: الأعضاء المسجّلون فقط
    function isEventsMember() {
      return request.auth != null &&
        exists(/databases/$(database)/documents/appAccess/members) &&
        request.auth.uid in get(/databases/$(database)/documents/appAccess/members).data.uids;
    }
    match /appState/{doc=**} {
      allow read, write: if isEventsMember();
    }
    match /appAccess/{doc=**} {
      allow read: if request.auth != null;
      allow write: if isEventsMember();
    }
    match /appLogin/{doc=**} {
      allow get: if true;
      allow list: if false;
      allow write: if isEventsMember();
    }

    // ===== بوابة الحجز للجهات (نظام الفعاليات والبرامج) =====
    // المواعيد المنشورة: يقرؤها الجميع، ويكتبها أعضاء نظام الفعاليات فقط
    match /bookingPublic/{doc} {
      allow read: if true;
      allow write: if isEventsMember();
    }
    // طلبات الحجز: الجهة تنشئ طلبًا جديدًا فقط، وتتابعه برابطه السري (get)
    // ولا يستعرض القائمة أو يعدّل أو يحذف إلا أعضاء نظام الفعاليات
    match /bookingRequests/{id} {
      allow get: if true;
      allow list, update, delete: if isEventsMember();
      allow create: if id.size() >= 16
        && request.resource.data.keys().hasOnly(['status','programId','programName','date','timeFrom','timeTo','trainerId',
             'schoolId','schoolName','contact','phone','count','placeType','note','alt','createdAt'])
        && request.resource.data.status == 'new'
        && request.resource.data.date is string && request.resource.data.date.size() == 10
        && request.resource.data.contact is string && request.resource.data.contact.size() > 1 && request.resource.data.contact.size() < 80
        && request.resource.data.phone is string && request.resource.data.phone.size() >= 8 && request.resource.data.phone.size() < 20
        && request.resource.data.schoolName is string && request.resource.data.schoolName.size() < 130
        && request.resource.data.note is string && request.resource.data.note.size() < 1000
        && request.resource.data.alt is string && request.resource.data.alt.size() < 130;
    }`;
}     /* {key,label,savedOrders,savedAudit} أثناء عرض أرشيف */

function occRuleLabel(oc){
  if(oc.type==='g'){ const [m,d]=oc.rule.split('-').map(Number); return `${d} ${['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'][m-1]} سنويًا`; }
  if(oc.type==='h'){ const [m,d]=oc.rule.split('-').map(Number); return `${d} ${['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'][m-1]} (هجري)`; }
  if(oc.type==='nth'){ const [m,wd,n]=oc.rule.split('-').map(Number); return `${['الأول','الثاني','الثالث','الرابع'][n-1]} ${['أحد','إثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'][wd]} من ${['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'][m-1]}`; }
  return fmtDateRaw(oc.rule);
}

function editOccasion(id){
  const oc = id ? state.occasions.find(x=>x.id===id) : {type:'g', rule:'', name:'', suggest:'', lead:21};
  if(!oc) return;
  const [a,b,c] = String(oc.rule||'').split('-');
  const body = `<div class="oc-form">
    <label>اسم المناسبة</label><input id="oe_name" value="${escapeHtml(oc.name||'')}">
    <label>نوع التاريخ</label><select id="oe_type">
      <option value="g" ${oc.type==='g'?'selected':''}>ميلادي ثابت كل سنة</option>
      <option value="h" ${oc.type==='h'?'selected':''}>هجري ثابت كل سنة</option>
      <option value="nth" ${oc.type==='nth'?'selected':''}>يوم محدد من الأسبوع في شهر (مثل الثلاثاء الثاني)</option>
      <option value="once" ${oc.type==='once'?'selected':''}>تاريخ واحد فقط</option></select>
    <div id="oe_rule"></div>
    <label>البرامج المقترحة</label><input id="oe_sug" value="${escapeHtml(oc.suggest||'')}">
    <label>التنبيه قبلها بـ (يوم)</label><input id="oe_lead" type="number" min="1" lang="en" value="${oc.lead||21}">
    <div class="modal-actions" style="justify-content:flex-start;"><button class="btn btn-primary" id="oe_save">${icon('save',14)} حفظ</button></div></div>`;
  showInfoModal(`${icon('calendar',17)} ${id?'تعديل مناسبة':'إضافة مناسبة'}`, body, box=>{
    box.style.maxWidth='520px';
    const MON = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    const HMON = ['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'];
    const opts = (arr, sel) => arr.map((n,i)=>`<option value="${i+1}" ${Number(sel)===i+1?'selected':''}>${n}</option>`).join('');
    const days = sel => Array.from({length:31},(_,i)=>`<option value="${i+1}" ${Number(sel)===i+1?'selected':''}>${i+1}</option>`).join('');
    const drawRule = ()=>{
      const t = box.querySelector('#oe_type').value, r = box.querySelector('#oe_rule');
      const same = t===oc.type;
      if(t==='g') r.innerHTML = `<label>اليوم والشهر</label><div class="oc-row"><select id="oe_d">${days(same?b:1)}</select><select id="oe_m">${opts(MON, same?a:1)}</select></div>`;
      else if(t==='h') r.innerHTML = `<label>اليوم والشهر الهجري</label><div class="oc-row"><select id="oe_d">${days(same?b:1)}</select><select id="oe_m">${opts(HMON, same?a:1)}</select></div>`;
      else if(t==='nth') r.innerHTML = `<label>الترتيب واليوم والشهر</label><div class="oc-row"><select id="oe_n">${opts(['الأول','الثاني','الثالث','الرابع'], same?c:1)}</select>
          <select id="oe_wd">${['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'].map((n,i)=>`<option value="${i}" ${same&&Number(b)===i?'selected':''}>${n}</option>`).join('')}</select><select id="oe_m">${opts(MON, same?a:1)}</select></div>`;
      else r.innerHTML = `<label>التاريخ</label><input id="oe_date" type="date" lang="en-GB" value="${same?oc.rule:''}">`;
    };
    box.querySelector('#oe_type').onchange = drawRule; drawRule();
    box.querySelector('#oe_save').onclick = async ()=>{
      const name = box.querySelector('#oe_name').value.trim(); if(!name){ toast('اكتب اسم المناسبة'); return; }
      const t = box.querySelector('#oe_type').value; const v = k => (box.querySelector('#'+k)||{}).value;
      const rule = t==='g' ? `${String(v('oe_m')).padStart(2,'0')}-${String(v('oe_d')).padStart(2,'0')}`
                 : t==='h' ? `${v('oe_m')}-${v('oe_d')}` : t==='nth' ? `${v('oe_m')}-${v('oe_wd')}-${v('oe_n')}` : v('oe_date');
      if(!rule){ toast('حدّد التاريخ'); return; }
      const rec = {name, type:t, rule, suggest: box.querySelector('#oe_sug').value.trim(), lead: Number(box.querySelector('#oe_lead').value)||21};
      if(id) Object.assign(oc, rec); else state.occasions.push(Object.assign({id:uid()}, rec));
      await saveState(); closeModal(); toast('حُفظت المناسبة'); render();
    };
  });
}
function renderOccasionsTab(c){
  ensureOccasions();
  const up = upcomingOccasions(365);
  const canEdit = currentRole==='admin';
  c.innerHTML = `<div class="card"><h2>${icon('calendar',15)} تقويم المناسبات
      ${canEdit?`<button class="btn btn-primary btn-sm" onclick="editOccasion()">${icon('plus',13)} إضافة مناسبة</button>`:''}</h2>
    <div class="helper" style="margin-bottom:10px;">المناسبات خلال السنة القادمة بتاريخها الميلادي والهجري (تقويم أم القرى). «مخطط لها» = فعاليات في الأسبوع السابق للمناسبة أو يومها. تظهر المناسبة في الصفحة الرئيسية حين يقترب موعدها، وفي تقويم الطلبات.</div>
    <table class="set-table occ-tbl"><thead><tr><th style="text-align:right;">المناسبة</th><th>التاريخ</th><th>الهجري</th><th>المتبقي</th><th>مخطط لها</th><th style="text-align:right;">برامج مقترحة</th><th></th></tr></thead><tbody>
    ${up.map(x=>`<tr class="${x.left<=x.oc.lead&&!x.planned?'occ-warn':''}">
      <td style="text-align:right;"><b>${escapeHtml(x.oc.name)}</b><div class="helper">${escapeHtml(occRuleLabel(x.oc))}</div></td>
      <td style="white-space:nowrap;">${dayNameOf(x.date)}<br><b>${fmtDateRaw(x.date)}</b></td>
      <td style="white-space:nowrap;" class="helper">${escapeHtml(hijriLabel(x.date))}</td>
      <td><b>${x.left===0?'اليوم':x.left+' يوم'}</b></td>
      <td>${x.planned?`<span class="st st-done">${x.planned}</span>`:`<span class="st st-late">لا شيء</span>`}</td>
      <td style="text-align:right;" class="helper">${escapeHtml(x.oc.suggest||'')}</td>
      <td style="white-space:nowrap;">${currentRole!=='trainer'?`<button class="icon-btn" title="طلب فعالية لهذه المناسبة" aria-label="طلب فعالية" onclick="newOrderForOccasion('${addDaysISO(x.date, 0)}', ${JSON.stringify(x.oc.name).replace(/"/g,'&quot;')})">${icon('filePlus',13)}</button>`:''}
        ${canEdit?`<button class="icon-btn" title="تعديل" aria-label="تعديل" onclick="editOccasion('${x.oc.id}')">${icon('edit',13)}</button>
        <button class="icon-btn danger" title="حذف" aria-label="حذف" onclick="if(confirm('حذف المناسبة؟')){state.occasions=state.occasions.filter(o=>o.id!=='${x.oc.id}');saveState();render();}">${icon('trash',13)}</button>`:''}</td></tr>`).join('')
      || `<tr><td colspan="7"><div class="empty-state">لا توجد مناسبات</div></td></tr>`}
    </tbody></table></div>`;
}



/* ══════ جدول المقدّمين: التقويم الزمني (صف لكل مقدّم × عمود لكل يوم) ══════ */
