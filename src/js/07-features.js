/* ══════════════════════════════════════════════════════════════════
   نسخ فعالية لتاريخ آخر (قالب) — يحتفظ بكل البيانات ويغيّر التاريخ
   ══════════════════════════════════════════════════════════════════ */
function duplicateOrder(id){
  const src = state.orders.find(o=>o.id===id); if(!src) return;
  const span = Math.max(0, daysCount(src.date, orderEnd(src)) - 1);
  openModal('نسخ الفعالية: '+(src.title||''), [
    {name:'date', label:'تاريخ الفعالية الجديدة', type:'date', required:true},
    {name:'timeFrom', label:'من الساعة', type:'time'},
    {name:'timeTo', label:'إلى الساعة', type:'time'},
  ], async v=>{
    const clash = (src.trainerIds||[]).map(tid=>{
      const c = trainerConflictSingle(tid, v.date, v.timeFrom||src.timeFrom, v.timeTo||src.timeTo, null, addDaysISO(v.date, span));
      const t = state.trainers.find(x=>x.id===tid);
      return c ? `• ${t?t.name:''}: أمر ${c.serial} — ${c.title}` : '';
    }).filter(Boolean);
    if(clash.length && !confirm('تنبيه تضارب في التاريخ الجديد:\n\n'+clash.join('\n')+'\n\nمتابعة النسخ؟')) return false;
    const copy = JSON.parse(JSON.stringify(src));
    Object.assign(copy, {
      id: uid(), createdAt: Date.now(), serial: nextOrderSerial(),
      date: v.date, dateTo: addDaysISO(v.date, span),
      timeFrom: v.timeFrom || src.timeFrom, timeTo: v.timeTo || src.timeTo,
      status:'active', completionStatus:'', notDoneReason:'', supervisorRating:0, schoolRating:0,
      studentsRating:0, recommendSchool:'', evaluatedBy:'', evaluatedAt:undefined
    });
    ['postponedFrom','postponedFromTo','postponedFromTime','postponedAt','postponedHadClash'].forEach(k=>delete copy[k]);
    state.orders.push(copy);
    logAudit('duplicate', copy, `نسخة من أمر ${src.serial}`);
    await saveState();
    toast(`أُنشئ أمر التكليف ${copy.serial} بتاريخ ${fmtDateRaw(copy.date)}`);
    editOrder(copy.id);
  });
  setTimeout(()=>{
    const tf=document.getElementById('mf_timeFrom'); if(tf) tf.value=src.timeFrom||'';
    const tt=document.getElementById('mf_timeTo'); if(tt) tt.value=src.timeTo||'';
  },0);
}

/* ══════════════════════════════════════════════════════════════════
   إرسال أمر التكليف بالواتساب — رسالة جاهزة للمشرف أو المقدّم
   ══════════════════════════════════════════════════════════════════ */
function waNumber(phone){
  const d = String(phone||'').replace(/\D/g,'').replace(/^0+/,'');
  if(!d) return '';
  return d.length <= 8 ? '974' + d : d;
}
function orderWhatsAppText(o, who){
  const sc = state.schools.find(x=>x.id===o.schoolId);
  const sv = sc ? (sc.supervisors||[]).find(x=>x.id===o.supervisorId) : null;
  const trs = (o.trainerIds||[]).map(id=>state.trainers.find(t=>t.id===id)).filter(Boolean);
  const d1 = fmtDateRaw(o.date), d2 = fmtDateRaw(orderEnd(o));
  const L = [];
  L.push(`السلام عليكم ورحمة الله${who?` ${who}`:''}،`);
  L.push('');
  L.push(`*أمر تكليف رقم ${o.serial}*`);
  L.push(`📌 ${o.title||''}`);
  L.push(`📅 ${dayNameOf(o.date)} ${d1}${d2!==d1?` — ${dayNameOf(orderEnd(o))} ${d2}`:''}`);
  if(o.timeFrom||o.timeTo) L.push(`⏰ من ${o.timeFrom||'—'} إلى ${o.timeTo||'—'}`);
  if(sc) L.push(`🏫 ${sc.name}`);
  if(o.venue) L.push(`📍 مكان التنفيذ: ${o.venue}`);
  if(o.participantsCount) L.push(`👥 عدد المستهدفين: ${o.participantsCount}`);
  if(sv) L.push(`👤 المشرف: ${sv.name}${sv.phone?` — ${sv.phone}`:''}`);
  if(trs.length) L.push(`🎤 مقدّم المبادرة: ${trs.map(t=>t.phone?`${t.name} (${t.phone})`:t.name).join('، ')}`);
  L.push('');
  L.push(((state.printHeader&&state.printHeader.line2)||state.orgName||''));
  return L.join('\n');
}
function shareOrderWhatsApp(id){
  const o = state.orders.find(x=>x.id===id); if(!o) return;
  const sc = state.schools.find(x=>x.id===o.schoolId);
  const sv = sc ? (sc.supervisors||[]).find(x=>x.id===o.supervisorId) : null;
  const people = [];
  if(sv) people.push({role:'المشرف', name:sv.name, phone:sv.phone});
  (o.trainerIds||[]).map(i=>state.trainers.find(t=>t.id===i)).filter(Boolean)
    .forEach(t=>people.push({role:'مقدّم المبادرة', name:t.name, phone:t.phone}));
  const body = `
    <div class="helper" style="margin-bottom:10px;">اختر المستلم لتُفتح محادثة واتساب برسالة جاهزة بتفاصيل أمر التكليف.</div>
    <div style="display:flex;flex-direction:column;gap:7px;">
      ${people.map((p,i)=>`<button type="button" class="wa-pick" data-i="${i}" ${p.phone?'':'disabled'}>
          <span class="wa-ic">${waIcon(18)}</span>
          <span style="flex:1;min-width:0;text-align:right;"><b>${escapeHtml(p.name)}</b>
            <i>${escapeHtml(p.role)}${p.phone?` · ${escapeHtml(p.phone)}`:' · لا يوجد رقم'}</i></span>
        </button>`).join('')}
      <button type="button" class="wa-pick" data-i="any">
        <span class="wa-ic">${icon('message',18)}</span>
        <span style="flex:1;text-align:right;"><b>مستلم آخر</b><i>اختر جهة الاتصال من واتساب</i></span>
      </button>
      <button type="button" class="wa-pick" data-i="copy">
        <span class="wa-ic">${icon('copy',18)}</span>
        <span style="flex:1;text-align:right;"><b>نسخ نص الرسالة</b><i>للصقه في أي تطبيق</i></span>
      </button>
    </div>`;
  showInfoModal(`إرسال أمر التكليف ${o.serial} بالواتساب`, body, box=>{
    box.style.maxWidth='460px';
    box.querySelectorAll('.wa-pick').forEach(b=>{
      b.onclick = async ()=>{
        const i = b.dataset.i;
        if(i==='copy'){
          try{ await navigator.clipboard.writeText(orderWhatsAppText(o)); toast('نُسخ نص الرسالة'); }
          catch(e){ toast('تعذّر النسخ'); }
          return;
        }
        const p = i==='any' ? null : people[Number(i)];
        const txt = encodeURIComponent(orderWhatsAppText(o, p ? p.name : ''));
        const url = p ? `https://wa.me/${waNumber(p.phone)}?text=${txt}` : `https://wa.me/?text=${txt}`;
        window.open(url, '_blank', 'noopener,noreferrer');
        closeModal();
      };
    });
  });
}

/* ══════════════════════════════════════════════════════════════════
   البحث الشامل — Ctrl+K (أو ⌘K) من أي صفحة
   ══════════════════════════════════════════════════════════════════ */
function renderSearchBtn(){
  const host = document.getElementById('topbarActions'); if(!host) return;
  const b = document.createElement('button');
  b.className = 'cmdk-trigger'; b.type='button';
  b.title = 'بحث شامل (Ctrl+K)'; b.setAttribute('aria-label','بحث شامل');
  b.innerHTML = `${icon('search',15)}<span>ابحث في النظام</span><kbd>Ctrl K</kbd>`;
  b.onclick = openCommandPalette;
  host.appendChild(b);
}
function openCommandPalette(){
  if(!currentRole || document.getElementById('cmdkScrim')) return;
  const scrim = document.createElement('div'); scrim.id='cmdkScrim'; scrim.className='cmdk-scrim';
  scrim.innerHTML = `<div class="cmdk" role="dialog" aria-modal="true" aria-label="بحث شامل">
    <div class="cmdk-in">${icon('search',18)}
      <input id="cmdkQ" placeholder="ابحث عن فعالية برقمها أو عنوانها، جهة، مقدّم مبادرة، أو صفحة..." autocomplete="off">
      <kbd>Esc</kbd></div>
    <div class="cmdk-list" id="cmdkList"></div>
    <div class="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> تنقّل</span><span><kbd>Enter</kbd> فتح</span><span><kbd>Esc</kbd> إغلاق</span></div>
  </div>`;
  document.body.appendChild(scrim);
  const q = scrim.querySelector('#cmdkQ'), list = scrim.querySelector('#cmdkList');
  let items = [], sel = 0;
  const close = ()=>{ scrim.remove(); document.removeEventListener('keydown', onKey, true); };
  function build(){
    const t = q.value.trim(), nq = _mzNz(t);
    const res = [];
    const pages = visiblePages().filter(p=>!t || _mzNz(p.label).includes(nq));
    pages.slice(0, t?6:8).forEach(p=>res.push({grp:'الصفحات', ic:icon(p.icon,16), t:p.label, s:'', run:()=>{ currentPage=p.id; render(); }}));
    if(t){
      const orders = (state.orders||[]).filter(o=>{
        if(String(o.serial)===t || String(o.serial).startsWith(t)) return true;
        const sc = state.schools.find(x=>x.id===o.schoolId);
        const tn = (o.trainerIds||[]).map(id=>{const x=state.trainers.find(y=>y.id===id);return x?x.name:'';}).join(' ');
        return _mzNz(`${o.title} ${sc?sc.name:''} ${tn}`).includes(nq);
      }).sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,8);
      orders.forEach(o=>{
        const sc = state.schools.find(x=>x.id===o.schoolId);
        res.push({grp:'الفعاليات', ic:icon('fileText',16), t:`${o.serial} — ${o.title||''}`,
          s:`${fmtDateRaw(o.date)}${sc?' · '+sc.name:''}`, run:()=>viewOrderReadOnly(o.id)});
      });
      (state.schools||[]).filter(s=>_mzNz(s.name).includes(nq)).slice(0,5).forEach(s=>{
        const n = state.orders.filter(o=>o.schoolId===s.id).length;
        res.push({grp:'الجهات', ic:icon('school',16), t:s.name, s:`${n} ${eventWord(n)}`, run:()=>openSchoolProfile(s.id)});
      });
      (state.trainers||[]).filter(x=>_mzNz(x.name).includes(nq) || String(x.phone||'').includes(t)).slice(0,5).forEach(x=>{
        const n = state.orders.filter(o=>(o.trainerIds||[]).includes(x.id)).length;
        res.push({grp:'مقدّمو المبادرات', ic:icon('users',16), t:x.name, s:`${x.phone||''}${x.phone?' · ':''}${n} ${eventWord(n)}`, run:()=>openTrainerProfile(x.id)});
      });
    }
    res.push({grp:'إجراءات', ic:icon('filePlus',16), t:'إنشاء طلب فعالية جديد', s:'', run:()=>{ currentPage='newOrder'; editingOrderId=null; render(); }});
    items = res; sel = 0; draw();
  }
  function draw(){
    if(!items.length){ list.innerHTML = `<div class="cmdk-empty">لا توجد نتائج</div>`; return; }
    let html = '', g = '';
    items.forEach((it,i)=>{
      if(it.grp!==g){ g = it.grp; html += `<div class="cmdk-grp">${escapeHtml(g)}</div>`; }
      html += `<button type="button" class="cmdk-it${i===sel?' on':''}" data-i="${i}">
        <span class="cmdk-ic">${it.ic}</span><span class="cmdk-t">${escapeHtml(it.t)}</span>
        ${it.s?`<span class="cmdk-s">${escapeHtml(it.s)}</span>`:''}</button>`;
    });
    list.innerHTML = html;
    list.querySelectorAll('.cmdk-it').forEach(b=>{
      b.onclick = ()=>{ const it = items[Number(b.dataset.i)]; close(); it.run(); };
      b.onmousemove = ()=>{ if(sel!==Number(b.dataset.i)){ sel=Number(b.dataset.i); mark(); } };
    });
  }
  function mark(){
    list.querySelectorAll('.cmdk-it').forEach(b=>b.classList.toggle('on', Number(b.dataset.i)===sel));
    const on = list.querySelector('.cmdk-it.on'); if(on) on.scrollIntoView({block:'nearest'});
  }
  function onKey(e){
    if(e.key==='Escape'){ e.preventDefault(); close(); }
    else if(e.key==='ArrowDown'){ e.preventDefault(); sel = Math.min(items.length-1, sel+1); mark(); }
    else if(e.key==='ArrowUp'){ e.preventDefault(); sel = Math.max(0, sel-1); mark(); }
    else if(e.key==='Enter' && items[sel]){ e.preventDefault(); const it=items[sel]; close(); it.run(); }
  }
  document.addEventListener('keydown', onKey, true);
  scrim.onclick = e=>{ if(e.target===scrim) close(); };
  q.addEventListener('input', build);
  build(); setTimeout(()=>q.focus(), 20);
}
function openOrdersFiltered(text){
  currentPage='ordersList'; render();
  setTimeout(()=>{
    const el = document.getElementById('ord_listFind');
    if(el){ el.value = text; el.dispatchEvent(new Event('input')); el.focus(); }
  }, 30);
}
document.addEventListener('keydown', e=>{
  if((e.ctrlKey||e.metaKey) && (e.key==='k' || e.key==='K' || e.key==='ك')){ e.preventDefault(); openCommandPalette(); }
});


/* ══════════════════════════════════════════════════════════════════
   مركز الإعدادات — القوائم، الموافقات، بوابة المقدّم، سجل التعديلات
   ══════════════════════════════════════════════════════════════════ */
/* الإعدادات: 5 مجموعات، لكل مجموعة أقسام فرعية — إعادة ترتيب للشاشة فقط دون حذف أي قائمة أو صلاحية */
const SET_GROUPS = [
  {id:'people', l:'الجهات والأشخاص', ic:'users', subs:[['schools','المدارس والمشرفون','school'],['trainers','مقدمو الفعاليات','user'],['approvals','الموافقات','checkCircle'],['portal','بوابة مقدّم الفعالية','users'],['users','المستخدمون وحسابات الدخول','shield']]},
  {id:'programs', l:'البرامج والتصنيفات', ic:'layers', subs:[['fields','مجالات المبادرة','layers'],['paths','مسارات المبادرة','activity'],['catalog','كتالوج البرامج والمواعيد','bookOpen'],['admreq','الطلبات الإدارية','clipboard']]},
  {id:'places', l:'الأماكن والموارد', ic:'building', subs:[['venues','أماكن التنفيذ الفعلية','school'],['resources','الموارد التي تُحجز','truck']]},
  {id:'plan', l:'التخطيط', ic:'flag', subs:[['targets','المستهدفات السنوية','flag'],['occasions','تقويم المناسبات','calendar']]},
  {id:'system', l:'النظام والبيانات', ic:'settings', subs:[['org','بيانات الجهة وترويسة الطباعة','fileText'],['data','إدارة البيانات','inbox'],['audit','سجل التعديلات','history'],['security','الأمان','shield'],['danger','العمليات الحساسة','alert']]},
];
/* الأقسام المأخوذة من صفحة «القوائم والبيانات» — تُعرف ببداية عنوان البطاقة */
const SET_CARD = { schools:'المدارس والمشرفون', trainers:'مقدمو الفعاليات', users:'المستخدمون وحسابات الدخول', fields:'مجالات المبادرة',
  paths:'مسارات المبادرة', admreq:'الطلبات الإدارية', venues:'أماكن التنفيذ الفعلية', resources:'الموارد التي تُحجز',
  org:'بيانات الجهة والشعار', data:'إدارة البيانات', danger:'النسخ الاحتياطي والاسترجاع' };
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
  if(id==='approvals') return renderApprovalsPage(body);
  if(id==='portal') return renderTrainerPortalPage(body);
  if(id==='audit'){ body.innerHTML = auditCardHtml(); return; }
  if(id==='targets') return renderTargetsEditor(body);
  if(id==='security') return renderSecurityTab(body);
  if(id==='catalog') return renderCatalogTab(body);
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
    n.innerHTML = `الاسترجاع والأرشفة وحذف المكرر في قسم <a href="#" onclick="settingsTab='danger';render();return false;">العمليات الحساسة</a>.`;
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

/* ══════════════════════════════════════════════════════════════════
   الفعاليات الأسبوعية المتكررة (المصلى المتنقل وأمثاله)
   كل موعد أمر تكليف مستقل (له رقمه وتقييمه ومستفيدوه)، وتجمعها سلسلة واحدة
   ══════════════════════════════════════════════════════════════════ */
function seriesTag(o){
  return o && o.seriesId ? ` <span class="series-tag" title="سلسلة أسبوعية — الموعد ${o.seriesIndex||'?'} من ${o.seriesTotal||'?'}">${icon('refresh',11)} ${o.seriesIndex||''}/${o.seriesTotal||''}</span>` : '';
}
function openRecurringPreview(base, until, printMode){
  const span = Math.max(0, daysCount(base.date, base.dateTo) - 1);
  const dates = [];
  for(let d = base.date; d <= until && dates.length < 60; d = addDaysISO(d, 7)) dates.push(d);
  if(dates.length < 2){ toast('التكرار يحتاج موعدين على الأقل — مدّد تاريخ الانتهاء'); return; }
  const info = dates.map(d=>{
    const end = addDaysISO(d, span), notes = [];
    const cf = anyTrainerConflict(base.trainerIds, d, base.timeFrom, base.timeTo, null, end);
    if(cf){ const t = state.trainers.find(x=>x.id===cf.trainerId); notes.push({k:'dan', t:`${t?t.name:'مقدّم'} مشغول (أمر ${cf.order.serial})`}); }
    checkAcademicDate(d, end).forEach(a=>notes.push({k: a.level==='block'?'dan':'warn', t:a.msg}));
    (base.trainerIds||[]).forEach(tid=>{ const lv = trainerLeaveOn(tid, d, end); if(lv){ const t=state.trainers.find(x=>x.id===tid); notes.push({k:'dan', t:`${t?t.name:'مقدّم'} في إجازة`}); } });
    resourceConflicts(base.resourceIds||[], d, end, null).forEach(x=>notes.push({k:'dan', t:`${x.res.name} محجوز (أمر ${x.order.serial})`}));
    const sd = schoolSameDay(base.schoolId, d, null);
    if(sd) notes.push({k:'warn', t:`فعالية أخرى بالجهة (أمر ${sd.serial})`});
    return {d, end, notes, on: !notes.some(n=>n.k==='dan')};
  });
  /* تنبيه يتكرر على كل المواعيد يُعرض مرة واحدة أعلى القائمة */
  const shortN = t => { const a = String(t).replace(/[\u2066-\u2069\u200e\u200f]/g,'').split(' — ')[0]; return a.length>70 ? a.slice(0,68)+'…' : a; };
  const freq = {};
  info.forEach(x=>{ new Set(x.notes.filter(n=>n.k!=='dan').map(n=>shortN(n.t))).forEach(k=>freq[k]=(freq[k]||0)+1); });
  const common = Object.keys(freq).filter(k=>freq[k] > info.length/2).map(k=>{
    const src = info.flatMap(x=>x.notes).find(n=>shortN(n.t)===k); return {k:src.k, t:k, n:freq[k]}; });
  info.forEach(x=>{ x.notes = x.notes.filter(n=>!common.some(c=>c.t===shortN(n.t))); });
  const body = `
    <div class="helper" style="margin-bottom:10px;">
      «${escapeHtml(base.title)}» كل يوم <b>${dayNameOf(base.date)}</b> من ${fmtDateRaw(base.date)} إلى ${fmtDateRaw(until)}.
      ألغِ تحديد أي موعد لا تريده (إجازة، اختبارات…). المواعيد المتعارضة مُلغاة التحديد تلقائيًا.</div>
    ${common.map(n=>`<div class="rep-banner ${n.k}">${icon('info',14)} <span>${escapeHtml(n.t)} <b>(${n.n} من ${info.length} مواعيد)</b></span></div>`).join('')}
    <div class="rep-list">
      ${info.map((x,i)=>`<label class="rep-row${x.on?'':' off'}">
        <input type="checkbox" data-i="${i}" ${x.on?'checked':''}>
        <span class="rep-n">${i+1}</span>
        <span class="rep-d">${dayNameOf(x.d)} <b>${fmtDateRaw(x.d)}</b>${x.end!==x.d?` — ${fmtDateRaw(x.end)}`:''}</span>
        <span class="rep-notes">${x.notes.map(n=>`<span class="rep-note ${n.k}" title="${escapeHtml(n.t)}">${escapeHtml(shortN(n.t))}</span>`).join('') || '<span class="rep-note ok">متاح</span>'}</span>
      </label>`).join('')}
    </div>
    <div class="rep-foot">
      <span id="repCount"></span>
      <button class="btn btn-primary" id="repCreate">${icon('plus',15)} إنشاء أوامر التكليف</button>
    </div>`;
  showInfoModal(`${icon('refresh',17)} مراجعة مواعيد الفعالية الأسبوعية`, body, box=>{
    box.style.maxWidth = '640px';
    const cbs = Array.from(box.querySelectorAll('.rep-list input'));
    const cnt = box.querySelector('#repCount'), btn = box.querySelector('#repCreate');
    const upd = ()=>{ const n = cbs.filter(c=>c.checked).length;
      cnt.innerHTML = `سيُنشأ <b>${n}</b> أمر تكليف`; btn.disabled = n<1;
      cbs.forEach(c=>c.closest('.rep-row').classList.toggle('off', !c.checked)); };
    cbs.forEach(c=>c.onchange = upd); upd();
    btn.onclick = async ()=>{
      const chosen = cbs.filter(c=>c.checked).map(c=>info[Number(c.dataset.i)]);
      const seriesId = uid(), made = [];
      chosen.forEach((x,i)=>{
        const o = JSON.parse(JSON.stringify(base));
        Object.assign(o, { id: uid(), createdAt: Date.now(), serial: nextOrderSerial(),
          date: x.d, dateTo: x.end, seriesId, seriesIndex: i+1, seriesTotal: chosen.length,
          completionStatus:'', notDoneReason:'', supervisorRating:0, schoolRating:0, studentsRating:0,
          recommendSchool:'', evaluatedBy:'', status:'active' });
        state.orders.push(o); made.push(o);
      });
      logAudit('series', made[0], `${made.length} موعدًا كل ${dayNameOf(base.date)} — الأوامر ${made[0].serial} إلى ${made[made.length-1].serial}`, true);
      await saveState(); clearOrderDraft();
      closeModal();
      toast(`أُنشئ ${made.length} أمر تكليف (${made[0].serial} – ${made[made.length-1].serial})`);
      if(document.getElementById('orderDrawer')) closeOrderDrawer(true);
      editingOrderId = null; currentPage = 'ordersList'; render();
      if(printMode==='school') setTimeout(()=>printOrderSchoolCopy(made[0].id), 150);
      else if(printMode==='admin') setTimeout(()=>printOrderAdminCopy(made[0].id), 150);
    };
  });
}
function showSeries(seriesId){
  const list = state.orders.filter(o=>o.seriesId===seriesId).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
  if(!list.length) return;
  const today = todayStr();
  const body = `<div class="rep-list">
    ${list.map(o=>`<button type="button" class="rep-row as-btn${o.status==='cancelled'?' off':''}" data-id="${o.id}">
      <span class="rep-n">${o.seriesIndex||''}</span>
      <span class="rep-d">${dayNameOf(o.date)} <b>${fmtDateRaw(o.date)}</b> · أمر ${o.serial}</span>
      <span class="rep-notes">${o.status==='cancelled' ? '<span class="rep-note dan">ملغاة</span>'
        : o.completionStatus==='تم' ? '<span class="rep-note ok">منجزة</span>'
        : (o.date < today ? '<span class="rep-note warn">بلا تقييم</span>' : '<span class="rep-note">قادمة</span>')}</span>
    </button>`).join('')}</div>`;
  showInfoModal(`${icon('refresh',17)} ${escapeHtml(list[0].title)} — ${list.length} موعدًا`, body, box=>{
    box.style.maxWidth='560px';
    box.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{ closeModal(); setTimeout(()=>viewOrderReadOnly(b.dataset.id),60); });
  });
}
async function cancelSeriesFrom(id){
  const o = state.orders.find(x=>x.id===id); if(!o || !o.seriesId) return;
  const rest = state.orders.filter(x=>x.seriesId===o.seriesId && (x.date||'') >= (o.date||'') && x.status!=='cancelled' && x.completionStatus!=='تم');
  if(!rest.length){ toast('لا توجد مواعيد قادمة قابلة للإلغاء'); return; }
  if(!confirm(`سيُلغى ${rest.length} موعدًا من ${fmtDateRaw(o.date)} فما بعد.\nتبقى مسجّلة بحالة «ملغاة» ويمكن التراجع عن كل موعد منفردًا.\n\nمتابعة؟`)) return;
  rest.forEach(x=>{ markCancelled(x, 'ضمن إلغاء بقية السلسلة'); logAudit('cancel', x, 'ضمن إلغاء بقية السلسلة', true); });
  await saveState(); toast(`أُلغي ${rest.length} موعدًا`); render();
}


/* ══════════════════════════════════════════════════════════════════
   الموارد التي تُحجز (المصلى المتنقل وأمثاله) — حجز يوم كامل
   ══════════════════════════════════════════════════════════════════ */
function resourceConflicts(resIds, date, dateTo, excludeId){
  const out = []; if(!resIds || !resIds.length || !date) return out;
  const dTo = dateTo || date;
  resIds.forEach(rid=>{
    const res = (state.resources||[]).find(r=>r.id===rid); if(!res) return;
    const x = state.orders.find(o=> o.id!==excludeId && isLiveOrder(o) && (o.resourceIds||[]).includes(rid)
      && o.date && dateRangesOverlap(date, dTo, o.date, orderEnd(o)));
    if(x) out.push({res, order:x});
  });
  return out;
}
function quickAddResource(){
  openModal('إضافة مورد يُحجز', [{name:'name', label:'اسم المورد (مثل: المصلى المتنقل)', required:true}], async v=>{
    const name = (v.name||'').trim(); if(!name) return false;
    state.resources = state.resources || [];
    if(state.resources.some(x=>x.name===name)){ toast('المورد موجود مسبقًا'); return false; }
    state.resources.push({id:uid(), name}); await saveState(); toast('تمت إضافة المورد'); render();
  });
}
function formBenef(){
  const g = k => Number((document.getElementById(k)||{}).value)||0;
  const b = {students:g('f_bStudents'), teachers:g('f_bTeachers'), parents:g('f_bParents'), others:g('f_bOthers')};
  const any = Object.values(b).some(Boolean);
  return { benef: any ? b : null, gender: (document.getElementById('f_bGender')||{}).value || '' };
}
/* جدول تفصيل المستفيدين لمجموعة فعاليات (يظهر فقط إن وُجد تفصيل) */
function benefBlock(list, forPrint){
  const withB = list.filter(o=>o.benef || o.gender);
  if(!withB.length) return '';
  const T = {students:0, teachers:0, parents:0, others:0}; const G = {};
  withB.forEach(o=>{ if(o.benef) Object.keys(T).forEach(k=>T[k]+=Number(o.benef[k])||0);
    if(o.gender) G[o.gender] = (G[o.gender]||0) + (Number(o.participantsCount)||0); });
  const cells = [['الطلاب',T.students],['المعلمون',T.teachers],['أولياء الأمور',T.parents],['آخرون',T.others]]
    .concat(Object.entries(G).map(([g,n])=>[`فعاليات ${g}`, n]));
  const th = forPrint ? `style="background:${PRINT_THEME};color:#fff;padding:1.5mm;border:1px solid ${PRINT_LINE_COLOR};font-size:9pt;"` : '';
  const td = forPrint ? `style="padding:1.5mm;border:1px solid ${PRINT_LINE_COLOR};text-align:center;font-weight:700;"` : '';
  return `<div class="${forPrint?'':'benef-sum'}" style="margin-top:${forPrint?'4mm':'14px'};">
    <div style="font-weight:800;font-size:${forPrint?'10pt':'13px'};margin-bottom:6px;">تفصيل المستفيدين <span style="font-weight:400;font-size:.85em;color:#666;">(من ${withB.length} ${eventWord(withB.length)} فيها تفصيل)</span></div>
    <table style="width:100%;border-collapse:collapse;"><thead><tr>${cells.map(c=>`<th ${th}>${escapeHtml(c[0])}</th>`).join('')}</tr></thead>
    <tbody><tr>${cells.map(c=>`<td ${td}>${c[1]}</td>`).join('')}</tr></tbody></table></div>`;
}

/* ══════════════════════════════════════════════════════════════════
   السنة الدراسية + المستهدفات السنوية لكل مجال
   ══════════════════════════════════════════════════════════════════ */
function acadYearOf(iso){
  if(!iso) return '';
  const y = Number(iso.slice(0,4)), m = Number(iso.slice(5,7));
  return m >= 8 ? `${y}-${y+1}` : `${y-1}-${y}`;
}
function acadYearLabel(k){ return k ? k.replace('-', '/') : ''; }
function acadYearRange(k){ const [a,b] = k.split('-'); return {start:`${a}-08-01`, end:`${b}-07-31`}; }
function targetOf(year, fieldId){ const t = (state.targets||[]).find(x=>x.id===`${year}|${fieldId}`); return t ? Number(t.target)||0 : 0; }
function targetsProgress(year){
  const yr = acadYearRange(year);
  const live = state.orders.filter(o=>isLiveOrder(o) && o.date && o.date>=yr.start && o.date<=yr.end && o.completionStatus!=='الغيت');
  return (state.fields||[]).map(f=>{
    const l = live.filter(o=>o.fieldId===f.id);
    const done = l.filter(o=>o.completionStatus==='تم').length;
    const target = targetOf(year, f.id);
    return {id:f.id, name:f.name, target, done, planned:l.length-done, total:l.length,
      pct: target ? Math.round(done/target*100) : null,
      people: l.filter(o=>o.completionStatus==='تم').reduce((s,o)=>s+(Number(o.participantsCount)||0),0)};
  });
}
function progressBarHtml(r){
  if(!r.target) return `<span class="helper">لا مستهدف</span>`;
  const d = Math.min(100, r.done/r.target*100), p = Math.min(100-d, r.planned/r.target*100);
  return `<div class="tg-bar" title="منجزة ${r.done} · مجدولة ${r.planned} · المستهدف ${r.target}">
    <i class="d" style="width:${d}%"></i><i class="p" style="width:${p}%"></i></div>`;
}
function yearOptions(sel){
  const set = new Set([acadYearOf(todayStr())]);
  state.orders.forEach(o=>{ if(o.date) set.add(acadYearOf(o.date)); });
  (state.targets||[]).forEach(t=>set.add(t.year));
  const cur = acadYearOf(todayStr()); const [a] = cur.split('-').map(Number); set.add(`${a+1}-${a+2}`);
  return Array.from(set).filter(Boolean).sort().reverse().map(y=>`<option value="${y}" ${y===sel?'selected':''}>${acadYearLabel(y)}${y===cur?' (الحالية)':''}</option>`).join('');
}
let targetsYear = '';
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
function appendHomeTargets(c){
  const year = acadYearOf(todayStr());
  const rows = targetsProgress(year).filter(r=>r.target).sort((a,b)=>(b.pct||0)-(a.pct||0));
  if(!rows.length) return;
  const T = rows.reduce((s,r)=>({t:s.t+r.target, d:s.d+r.done}),{t:0,d:0});
  const card = document.createElement('div');
  card.className = 'card home-targets';
  card.innerHTML = `<h2>${icon('flag',15)} المنجز مقابل المستهدف — ${acadYearLabel(year)}
      <span class="helper">${T.d} من ${T.t} (${Math.round(T.d/T.t*100)}%)</span></h2>
    <div class="tg-list">${rows.slice(0,8).map(r=>`<div class="tg-row">
      <span class="tg-n">${escapeHtml(r.name)}</span>${progressBarHtml(r)}
      <span class="tg-v"><b>${r.done}</b>/${r.target}</span></div>`).join('')}</div>
    <div class="tg-legend"><span><i class="d mid"></i> منجزة</span><span><i class="p"></i> مجدولة</span></div>`;
  c.appendChild(card);
}
function drawTargetsReport(box, back){
  if(!targetsYear) targetsYear = acadYearOf(todayStr());
  const COLS = ['المجال','المستهدف','المنجزة','المجدولة','المتبقي','نسبة الإنجاز','مستفيدو المنجز'];
  const gen = ()=>targetsProgress(targetsYear).filter(r=>r.target||r.total);
  const arr = r => [r.name, r.target||'—', r.done, r.planned, r.target?Math.max(0,r.target-r.done):'—', r.pct===null?'—':r.pct+'%', r.people];
  box.innerHTML = `<div class="card"><h2>${icon('flag',15)} المستهدفات السنوية
      <button class="btn btn-outline btn-sm" type="button" id="tgr_back">${icon('chevronRight',14)} كل التقارير</button></h2>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin-bottom:12px;">
      <div class="rp-date"><label>السنة الدراسية</label><select id="tgr_year">${yearOptions(targetsYear)}</select></div>
      <button class="icon-btn rect" id="tgr_print" title="طباعة" aria-label="طباعة">${icon('printer',17)}</button>
      <button class="icon-btn rect" id="tgr_excel" title="تنزيل Excel" aria-label="تنزيل Excel">${icon('sheet',17)}</button>
      ${currentRole==='admin'?`<button class="btn btn-outline btn-sm" id="tgr_edit">${icon('edit',14)} تعديل المستهدفات</button>`:''}
    </div><div id="tgr_res"></div></div>`;
  const draw = ()=>{
    const rows = gen(); const b = box.querySelector('#tgr_res');
    if(!rows.length){ b.innerHTML = `<div class="empty-state">لا توجد مستهدفات ولا فعاليات لهذه السنة</div>`; return; }
    b.innerHTML = repTableHtml(COLS.concat(['التقدّم']), rows.map(r=>({cells: arr(r).map(String).map(escapeHtml).concat([progressBarHtml(r)]),
      tdAttr:{0:' style="text-align:right;font-weight:700;"'}})), {});
    enhanceReportTable(b);
  };
  box.querySelector('#tgr_back').onclick = back;
  box.querySelector('#tgr_year').onchange = e=>{ targetsYear = e.target.value; draw(); };
  const ed = box.querySelector('#tgr_edit'); if(ed) ed.onclick = ()=>{ currentPage='settings'; settingsTab='targets'; render(); };
  box.querySelector('#tgr_print').onclick = ()=>{
    const rows = gen(); if(!rows.length){ toast('لا توجد بيانات'); return; }
    const T = rows.reduce((s,r)=>({t:s.t+(r.target||0), d:s.d+r.done, p:s.p+r.planned}),{t:0,d:0,p:0});
    doPrintDoc(buildReportDoc({ titleAr:'المستهدفات السنوية', subtitle:`السنة الدراسية ${acadYearLabel(targetsYear)}`,
      kpis:[{v:T.t,l:'📋 المستهدف'},{v:T.d,l:'✅ المنجزة'},{v:T.p,l:'⏳ المجدولة'},{v:T.t?Math.round(T.d/T.t*100)+'%':'—',l:'📈 الإنجاز'}],
      headers: COLS, rows: rows.map(r=>arr(r).map(String)) }), false, 'A4');
  };
  box.querySelector('#tgr_excel').onclick = ()=>{
    const rows = gen(); if(!rows.length){ toast('لا توجد بيانات'); return; }
    exportToExcel(`المستهدفات_${targetsYear}.xlsx`, COLS, rows.map(arr), `المستهدفات السنوية — ${acadYearLabel(targetsYear)}`);
  };
  draw();
}

/* ══════════════════════════════════════════════════════════════════
   أرشفة السنوات الدراسية السابقة — تنزيل ملف ثم إزالة من النظام
   ══════════════════════════════════════════════════════════════════ */
function openArchiveModal(){
  const cur = acadYearOf(todayStr());
  const by = {};
  state.orders.forEach(o=>{ const y = acadYearOf(o.date); if(y && y < cur) (by[y] = by[y] || []).push(o); });
  const years = Object.keys(by).sort();
  const body = years.length ? `
    <div class="helper" style="margin-bottom:10px;">الأرشفة تنقل فعاليات سنة دراسية منتهية إلى ملف على جهازك، ثم تُزيلها من النظام ليبقى سريعًا وبعيدًا عن حد حجم قاعدة البيانات. يمكنك استعراض الملف لاحقًا من «استعراض ملف أرشيف».</div>
    <div class="rep-list">${years.map(y=>`<label class="rep-row"><input type="radio" name="arch_y" value="${y}">
      <span class="rep-d"><b>${acadYearLabel(y)}</b></span><span class="rep-notes"><span class="rep-note">${by[y].length} ${eventWord(by[y].length)}</span></span></label>`).join('')}</div>
    <div class="arch-steps">
      <button class="btn btn-primary" id="arch_dl" disabled>${icon('download',15)} 1. تنزيل ملف الأرشيف</button>
      <button class="btn btn-outline danger-outline" id="arch_rm" disabled>${icon('trash',15)} 2. إزالتها من النظام</button>
    </div>
    <div class="helper">لا يُتاح الحذف إلا بعد تنزيل الملف. السنة الحالية (${acadYearLabel(cur)}) لا تُؤرشف.</div>`
    : `<div class="empty-state">لا توجد سنوات دراسية سابقة لأرشفتها — كل الفعاليات ضمن السنة الحالية (${acadYearLabel(cur)}).</div>`;
  showInfoModal(`${icon('inbox',17)} أرشفة سنة دراسية`, body, box=>{
    box.style.maxWidth='520px';
    let sel = '', downloaded = '';
    const dl = box.querySelector('#arch_dl'), rm = box.querySelector('#arch_rm');
    box.querySelectorAll('input[name=arch_y]').forEach(r=>r.onchange=()=>{ sel = r.value; dl.disabled = false; rm.disabled = downloaded!==sel; });
    if(dl) dl.onclick = ()=>{
      const list = by[sel]; const ids = new Set(list.map(o=>o.id));
      const data = { type:'events-archive', version:1, year:sel, exportedAt:new Date().toISOString(),
        org: state.orgName||'', orders:list, auditLog:(state.auditLog||[]).filter(a=>ids.has(a.orderId)),
        lookups:{ schools:state.schools, trainers:state.trainers, fields:state.fields, programTypes:state.programTypes, resources:state.resources||[] } };
      const blob = new Blob([JSON.stringify(data, null, 1)], {type:'application/json'});
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = `أرشيف-الفعاليات-${sel}.json`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
      downloaded = sel; rm.disabled = false; toast('نُزّل ملف الأرشيف — احفظه في مكان آمن');
    };
    if(rm) rm.onclick = async ()=>{
      const list = by[sel]; if(!list || downloaded!==sel) return;
      if(!confirm(`ستُزال ${list.length} فعالية من السنة ${acadYearLabel(sel)} من النظام.\nتأكّد أن ملف الأرشيف محفوظ لديك.\n\nمتابعة؟`)) return;
      const ids = new Set(list.map(o=>o.id));
      state.orders = state.orders.filter(o=>!ids.has(o.id));
      logAudit('archive', null, `أرشفة السنة ${acadYearLabel(sel)}: ${list.length} فعالية`, true);
      await saveState(); closeModal(); toast(`أُرشفت ${list.length} فعالية`); render();
    };
  });
}
function viewArchiveFile(file){
  if(!file) return;
  const rd = new FileReader();
  rd.onload = ()=>{
    let data; try{ data = JSON.parse(rd.result); }catch(e){ toast('ملف غير صالح'); return; }
    if(!data || data.type!=='events-archive' || !Array.isArray(data.orders)){ toast('هذا ليس ملف أرشيف فعاليات'); return; }
    const L = data.lookups || {};
    const nm = (arr,id) => { const x=(arr||[]).find(y=>y.id===id); return x?x.name:''; };
    const rows = data.orders.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(o=>[
      o.serial, o.title||'', fmtDateRaw(o.date), nm(L.schools,o.schoolId), nm(L.fields,o.fieldId), nm(L.programTypes,o.programTypeId),
      (o.trainerIds||[]).map(id=>nm(L.trainers,id)).filter(Boolean).join('، '), o.participantsCount||'', o.status==='cancelled'?'ملغاة':(o.completionStatus||'—')]);
    const COLS = ['الرقم','العنوان','التاريخ','الجهة','المجال','المسار','المقدّم','المستهدفون','الإنجاز'];
    const body = `<div class="helper" style="margin-bottom:8px;">السنة الدراسية <b>${acadYearLabel(data.year)}</b> · ${rows.length} فعالية · أُرشفت ${fmtDateRaw((data.exportedAt||'').slice(0,10))}</div>
      <input id="arv_q" placeholder="ابحث في الأرشيف..." style="width:100%;margin-bottom:8px;">
      <div style="max-height:52vh;overflow:auto;"><table class="set-table arv-tbl"><thead><tr>${COLS.map(c=>`<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${escapeHtml(String(v))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div style="margin-top:10px;"><button class="btn btn-outline" id="arv_x">${icon('sheet',15)} تنزيل Excel</button></div>`;
    showInfoModal(`${icon('bookOpen',17)} ملف أرشيف`, body, box=>{
      box.style.maxWidth='980px';
      const q = box.querySelector('#arv_q'), trs = Array.from(box.querySelectorAll('.arv-tbl tbody tr'));
      q.oninput = ()=>{ const v = _mzNz(q.value); trs.forEach(tr=>tr.style.display = !v || _mzNz(tr.textContent).includes(v) ? '' : 'none'); };
      box.querySelector('#arv_x').onclick = ()=>exportToExcel(`أرشيف_${data.year}.xlsx`, COLS, rows, `أرشيف الفعاليات — ${acadYearLabel(data.year)}`);
    });
  };
  rd.readAsText(file);
}

/* ══════════════════════════════════════════════════════════════════
   التقويم الشهري للفعاليات — السحب لتغيير التاريخ
   ══════════════════════════════════════════════════════════════════ */
let ordersView = (function(){ try{ return localStorage.getItem('ordersView') || 'list'; }catch(e){ return 'list'; } })();
let ordCalMonth = '';
function renderOrdersCalendar(box, list){
  const today = todayStr();
  if(!ordCalMonth) ordCalMonth = today.slice(0,7);
  const [Y,M] = ordCalMonth.split('-').map(Number);
  const first = `${ordCalMonth}-01`, lastDay = new Date(Y, M, 0).getDate();
  const startDow = new Date(Y, M-1, 1).getDay();             /* الأحد = 0 */
  const gridStart = addDaysISO(first, -startDow);
  const weeks = Math.ceil((startDow + lastDay)/7);
  const canEdit = currentRole==='admin' || currentRole==='user';
  const byDay = {};
  list.forEach(o=>{
    if(!o.date) return;
    const e = orderEnd(o); let d = o.date, g = 0;
    while(d <= e && g < 62){ (byDay[d] = byDay[d] || []).push({o, start:d===o.date, end:d===e}); d = addDaysISO(d,1); g++; }
  });
  const monthLabel = new Date(Y, M-1, 1).toLocaleDateString('ar-QA-u-nu-latn',{month:'long', year:'numeric'});
  let occMap = {}; try{ ensureOccasions(); occMap = occasionsOnDays(gridStart, addDaysISO(gridStart, weeks*7)); }catch(e){}
  const DOW = ['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  let cells = '';
  for(let i=0;i<weeks*7;i++){
    const d = addDaysISO(gridStart, i), inM = d.slice(0,7)===ordCalMonth, dow = i%7;
    const items = (byDay[d]||[]).sort((a,b)=>(a.o.timeFrom||'').localeCompare(b.o.timeFrom||''));
    const MAX = 3;
    cells += `<div class="oc-day${inM?'':' out'}${d===today?' today':''}${dow>=5?' wkend':''}" data-day="${d}">
      <div class="oc-dh"><span class="oc-num">${Number(d.slice(8,10))}</span>
        ${canEdit?`<button type="button" class="oc-add" data-new="${d}" title="طلب جديد بتاريخ ${fmtDateRaw(d)}" aria-label="طلب جديد">${icon('plus',12)}</button>`:''}</div>
      ${(occMap[d]||[]).map(n=>`<div class="oc-occ" title="${escapeHtml(n)}">${icon('flag',10)} ${escapeHtml(n)}</div>`).join('')}
      ${items.slice(0,MAX).map(({o,start,end})=>{ const st = orderState(o, today);
        return `<div class="oc-ev st-${st.k}${start?' s':''}${end?' e':''}" data-id="${o.id}" ${canEdit && st.k!=='draft' && start?'draggable="true"':''}
          title="${escapeHtml(`${o.serial} — ${o.title||''} · ${o.timeFrom||''}-${o.timeTo||''} · ${ST_NAMES[st.k]||st.l}`)}">
          ${start?`<b>${o.serial}</b> ${escapeHtml(o.title||'')}${o.seriesId?` ${icon('refresh',10)}`:''}`:`<span class="oc-cont">↤ ${escapeHtml(o.title||'')}</span>`}</div>`; }).join('')}
      ${items.length>MAX?`<button type="button" class="oc-more" data-more="${d}">+${items.length-MAX} أخرى</button>`:''}
    </div>`;
  }
  box.innerHTML = `<div class="oc-wrap">
    <div class="oc-bar">
      <div class="oc-nav">
        <button type="button" class="icon-btn" id="oc_prev" title="الشهر السابق" aria-label="الشهر السابق">${icon('chevronRight',16)}</button>
        <b class="oc-title">${monthLabel}</b>
        <button type="button" class="icon-btn" id="oc_next" title="الشهر التالي" aria-label="الشهر التالي">${icon('chevronLeft',16)}</button>
        <button type="button" class="btn btn-outline btn-sm" id="oc_today">اليوم</button>
      </div>
      <div class="oc-legend">${['new','run','done','late','hold','draft'].map(k=>`<span><i style="background:${ST_TOKENS[k]}"></i>${ST_NAMES[k]}</span>`).join('')}</div>
    </div>
    ${canEdit?`<div class="helper" style="margin:-2px 0 8px;">${icon('info',13)} اسحب الفعالية إلى يوم آخر لتغيير تاريخها، أو اضغط + لإنشاء طلب بذلك اليوم.</div>`:''}
    <div class="oc-grid">${DOW.map((n,i)=>`<div class="oc-dow${i>=5?' wkend':''}">${n}</div>`).join('')}${cells}</div>
  </div>`;
  const redraw = ()=>renderOrdersCalendar(box, list);
  box.querySelector('#oc_prev').onclick = ()=>{ const d=new Date(Y,M-2,1); ordCalMonth=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; redraw(); };
  box.querySelector('#oc_next').onclick = ()=>{ const d=new Date(Y,M,1); ordCalMonth=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; redraw(); };
  box.querySelector('#oc_today').onclick = ()=>{ ordCalMonth = today.slice(0,7); redraw(); };
  box.querySelectorAll('.oc-ev').forEach(el=>{
    el.onclick = ()=>viewOrderReadOnly(el.dataset.id);
    el.addEventListener('dragstart', e=>{ e.dataTransfer.setData('text/plain', el.dataset.id); e.dataTransfer.effectAllowed='move'; el.classList.add('dragging'); box.classList.add('oc-dragging'); });
    el.addEventListener('dragend', ()=>{ el.classList.remove('dragging'); box.classList.remove('oc-dragging'); });
  });
  box.querySelectorAll('.oc-add').forEach(b=>b.onclick = e=>{ e.stopPropagation(); newOrderOnDate(b.dataset.new); });
  box.querySelectorAll('.oc-more').forEach(b=>b.onclick = ()=>showDayList(b.dataset.more, byDay[b.dataset.more]||[]));
  /* على الجوال الشرائط صغيرة: لمس اليوم يعرض فعالياته */
  box.querySelectorAll('.oc-day').forEach(day=>day.addEventListener('click', e=>{
    if(window.innerWidth > 760 || e.target.closest('.oc-add')) return;
    const it = byDay[day.dataset.day]||[]; if(it.length){ e.stopPropagation(); e.preventDefault(); showDayList(day.dataset.day, it); }
  }, true));
  if(canEdit) box.querySelectorAll('.oc-day').forEach(day=>{
    day.addEventListener('dragover', e=>{ e.preventDefault(); day.classList.add('drop'); });
    day.addEventListener('dragleave', ()=>day.classList.remove('drop'));
    day.addEventListener('drop', e=>{ e.preventDefault(); day.classList.remove('drop');
      const id = e.dataTransfer.getData('text/plain'); if(id) moveOrderToDate(id, day.dataset.day); });
  });
}
function newOrderOnDate(d){
  currentPage='newOrder'; editingOrderId=null; render();
  setTimeout(()=>{ const f=document.getElementById('f_date'); if(f){ f.value=d; f.dispatchEvent(new Event('change')); f.dispatchEvent(new Event('input')); } }, 30);
}
function showDayList(d, items){
  const today = todayStr();
  const body = `<div class="rep-list">${items.map(({o})=>{ const st = orderState(o, today);
    return `<button type="button" class="rep-row as-btn" data-id="${o.id}"><span class="rep-n">${o.serial}</span>
      <span class="rep-d"><b>${escapeHtml(o.title||'')}</b> · ${o.timeFrom||''}-${o.timeTo||''}</span>
      <span class="rep-notes"><span class="st st-${st.k}">${ST_NAMES[st.k]||st.l}</span></span></button>`; }).join('')}</div>`;
  showInfoModal(`${dayNameOf(d)} ${fmtDateRaw(d)} — ${items.length} ${eventWord(items.length)}`, body, box=>{
    box.style.maxWidth='520px';
    box.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{ closeModal(); setTimeout(()=>viewOrderReadOnly(b.dataset.id),60); });
  });
}
function moveOrderToDate(id, newDate){
  const o = state.orders.find(x=>x.id===id); if(!o || !newDate || o.date===newDate) return;
  const span = Math.max(0, daysCount(o.date, orderEnd(o)) - 1);
  const newTo = addDaysISO(newDate, span);
  const cf = postponeConflicts(o, newDate, newTo, o.timeFrom, o.timeTo);
  const ac = checkAcademicDate(newDate, newTo).filter(a=>a.level==='block');
  const body = `
    <div class="mv-sum"><b>${o.serial} — ${escapeHtml(o.title||'')}</b><br>
      من <b>${dayNameOf(o.date)} ${fmtDateRaw(o.date)}</b> إلى <b>${dayNameOf(newDate)} ${fmtDateRaw(newDate)}</b>${span?` (حتى ${fmtDateRaw(newTo)})`:''}</div>
    ${cf.length||ac.length ? `<div class="rep-banner dan">${icon('alert',14)} <span>${cf.map(c=>escapeHtml(c.line.split('\n')[0])).concat(ac.map(a=>escapeHtml(a.msg))).join('<br>')}</span></div>`
      : `<div class="rep-banner ok">${icon('checkCircle',14)} <span>لا يوجد تضارب في التاريخ الجديد</span></div>`}
    <div class="mv-opts">
      <button type="button" class="mv-opt" data-mv="postpone">${icon('forward',18)}<span><b>ترحيل</b><i>يُسجَّل في أمر التكليف المطبوع أنها رُحّلت من التاريخ السابق</i></span></button>
      <button type="button" class="mv-opt" data-mv="fix">${icon('edit',18)}<span><b>تصحيح التاريخ فقط</b><i>تغيير صامت — لخطأ إدخال أو تعديل قبل الاعتماد</i></span></button>
    </div>`;
  showInfoModal(`${icon('calendar',17)} نقل الفعالية`, body, box=>{
    box.style.maxWidth='520px';
    box.querySelectorAll('[data-mv]').forEach(b=>b.onclick = async ()=>{
      const oldDate = o.date, oldTo = orderEnd(o);
      if(b.dataset.mv==='postpone'){
        o.status = 'postponed';
        o.postponedFrom = oldDate; o.postponedFromTo = oldTo!==oldDate ? oldTo : '';
        o.postponedFromTime = (o.timeFrom||o.timeTo) ? `${o.timeFrom||'—'} - ${o.timeTo||'—'}` : '';
        o.postponedAt = todayStr(); o.postponedHadClash = cf.length;
        o.adminNote = (o.adminNote?o.adminNote+' | ':'') + `تم ترحيلها من ${fmtDateRaw(oldDate)} إلى ${fmtDateRaw(newDate)}`;
        o.date = newDate; o.dateTo = newTo;
        logAudit('postpone', o, `من ${fmtDateRaw(oldDate)} إلى ${fmtDateRaw(newDate)} (بالسحب في التقويم)`, true);
      } else {
        o.date = newDate; o.dateTo = newTo;
        logAudit('move', o, `من ${fmtDateRaw(oldDate)} إلى ${fmtDateRaw(newDate)}`, true);
      }
      await saveState(); closeModal(); toast(`نُقلت إلى ${fmtDateRaw(newDate)}`); render();
    });
  });
}

/* ══════════════════════════════════════════════════════════════════
   المقدّمون معًا — مقدّمو مبادرات يجتمعون في نفس المكان (نفس اليوم أو خلال الفترة)
   ══════════════════════════════════════════════════════════════════ */
let coworkMode = 'day';
function placeNameOf(o){ if(o.venue) return o.venue; const sc = state.schools.find(x=>x.id===o.schoolId); return sc ? sc.name : ''; }
function coworkGroups(orders, F, T, mode){
  const groups = new Map();
  orders.forEach(o=>{
    const place = placeNameOf(o); if(!place || !(o.trainerIds||[]).length) return;
    if(mode==='day'){
      let d = o.date < F ? F : o.date; const e = orderEnd(o) > T ? T : orderEnd(o); let g = 0;
      while(d <= e && g < 62){ const k = place+'¦'+d; if(!groups.has(k)) groups.set(k,{place, date:d, orders:[]}); groups.get(k).orders.push(o); d = addDaysISO(d,1); g++; }
    } else {
      if(!groups.has(place)) groups.set(place,{place, orders:[]}); groups.get(place).orders.push(o);
    }
  });
  return Array.from(groups.values()).map(g=>{
    const tids = Array.from(new Set(g.orders.flatMap(o=>o.trainerIds||[])));
    const dates = Array.from(new Set(g.orders.map(o=>o.date))).sort();
    return {...g, trainers: tids.map(id=>state.trainers.find(t=>t.id===id)).filter(Boolean), dates,
      people: g.orders.reduce((s,o)=>s+(Number(o.participantsCount)||0),0)};
  }).filter(g=>g.trainers.length >= 2)
    .sort((a,b)=>(a.date||a.dates[0]||'').localeCompare(b.date||b.dates[0]||'') || a.place.localeCompare(b.place,'ar'));
}
function coworkCardHtml(groups, F, T){
  return `<h2>${icon('users',15)} المقدّمون معًا في نفس المكان — ${groups.length} ${groups.length>10||groups.length<3?'موقعًا':'مواقع'}
      <span style="display:inline-flex;gap:6px;align-items:center;">
        <span class="view-seg"><button type="button" data-cw="day" class="${coworkMode==='day'?'on':''}">نفس اليوم</button>
          <button type="button" data-cw="period" class="${coworkMode==='period'?'on':''}">خلال الفترة</button></span>
        <button class="icon-btn" id="cw_print" title="طباعة" aria-label="طباعة" style="width:32px;height:32px;padding:0;">${icon('printer',15)}</button>
        <button class="icon-btn" id="cw_excel" title="تنزيل Excel" aria-label="تنزيل Excel" style="width:32px;height:32px;padding:0;">${icon('sheet',15)}</button>
      </span></h2>
    <div class="helper" style="margin-bottom:10px;">${coworkMode==='day'
      ? 'الأماكن التي يحضرها مقدّمان أو أكثر <b>في اليوم نفسه</b>'
      : 'الأماكن التي يخدمها مقدّمان أو أكثر <b>خلال الفترة</b>'} — من ${fmtDateRaw(F)} إلى ${fmtDateRaw(T)}.</div>
    ${groups.length ? `<div class="tbl-scroll"><table class="cw-tbl" style="font-size:12.5px;"><thead><tr>
      <th style="text-align:right;">المكان</th><th>${coworkMode==='day'?'التاريخ':'التواريخ'}</th><th style="text-align:right;">مقدّمو المبادرة</th>
      <th style="text-align:right;">المبادرات</th><th>المستهدفون</th></tr></thead><tbody>
      ${groups.map(g=>`<tr>
        <td style="text-align:right;font-weight:700;">${escapeHtml(g.place)}</td>
        <td style="white-space:nowrap;">${coworkMode==='day' ? `${dayNameOf(g.date)}<br><b>${fmtDateRaw(g.date)}</b>` : g.dates.map(fmtDateRaw).join('<br>')}</td>
        <td style="text-align:right;">${g.trainers.map(t=>`<div class="cw-tr">${icon('user',12)} ${escapeHtml(t.name)}${t.phone?` <span>${escapeHtml(t.phone)}</span>`:''}</div>`).join('')}</td>
        <td style="text-align:right;">${g.orders.map(o=>`<div class="cw-ev"><a href="#" onclick="viewOrderReadOnly('${o.id}');return false;"><b>${o.serial}</b> ${escapeHtml(o.title||'')}</a>
          <span>${o.timeFrom||''}${o.timeTo?'–'+o.timeTo:''}${coworkMode==='period'?' · '+fmtDateRaw(o.date):''}</span></div>`).join('')}</td>
        <td><b>${g.people}</b></td></tr>`).join('')}
    </tbody></table></div>` : `<div class="empty-state">لا يوجد مقدّمان في مكان واحد ${coworkMode==='day'?'في اليوم نفسه ':''}خلال هذه الفترة</div>`}`;
}
function bindCowork(box, orders, F, T){
  const draw = ()=>{
    const groups = coworkGroups(orders, F, T, coworkMode);
    box.innerHTML = coworkCardHtml(groups, F, T);
    box.querySelectorAll('[data-cw]').forEach(b=>b.onclick=()=>{ coworkMode=b.dataset.cw; draw(); });
    const rowsArr = groups.map(g=>[g.place, coworkMode==='day'?`${dayNameOf(g.date)} ${fmtDateRaw(g.date)}`:g.dates.map(fmtDateRaw).join('، '),
      g.trainers.map(t=>t.name+(t.phone?` (${t.phone})`:'')).join('، '),
      g.orders.map(o=>`${o.serial} - ${o.title||''} (${o.timeFrom||''}${o.timeTo?'-'+o.timeTo:''})`).join('، '), g.people]);
    const COLS = ['المكان', coworkMode==='day'?'التاريخ':'التواريخ', 'مقدّمو المبادرة', 'المبادرات', 'المستهدفون'];
    box.querySelector('#cw_print').onclick = ()=>{
      if(!groups.length){ toast('لا توجد بيانات'); return; }
      doPrintDoc(buildReportDoc({ titleAr:'المقدّمون معًا في نفس المكان',
        subtitle:`${coworkMode==='day'?'في اليوم نفسه':'خلال الفترة'} — من ${fmtDateRaw(F)} إلى ${fmtDateRaw(T)}`,
        kpis:[{v:groups.length,l:'🏫 المواقع'},{v:new Set(groups.flatMap(g=>g.trainers.map(t=>t.id))).size,l:'👥 المقدّمون'},
              {v:new Set(groups.flatMap(g=>g.orders.map(o=>o.id))).size,l:'📋 المبادرات'}],
        headers: COLS, colWidths:['48mm','30mm','58mm','auto','22mm'],
        rows: groups.map(g=>[escapeHtml(g.place),
          coworkMode==='day' ? `${dayNameOf(g.date)}<br>${fmtDateRaw(g.date)}` : g.dates.map(fmtDateRaw).join('<br>'),
          g.trainers.map(t=>`${escapeHtml(t.name)}${t.phone?` — ${escapeHtml(t.phone)}`:''}`).join('<br>'),
          g.orders.map(o=>`<b>${o.serial}</b> ${escapeHtml(o.title||'')} <span style="color:#777;">(${o.timeFrom||''}${o.timeTo?'-'+o.timeTo:''}${coworkMode==='period'?' · '+fmtDateRaw(o.date):''})</span>`).join('<br>'),
          String(g.people)])
      }), true, 'A4');
    };
    box.querySelector('#cw_excel').onclick = ()=>{
      if(!groups.length){ toast('لا توجد بيانات'); return; }
      exportToExcel(`المقدمون_معا_${F}_${T}.xlsx`, COLS, rowsArr, `المقدّمون معًا في نفس المكان — من ${fmtDateRaw(F)} إلى ${fmtDateRaw(T)}`);
    };
  };
  draw();
}

/* ══════════════════════════════════════════════════════════════════
   تصحيح مسارات المبادرة من عناوينها
   كلمات دالّة لكل مسار (افتراضية حسب اسم المسار + كلمات تضيفها أنت)،
   ثم الاستئناس بالعناوين المتطابقة. لا يُطبَّق شيء قبل مراجعتك.
   ══════════════════════════════════════════════════════════════════ */
const PATH_HINT_RULES = [
  [/حمل/,            'حملة حملات توعية توعوي توعوية نظافة بيئة بيئي تشجير تبرع سلامة مرور وقاية صحة صحي أسبوع اليوم العالمي مبادرة مجتمعية ترشيد'],
  [/موهب|مواهب|مسابق/,'مسابقة مسابقات تحدي التحدي فرسان بطولة موهبة مواهب دوري تنافس تنافسي جائزة ألعاب العاب لعب اللعب سباق ابتكار رسم إلقاء الإلقاء شعر مهارات أولمبياد'],
  [/مدارك|معرف|ثقاف/,'ورشة ورش محاضرة دورة ندوة درس تطوير معرفة معرفي قراءة كتاب علوم تعلم تعليم فكر فكري وعي حوار نقاش تدريب تدريبي مهارة لقاء علمي'],
  [/صحب/,           'صحبة رحلة زيارة مخيم إفطار فطور ملتقى تجمع نزهة كشاف كشافة رفقة لقاء أسري'],
  [/قيم/,           'قيم القيم قيمة أخلاق احترام الاحترام انضباط الانضباط صدق أمانة بر تعاون مسؤولية انتماء هوية'],
  [/قرآ|قران|حفظ|تحفيظ/,'قرآن القرآن قران تلاوة تجويد حفظ تحفيظ سرد'],
  [/مصل|صلا/,       'المصلى مصلى صلاة الصلاة وضوء الوضوء'],
  [/ترفي/,          'ترفيه ترفيهي ترفيهية مرح فعاليات ترفيهية مهرجان'],
  [/إرشاد|ارشاد|دعو|وعظ/,'خطبة موعظة دعوة دعوي إرشاد ارشاد درس ديني'],
];
/* ══════ مجموعة مقدّمين في جدول إتاحة واحد + كشف للجهات ══════ */
const GRP_DEFAULT_NAMES = ['غشيمه','الشربيني','البكري'];
function grpGetIds(){
  let ids = null;
  try{ ids = JSON.parse(localStorage.getItem('avGroupIds')||'null'); }catch(e){}
  const valid = new Set((state.trainers||[]).map(t=>t.id));
  if(Array.isArray(ids)) ids = ids.filter(id=>valid.has(id));
  if(!ids || !ids.length){
    ids = GRP_DEFAULT_NAMES.map(n=>{ const t=(state.trainers||[]).find(x=>_pnz(x.name).includes(_pnz(n))); return t&&t.id; }).filter(Boolean);
  }
  return ids;
}
function grpSetIds(ids){ try{ localStorage.setItem('avGroupIds', JSON.stringify(ids)); }catch(e){} }
function grpStatus(tid, d){
  const dw = new Date(d+'T00:00:00').getDay();
  if(dw===5 || dw===6) return {k:'off', l:'عطلة'};
  try{ const lv = trainerLeaveOn(tid, d); if(lv) return {k:'leave', l:'إجازة'}; }catch(e){}
  const evs = (state.orders||[]).filter(o=>isLiveOrder(o) && o.date && (o.trainerIds||[]).includes(tid) && d>=o.date && d<=orderEnd(o));
  if(evs.length) return {k:'busy', l:'مشغول', evs};
  return {k:'free', l:'متاح'};
}
function grpCompute(ids, F, T, workOnly){
  const rows = []; let cur = F, g = 0;
  while(cur<=T && g<370){
    const dw = new Date(cur+'T00:00:00').getDay();
    if(!(workOnly && (dw===5||dw===6))){
      const st = ids.map(id=>grpStatus(id, cur));
      rows.push({d:cur, st, free:st.filter(x=>x.k==='free').length});
    }
    cur = addDaysISO(cur,1); g++;
  }
  return rows;
}
function openTrainerGroup(){
  const today = todayStr();
  const G = window.__grp = window.__grp || {
    F: window.__schedFrom || today, T: window.__schedTo || addDaysISO(today, 29), work:true, flt:'any' };
  let ids = grpGetIds();
  const allT = (state.trainers||[]).slice().sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  showInfoModal(`${icon('users',17)} إتاحة مجموعة المقدّمين`, `<div class="grp">
      <div class="grp-chips" id="grp_chips"></div>
      <div class="grp-bar">
        <label>من <input type="date" id="grp_F" value="${G.F}"></label>
        <label>إلى <input type="date" id="grp_T" value="${G.T}"></label>
        <label class="grp-ck"><input type="checkbox" id="grp_work" ${G.work?'checked':''}> أيام العمل فقط</label>
        <span class="pk-seg" id="grp_flt">${[['any','كل الأيام'],['some','فيها متاح'],['all','الجميع متاح']].map(x=>`<button type="button" data-f="${x[0]}" class="${G.flt===x[0]?'on':''}">${x[1]}</button>`).join('')}</span>
      </div>
      <div class="grp-sum" id="grp_sum"></div>
      <div class="grp-tbl" id="grp_tbl"></div>
      <div class="grp-acts">
        <button type="button" class="pk-btn pri" id="grp_pub">${icon('printer',15)} طباعة كشف للجهات</button>
        <button type="button" class="pk-btn" id="grp_int">${icon('clipboard',15)} كشف داخلي بالتفاصيل</button>
        <button type="button" class="pk-btn" id="grp_xls">${icon('sheet',15)} Excel</button>
      </div></div>`, box=>{
    box.style.maxWidth = '980px';
    const tName = id=>{ const t=allT.find(x=>x.id===id); return t?t.name:''; };
    const visible = rows => G.flt==='some' ? rows.filter(r=>r.free>0) : G.flt==='all' ? rows.filter(r=>r.free===ids.length && ids.length) : rows;
    function chips(){
      box.querySelector('#grp_chips').innerHTML = `<span class="lb">المقدّمون في المجموعة:</span>` +
        ids.map(id=>`<button type="button" class="grp-chip on" data-rm="${id}" title="إزالة">${escapeHtml(tName(id))} ${icon('x',12)}</button>`).join('') +
        `<select id="grp_add" aria-label="إضافة مقدّم"><option value="">+ إضافة مقدّم</option>${allT.filter(t=>!ids.includes(t.id)).map(t=>`<option value="${t.id}">${escapeHtml(t.name)}</option>`).join('')}</select>`;
      box.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{ ids = ids.filter(x=>x!==b.dataset.rm); grpSetIds(ids); chips(); draw(); });
      box.querySelector('#grp_add').onchange = e=>{ if(e.target.value){ ids.push(e.target.value); grpSetIds(ids); chips(); draw(); } };
    }
    function cell(s, detail){
      if(s.k==='free') return `<span class="gs free">${icon('check',13)} متاح</span>`;
      if(s.k==='busy') return `<span class="gs busy">مشغول</span>${detail?s.evs.map(o=>`<small>${escapeHtml(o.title||'')}${o.timeFrom?` · ${escapeHtml(o.timeFrom)}`:''}</small>`).join(''):''}`;
      if(s.k==='leave') return `<span class="gs leave">إجازة</span>`;
      return `<span class="gs off">عطلة</span>`;
    }
    function draw(){
      const rows = visible(grpCompute(ids, G.F, G.T, G.work)); window.__grpRows = rows;
      const all = rows.filter(r=>r.free===ids.length).length, some = rows.filter(r=>r.free>0).length;
      box.querySelector('#grp_sum').innerHTML = ids.length ? `<span><b>${rows.length}</b> يوم معروض</span><span class="g"><b>${some}</b> يوم فيه متاح</span><span class="g2"><b>${all}</b> يوم الجميع متاح</span>` : '';
      box.querySelector('#grp_tbl').innerHTML = !ids.length ? `<div class="pk-empty">أضف مقدّمًا واحدًا على الأقل</div>` : !rows.length ? `<div class="pk-empty">لا توجد أيام مطابقة في هذه الفترة</div>` :
        `<table class="pk-tbl"><thead><tr><th>التاريخ</th><th>اليوم</th>${ids.map(id=>`<th class="c">${escapeHtml(tName(id))}</th>`).join('')}<th class="c">المتاحون</th></tr></thead><tbody>
        ${rows.map(r=>`<tr><td class="nw">${fmtDate(r.d)}</td><td>${escapeHtml(dayNameOf(r.d))}</td>${r.st.map(s=>`<td class="c">${cell(s,true)}</td>`).join('')}<td class="c"><b>${r.free}</b> / ${ids.length}</td></tr>`).join('')}
        </tbody></table>`;
    }
    const rd = ()=>{ G.F = box.querySelector('#grp_F').value||G.F; G.T = box.querySelector('#grp_T').value||G.T; if(G.T<G.F) G.T=G.F; draw(); };
    box.querySelector('#grp_F').onchange = rd; box.querySelector('#grp_T').onchange = rd;
    box.querySelector('#grp_work').onchange = e=>{ G.work = e.target.checked; draw(); };
    box.querySelectorAll('#grp_flt [data-f]').forEach(b=>b.onclick=()=>{ G.flt=b.dataset.f; box.querySelectorAll('#grp_flt [data-f]').forEach(x=>x.classList.toggle('on',x===b)); draw(); });
    const printIt = detail=>{
      const rows = window.__grpRows||[]; if(!rows.length||!ids.length){ toast('لا توجد بيانات للطباعة'); return; }
      const pc = s => s.k==='free' ? '<b style="color:#1E7A46">متاح</b>'
        : detail && s.k==='busy' ? `<span style="color:#8A8A8A">مشغول</span><br><small>${s.evs.map(o=>escapeHtml(o.title||'')).join('، ')}</small>`
        : `<span style="color:#9A9A9A">${s.k==='busy'?'غير متاح':s.l}</span>`;
      doPrintDoc(buildReportDoc({
        titleAr: detail ? 'إتاحة مقدّمي المبادرات — كشف داخلي' : 'كشف إتاحة مقدّمي المبادرات',
        subtitle: `الفترة من ${fmtDate(G.F)} إلى ${fmtDate(G.T)}`,
        kpis:[{v:ids.length,l:'المقدّمون'},{v:rows.length,l:'الأيام'},{v:rows.filter(r=>r.free>0).length,l:'أيام فيها متاح'}],
        headers:['التاريخ','اليوم', ...ids.map(tName), 'عدد المتاحين'],
        rows: rows.map(r=>[fmtDate(r.d), escapeHtml(dayNameOf(r.d)), ...r.st.map(pc), `${r.free} / ${ids.length}`])
      }), false, 'A4');
    };
    box.querySelector('#grp_pub').onclick = ()=>{
      const rows = window.__grpRows||[]; if(!rows.length||!ids.length){ toast('لا توجد بيانات للطباعة'); return; }
      doPrintDoc(buildAvailSheet(G.F, G.T, ids, rows, tName), false, 'A4', `كشف إتاحة مقدّمي المبادرات ${fmtDateRaw(G.F).replace(/\//g,'-')} إلى ${fmtDateRaw(G.T).replace(/\//g,'-')}`);
    };
    box.querySelector('#grp_int').onclick = ()=>printIt(true);
    box.querySelector('#grp_xls').onclick = ()=>{
      const rows = window.__grpRows||[]; if(!rows.length){ toast('لا توجد بيانات'); return; }
      exportToExcel('إتاحة_المجموعة.xlsx', ['التاريخ','اليوم', ...ids.map(tName), 'عدد المتاحين'],
        rows.map(r=>[fmtDate(r.d), dayNameOf(r.d), ...r.st.map(s=>s.k==='busy'?'مشغول: '+s.evs.map(o=>o.title).join('، '):s.l), r.free]),
        `إتاحة مقدّمي المبادرات ${fmtDate(G.F)} — ${fmtDate(G.T)}`);
    };
    chips(); draw();
  });
}

/* ══════ الإلغاء والتأجيل: الطلب يبقى برقمه في النظام + سند إلغاء / سند تأجيل ══════ */
function curUserName(){ return currentUser ? (currentUser.displayName || currentUser.username || '—') : '—'; }
function nowStamp(){ const d=new Date(); return `${dateToISO(d)} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; }
function markCancelled(o, reason){
  o.status = 'cancelled';
  o.cancelledAt = nowStamp(); o.cancelledBy = curUserName();
  if(reason!=null) o.cancelReason = String(reason||'').trim();
}
function askCancelReason(n){
  for(;;){
    const r = prompt(`سبب إلغاء ${n>1?`${n} طلبات`:'الطلب'} (إلزامي — يُحفظ في سجل أمر التكليف ويُطبع في سند الإلغاء):\nملاحظة: الطلب لا يُحذف، يبقى في النظام برقمه بحالة «ملغى».`, '');
    if(r===null) return null; /* تراجع */
    if(r.trim().length >= 3) return r.trim();
    alert('سبب الإلغاء إلزامي (3 أحرف على الأقل).');
  }
}
function printOrderVoucher(id){
  const o = state.orders.find(x=>x.id===id); if(!o) return;
  const cx = isCancelledOrder(o), pp = !cx && o.status==='postponed';
  if(!cx && !pp){ toast('الطلب ليس ملغيًا ولا مؤجلًا'); return; }
  if(pp && typeof printPostponeVoucher==='function') return printPostponeVoucher(o.id);   /* بنفس شكل أمر التكليف */
  if(cx && typeof printCancelVoucher==='function') return printCancelVoucher(o.id);      /* بنفس شكل نسخة الجهة الطالبة */
  const sc = state.schools.find(x=>x.id===o.schoolId);
  const sv = sc ? (sc.supervisors||[]).find(x=>x.id===o.supervisorId) : null;
  const trs = (o.trainerIds||[]).map(t=>{ const x=state.trainers.find(y=>y.id===t); return x?x.name:''; }).filter(Boolean).join('، ');
  const fd = state.fields.find(x=>x.id===o.fieldId), pt = state.programTypes.find(x=>x.id===o.programTypeId);
  const dt = (a,b)=> a ? (b && b!==a ? `${fmtDate(a)} — ${fmtDate(b)}` : `${escapeHtml(dayNameOf(a))} ${fmtDate(a)}`) : '—';
  const hist = (state.auditLog||[]).filter(a=>a.orderId===o.id).sort((a,b)=>b.at-a.at);
  const hc = hist.find(a=>a.action==='cancel' || (a.action==='status'&&a.note==='الغيت'));
  const hp = hist.find(a=>a.action==='postpone');
  const atStr = s=>{ if(!s) return '—'; const [d,t]=String(s).split(' '); return `${fmtDate(d)}${t?` الساعة ${t}`:''}`; };
  const fromAudit = a=>{ if(!a) return '—'; const d=new Date(a.at); return `${fmtDate(dateToISO(d))} الساعة ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
  const rows = [
    ['رقم أمر التكليف', `<b style="font-size:13pt">${o.serial}</b>`],
    ['عنوان المبادرة', escapeHtml(o.title||'—')],
    ['المجال / المسار', escapeHtml([fd&&fd.name, pt&&pt.name].filter(Boolean).join(' — ')||'—')],
    ['الجهة الطالبة', escapeHtml(sc?sc.name:'—') + (sv?` — المشرف: ${escapeHtml(sv.name)}${sv.phone?` (${escapeHtml(sv.phone)})`:''}`:'')],
    ['مقدّم المبادرة', escapeHtml(trs||'—')],
  ];
  if(cx){
    rows.push(['تاريخ المبادرة الملغاة', dt(o.date, orderEnd(o)) + (o.timeFrom?` · ${escapeHtml(fullTimeRange(o.timeFrom,o.timeTo))}`:'')]);
    rows.push(['تاريخ الإلغاء', o.cancelledAt ? atStr(o.cancelledAt) : fromAudit(hc)]);
    rows.push(['أُلغي بواسطة', escapeHtml(o.cancelledBy || (hc&&hc.user) || '—')]);
    rows.push(['سبب الإلغاء', escapeHtml(o.cancelReason || (o.completionStatus==='الغيت'?'سُجّل الإنجاز «أُلغيت»':'') || (hc&&hc.note) || '—')]);
  } else {
    rows.push(['الموعد السابق', dt(o.postponedFrom, o.postponedFromTo||o.postponedFrom) + (o.postponedFromTime?` · ${escapeHtml(o.postponedFromTime)}`:'')]);
    rows.push(['الموعد الجديد', `<b>${dt(o.date, orderEnd(o))}</b>` + (o.timeFrom?` · ${escapeHtml(fullTimeRange(o.timeFrom,o.timeTo))}`:'')]);
    rows.push(['تاريخ التأجيل', o.postponedStamp ? atStr(o.postponedStamp) : (o.postponedAt ? fmtDate(o.postponedAt) : fromAudit(hp))]);
    rows.push(['أُجّل بواسطة', escapeHtml(o.postponedBy || (hp&&hp.user) || '—')]);
    rows.push(['سبب التأجيل', escapeHtml(o.postponeReason || '—')]);
  }
  const stampTxt = cx ? 'ملغي' : 'مؤجَّل', stampCol = cx ? '#B3261E' : '#B26A00';
  const extra = `<style>
      .vch{border:1px solid #E6D3DA;border-radius:3mm;overflow:hidden;position:relative;margin-top:2mm}
      .vch table{width:100%;border-collapse:collapse;font-size:11pt}
      .vch td{padding:2.6mm 4mm !important;border-bottom:1px dashed #E6D3DA;vertical-align:top;text-align:right !important}
      .vch td.k{width:46mm;font-weight:800;color:#6B1834;background:#FBF6F8;white-space:nowrap}
      .vch-stamp{position:absolute;left:10mm;top:8mm;transform:rotate(-14deg);border:1.2mm solid ${stampCol};color:${stampCol};
        border-radius:3mm;padding:1.5mm 7mm;font-size:24pt;font-weight:900;opacity:.85;letter-spacing:1mm}
      .vch-note{margin:4mm 0 0;font-size:10pt;color:#555;line-height:1.8}
      .vch-sign{display:flex;justify-content:space-between;gap:10mm;margin-top:12mm;font-size:10.5pt;font-weight:700;color:#6B1834}
      .vch-sign div{flex:1;text-align:center;border-top:1px solid #B08D57;padding-top:2mm}
    </style>
    <div class="vch"><span class="vch-stamp">${stampTxt}</span>
      <table>${rows.map(r=>`<tr><td class="k">${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table></div>
    <p class="vch-note">${cx
      ? 'يُفيد هذا السند بإلغاء أمر التكليف المذكور أعلاه، ويبقى الطلب محفوظًا في النظام برقمه وبياناته بحالة «ملغي» ولا يُعاد استخدام رقمه.'
      : 'يُفيد هذا السند بتأجيل أمر التكليف المذكور أعلاه إلى الموعد الجديد، مع بقاء الطلب برقمه نفسه في النظام بحالة «مؤجَّل».'}</p>
    <div class="vch-sign"><div>المختص</div><div>رئيس القسم</div><div>الختم</div></div>`;
  doPrintDoc(buildReportDoc({
    titleAr: cx ? 'سند إلغاء أمر تكليف' : 'سند تأجيل أمر تكليف',
    subtitle: `أمر التكليف رقم ${o.serial}`,
    extraHtml: extra
  }), false, 'A4');
}
function cxPpRegister(kind){
  const L = (state.orders||[]).filter(o=>isCancelledOrder(o) || o.status==='postponed')
    .sort((a,b)=>(Number(a.serial)||0)-(Number(b.serial)||0));
  if(!L.length){ toast('لا توجد طلبات ملغاة أو مؤجلة'); return; }
  const H = ['رقم التكليف','عنوان المبادرة','الجهة','الحالة','الموعد الأصلي','الموعد الجديد','تاريخ الإجراء','بواسطة','السبب'];
  const rows = L.map(o=>{
    const cx = isCancelledOrder(o), sc = state.schools.find(x=>x.id===o.schoolId);
    const h = (state.auditLog||[]).filter(a=>a.orderId===o.id && (cx ? (a.action==='cancel'||(a.action==='status'&&a.note==='الغيت')) : a.action==='postpone')).sort((a,b)=>b.at-a.at)[0];
    const hAt = h ? fmtDate(dateToISO(new Date(h.at))) : '—';
    return cx
      ? [o.serial, o.title||'', sc?sc.name:'—', 'ملغي', fmtDate(o.date), '—', o.cancelledAt?fmtDate(o.cancelledAt.split(' ')[0]):hAt, o.cancelledBy||(h&&h.user)||'—', o.cancelReason||(o.completionStatus==='الغيت'?'أُلغيت (الإنجاز)':'')||'—']
      : [o.serial, o.title||'', sc?sc.name:'—', 'مؤجَّل', o.postponedFrom?fmtDate(o.postponedFrom):'—', fmtDate(o.date), o.postponedAt?fmtDate(o.postponedAt):hAt, o.postponedBy||(h&&h.user)||'—', o.postponeReason||'—'];
  });
  if(kind==='xls'){ exportToExcel('سجل_الملغاة_والمؤجلة.xlsx', H, rows, 'سجل الطلبات الملغاة والمؤجلة'); return; }
  doPrintDoc(buildReportDoc({
    titleAr:'سجل الطلبات الملغاة والمؤجّلة', subtitle:`${L.length} طلب — محفوظة في النظام بأرقامها`,
    kpis:[{v:rows.filter(r=>r[3]==='ملغي').length,l:'ملغاة'},{v:rows.filter(r=>r[3]!=='ملغي').length,l:'مؤجّلة'}],
    headers:H, rows: rows.map(r=>r.map(v=>escapeHtml(String(v))))
  }), true, 'A4');
}

/* ══════════════════════════════════════════════════════════════════
   الأمان: الدخول عبر Firebase Authentication
   ──────────────────────────────────────────────────────────────────
   • كل مستخدم في النظام يقابله حساب في Firebase Auth (بريد داخلي مشتق
     من اسم المستخدم — لا يُرسل إليه شيء).
   • قائمة الأعضاء المسموح لهم بالبيانات: appAccess/members {uids:[...]}
   • رقم «جيل» الحساب عند تغيير كلمة المرور: appLogin/gen {hash: n}
     (عامّ القراءة، لا يحوي أسماء ولا كلمات مرور).
   • بعد ترحيل الجميع تُمسح كلمات المرور من قاعدة البيانات نهائيًا.
   ══════════════════════════════════════════════════════════════════ */
const AUTH_DOMAIN_SUFFIX = '@users.bramig-eid.app';
const ACCESS_DOC = () => getDb().collection('appAccess').doc('members');
const GEN_DOC    = () => getDb().collection('appLogin').doc('gen');
let __locked = false;          /* قاعدة البيانات رفضت القراءة قبل الدخول (القواعد مفعّلة) */
function fbAuth(){ getDb(); if(typeof firebase.auth!=='function') throw new Error('auth sdk missing'); return firebase.auth(); }
function authPw(p){ return 'bE#' + String(p) + '#bE'; }   /* يضمن الحد الأدنى (6 أحرف) */
async function userHash(u){
  const b = new TextEncoder().encode(String(u||'').trim().toLowerCase());
  const h = await crypto.subtle.digest('SHA-256', b);
  return Array.from(new Uint8Array(h)).map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,24);
}
async function authEmailFor(username, gen){
  const h = await userHash(username);
  return `u${h}${gen && gen>1 ? '-g'+gen : ''}${AUTH_DOMAIN_SUFFIX}`;
}
async function readGenMap(){ try{ const s = await GEN_DOC().get(); return (s.exists && s.data()) || {}; }catch(e){ return {}; } }
async function addMember(uid){ await ACCESS_DOC().set({uids: firebase.firestore.FieldValue.arrayUnion(uid)}, {merge:true}); }
async function removeMember(uid){ if(uid) await ACCESS_DOC().set({uids: firebase.firestore.FieldValue.arrayRemove(uid)}, {merge:true}); }
/* تطبيق ثانوي لإنشاء حسابات الآخرين دون تسجيل خروج المدير */
function auxAuth(){
  let app = firebase.apps.find(a=>a.name==='aux');
  if(!app) app = firebase.initializeApp(firebaseConfig, 'aux');
  return app.auth();
}
/* ينشئ (أو يعثر على) حساب Firebase لمستخدم بكلمة مرور معلومة — يعيد uid */
async function provisionAuthUser(u, password, gen){
  const A = auxAuth(), email = await authEmailFor(u.username, gen||1);
  let cred;
  try{ cred = await A.createUserWithEmailAndPassword(email, authPw(password)); }
  catch(e){
    if(e && e.code==='auth/email-already-in-use'){ cred = await A.signInWithEmailAndPassword(email, authPw(password)); }
    else throw e;
  }
  const uid = cred.user.uid; await A.signOut().catch(()=>{});
  return uid;
}
function authMigratedAll(){ return (state.users||[]).every(u=>u.authUid); }
function stripPasswordsIfLocked(){
  if(state && state.authMode==='firebase') (state.users||[]).forEach(u=>{ if('password' in u) delete u.password; });
}

/* ══ الدخول ══ */
async function doLoginSecure(u, p, match, fail, done){
  const users = (state && Array.isArray(state.users)) ? state.users : [];
  const rec = users.find(x=>String(x.username||'').trim().toLowerCase()===u.toLowerCase());
  const genMap = await readGenMap();
  const h = await userHash(u);
  const gen = (rec && rec.authGen) || genMap[h] || 1;
  let email = await authEmailFor(u, gen);
  /* حساب مربوط ببريد حقيقي (للاسترجاع): نجرّبه أولًا */
  const realEmail = (u.includes('@') ? u : await readRecoveryEmail(h));
  let A = null;
  try{ A = fbAuth(); }catch(e){}
  if(!A || typeof A.signInWithEmailAndPassword!=='function'){
    /* مكتبة الدخول لم تُحمَّل (حجب شبكة/إضافة) — قبل قفل القواعد نكمل بالطريقة القديمة */
    return match ? done(match) : fail('تعذّر تحميل خدمة الدخول — حدّث الصفحة');
  }
  try{
    const cred = await signInAny(A, realEmail ? [realEmail, email] : [email], p);
    /* بعد الدخول: حمّل البيانات إن كانت مقفلة */
    if(__locked || __readFailed || !users.length){ __locked=false; __readFailed=false; await loadState(); }
    const r2 = (state.users||[]).find(x=>String(x.username||'').trim().toLowerCase()===u.toLowerCase());
    if(!r2){ await A.signOut(); return fail('هذا الحساب غير موجود في قائمة المستخدمين'); }
    if(r2.authUid && r2.authUid!==cred.user.uid){
      /* حساب جديد أُضيف للأعضاء (استرجاع من لوحة Firebase أو ربط بريد): نعتمده */
      let isMem = false; try{ const m = await ACCESS_DOC().get(); isMem = ((m.data()||{}).uids||[]).includes(cred.user.uid); }catch(e){}
      if(!isMem){ await A.signOut(); return fail('كلمة المرور قديمة — استخدم كلمة المرور الحالية'); }
      r2.authUid = cred.user.uid; saveState();
    }
    if(realEmail && r2.email !== realEmail){ r2.email = realEmail; saveState(); }
    if(!r2.authUid){ r2.authUid = cred.user.uid; r2.authGen = gen; try{ await addMember(cred.user.uid); }catch(e){} saveState(); }
    return done(r2);
  }catch(e){
    const code = e && e.code || '';
    if(code==='auth/network-request-failed') return fail('تعذّر الاتصال — تحقق من الإنترنت');
    if(code==='auth/too-many-requests') return fail('محاولات كثيرة — انتظر قليلًا ثم أعد المحاولة');
    if(code==='auth/operation-not-allowed' || code==='auth/configuration-not-found'){
      /* الدخول عبر Firebase غير مفعّل بعد في المشروع — نكمل بالطريقة القديمة */
      return match ? done(match) : fail('اسم المستخدم أو كلمة المرور غير صحيحة');
    }
    /* ترحيل تلقائي: الحساب لم يُنشأ بعد، وكلمة المرور القديمة صحيحة */
    if(match && !match.authUid){
      try{
        const cred = await A.createUserWithEmailAndPassword(email, authPw(p));
        match.authUid = cred.user.uid; match.authGen = gen;
        try{ await addMember(cred.user.uid); }catch(x){}
        saveState();
        return done(match);
      }catch(x){
        if(x && x.code==='auth/operation-not-allowed') return done(match);
        console.warn('auth migrate', x);
        return done(match);     /* لا نمنع الدخول أثناء فترة الترحيل */
      }
    }
    if(match && state.authMode!=='firebase') return done(match);   /* قبل الترحيل فقط */
    return fail(__locked ? 'اسم المستخدم أو كلمة المرور غير صحيحة' : (rec ? 'كلمة المرور غير صحيحة' : 'اسم المستخدم غير موجود'));
  }
}

/* ══ إدارة المستخدمين بعد الترحيل ══ */
async function setUserPassword(u, newPw){
  const gen = (u.authGen||1) + (u.authUid ? 1 : 0);
  const oldUid = u.authUid;
  const uid = await provisionAuthUser(u, newPw, gen);
  await addMember(uid);
  if(oldUid && oldUid!==uid) await removeMember(oldUid);
  u.authUid = uid; u.authGen = gen;
  const h = await userHash(u.username);
  await GEN_DOC().set({[h]: gen}, {merge:true});
  if(state.authMode!=='firebase') u.password = newPw; else delete u.password;
}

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
      <li><b>تفعيل قواعد الحماية في Firebase Console</b> — تُلصق في Firestore ← Rules:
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
  return `// Events system (طلبات الفعاليات والبرامج) rules
function isMember() {
  return request.auth != null &&
    request.auth.uid in get(/databases/$(database)/documents/appAccess/members).data.uids;
}
match /appState/{doc} {
  allow read, write: if isMember();
}
match /appAccess/{doc} {
  allow read: if request.auth != null;
  allow write: if isMember();
}
match /appLogin/{doc} {
  allow get: if true;      // قراءة مستند معروف فقط
  allow list: if false;    // منع سرد المستندات
  allow write: if isMember();
}`;
}

/* ══════════════════════════════════════════════════════════════════
   أرشيف الأعوام داخل النظام (Firestore) + النسخة الاحتياطية اليومية
   • طلبات عام منتهٍ تُنقل إلى مستندات مستقلة appState/arch_<key>_p<n>
     بأرقامها كما هي، ويبقى المستند الرئيسي خفيفًا (حدّ Firestore: 1MB).
   • عرض الأرشيف للقراءة فقط: تقارير وبحث وطباعة كالمعتاد.
   ══════════════════════════════════════════════════════════════════ */
const ARCH_CHUNK = 700000;
let __archMode = null;     /* {key,label,savedOrders,savedAudit} أثناء عرض أرشيف */
function stateBytes(){ try{ return new TextEncoder().encode(JSON.stringify(state)).length; }catch(e){ return 0; } }
function fmtKB(n){ return (n/1024).toLocaleString('en',{maximumFractionDigits:0}) + ' KB'; }
async function archiveWrite(meta, payload){
  const txt = JSON.stringify(payload);
  const parts = Math.max(1, Math.ceil(txt.length / ARCH_CHUNK));
  const col = getDb().collection('appState');
  for(let i=0;i<parts;i++){
    await col.doc(`arch_${meta.key}_p${i}`).set({chunk: txt.slice(i*ARCH_CHUNK, (i+1)*ARCH_CHUNK), i, updatedAt: Date.now()});
  }
  await col.doc(`arch_${meta.key}`).set(Object.assign({}, meta, {parts, bytes: txt.length, updatedAt: Date.now()}));
  return parts;
}
async function archiveRead(key){
  const col = getDb().collection('appState');
  const ix = await col.doc(`arch_${key}`).get();
  if(!ix.exists) throw new Error('الأرشيف غير موجود');
  const meta = ix.data(); let txt = '';
  for(let i=0;i<meta.parts;i++){ const d = await col.doc(`arch_${key}_p${i}`).get(); txt += (d.data()||{}).chunk || ''; }
  return {meta, data: JSON.parse(txt)};
}
/* ── نافذة «أرشيف الأعوام» ── */
function openYearArchive(){
  const archives = state.archives || [];
  const preset = {key:'2025-2026', label:'2025/2026', to:'2026-05-31'};
  const isAdmin = currentRole==='admin';
  const bytes = stateBytes(), pct = Math.round(bytes/1048576*100);
  showInfoModal(`${icon('inbox',17)} أرشيف الأعوام الدراسية`, `<div class="ya">
    <div class="ya-size ${pct>=75?'warn':''}"><span>حجم بيانات العام الحالي</span><b>${fmtKB(bytes)}</b><span>من 1024 KB (${pct}%)</span>
      <i style="--p:${Math.min(pct,100)}%"></i></div>
    <h4>الأعوام المؤرشفة</h4>
    ${archives.length ? `<div class="ya-list">${archives.map(a=>`<div class="ya-row"><div><b>العام ${escapeHtml(a.label)}</b><small>${a.count} طلب · حتى ${fmtDate(a.to)} · أُرشف ${fmtDate(String(a.archivedAt||'').slice(0,10))}</small></div>
        <button class="pk-btn pri" data-open="${a.key}">${icon('eye',14)} عرض</button></div>`).join('')}</div>`
      : `<div class="pk-empty">لا توجد أعوام مؤرشفة بعد.</div>`}
    ${isAdmin ? `<h4>أرشفة عام منتهٍ</h4>
    <div class="ya-form">
      <label>اسم العام <input id="ya_label" value="${preset.label}"></label>
      <label>تشمل الطلبات حتى تاريخ <input type="date" id="ya_to" value="${preset.to}"></label>
      <div class="ya-cnt" id="ya_cnt"></div>
      <button class="pk-btn pri" id="ya_go">${icon('inbox',14)} أرشفة الآن</button>
    </div>
    <div class="helper">تُنقل الطلبات بأرقامها كما هي إلى أرشيف مستقل داخل النظام (لا تُحذف)، ويبقى الترقيم متسلسلًا. تُنزَّل نسخة احتياطية كاملة تلقائيًا قبل النقل.</div>` : ''}
  </div>`, box=>{
    box.style.maxWidth = '620px';
    box.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{ closeModal(); enterArchive(b.dataset.open); });
    if(!isAdmin) return;
    const cnt = ()=>{ const to = box.querySelector('#ya_to').value; const n = (state.orders||[]).filter(o=>o.date && o.date<=to).length;
      box.querySelector('#ya_cnt').innerHTML = `سيُنقل <b>${n}</b> طلب (كل الطلبات التي تاريخها حتى ${fmtDate(to)})`; return n; };
    box.querySelector('#ya_to').onchange = cnt; cnt();
    box.querySelector('#ya_go').onclick = async ()=>{
      const to = box.querySelector('#ya_to').value, label = box.querySelector('#ya_label').value.trim() || to.slice(0,4);
      const key = label.replace(/[^\d]+/g,'-').replace(/^-|-$/g,'') || to;
      const list = (state.orders||[]).filter(o=>o.date && o.date<=to);
      if(!list.length){ toast('لا توجد طلبات في هذه الفترة'); return; }
      if((state.archives||[]).some(a=>a.key===key)){ toast('يوجد أرشيف بهذا الاسم — غيّر اسم العام'); return; }
      if(!confirm(`سيُنقل ${list.length} طلب (حتى ${fmtDate(to)}) إلى أرشيف العام ${label}.\nتبقى بأرقامها، ويمكن عرضها وطباعتها في أي وقت.\nستُنزَّل نسخة احتياطية كاملة أولًا.\n\nمتابعة؟`)) return;
      const btn = box.querySelector('#ya_go'); btn.disabled = true;
      try{
        await backupNow();
        btn.textContent = 'جارٍ حفظ الأرشيف…';
        await archiveRun({key, label, to});
        alert(`تمت أرشفة ${list.length} طلب في «أرشيف العام ${label}».\nحجم بيانات العام الحالي الآن: ${fmtKB(stateBytes())}`);
        closeModal(); render();
      }catch(e){ console.error(e); alert('تعذّرت الأرشفة: '+(e.message||e.code)+'\nلم يُحذف أي طلب من العام الحالي.'); btn.disabled=false; btn.textContent='أرشفة الآن'; }
    };
  });
}
/* ── عرض أرشيف (للقراءة فقط) ── */
async function enterArchive(key){
  if(__archMode) exitArchive(true);
  toast('جارٍ تحميل الأرشيف…');
  let res; try{ res = await archiveRead(key); }catch(e){ alert('تعذّر تحميل الأرشيف: '+(e.message||e.code)); return; }
  __archMode = {key, label: res.meta.label, savedOrders: state.orders, savedAudit: state.auditLog};
  state.orders = res.data.orders || [];
  state.auditLog = (state.auditLog||[]).concat(res.data.auditLog||[]);
  let bar = document.getElementById('archBar');
  if(!bar){ bar = document.createElement('div'); bar.id='archBar'; document.body.appendChild(bar); }
  bar.innerHTML = `${icon('inbox',16)} <span>تعرض الآن <b>أرشيف العام ${escapeHtml(res.meta.label)}</b> — ${state.orders.length} طلب · للقراءة والطباعة فقط</span>
    <button type="button" onclick="exitArchive()">${icon('arrowRight',14)} العودة للعام الحالي</button>`;
  document.body.classList.add('arch-mode');
  currentPage = 'ordersList'; render();
}
function exitArchive(silent){
  if(!__archMode) return;
  state.orders = __archMode.savedOrders; state.auditLog = __archMode.savedAudit;
  __archMode = null;
  document.body.classList.remove('arch-mode');
  const bar = document.getElementById('archBar'); if(bar) bar.remove();
  if(!silent){ render(); retryConnection(); }
}
/* ── رسالة النسخ الاحتياطي عند أول دخول في اليوم ── */
function dailyBackupPrompt(){
  if(currentRole!=='admin' && currentRole!=='user') return;
  const today = todayStr();
  let shown=''; try{ shown = localStorage.getItem('dailyBackupShown')||''; }catch(e){}
  if(shown===today) return;
  try{ localStorage.setItem('dailyBackupShown', today); }catch(e){}
  const bi = bkInfo(); const days = bi ? bi.days : null;
  const endedYear = currentRole==='admin' && (()=>{ const t=new Date(today); const y=t.getMonth()>=5 ? t.getFullYear() : t.getFullYear()-1;
      const cut = `${y}-05-31`; return (state.orders||[]).some(o=>o.date && o.date<=cut) ? cut : ''; })();
  setTimeout(()=>showInfoModal(`${icon('shield',17)} النسخة الاحتياطية اليومية`, `<div class="dbk">
      <p>${new Date().getHours()<12?'صباح الخير':'مساء الخير'}${currentUser&&currentUser.displayName?' '+escapeHtml(currentUser.displayName):''} — هذا أول دخول لك اليوم.</p>
      <div class="dbk-st ${days===null||days>=7?'warn':''}">${bi
        ? `قمتَ بعمل نسخة احتياطية يوم <b>${escapeHtml(bi.day)} ${bi.date}</b> الساعة <b dir="ltr">${bi.time}</b>${days?` (قبل ${days} يوم)`:' (اليوم)'}${bi.dir?`<br>في مجلد: <b>${escapeHtml(bi.dir)}</b>`:''}<br>هل تريد تحديث النسخة؟`
        : 'لم تُعمل أي نسخة احتياطية من هذا الجهاز بعد. اختر مجلدًا ثابتًا لحفظ النسخ فيه.'}</div>
      <p class="helper">${bkSupported()
        ? `تُحفظ النسخة دائمًا في المجلد نفسه باسم «${BK_FILE}»، وتبقى النسخة التي قبلها باسم «…-السابقة». لتصبح النسخة <b>تلقائية</b> كل يوم: عندما يسألك المتصفح عن الإذن اختر «السماح في كل زيارة» (Allow on every visit).`
        : 'متصفحك لا يدعم الحفظ في مجلد ثابت — ستُنزَّل النسخة إلى مجلد التنزيلات. (يدعمه Chrome وEdge على الكمبيوتر)'}</p>
      ${endedYear ? `<div class="dbk-st">يوجد طلبات من عام دراسي منتهٍ (حتى ${fmtDate(endedYear)}) — يمكنك نقلها إلى الأرشيف من «أرشيف الأعوام».</div>`:''}
      <div class="dbk-acts"><button class="pk-btn pri" id="dbk_go">${icon('refresh',15)} ${bi?'تحديث النسخة':'عمل نسخة احتياطية'}</button>
        ${bkSupported()&&bi?`<button class="pk-btn" id="dbk_dir">${icon('folder',15)} تغيير مكان الحفظ</button>`:''}
        ${endedYear?`<button class="pk-btn" id="dbk_arch">${icon('inbox',15)} أرشيف الأعوام</button>`:''}
      </div></div>`, box=>{
      box.style.maxWidth = '480px';
      box.querySelector('#dbk_go').onclick = async ()=>{ const r = await backupNow(); if(r!=='cancel') closeModal(); };
      const dd = box.querySelector('#dbk_dir'); if(dd) dd.onclick = async ()=>{ const r = await backupNow({change:true}); if(r!=='cancel') closeModal(); };
      const ar = box.querySelector('#dbk_arch'); if(ar) ar.onclick = ()=>{ closeModal(); openYearArchive(); };
    }), 700);
}

function _pnz(s){ return String(s||'').replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').toLowerCase().trim(); }
function _ptoks(s){ return _pnz(s).split(/[^ء-يa-z0-9]+/).filter(w=>w.length>1).map(w=>w.replace(/^(وال|بال|لل|ال)/,'')).filter(w=>w.length>1); }
function pathKeywords(p){
  const base = PATH_HINT_RULES.filter(r=>r[0].test(p.name)).map(r=>r[1]).join(' ');
  const own = String(p.keywords||'').replace(/[،,]/g,' ');
  return Array.from(new Set(_ptoks(base+' '+own+' '+p.name)));
}
function suggestPath(title, others){
  const toks = _ptoks(title); if(!toks.length) return null;
  const nt = _pnz(title);
  const scores = (state.programTypes||[]).map(p=>{
    const kws = pathKeywords(p); const hits = [];
    let sc = 0;
    kws.forEach(k=>{ if(toks.includes(k)){ sc += 2; hits.push(k); } else if(k.length>=4 && toks.some(t=>t.startsWith(k)||k.startsWith(t)&&t.length>=4)){ sc += 1; hits.push(k); } });
    return {p, sc, hits};
  }).sort((a,b)=>b.sc-a.sc);
  if(scores.length && scores[0].sc>0){
    const top = scores[0], second = scores[1] ? scores[1].sc : 0;
    const words = String(title).split(/\s+/).filter(Boolean);
    const shown = Array.from(new Set(top.hits.map(k=>words.find(w=>{ const t=_ptoks(w)[0]||''; return t===k || (k.length>=4 && (t.startsWith(k)||k.startsWith(t))); }) || k))).slice(0,3);
    return {id: top.p.id, name: top.p.name, conf: top.sc - second >= 2 ? 'high' : top.sc>second ? 'mid' : 'low', why: shown.join('، ')};
  }
  /* لا كلمات دالّة: نستأنس بالمسار الغالب لنفس العنوان */
  if(others){
    const same = others.filter(o=>_pnz(o.title)===nt && o.programTypeId);
    if(same.length>=2){
      const cnt = {}; same.forEach(o=>cnt[o.programTypeId]=(cnt[o.programTypeId]||0)+1);
      const [id, n] = Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];
      const p = state.programTypes.find(x=>x.id===id);
      if(p && n/same.length>=0.6) return {id, name:p.name, conf:'mid', why:`عناوين مطابقة (${n})`};
    }
  }
  return null;
}
function openPathFixer(){
  let showAll = false, q = '';
  const overlay=document.getElementById('modalOverlay'), box=document.getElementById('modalBox');
  const compute = ()=>state.orders.filter(o=>o.title).map(o=>{ const s = suggestPath(o.title, state.orders); return {o, s, diff: !!(s && s.id!==o.programTypeId)}; });
  function draw(){
    const all = compute();
    const diffs = all.filter(r=>r.diff);
    const nq = _pnz(q);
    const rows = (showAll ? all : diffs).filter(r=>!nq || _pnz(r.o.title).includes(nq) || String(r.o.serial)===q.trim())
      .sort((a,b)=>({high:0,mid:1,low:2}[(a.s||{}).conf]??3) - ({high:0,mid:1,low:2}[(b.s||{}).conf]??3));
    const pName = id => { const p=state.programTypes.find(x=>x.id===id); return p?p.name:'—'; };
    box.innerHTML = `<h3>${icon('activity',17)} تصحيح مسارات المبادرة من العناوين</h3>
      <div class="helper" style="margin:6px 0 10px;">قرأ النظام عناوين ${all.length} مبادرة واقترح المسار الأقرب لكل عنوان. <b>${diffs.length}</b> مبادرة مسارها الحالي يختلف عن المقترح. راجع، عدّل الاختيار إن لزم، ثم طبّق المحدد. لا يتغيّر شيء قبل الضغط على «تطبيق».</div>
      <details class="pf-kw"><summary>${icon('edit',14)} الكلمات الدالّة لكل مسار (أضف كلماتك لتحسين الاقتراح)</summary>
        <div class="pf-kwgrid">${state.programTypes.map(p=>`<div class="pf-kwrow"><b>${escapeHtml(p.name)}</b>
          <i>${escapeHtml(PATH_HINT_RULES.filter(r=>r[0].test(p.name)).map(r=>r[1]).join(' ').split(' ').slice(0,10).join('، ')||'لا كلمات افتراضية')}</i>
          <input data-kw="${p.id}" value="${escapeHtml(p.keywords||'')}" placeholder="كلمات إضافية مفصولة بفاصلة..."></div>`).join('')}</div>
        <button class="btn btn-outline btn-sm" id="pf_kwSave" style="margin-top:8px;">${icon('save',14)} حفظ الكلمات وإعادة الاقتراح</button>
      </details>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0;">
        <input id="pf_q" placeholder="بحث بالعنوان أو الرقم..." value="${escapeHtml(q)}" style="flex:1;min-width:180px;">
        <span class="view-seg"><button type="button" data-pf="diff" class="${showAll?'':'on'}">المختلفة (${diffs.length})</button>
          <button type="button" data-pf="all" class="${showAll?'on':''}">الكل (${all.length})</button></span>
      </div>
      <div style="max-height:46vh;overflow:auto;border:1px solid var(--ds-line);border-radius:10px;">
      <table class="set-table pf-tbl"><thead><tr><th style="width:34px;"><input type="checkbox" id="pf_all"></th><th>#</th>
        <th style="text-align:right;">عنوان المبادرة</th><th>المسار الحالي</th><th>المسار المقترح</th><th>الثقة</th><th style="text-align:right;">السبب</th></tr></thead>
      <tbody>${rows.length ? rows.map(r=>`<tr data-id="${r.o.id}">
        <td><input type="checkbox" class="pf-ck" ${r.diff && r.s.conf==='high'?'checked':''}></td>
        <td><span class="badge">${r.o.serial}</span></td>
        <td style="text-align:right;font-weight:700;">${escapeHtml(r.o.title)}</td>
        <td>${escapeHtml(pName(r.o.programTypeId))}</td>
        <td><select class="pf-sel">${state.programTypes.map(p=>`<option value="${p.id}" ${(r.s?r.s.id:r.o.programTypeId)===p.id?'selected':''}>${escapeHtml(p.name)}</option>`).join('')}</select></td>
        <td>${r.s?`<span class="pf-c ${r.s.conf}">${{high:'عالية',mid:'متوسطة',low:'ضعيفة'}[r.s.conf]}</span>`:'<span class="helper">—</span>'}</td>
        <td style="text-align:right;" class="helper">${r.s?escapeHtml(r.s.why):'لا كلمة دالّة'}</td></tr>`).join('')
        : `<tr><td colspan="7"><div class="empty-state">${showAll?'لا توجد مبادرات':'كل المسارات متوافقة مع العناوين'}</div></td></tr>`}</tbody></table></div>
      <div class="modal-actions" style="justify-content:space-between;">
        <button class="btn btn-outline" id="pf_close">إغلاق</button>
        <button class="btn btn-primary" id="pf_apply">${icon('check',15)} <span>تطبيق المحدد (<span id="pf_n">0</span>)</span></button>
      </div>`;
    box.style.maxWidth = '1040px';
    const upd = ()=>{ box.querySelector('#pf_n').textContent = box.querySelectorAll('.pf-ck:checked').length; };
    box.querySelectorAll('.pf-ck').forEach(c=>c.onchange=upd);
    box.querySelectorAll('.pf-sel').forEach(s=>s.onchange=()=>{ const ck=s.closest('tr').querySelector('.pf-ck'); ck.checked=true; upd(); });
    box.querySelector('#pf_all').onchange = e=>{ box.querySelectorAll('.pf-ck').forEach(c=>c.checked=e.target.checked); upd(); };
    box.querySelectorAll('[data-pf]').forEach(b=>b.onclick=()=>{ showAll = b.dataset.pf==='all'; draw(); });
    const qi = box.querySelector('#pf_q'); qi.oninput = ()=>{ q = qi.value; clearTimeout(qi.__t); qi.__t = setTimeout(()=>{ draw(); const n=box.querySelector('#pf_q'); n.focus(); n.setSelectionRange(n.value.length,n.value.length); }, 250); };
    box.querySelector('#pf_close').onclick = closeModal;
    box.querySelector('#pf_kwSave').onclick = async ()=>{
      box.querySelectorAll('[data-kw]').forEach(inp=>{ const p = state.programTypes.find(x=>x.id===inp.dataset.kw); if(p) p.keywords = inp.value.trim(); });
      await saveState(); toast('حُفظت الكلمات الدالّة'); draw();
      const d = box.querySelector('.pf-kw'); if(d) d.open = true;
    };
    box.querySelector('#pf_apply').onclick = async ()=>{
      const picks = Array.from(box.querySelectorAll('tbody tr[data-id]')).filter(tr=>tr.querySelector('.pf-ck').checked)
        .map(tr=>({o: state.orders.find(x=>x.id===tr.dataset.id), to: tr.querySelector('.pf-sel').value})).filter(x=>x.o && x.o.programTypeId!==x.to);
      if(!picks.length){ toast('لا تغييرات محددة'); return; }
      if(!confirm(`سيتغيّر مسار ${picks.length} مبادرة. متابعة؟`)) return;
      picks.forEach(x=>{ const from = pName(x.o.programTypeId); x.o.programTypeId = x.to; logAudit('edit', x.o, `المسار: ${from} ← ${pName(x.to)}`, true); });
      await saveState(); toast(`عُدّل مسار ${picks.length} مبادرة`); draw();
    };
    upd();
  }
  overlay.classList.add('open'); overlay.onclick = e=>{ if(e.target===overlay) closeModal(); };
  draw();
}

/* ══════════════════════════════════════════════════════════════════
   فعاليات يشارك فيها أكثر من مقدّم مبادرة (خلال فترة جدول المقدّمين)
   ══════════════════════════════════════════════════════════════════ */
function multiTrainerRows(orders){
  return orders.filter(o=>(o.trainerIds||[]).filter(Boolean).length >= 2)
    .sort((a,b)=>(a.date||'').localeCompare(b.date||'') || (a.timeFrom||'').localeCompare(b.timeFrom||''));
}
function bindMultiTrainer(box, orders, F, T){
  const list = multiTrainerRows(orders);
  const trs = o => (o.trainerIds||[]).map(id=>state.trainers.find(t=>t.id===id)).filter(Boolean);
  const reqs = o => (o.adminRequests||[]).map(id=>{ const r=state.adminRequestsList.find(x=>x.id===id); return r?r.name:''; }).filter(Boolean);
  const timeTxt = o => (o.timeFrom||o.timeTo) ? `من الساعة ${o.timeFrom||'—'} إلى الساعة ${o.timeTo||'—'}` : '—';
  const dateTxt = o => o.dateTo && o.dateTo!==o.date ? `${fmtDateRaw(o.date)} — ${fmtDateRaw(o.dateTo)}` : fmtDateRaw(o.date);
  const COLS = ['#','الفعالية','التاريخ','الوقت','الجهة / المكان','مقدّمو المبادرة','الجوال','الطلبات الإدارية'];
  box.innerHTML = `<h2>${icon('users',15)} فعاليات يشارك فيها أكثر من مقدّم — ${list.length} ${eventWord(list.length)}
      <span style="display:inline-flex;gap:6px;">
        <button class="icon-btn" id="mt_print" title="طباعة" aria-label="طباعة" style="width:32px;height:32px;padding:0;">${icon('printer',15)}</button>
        <button class="icon-btn" id="mt_excel" title="تنزيل Excel" aria-label="تنزيل Excel" style="width:32px;height:32px;padding:0;">${icon('sheet',15)}</button>
      </span></h2>
    <div class="helper" style="margin-bottom:10px;">الفعاليات التي أُسند إليها مقدّمان أو أكثر — من ${fmtDateRaw(F)} إلى ${fmtDateRaw(T)}.</div>
    ${list.length ? `<div class="tbl-scroll"><table class="mt-tbl" style="font-size:12.5px;width:100%;"><thead><tr>
      ${COLS.map((c,i)=>`<th${i===1||i===4||i===5?' style="text-align:right;"':''}>${c}</th>`).join('')}</tr></thead><tbody>
      ${list.map(o=>{ const sc = state.schools.find(x=>x.id===o.schoolId); const t = trs(o);
        return `<tr>
        <td><span class="badge">${o.serial}</span></td>
        <td style="text-align:right;font-weight:700;"><a href="#" onclick="viewOrderReadOnly('${o.id}');return false;" style="color:inherit;">${escapeHtml(o.title||'')}</a></td>
        <td style="white-space:nowrap;">${dayNameOf(o.date)}<br><b>${dateTxt(o)}</b></td>
        <td style="white-space:nowrap;">${escapeHtml(timeTxt(o))}</td>
        <td style="text-align:right;">${escapeHtml(sc?sc.name:'—')}${o.venue?`<div class="helper">مكان التنفيذ: ${escapeHtml(o.venue)}</div>`:''}</td>
        <td style="text-align:right;">${t.map(x=>`<div class="cw-tr">${icon('user',12)} ${escapeHtml(x.name)}</div>`).join('')}</td>
        <td style="white-space:nowrap;direction:ltr;">${t.map(x=>escapeHtml(x.phone||'—')).join('<br>')}</td>
        <td>${reqs(o).map(r=>`<span class="badge">${escapeHtml(r)}</span>`).join(' ')||'—'}</td></tr>`; }).join('')}
    </tbody></table></div>` : `<div class="empty-state">لا توجد فعاليات بأكثر من مقدّم خلال هذه الفترة</div>`}`;
  box.querySelector('#mt_print').onclick = ()=>{
    if(!list.length){ toast('لا توجد بيانات'); return; }
    doPrintDoc(buildReportDoc({ titleAr:'فعاليات يشارك فيها أكثر من مقدّم مبادرة',
      subtitle:`من ${fmtDateRaw(F)} إلى ${fmtDateRaw(T)}`,
      kpis:[{v:list.length,l:'📋 الفعاليات'},{v:new Set(list.flatMap(o=>o.trainerIds||[])).size,l:'👥 المقدّمون'}],
      headers: COLS, colWidths:['10mm','52mm','28mm','42mm','52mm','46mm','24mm','auto'],
      rows: list.map(o=>{ const sc = state.schools.find(x=>x.id===o.schoolId); const t = trs(o);
        return [String(o.serial), escapeHtml(o.title||''), `${dayNameOf(o.date)}<br>${dateTxt(o)}`, escapeHtml(timeTxt(o)),
          escapeHtml(sc?sc.name:'—') + (o.venue?`<br><span style="color:#777;">${escapeHtml(o.venue)}</span>`:''),
          t.map(x=>escapeHtml(x.name)).join('<br>'), t.map(x=>escapeHtml(x.phone||'—')).join('<br>'), escapeHtml(reqs(o).join('، ')||'—')]; })
    }), true, 'A4');
  };
  box.querySelector('#mt_excel').onclick = ()=>{
    if(!list.length){ toast('لا توجد بيانات'); return; }
    exportToExcel(`فعاليات_بأكثر_من_مقدم_${F}_${T}.xlsx`, COLS, list.map(o=>{ const sc = state.schools.find(x=>x.id===o.schoolId); const t = trs(o);
      return [o.serial, o.title||'', dateTxt(o), timeTxt(o), (sc?sc.name:'') + (o.venue?` — ${o.venue}`:''),
        t.map(x=>x.name).join('، '), t.map(x=>x.phone||'').filter(Boolean).join('، '), reqs(o).join('، ')]; }),
      `فعاليات يشارك فيها أكثر من مقدّم — من ${fmtDateRaw(F)} إلى ${fmtDateRaw(T)}`);
  };
}

/* ══════════════════════════════════════════════════════════════════
   إجازات المقدّمين
   ══════════════════════════════════════════════════════════════════ */
function trainerLeaveOn(tid, date, dateTo){
  const t = (state.trainers||[]).find(x=>x.id===tid); if(!t || !date) return null;
  return (t.leaves||[]).find(l=>l.from && dateRangesOverlap(date, dateTo||date, l.from, l.to||l.from)) || null;
}
function leaveTxt(l){ return `${fmtDateRaw(l.from)}${l.to&&l.to!==l.from?` — ${fmtDateRaw(l.to)}`:''}${l.note?` (${l.note})`:''}`; }

/* ══════════════════════════════════════════════════════════════════
   ملف المقدّم
   ══════════════════════════════════════════════════════════════════ */
function avgRating(list){
  const v = list.flatMap(o=>[o.supervisorRating,o.schoolRating,o.studentsRating]).map(Number).filter(x=>x>0);
  return v.length ? Math.round(v.reduce((s,x)=>s+x,0)/v.length*10)/10 : null;
}
function profileEventsTable(list, showTrainers, reopen){
  if(!list.length) return `<div class="empty-state">لا توجد فعاليات</div>`;
  const today = todayStr();
  const canEdit = currentRole==='admin' || currentRole==='user';
  const acts = o => !canEdit ? '' : `<td style="white-space:nowrap;">
      <button type="button" class="icon-btn" title="تعديل الفعالية" aria-label="تعديل" onclick="profEditOrder('${o.id}')" style="width:26px;height:26px;padding:0;">${icon('edit',12)}</button>
      ${(o.status||'active')!=='cancelled' ? `<button type="button" class="icon-btn" title="تأجيل / تاريخ جديد" aria-label="تأجيل إلى تاريخ جديد" onclick="profPostpone('${o.id}')" style="width:26px;height:26px;padding:0;">${icon('calendar',12)}</button>` : ''}
      ${o.status==='cancelled'
        ? `<button type="button" class="icon-btn" title="تراجع عن الإلغاء" aria-label="تراجع عن الإلغاء" onclick="profToggleCancel('${o.id}', ${reopen||'null'})" style="width:26px;height:26px;padding:0;">${icon('refresh',12)}</button>`
        : `<button type="button" class="icon-btn danger" title="إلغاء الفعالية" aria-label="إلغاء الفعالية" onclick="profToggleCancel('${o.id}', ${reopen||'null'})" style="width:26px;height:26px;padding:0;">${icon('ban',12)}</button>`}</td>`;
  return `<div style="max-height:260px;overflow:auto;"><table class="set-table pr-tbl"><thead><tr><th>#</th><th style="text-align:right;">الفعالية</th><th>التاريخ</th><th style="text-align:right;">${showTrainers?'المقدّمون':'الجهة'}</th><th>الحالة</th>${canEdit?'<th>إجراء</th>':''}</tr></thead><tbody>
    ${list.map(o=>{ const st = orderState(o, today); const sc = state.schools.find(x=>x.id===o.schoolId);
      return `<tr><td><span class="badge">${o.serial}</span></td>
        <td style="text-align:right;"><a href="#" onclick="closeModal();setTimeout(()=>viewOrderReadOnly('${o.id}'),60);return false;">${escapeHtml(o.title||'')}</a></td>
        <td style="white-space:nowrap;">${fmtDateRaw(o.date)}</td>
        <td style="text-align:right;">${showTrainers ? escapeHtml(trainerNames(o)||'—') : escapeHtml(sc?sc.name:'—')}</td>
        <td><span class="st st-${st.k}">${ST_NAMES[st.k]||st.l}</span></td>${acts(o)}</tr>`; }).join('')}
  </tbody></table></div>`;
}
function profEditOrder(id){ closeModal(); setTimeout(()=>editOrder(id), 60); }
function profPostpone(id){ closeModal(); setTimeout(()=>openPostponeModal(id), 60); }
async function profToggleCancel(id, reopen){
  const o = state.orders.find(x=>x.id===id); if(!o) return;
  const wasCancelled = o.status==='cancelled';
  await toggleCancelOrder(id);
  if(o.status!=='cancelled' && !wasCancelled) return;           /* أُلغي الإجراء من نافذة التأكيد */
  if(typeof reopen==='function') setTimeout(reopen, 120);
}
function openTrainerProfile(id){
  const t = (state.trainers||[]).find(x=>x.id===id); if(!t) return;
  const year = acadYearOf(todayStr()), yr = acadYearRange(year), today = todayStr();
  const all = state.orders.filter(o=>(o.trainerIds||[]).includes(id) && isLiveOrder(o));
  const inYear = all.filter(o=>o.date>=yr.start && o.date<=yr.end);
  const done = inYear.filter(o=>o.completionStatus==='تم');
  const hours = Math.round(inYear.reduce((s,o)=>s+computeHours(o.timeFrom,o.timeTo,o.date,o.dateTo),0)*10)/10;
  const schools = {}; all.forEach(o=>{ const n = placeNameOf(o); if(n) schools[n]=(schools[n]||0)+1; });
  const upcoming = all.filter(o=>o.date>=today).sort((a,b)=>a.date.localeCompare(b.date));
  const past = all.filter(o=>o.date<today).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,30);
  const rating = avgRating(done);
  const canEdit = currentRole==='admin' || currentRole==='user';
  const leaves = (t.leaves||[]).slice().sort((a,b)=>(b.from||'').localeCompare(a.from||''));
  const body = `
    <div class="pr-head">
      <div class="pr-av">${icon('user',26)}</div>
      <div style="flex:1;min-width:0;"><b class="pr-name">${escapeHtml(t.name)}</b>
        <div class="pr-sub">${t.phone?`<a href="tel:${escapeHtml(t.phone)}" dir="ltr">${escapeHtml(t.phone)}</a> · <a href="https://wa.me/${waNumber(t.phone)}" target="_blank" rel="noopener noreferrer">${waIcon(13)} واتساب</a>`:'لا يوجد رقم'}</div></div>
      ${trainerLeaveOn(id, today) ? `<span class="pr-pill warn">${icon('pause',12)} في إجازة اليوم</span>` : ''}
    </div>
    <div class="pr-kpis">
      ${[['fileText','فعاليات السنة',inYear.length],['checkCircle','منجزة',done.length],['clock','الساعات',hours],
         ['school','جهات خدمها',Object.keys(schools).length],['flag','متوسط التقييم',rating===null?'—':rating]]
        .map(k=>`<div class="pr-kpi">${icon(k[0],15)}<b>${k[2]}</b><i>${k[1]}</i></div>`).join('')}
    </div>
    <div class="pr-sec"><h4>${icon('layers',14)} المجالات التي يقدّمها <span class="helper">(تُقدَّم أسماؤهم أولًا عند اختيار المجال في الطلب)</span></h4>
      <div class="pr-chips">${(state.fields||[]).map(f=>`<label class="pr-chip${(t.skills||[]).includes(f.id)?' on':''}">
        <input type="checkbox" value="${f.id}" ${(t.skills||[]).includes(f.id)?'checked':''} ${canEdit?'':'disabled'}><span>${escapeHtml(f.name)}</span></label>`).join('')}</div></div>
    <div class="pr-sec"><h4>${icon('pause',14)} الإجازات <span class="helper">(تُعامل كتضارب عند الإسناد والترحيل والتكرار)</span></h4>
      ${leaves.length ? `<div class="pr-leaves">${leaves.map(l=>`<div class="pr-leave${(l.to||l.from)<today?' old':''}">
          ${icon('calendar',13)} <span>${escapeHtml(leaveTxt(l))}</span>
          ${canEdit?`<button type="button" class="icon-btn danger" data-delleave="${l.id}" title="حذف" aria-label="حذف الإجازة" style="width:24px;height:24px;padding:0;">${icon('trash',12)}</button>`:''}</div>`).join('')}</div>`
        : `<div class="helper">لا توجد إجازات مسجّلة</div>`}
      ${canEdit?`<div class="pr-addleave"><label>من</label><input type="date" id="lv_from" lang="en-GB"><label>إلى</label><input type="date" id="lv_to" lang="en-GB">
        <input id="lv_note" placeholder="السبب (اختياري)"><button class="btn btn-outline btn-sm" id="lv_add">${icon('plus',13)} إضافة إجازة</button></div>`:''}
    </div>
    <div class="pr-sec"><h4>${icon('school',14)} الجهات التي خدمها</h4>
      <div class="pr-chips">${Object.entries(schools).sort((a,b)=>b[1]-a[1]).map(([n,c])=>`<span class="pr-tag">${escapeHtml(n)} <b>${c}</b></span>`).join('') || '<span class="helper">—</span>'}</div></div>
    <div class="pr-sec"><h4>${icon('calendar',14)} القادمة (${upcoming.length})</h4>${profileEventsTable(upcoming, false, `()=>openTrainerProfile('${id}')`)}</div>
    <div class="pr-sec"><h4>${icon('history',14)} السابقة (آخر ${past.length})</h4>${profileEventsTable(past, false, `()=>openTrainerProfile('${id}')`)}</div>
    <div class="pr-actions"><button class="btn btn-outline btn-sm" id="pr_print">${icon('printer',14)} طباعة الملف</button></div>`;
  showInfoModal(`${icon('user',17)} ملف مقدّم المبادرة`, body, box=>{
    box.style.maxWidth = '860px';
    box.querySelectorAll('.pr-chip input').forEach(cb=>cb.onchange = async ()=>{
      t.skills = Array.from(box.querySelectorAll('.pr-chip input:checked')).map(x=>x.value);
      cb.closest('.pr-chip').classList.toggle('on', cb.checked); await saveState(); toast('حُفظت المجالات');
    });
    box.querySelectorAll('[data-delleave]').forEach(b=>b.onclick = async ()=>{
      t.leaves = (t.leaves||[]).filter(l=>l.id!==b.dataset.delleave); await saveState(); toast('حُذفت الإجازة'); openTrainerProfile(id);
    });
    const add = box.querySelector('#lv_add');
    if(add) add.onclick = async ()=>{
      const f = box.querySelector('#lv_from').value, to = box.querySelector('#lv_to').value || f, note = box.querySelector('#lv_note').value.trim();
      if(!f){ toast('حدّد تاريخ بداية الإجازة'); return; }
      if(to < f){ toast('تاريخ النهاية قبل البداية'); return; }
      const hit = state.orders.filter(o=>isLiveOrder(o) && (o.trainerIds||[]).includes(id) && o.date && dateRangesOverlap(f, to, o.date, orderEnd(o)));
      if(hit.length && !confirm(`للمقدّم ${hit.length} ${eventWord(hit.length)} خلال هذه الإجازة:\n\n${hit.slice(0,6).map(o=>`• أمر ${o.serial} — ${o.title} (${fmtDateRaw(o.date)})`).join('\n')}\n\nتسجيل الإجازة لا يلغيها — ستحتاج إلى إعادة إسنادها. متابعة؟`)) return;
      t.leaves = (t.leaves||[]).concat([{id:uid(), from:f, to, note}]);
      await saveState(); toast('سُجّلت الإجازة'); openTrainerProfile(id);
    };
    box.querySelector('#pr_print').onclick = ()=>{
      doPrintDoc(buildReportDoc({ titleAr:`ملف مقدّم المبادرة: ${t.name}`, subtitle:`السنة الدراسية ${acadYearLabel(year)}${t.phone?' — '+t.phone:''}`,
        kpis:[{v:inYear.length,l:'📋 الفعاليات'},{v:done.length,l:'✅ المنجزة'},{v:hours,l:'⏱️ الساعات'},{v:Object.keys(schools).length,l:'🏫 الجهات'}],
        headers:['#','الفعالية','التاريخ','الجهة','الحالة'],
        rows: inYear.sort((a,b)=>a.date.localeCompare(b.date)).map(o=>{ const sc=state.schools.find(x=>x.id===o.schoolId); const st=orderState(o,today);
          return [String(o.serial), escapeHtml(o.title||''), fmtDateRaw(o.date), escapeHtml(sc?sc.name:'—'), ST_NAMES[st.k]||st.l]; })
      }), false, 'A4');
    };
  });
}

/* ══════════════════════════════════════════════════════════════════
   ملف الجهة
   ══════════════════════════════════════════════════════════════════ */
function openSchoolProfile(id){
  const s = (state.schools||[]).find(x=>x.id===id); if(!s) return;
  const today = todayStr(), year = acadYearOf(today), yr = acadYearRange(year);
  const withCancelled = state.orders.filter(o=>o.schoolId===id && o.date);
  const all = withCancelled.filter(o=>isLiveOrder(o));
  const inYear = all.filter(o=>o.date>=yr.start && o.date<=yr.end);
  const done = inYear.filter(o=>o.completionStatus==='تم');
  const upcoming = withCancelled.filter(o=>o.date>=today).sort((a,b)=>a.date.localeCompare(b.date));
  const past = all.filter(o=>o.date<today).sort((a,b)=>b.date.localeCompare(a.date));
  const last = past[0], next = upcoming[0];
  const people = done.reduce((x,o)=>x+(Number(o.participantsCount)||0),0);
  const byField = {}; inYear.forEach(o=>{ const f=state.fields.find(x=>x.id===o.fieldId); const n=f?f.name:'غير محدد'; byField[n]=(byField[n]||0)+1; });
  const trs = {}; all.forEach(o=>(o.trainerIds||[]).forEach(tid=>{ trs[tid]=(trs[tid]||0)+1; }));
  const rating = avgRating(done);
  const canEdit = currentRole==='admin' || currentRole==='user';
  const body = `
    <div class="pr-head">
      <div class="pr-av">${icon('school',26)}</div>
      <div style="flex:1;min-width:0;"><b class="pr-name">${escapeHtml(s.name)}</b>
        <div class="pr-sub">${escapeHtml(s.level||'')}${s.email?` · <span dir="ltr">${escapeHtml(s.email)}</span>`:''}</div></div>
      ${canEdit?`<button class="btn btn-primary btn-sm" id="sp_new">${icon('plus',13)} طلب جديد لهذه الجهة</button>`:''}
    </div>
    <div class="pr-kpis">
      ${[['fileText','فعاليات السنة',inYear.length],['checkCircle','منجزة',done.length],['users','المستفيدون',people],
         ['history','آخر زيارة',last?fmtDateRaw(last.date):'—'],['calendar','القادمة',next?fmtDateRaw(next.date):'—'],['flag','متوسط التقييم',rating===null?'—':rating]]
        .map(k=>`<div class="pr-kpi">${icon(k[0],15)}<b>${k[2]}</b><i>${k[1]}</i></div>`).join('')}
    </div>
    <div class="pr-sec"><h4>${icon('fileText',14)} ملاحظات دائمة <span class="helper">(تظهر في نموذج الطلب عند اختيار هذه الجهة)</span></h4>
      <textarea id="sp_notes" rows="2" style="width:100%;" placeholder="مثل: الدخول من البوابة الخلفية، تفضّل الحصة الثالثة..." ${canEdit?'':'disabled'}>${escapeHtml(s.notes||'')}</textarea>
      ${canEdit?`<button class="btn btn-outline btn-sm" id="sp_saveNotes" style="margin-top:6px;">${icon('save',13)} حفظ الملاحظات</button>`:''}</div>
    <div class="pr-sec"><h4>${icon('users',14)} المشرفون</h4>
      <div class="pr-chips">${(s.supervisors||[]).map(v=>`<span class="pr-tag">${escapeHtml(v.name)}${v.phone?` <span dir="ltr">${escapeHtml(v.phone)}</span>`:''}</span>`).join('') || '<span class="helper">لا يوجد مشرفون</span>'}</div></div>
    <div class="pr-sec"><h4>${icon('layers',14)} المجالات هذه السنة</h4>
      <div class="pr-chips">${Object.entries(byField).sort((a,b)=>b[1]-a[1]).map(([n,c])=>`<span class="pr-tag">${escapeHtml(n)} <b>${c}</b></span>`).join('') || '<span class="helper">—</span>'}</div></div>
    <div class="pr-sec"><h4>${icon('user',14)} مقدّمون خدموها</h4>
      <div class="pr-chips">${Object.entries(trs).sort((a,b)=>b[1]-a[1]).map(([tid,c])=>{ const t=state.trainers.find(x=>x.id===tid); return t?`<a href="#" class="pr-tag" onclick="openTrainerProfile('${tid}');return false;">${escapeHtml(t.name)} <b>${c}</b></a>`:''; }).join('') || '<span class="helper">—</span>'}</div></div>
    <div class="pr-sec"><h4>${icon('calendar',14)} القادمة (${upcoming.filter(o=>isLiveOrder(o)).length})</h4>${profileEventsTable(upcoming, true, `()=>openSchoolProfile('${id}')`)}</div>
    <div class="pr-sec"><h4>${icon('history',14)} السابقة (${past.length})</h4>${profileEventsTable(past.slice(0,40), true, `()=>openSchoolProfile('${id}')`)}</div>
    <div class="pr-actions"><button class="btn btn-outline btn-sm" id="sp_print">${icon('printer',14)} طباعة الملف</button></div>`;
  showInfoModal(`${icon('school',17)} ملف الجهة`, body, box=>{
    box.style.maxWidth = '880px';
    const sn = box.querySelector('#sp_saveNotes'); if(sn) sn.onclick = async ()=>{ s.notes = box.querySelector('#sp_notes').value.trim(); await saveState(); toast('حُفظت الملاحظات'); };
    const nw = box.querySelector('#sp_new'); if(nw) nw.onclick = ()=>{ closeModal(); currentPage='newOrder'; editingOrderId=null; render();
      setTimeout(()=>{ const f=document.getElementById('f_school'); if(f){ if(!Array.from(f.options).some(o=>o.value===id)){ const op=document.createElement('option'); op.value=id; op.textContent=s.name; f.appendChild(op); }
        f.value=id; f.dispatchEvent(new Event('change')); } }, 60); };
    box.querySelector('#sp_print').onclick = ()=>{
      doPrintDoc(buildReportDoc({ titleAr:`ملف الجهة: ${s.name}`, subtitle:`السنة الدراسية ${acadYearLabel(year)}`,
        kpis:[{v:inYear.length,l:'📋 الفعاليات'},{v:done.length,l:'✅ المنجزة'},{v:people,l:'👥 المستفيدون'}],
        headers:['#','الفعالية','التاريخ','المقدّمون','الحالة'],
        rows: inYear.sort((a,b)=>a.date.localeCompare(b.date)).map(o=>{ const st=orderState(o,today);
          return [String(o.serial), escapeHtml(o.title||''), fmtDateRaw(o.date), escapeHtml(trainerNames(o)||'—'), ST_NAMES[st.k]||st.l]; })
      }), false, 'A4');
    };
  });
}

/* ══════════════════════════════════════════════════════════════════
   تقويم المناسبات — ميلادي ثابت، هجري (أم القرى)، أو «الثلاثاء الثاني من فبراير»
   ══════════════════════════════════════════════════════════════════ */
const OCC_DEFAULTS = [
  ['اليوم الوطني لدولة قطر','g','12-18','مسابقات وطنية، برامج الهوية والانتماء'],
  ['اليوم العالمي للغة العربية','g','12-18','مسابقات الإلقاء والخط العربي'],
  ['اليوم الرياضي للدولة','nth','2-2-2','برامج صحية ورياضية، المصلى المتنقل في الفعاليات'],
  ['بداية شهر رمضان','h','9-1','برامج رمضانية، التهيئة لرمضان، المصلى المتنقل'],
  ['عيد الفطر','h','10-1','برامج العيد والقيم الاجتماعية'],
  ['عيد الأضحى','h','12-10','برامج العشر من ذي الحجة'],
  ['رأس السنة الهجرية','h','1-1','الهجرة النبوية ودروسها'],
  ['الإسراء والمعراج','h','7-27','قصص السيرة وفضل الصلاة'],
  ['اليوم العالمي للمعلم','g','10-05','تكريم المعلمين ورسائل الشكر'],
  ['اليوم العالمي لمكافحة التنمر','nth','11-4-1','ورش التنمر والعرض المسرحي'],
  ['اليوم العالمي للتسامح','g','11-16','قيم التسامح والتعايش'],
  ['اليوم العالمي للطفل','g','11-20','برامج الطفل وحقوقه'],
  ['يوم الصحة العالمي','g','04-07','حملات التوعية الصحية'],
];
const __hijriCache = {};
function hijriMD(iso){
  if(__hijriCache[iso]) return __hijriCache[iso];
  try{
    const p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{month:'numeric',day:'numeric',year:'numeric'}).formatToParts(new Date(iso+'T12:00:00'));
    const g = k => Number((p.find(x=>x.type===k)||{}).value);
    return (__hijriCache[iso] = {m:g('month'), d:g('day'), y:g('year')});
  }catch(e){ return (__hijriCache[iso] = {m:0,d:0,y:0}); }
}
function hijriLabel(iso){
  try{ return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'long',year:'numeric'}).format(new Date(iso+'T12:00:00')); }catch(e){ return ''; }
}
function occDatesBetween(oc, from, to){
  const out = [];
  const y1 = Number(from.slice(0,4)), y2 = Number(to.slice(0,4));
  if(oc.type==='g'){ for(let y=y1;y<=y2;y++){ const d = `${y}-${oc.rule}`; if(d>=from && d<=to) out.push(d); } }
  else if(oc.type==='nth'){ const [m,wd,n] = oc.rule.split('-').map(Number);
    for(let y=y1;y<=y2;y++){ const first = new Date(y, m-1, 1); const off = (wd - first.getDay() + 7) % 7;
      const d = dateToISO(new Date(y, m-1, 1 + off + (n-1)*7)); if(d>=from && d<=to && Number(d.slice(5,7))===m) out.push(d); } }
  else if(oc.type==='once'){ if(oc.rule>=from && oc.rule<=to) out.push(oc.rule); }
  else if(oc.type==='h'){ const [m,dd] = oc.rule.split('-').map(Number);
    let d = from, g = 0; while(d<=to && g<800){ const h = hijriMD(d); if(h.m===m && h.d===dd) out.push(d); d = addDaysISO(d,1); g++; } }
  return out;
}
function occRuleLabel(oc){
  if(oc.type==='g'){ const [m,d]=oc.rule.split('-').map(Number); return `${d} ${['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'][m-1]} سنويًا`; }
  if(oc.type==='h'){ const [m,d]=oc.rule.split('-').map(Number); return `${d} ${['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'][m-1]} (هجري)`; }
  if(oc.type==='nth'){ const [m,wd,n]=oc.rule.split('-').map(Number); return `${['الأول','الثاني','الثالث','الرابع'][n-1]} ${['أحد','إثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'][wd]} من ${['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'][m-1]}`; }
  return fmtDateRaw(oc.rule);
}
function ensureOccasions(){
  if(!Array.isArray(state.occasions)) state.occasions = [];
  if(!state.__occSeeded){
    state.occasions = state.occasions.concat(OCC_DEFAULTS.map(x=>({id:uid(), name:x[0], type:x[1], rule:x[2], suggest:x[3], lead:21})));
    state.__occSeeded = true;
  }
}
function upcomingOccasions(days){
  const from = todayStr(), to = addDaysISO(from, days||120);
  return (state.occasions||[]).flatMap(oc=>occDatesBetween(oc, from, to).map(d=>({oc, date:d,
    left: daysCount(from, d)-1,
    planned: state.orders.filter(o=>isLiveOrder(o) && o.date && dateRangesOverlap(addDaysISO(d,-7), addDaysISO(d,2), o.date, orderEnd(o))).length })))
    .sort((a,b)=>a.date.localeCompare(b.date));
}
function occasionsOnDays(from, to){
  const m = {}; (state.occasions||[]).forEach(oc=>occDatesBetween(oc, from, to).forEach(d=>{ (m[d]=m[d]||[]).push(oc.name); })); return m;
}
function newOrderForOccasion(date, title){
  newOrderOnDate(date);
  setTimeout(()=>{ const t=document.getElementById('f_title'); if(t && title){ t.value = title; t.dispatchEvent(new Event('input')); } }, 80);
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
function appendHomeOccasions(c){
  ensureOccasions();
  const list = upcomingOccasions(60).filter(x=>x.left <= (x.oc.lead||21));
  if(!list.length) return;
  const card = document.createElement('div'); card.className='card home-occ';
  card.innerHTML = `<h2>${icon('calendar',15)} مناسبات قادمة <button class="btn btn-outline btn-sm" onclick="currentPage='settings';settingsTab='occasions';render();">التقويم الكامل</button></h2>
    <div class="occ-list">${list.map(x=>`<div class="occ-item${x.planned?'':' warn'}">
      <div class="occ-d"><b>${x.left===0?'اليوم':x.left}</b><i>${x.left===0?'':'يوم'}</i></div>
      <div style="flex:1;min-width:0;"><b>${escapeHtml(x.oc.name)}</b>
        <div class="helper">${dayNameOf(x.date)} ${fmtDateRaw(x.date)} · ${escapeHtml(hijriLabel(x.date))}${x.oc.suggest?` · مقترح: ${escapeHtml(x.oc.suggest)}`:''}</div></div>
      ${x.planned?`<span class="st st-done">${x.planned} مخطط لها</span>`:`<span class="st st-late">لا فعاليات بعد</span>`}
      <button class="icon-btn" title="طلب فعالية" aria-label="طلب فعالية" onclick="newOrderForOccasion('${x.date}', ${JSON.stringify(x.oc.name).replace(/"/g,'&quot;')})">${icon('filePlus',14)}</button>
    </div>`).join('')}</div>`;
  const anchor = c.querySelector('.home-targets');
  if(anchor) c.insertBefore(card, anchor); else c.appendChild(card);
}

/* ══════════════════════════════════════════════════════════════════
   تنبيه الطلب المكرر
   ══════════════════════════════════════════════════════════════════ */
function similarTitles(a, b){
  const na = _pnz(a), nb = _pnz(b); if(!na || !nb) return false;
  if(na===nb || na.includes(nb) || nb.includes(na)) return true;
  const A = new Set(_ptoks(a)), B = new Set(_ptoks(b)); if(!A.size || !B.size) return false;
  const inter = [...A].filter(x=>B.has(x)).length;
  return inter / Math.min(A.size, B.size) >= 0.6;
}
function findSimilarOrders(title, schoolId, venue, date, excludeId){
  if(!title || !date || (!schoolId && !venue)) return [];
  const from = addDaysISO(date,-30), to = addDaysISO(date,30);
  return state.orders.filter(o=>o.id!==excludeId && isLiveOrder(o) && o.date && o.date>=from && o.date<=to
    && ((schoolId && o.schoolId===schoolId) || (venue && o.venue===venue)) && similarTitles(title, o.title));
}

/* ══════════════════════════════════════════════════════════════════
   العمل عند انقطاع الإنترنت
   التعديلات تُحفظ على هذا الجهاز وتُرفع تلقائيًا (مع الدمج) عند عودة الاتصال
   ══════════════════════════════════════════════════════════════════ */
let __offline = false;
function __lsSet(k, v){
  try{ localStorage.setItem(k, v); return true; }
  catch(e){ try{ localStorage.removeItem('backup_prev'); localStorage.setItem(k, v); return true; }catch(e2){ return false; } }
}
function queueOfflineSave(){
  const ok = __lsSet('offline_state', JSON.stringify(state));
  __lsSet('offline_base_at', String(__baseUpdatedAt==null?'':__baseUpdatedAt));
  const n = (Number(localStorage.getItem('offline_n'))||0) + 1; __lsSet('offline_n', String(n));
  const first = !__offline;
  __offline = true; syncState.ok = false; renderOfflineBar(); try{ renderUserBox(); }catch(e){}
  if(first) toast(ok ? 'لا يوجد اتصال — حُفظ التعديل على هذا الجهاز وسيُرفع تلقائيًا' : 'لا يوجد اتصال، وتعذّر الحفظ على الجهاز (المساحة ممتلئة)');
}
function clearOfflineQueue(){
  const had = __offline || localStorage.getItem('offline_state');
  ['offline_state','offline_base_at','offline_n'].forEach(k=>{ try{ localStorage.removeItem(k); }catch(e){} });
  __offline = false; renderOfflineBar();
  if(had) toast('عاد الاتصال — رُفعت تعديلاتك ودُمجت مع الخادم');
}
function renderOfflineBar(){
  let bar = document.getElementById('offlineBar');
  if(!__offline){ if(bar) bar.remove(); return; }
  if(!bar){ bar = document.createElement('div'); bar.id = 'offlineBar'; document.body.appendChild(bar); }
  const n = Number(localStorage.getItem('offline_n'))||0;
  bar.innerHTML = `${icon('alert',15)} <b>غير متصل بالإنترنت</b> — تعديلاتك محفوظة على هذا الجهاز${n?` (${n})`:''} وستُرفع تلقائيًا عند عودة الاتصال.
    <button type="button" onclick="flushSave()">إعادة المحاولة</button>`;
}
/* بدء التشغيل بلا إنترنت: نعمل من آخر نسخة محلية بدل إيقاف النظام */
function tryOfflineBoot(){
  let raw = null, baseAt = null;
  try{ raw = localStorage.getItem('offline_state'); baseAt = localStorage.getItem('offline_base_at'); }catch(e){}
  if(!raw){ try{ raw = localStorage.getItem('backup_last'); baseAt = localStorage.getItem('backup_base_at'); }catch(e){} }
  if(!raw) return false;
  try{ state = JSON.parse(raw); }catch(e){ return false; }
  if(!state || !Array.isArray(state.orders)) return false;
  /* الأساس = النسخة المحلية نفسها؛ وطابع زمني «مجهول» يفرض الدمج عند أول رفع */
  __rememberBase(raw, baseAt ? Number(baseAt) : -1);
  __readFailed = false; __offline = true; syncState.ok = false;
  setTimeout(renderOfflineBar, 50);
  return true;
}
window.addEventListener('online', ()=>{ if(__offline || localStorage.getItem('offline_state')){ setTimeout(()=>flushSave(), 800); } });
window.addEventListener('offline', ()=>{ syncState.ok = false; try{ renderUserBox(); }catch(e){} });

/* ══════════════════════════════════════════════════════════════════
   فرز الفعاليات حسب نوع المدرسة: ثانوية، ابتدائية، إعدادية، مشتركة، نموذجية، أخرى
   (يُستنتج من اسم المدرسة، وعند غيابه من مرحلتها المسجّلة)
   ══════════════════════════════════════════════════════════════════ */
const SCHOOL_TYPES = ['ثانوية','ابتدائية','إعدادية','مشتركة','نموذجية','روضة','أخرى'];
function schoolTypeOf(s){
  if(!s) return 'أخرى';
  if(s.stage && SCHOOL_TYPES.includes(s.stage)) return s.stage;
  return detectSchoolStage(s);
  const n = _pnz(s.name||'');
  if(/نموذج/.test(n)) return 'نموذجية';
  const prim = /ابتدا/.test(n), prep = /اعداد/.test(n), sec = /ثانو/.test(n);
  if(/مشترك|مجمع/.test(n) || (prim+prep+sec) >= 2) return 'مشتركة';
  if(sec) return 'ثانوية';
  if(prep) return 'إعدادية';
  if(prim) return 'ابتدائية';
  const lv = String(s.level||'');
  if(lv==='ثانوي') return 'ثانوية';
  if(lv==='إعدادي') return 'إعدادية';
  if(lv==='ابتدائي') return 'ابتدائية';
  return 'أخرى';
}
function stageGroups(orders){
  const g = {}; SCHOOL_TYPES.forEach(t=>g[t]=[]);
  orders.forEach(o=>{ const s = state.schools.find(x=>x.id===o.schoolId); g[schoolTypeOf(s)].push(o); });
  SCHOOL_TYPES.forEach(t=>g[t].sort((a,b)=>(a.date||'').localeCompare(b.date||'') || (a.timeFrom||'').localeCompare(b.timeFrom||'')));
  return g;
}
function stageSummary(list){
  return { events:list.length,
    schools:new Set(list.map(o=>o.schoolId).filter(Boolean)).size,
    people:list.reduce((s,o)=>s+(Number(o.participantsCount)||0),0),
    hours:Math.round(list.reduce((s,o)=>s+computeHours(o.timeFrom,o.timeTo,o.date,o.dateTo),0)*10)/10,
    trainers:new Set(list.flatMap(o=>o.trainerIds||[])).size };
}
/* واجهة التقرير — تُستخدم في جدول المقدّمين (نافذة) وفي صفحة التقارير */
function bindStageReport(box, getOrders, getRange, opts){
  opts = opts || {};
  let pick = '';
  const COLS = ['#','الفعالية','التاريخ','الوقت','المدرسة','مقدّمو المبادرة','المستهدفون'];
  const rowArr = o => { const s = state.schools.find(x=>x.id===o.schoolId);
    return [o.serial, o.title||'', `${dayNameOf(o.date)} ${fmtDateRaw(o.date)}`, (o.timeFrom||o.timeTo)?`${o.timeFrom||'—'} - ${o.timeTo||'—'}`:'—',
      s?s.name:'—', trainerNames(o)||'—', o.participantsCount||'']; };
  function draw(){
    const orders = getOrders(), [F,T] = getRange();
    const G = stageGroups(orders);
    const types = SCHOOL_TYPES.filter(t=>!pick || t===pick);
    const body = box.querySelector('.stg-body');
    body.innerHTML = `
      <div class="stg-chips">
        <button type="button" data-st="" class="${pick?'':'on'}">الكل <b>${orders.length}</b></button>
        ${SCHOOL_TYPES.map(t=>`<button type="button" data-st="${t}" class="${pick===t?'on':''}" ${G[t].length?'':'disabled'}>${t} <b>${G[t].length}</b></button>`).join('')}
      </div>
      <table class="set-table stg-sum"><thead><tr><th style="text-align:right;">نوع المدرسة</th><th>الفعاليات</th><th>المدارس</th><th>المقدّمون</th><th>المستهدفون</th><th>الساعات</th></tr></thead><tbody>
        ${SCHOOL_TYPES.map(t=>{ const x = stageSummary(G[t]); return `<tr class="${pick&&pick!==t?'dim':''}"><td style="text-align:right;font-weight:700;">${t}</td><td>${x.events}</td><td>${x.schools}</td><td>${x.trainers}</td><td>${x.people}</td><td>${x.hours}</td></tr>`; }).join('')}
        ${(()=>{ const x = stageSummary(orders); return `<tr class="tot"><td style="text-align:right;">الإجمالي</td><td>${x.events}</td><td>${x.schools}</td><td>${x.trainers}</td><td>${x.people}</td><td>${x.hours}</td></tr>`; })()}
      </tbody></table>
      ${types.filter(t=>G[t].length).map(t=>`<div class="stg-sec"><h4>${icon('school',14)} ${t} <span>${G[t].length} ${eventWord(G[t].length)}</span></h4>
        <div class="tbl-scroll"><table class="set-table stg-tbl"><thead><tr>${COLS.map((c,i)=>`<th${[1,4,5].includes(i)?' style="text-align:right;"':''}>${c}</th>`).join('')}</tr></thead><tbody>
        ${G[t].map(o=>{ const r = rowArr(o); return `<tr><td><span class="badge">${r[0]}</span></td>
          <td style="text-align:right;"><a href="#" onclick="${opts.inModal?'closeModal();setTimeout(()=>viewOrderReadOnly(\''+o.id+'\'),60)':'viewOrderReadOnly(\''+o.id+'\')'};return false;">${escapeHtml(r[1])}</a></td>
          <td style="white-space:nowrap;">${escapeHtml(r[2])}</td><td style="white-space:nowrap;">${escapeHtml(r[3])}</td>
          <td style="text-align:right;">${escapeHtml(r[4])}</td><td style="text-align:right;">${escapeHtml(r[5])}</td><td>${escapeHtml(String(r[6]))}</td></tr>`; }).join('')}
        </tbody></table></div></div>`).join('') || `<div class="empty-state">لا توجد فعاليات خلال هذه الفترة</div>`}`;
    body.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{ pick = b.dataset.st; draw(); });
  }
  box.querySelector('.stg-print').onclick = ()=>{
    const orders = getOrders(), [F,T] = getRange();
    if(!orders.length){ toast('لا توجد فعاليات'); return; }
    const G = stageGroups(orders);
    const types = SCHOOL_TYPES.filter(t=>(!pick || t===pick) && G[t].length);
    const sumRows = SCHOOL_TYPES.filter(t=>!pick || t===pick).map(t=>{ const x = stageSummary(G[t]); return [t, x.events, x.schools, x.trainers, x.people, x.hours].map(String); });
    if(!pick){ const x = stageSummary(orders); sumRows.push(['الإجمالي', x.events, x.schools, x.trainers, x.people, x.hours].map(v=>`<b>${v}</b>`)); }
    const W = ['10mm','58mm','34mm','26mm','58mm','auto','20mm'];
    const extra = `<div class="sec-t">الملخّص حسب نوع المدرسة</div>`
      + repTableHtml(['نوع المدرسة','الفعاليات','المدارس','المقدّمون','المستهدفون','الساعات'], sumRows.map(r=>({cells:r, tdAttr:{0:' style="text-align:center;font-weight:700;"'}})), {colWidths:['46mm','40mm','40mm','40mm','40mm','auto']})
      + types.map(t=>`<div class="sec-t">${t} — ${G[t].length} ${eventWord(G[t].length)}</div>`
          + repTableHtml(COLS, G[t].map(o=>rowArr(o).map(v=>escapeHtml(String(v)))), {colWidths:W})).join('');
    doPrintDoc(buildReportDoc({
      titleAr: pick ? `فعاليات المدارس ${pick==='أخرى'?'الأخرى':pick}` : 'الفعاليات حسب نوع المدرسة',
      subtitle: `من ${fmtDateRaw(F)} إلى ${fmtDateRaw(T)}`,
      kpis: SCHOOL_TYPES.map((t,i)=>({v:G[t].length, l:`🏫 ${t}`})),
      extraHtml: extra
    }), true, 'A4');
  };
  box.querySelector('.stg-excel').onclick = ()=>{
    const orders = getOrders(), [F,T] = getRange();
    if(!orders.length){ toast('لا توجد فعاليات'); return; }
    const G = stageGroups(orders);
    const types = SCHOOL_TYPES.filter(t=>(!pick || t===pick) && G[t].length);
    exportToExcel(`الفعاليات_حسب_نوع_المدرسة_${F}_${T}.xlsx`, ['نوع المدرسة'].concat(COLS),
      types.flatMap(t=>G[t].map(o=>[t].concat(rowArr(o)))), `الفعاليات حسب نوع المدرسة — من ${fmtDateRaw(F)} إلى ${fmtDateRaw(T)}`);
  };
  box.__stageDraw = draw;
  draw();
}
function stageReportShell(title, withDates, F, T){
  return `<h2>${icon('school',15)} ${title}
      <span style="display:inline-flex;gap:6px;">
        <button class="icon-btn stg-print" title="طباعة" aria-label="طباعة" style="width:32px;height:32px;padding:0;">${icon('printer',15)}</button>
        <button class="icon-btn stg-excel" title="تنزيل Excel" aria-label="تنزيل Excel" style="width:32px;height:32px;padding:0;">${icon('sheet',15)}</button>
      </span></h2>
    ${withDates ? `<div class="rp-dates" style="margin-bottom:10px;">
        <div class="rp-date"><label>من تاريخ</label><input class="stg-from" type="date" lang="en-GB" value="${F}"></div>
        <div class="rp-date"><label>إلى تاريخ</label><input class="stg-to" type="date" lang="en-GB" value="${T}"></div></div>`
      : `<div class="helper" style="margin-bottom:10px;">الفترة: من ${fmtDateRaw(F)} إلى ${fmtDateRaw(T)} — حسب الفعاليات المعروضة في الصفحة وتصفيتها.</div>`}
    <div class="helper" style="margin-bottom:8px;">نوع المدرسة = المرحلة المسجّلة لها (تُحدَّد تلقائيًا من الاسم ويمكن تعديلها من الإعدادات أو تقرير «تصنيف المدارس حسب المرحلة»).</div>
    <div class="stg-body"></div>`;
}
function openStageModal(orders, F, T){
  showInfoModal('', `<div id="stgBox">${stageReportShell('الفعاليات حسب نوع المدرسة', false, F, T)}</div>`, box=>{
    box.style.maxWidth = '1120px';
    const h = box.querySelector('h3'); if(h) h.remove();
    bindStageReport(box.querySelector('#stgBox'), ()=>orders, ()=>[F,T], {inModal:true});
  });
}

/* ══════════════════════════════════════════════════════════════════
   مرحلة الجهة — تُسجَّل تلقائيًا من الاسم، ويمكن تعديلها يدويًا
   ══════════════════════════════════════════════════════════════════ */
/* مدارس صنّفها المستخدم بنفسه — تُطبَّق مرة واحدة وتُحفظ كاختيار يدوي */
const STAGE_OVERRIDES = [
  ['عثمان بن عفان','ابتدائية'], ['جابر بن حيان','ابتدائية'], ['سعد بن ابي وقاص','ابتدائية'], ['روضه النور','روضة'],
];
function detectSchoolStage(s){
  const n = _pnz((s && s.name)||'');
  if(/روضه|رياض الاطفال|رياض اطفال/.test(n)) return 'روضة';
  if(/نموذج/.test(n)) return 'نموذجية';
  const prim = /ابتدا/.test(n), prep = /اعداد/.test(n), sec = /ثانو/.test(n);
  if(/مشترك|مجمع/.test(n) || (prim+prep+sec) >= 2) return 'مشتركة';
  if(sec) return 'ثانوية';
  if(prep) return 'إعدادية';
  if(prim) return 'ابتدائية';
  const lv = String((s && s.level)||'');
  if(lv==='ثانوي') return 'ثانوية';
  if(lv==='إعدادي') return 'إعدادية';
  if(lv==='ابتدائي') return 'ابتدائية';
  return 'أخرى';
}
function ensureSchoolStages(){
  let changed = 0;
  (state.schools||[]).forEach(s=>{
    if(!s.stageManual){
      const n = _pnz(s.name||'');
      const ov = STAGE_OVERRIDES.find(([k])=>n.includes(_pnz(k)));
      if(ov){ s.stage = ov[1]; s.stageManual = true; changed++; return; }
      const st = detectSchoolStage(s);
      if(s.stage !== st){ s.stage = st; changed++; }
    }
  });
  return changed;
}
/* تجميع المرحلة لفلتر صفحة المدارس: ابتدائي / إعدادي / ثانوي / أخرى */
function schStageGroup(s){
  const v = (s && (s.stage || detectSchoolStage(s))) || 'أخرى';
  return v==='ابتدائية' ? 'ابتدائي' : v==='إعدادية' ? 'إعدادي' : v==='ثانوية' ? 'ثانوي' : 'أخرى';
}
function stageSelectHtml(s){
  const cur = s.stage || detectSchoolStage(s);
  return `<select class="stg-sel${cur==='أخرى'?' other':''}" onchange="setSchoolStage('${s.id}', this.value)" title="${s.stageManual?'محدّدة يدويًا':'محدّدة تلقائيًا من الاسم'}">
    ${SCHOOL_TYPES.map(t=>`<option value="${t}" ${cur===t?'selected':''}>${t}</option>`).join('')}
    <option value="__auto">↺ تلقائي من الاسم</option></select>`;
}
async function setSchoolStage(id, v){
  const s = state.schools.find(x=>x.id===id); if(!s) return;
  if(v==='__auto'){ s.stageManual = false; s.stage = detectSchoolStage(s); }
  else { s.stage = v; s.stageManual = true; }
  await saveState(); toast(`المرحلة: ${s.stage}`);
  const d = document.getElementById('stgSchoolsBox'); if(d && d.__redraw) d.__redraw();
}
/* تقرير: المدارس حسب المرحلة — افتراضيًا «أخرى» للمراجعة */
function drawSchoolStagesReport(box, back){
  ensureSchoolStages();
  let pick = 'أخرى', q = '';
  box.innerHTML = `<div class="card" id="stgSchoolsBox"><h2>${icon('school',15)} تصنيف المدارس حسب المرحلة
      <span style="display:inline-flex;gap:6px;align-items:center;">
        <button class="icon-btn" id="ss_print" title="طباعة" aria-label="طباعة" style="width:32px;height:32px;padding:0;">${icon('printer',15)}</button>
        <button class="icon-btn" id="ss_excel" title="تنزيل Excel" aria-label="تنزيل Excel" style="width:32px;height:32px;padding:0;">${icon('sheet',15)}</button>
        ${back?`<button class="btn btn-outline btn-sm" type="button" id="ss_back">${icon('chevronRight',14)} كل التقارير</button>`:''}
      </span></h2>
    <div class="helper" style="margin-bottom:10px;">يُسجِّل النظام مرحلة كل جهة تلقائيًا من اسمها. المصنّفة «أخرى» لم يُعرف نوعها من الاسم — اختر مرحلتها من القائمة بجانبها فتُحفظ فورًا وتُعتمد في كل التقارير.</div>
    <div class="ss-body"></div></div>`;
  const card = box.querySelector('#stgSchoolsBox');
  const rows = ()=>state.schools.filter(s=>(!pick || (s.stage||detectSchoolStage(s))===pick) && (!q || _pnz(s.name).includes(_pnz(q))))
    .sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  const evCount = id => state.orders.filter(o=>o.schoolId===id && isLiveOrder(o)).length;
  function draw(){
    const cnt = {}; SCHOOL_TYPES.forEach(t=>cnt[t]=0); state.schools.forEach(s=>cnt[s.stage||detectSchoolStage(s)]++);
    const list = rows();
    card.querySelector('.ss-body').innerHTML = `
      <div class="stg-chips">
        <button type="button" data-ss="" class="${pick?'':'on'}">الكل <b>${state.schools.length}</b></button>
        ${SCHOOL_TYPES.map(t=>`<button type="button" data-ss="${t}" class="${pick===t?'on':''}${t==='أخرى'&&cnt[t]?' warn':''}">${t} <b>${cnt[t]}</b></button>`).join('')}
      </div>
      <input class="ss-q" placeholder="بحث باسم المدرسة..." value="${escapeHtml(q)}" style="width:100%;margin-bottom:10px;">
      ${list.length ? `<div class="tbl-scroll"><table class="set-table" style="width:100%;"><thead><tr><th>#</th><th style="text-align:right;">اسم الجهة</th><th style="width:170px;">المرحلة</th><th>الطريقة</th><th style="text-align:right;">المشرفون</th><th>الفعاليات</th><th></th></tr></thead><tbody>
        ${list.map((s,i)=>`<tr><td>${i+1}</td><td style="text-align:right;font-weight:700;">${escapeHtml(s.name)}</td>
          <td>${stageSelectHtml(s)}</td><td class="helper">${s.stageManual?'يدوي':'من الاسم'}</td>
          <td style="text-align:right;" class="helper">${(s.supervisors||[]).map(v=>escapeHtml(v.name)+(v.phone?` (${escapeHtml(v.phone)})`:'')).join('، ')||'—'}</td>
          <td>${evCount(s.id)}</td>
          <td><button class="icon-btn" title="ملف الجهة" aria-label="ملف الجهة" onclick="openSchoolProfile('${s.id}')" style="width:28px;height:28px;padding:0;">${icon('school',13)}</button></td></tr>`).join('')}
      </tbody></table></div>` : `<div class="empty-state">${pick==='أخرى'?'لا توجد مدارس مصنّفة «أخرى» — كل المدارس معروفة المرحلة':'لا توجد مدارس'}</div>`}`;
    card.querySelectorAll('[data-ss]').forEach(b=>b.onclick=()=>{ pick=b.dataset.ss; draw(); });
    const qi = card.querySelector('.ss-q'); qi.oninput = ()=>{ q = qi.value; clearTimeout(qi.__t); qi.__t = setTimeout(()=>{ draw(); const n=card.querySelector('.ss-q'); n.focus(); n.setSelectionRange(n.value.length,n.value.length); }, 250); };
  }
  card.__redraw = draw;
  const COLS = ['#','اسم الجهة','المرحلة','الطريقة','المشرفون','الفعاليات'];
  const arr = list => list.map((s,i)=>[i+1, s.name, s.stage||detectSchoolStage(s), s.stageManual?'يدوي':'من الاسم',
    (s.supervisors||[]).map(v=>v.name+(v.phone?` (${v.phone})`:'')).join('، ')||'—', evCount(s.id)]);
  card.querySelector('#ss_print').onclick = ()=>{
    const list = rows(); if(!list.length){ toast('لا توجد بيانات'); return; }
    const cnt = {}; SCHOOL_TYPES.forEach(t=>cnt[t]=0); state.schools.forEach(s=>cnt[s.stage||detectSchoolStage(s)]++);
    doPrintDoc(buildReportDoc({ titleAr: pick ? `المدارس المصنّفة: ${pick}` : 'تصنيف المدارس حسب المرحلة',
      subtitle: `${list.length} جهة — ${fmtDateRaw(todayStr())}`,
      kpis: SCHOOL_TYPES.map(t=>({v:cnt[t], l:`🏫 ${t}`})),
      headers: COLS, colWidths:['10mm','80mm','28mm','22mm','auto','20mm'],
      rows: arr(list).map(r=>r.map(v=>escapeHtml(String(v)))) }), true, 'A4');
  };
  card.querySelector('#ss_excel').onclick = ()=>{
    const list = rows(); if(!list.length){ toast('لا توجد بيانات'); return; }
    exportToExcel(`تصنيف_المدارس${pick?'_'+pick:''}.xlsx`, COLS, arr(list), pick?`المدارس المصنّفة: ${pick}`:'تصنيف المدارس حسب المرحلة');
  };
  const bk = card.querySelector('#ss_back'); if(bk) bk.onclick = back;
  draw();
}
function openSchoolStagesModal(){
  showInfoModal('', '<div id="ssHost"></div>', box=>{ box.style.maxWidth='1000px'; const h=box.querySelector('h3'); if(h) h.remove();
    drawSchoolStagesReport(box.querySelector('#ssHost')); });
}

/* ══════════════════════════════════════════════════════════════════
   نماذج الطلبات الإدارية (Excel) — بنفس جداول ملف «النماذج» المعتمد:
   تغطية إعلامية · سيارة المركز · طلب مندوب · مرافق
   كل ورقة تُملأ تلقائيًا من الطلبات الإدارية المختارة في كل فعالية
   ══════════════════════════════════════════════════════════════════ */
const REQ_FORM_RULES = {
  media:  /تصوير|توثيق|مونتاج|تغطيه|اعلام/,
  car:    /سياره/,
  rep:    /مندوب/,
  venue:  /مخيم|استراحه|مقر المركز|مرافق|قاعه/,
};
function orderReqNames(o){
  return (o.adminRequests||[]).map(id=>{ const r=state.adminRequestsList.find(x=>x.id===id); return r?r.name:''; }).filter(Boolean);
}
function reqsMatching(o, key){ return orderReqNames(o).filter(n=>REQ_FORM_RULES[key].test(_pnz(n).replace(/\s+/g,' '))); }
let __xlsxStyleLoading = null;
function loadXlsxStyle(){
  if(window.__XLSXS) return Promise.resolve(window.__XLSXS);
  if(__xlsxStyleLoading) return __xlsxStyleLoading;
  __xlsxStyleLoading = new Promise(res=>{
    const prev = window.XLSX;
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js';
    sc.onload = ()=>{ window.__XLSXS = window.XLSX; if(prev) window.XLSX = prev; res(window.__XLSXS); };
    sc.onerror = ()=>{ if(prev) window.XLSX = prev; res(null); };
    document.head.appendChild(sc);
  });
  return __xlsxStyleLoading;
}
async function exportRequestFormsBasic(list, from, to){
  const live = list.filter(o=>o.status!=='cancelled' && o.completionStatus!=='الغيت')
    .sort((a,b)=>(a.date||'').localeCompare(b.date||'') || (a.timeFrom||'').localeCompare(b.timeFrom||''));
  const X = await loadXlsxStyle() || (await loadXlsx() && xlsxReady() ? window.XLSX : null);
  if(!X){ toast('تعذّر تحميل مكتبة Excel — تحقق من الاتصال'); return; }
  const styled = !!window.__XLSXS && X===window.__XLSXS;
  const time = o => (o.timeFrom||o.timeTo) ? `من الساعة ${o.timeFrom||'—'} إلى الساعة ${o.timeTo||'—'}` : '';
  const date = o => o.dateTo && o.dateTo!==o.date ? `${fmtDateRaw(o.date)} - ${fmtDateRaw(o.dateTo)}` : fmtDateRaw(o.date);
  const place = o => { const s = state.schools.find(x=>x.id===o.schoolId); return (s?s.name:'') + (o.venue ? ` — مكان التنفيذ: ${o.venue}` : ''); };
  const trs = o => (o.trainerIds||[]).map(id=>state.trainers.find(t=>t.id===id)).filter(Boolean);
  const contact = o => { const t = trs(o); const ph = t.map(x=>x.phone).filter(Boolean);
    return t.map(x=>x.name).join('، ') + (ph.length ? ' — ' + ph.join('، ') : ''); };
  const dept = (state.printHeader && state.printHeader.line3) || '';
  const S = {
    title: { font:{name:'Arial', sz:18, bold:true, color:{rgb:'5A142F'}}, alignment:{horizontal:'center', vertical:'center'} },
    head:  { font:{name:'Arial', sz:14, bold:true, color:{rgb:'FFFFFF'}}, fill:{fgColor:{rgb:'7A1E3E'}},
             alignment:{horizontal:'center', vertical:'center', wrapText:true},
             border:{top:{style:'thin',color:{rgb:'5A142F'}},bottom:{style:'thin',color:{rgb:'5A142F'}},left:{style:'thin',color:{rgb:'5A142F'}},right:{style:'thin',color:{rgb:'5A142F'}}} },
    cell:  { font:{name:'Arial', sz:13, bold:true}, alignment:{horizontal:'center', vertical:'center', wrapText:true},
             border:{top:{style:'thin',color:{rgb:'999999'}},bottom:{style:'thin',color:{rgb:'999999'}},left:{style:'thin',color:{rgb:'999999'}},right:{style:'thin',color:{rgb:'999999'}}} },
    group: { font:{name:'Arial', sz:13, bold:true}, fill:{fgColor:{rgb:'FCE4D6'}}, alignment:{horizontal:'center', vertical:'center'},
             border:{top:{style:'thin'},bottom:{style:'thin'},left:{style:'thin'},right:{style:'thin'}} },
  };
  /* يبني ورقة: عنوان مدمج + رأس (صف أو صفان) + بيانات، مع إزاحة أعمدة اختيارية */
  function sheet({title, headers, sub, rows, widths, col0=0, minRows=5}){
    const c0 = col0, nC = headers.length, aoa = [];
    const pad = arr => Array(c0).fill('').concat(arr);
    aoa.push(pad([title].concat(Array(nC-1).fill(''))));
    aoa.push(pad(headers));
    if(sub) aoa.push(pad(sub));
    const body = rows.length ? rows : [];
    body.forEach((r,i)=>aoa.push(pad([i+1].concat(r))));
    for(let i=body.length; i<minRows; i++) aoa.push(pad([i+1].concat(Array(nC-1).fill(''))));
    const ws = X.utils.aoa_to_sheet(aoa);
    const merges = [{s:{r:0,c:c0}, e:{r:0,c:c0+nC-1}}];
    const hRows = sub ? 2 : 1;
    if(sub) headers.forEach((h,i)=>{ if(!sub[i]) merges.push({s:{r:1,c:c0+i}, e:{r:2,c:c0+i}}); });
    ws['!merges'] = merges;
    ws['!cols'] = Array(c0).fill({wch:3}).concat(widths.map(w=>({wch:w})));
    ws['!rows'] = [{hpt:46}].concat(Array(hRows).fill({hpt:28}));
    if(styled){
      const st = (r,c,s)=>{ const a = X.utils.encode_cell({r,c}); if(!ws[a]) ws[a] = {t:'s', v:''}; ws[a].s = s; };
      st(0, c0, S.title);
      for(let r=1; r<=hRows; r++) for(let c=0;c<nC;c++) st(r, c0+c, S.head);
      for(let r=1+hRows; r<aoa.length; r++) for(let c=0;c<nC;c++) st(r, c0+c, S.cell);
    }
    return ws;
  }
  const wb = X.utils.book_new();
  wb.Workbook = { Views:[{RTL:true}] };
  const pick = key => live.filter(o=>reqsMatching(o,key).length);

  /* 1) تغطية إعلامية — تصوير وتوثيق، مونتاج */
  const media = pick('media');
  X.utils.book_append_sheet(wb, sheet({ title:'طلب تغطية إعلامية',
    headers:['م','التكليف','الفعالية','التاريخ','الوقت','المكان','للتواصل','ملاحظات'],
    widths:[5,12,44,16,38,44,44,26],
    rows: media.map(o=>[String(o.serial), o.title||'', date(o), time(o), place(o), contact(o), reqsMatching(o,'media').join('، ')]) }), 'تغطية اعلامية');

  /* 2) سيارة المركز — توفير سيارة */
  const car = pick('car');
  X.utils.book_append_sheet(wb, sheet({ title:'نموذج طلب السيارة المركز', col0:1,
    headers:['م','تكليف','الغرض /المبادرة','تاريخ التسليم','الوقت','المكان','المسؤول','الطلب الإداري','تلفيات /مخالفات','الإجراء'],
    widths:[5,10,40,16,36,44,40,24,16,20],
    rows: car.map(o=>[String(o.serial), o.title||'', date(o), time(o), place(o), contact(o), reqsMatching(o,'car').join('، '), '', '']) }), 'سيارة المركز');

  /* 3) طلب مندوب — توفير مندوب لإيصال المدرب */
  const rep = pick('rep');
  X.utils.book_append_sheet(wb, sheet({ title:'نموذج طلب مندوب',
    headers:['م','تكليف','عنوان الفعالية','التاريخ','الوقت','المكان','للتواصل'],
    sub:    ['','','','','من - إلى','',''],
    widths:[5,10,36,16,40,44,44],
    rows: rep.map(o=>[String(o.serial), o.title||'', date(o), time(o), place(o), contact(o)]) }), 'طلب مندوب');

  /* 4) مرافق — حجز مخيم، حجز استراحة المؤسسة، توفير مقر المركز */
  const ven = pick('venue');
  X.utils.book_append_sheet(wb, sheet({ title:'نموذج حجز مرافق',
    headers:['م','التكليف','القسم','اسم النشاط','المستفيد','المرافق المطلوبة','تاريخ الدخول','وقت الدخول','تاريخ الخروج','وقت الخروج','المسؤول','رقم الجوال','الجهة'],
    widths:[5,10,20,34,10,30,14,14,14,14,34,22,40],
    rows: ven.map(o=>{ const t = trs(o); const s = state.schools.find(x=>x.id===o.schoolId);
      const need = reqsMatching(o,'venue').join('، ');
      return [String(o.serial), dept, o.title||'', String(o.participantsCount||''), o.venue ? `${o.venue} (${need})` : need,
        fmtDateRaw(o.date), o.timeFrom||'', fmtDateRaw(o.dateTo||o.date), o.timeTo||'',
        t.map(x=>x.name).join('، '), t.map(x=>x.phone).filter(Boolean).join('، '), s?s.name:'']; }) }), 'مرافق');

  const tag = from||to ? `_${from||''}_${to||''}` : '';
  X.writeFile(wb, `نماذج_الطلبات_الإدارية${tag}.xlsx`);
  toast(`نماذج الطلبات: تغطية ${media.length} · سيارة ${car.length} · مندوب ${rep.length} · مرافق ${ven.length}`);
}

/* ══════════════════════════════════════════════════════════════════
   نماذج الطلبات الإدارية المعتمدة — يُملأ ملف النماذج الأصلي نفسه
   (كل الأوراق موجودة بتصميمها كما هي، وتُملأ أربع منها من النظام)
   ══════════════════════════════════════════════════════════════════ */
let __jszipLoading = null;
function loadJSZip(){
  if(window.JSZip) return Promise.resolve(window.JSZip);
  if(__jszipLoading) return __jszipLoading;
  __jszipLoading = new Promise(res=>{
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
    sc.onload = ()=>res(window.JSZip || null); sc.onerror = ()=>res(null);
    document.head.appendChild(sc);
  });
  return __jszipLoading;
}
function _colIdx(L){ let n=0; for(const ch of L) n = n*26 + (ch.charCodeAt(0)-64); return n; }
function _colOf(ref){ return ref.replace(/\d+/g,''); }
async function exportRequestForms(list, from, to){
  const live = list.filter(o=>o.status!=='cancelled' && o.completionStatus!=='الغيت')
    .sort((a,b)=>(a.date||'').localeCompare(b.date||'') || (a.timeFrom||'').localeCompare(b.timeFrom||''));
  const JSZip = await loadJSZip();
  if(!JSZip){ toast('تعذّر تحميل أداة الملفات — يُنزَّل نموذج مبسّط بدلًا منه'); return exportRequestFormsBasic(list, from, to); }
  /* قالب «نماذج الطلبات الإدارية المعتمدة» يُحمَّل عند الطلب فقط (كان مدمجًا ~88KB) */
  let bin;
  try{ const r = await fetch('templates/request-forms.xlsx', {cache:'force-cache'}); if(!r.ok) throw 0; bin = new Uint8Array(await r.arrayBuffer()); }
  catch(e){ toast('تعذّر تحميل القالب — يُنزَّل نموذج مبسّط بدلًا منه'); return exportRequestFormsBasic(list, from, to); }
  const zip = await JSZip.loadAsync(bin);
  const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const XMLNS = 'http://www.w3.org/XML/1998/namespace';
  const parse = s => new DOMParser().parseFromString(s, 'application/xml');
  const ser = d => new XMLSerializer().serializeToString(d);

  /* ── الأنماط: نسخة صفراء من كل نمط خلية نحتاجه ── */
  const stDoc = parse(await zip.file('xl/styles.xml').async('string'));
  const fills = stDoc.getElementsByTagName('fills')[0], xfs = stDoc.getElementsByTagName('cellXfs')[0];
  const yFill = stDoc.createElementNS(NS,'fill'), pf = stDoc.createElementNS(NS,'patternFill');
  pf.setAttribute('patternType','solid');
  const fg = stDoc.createElementNS(NS,'fgColor'); fg.setAttribute('rgb','FFFFFF99'); pf.appendChild(fg);
  const bg = stDoc.createElementNS(NS,'bgColor'); bg.setAttribute('indexed','64'); pf.appendChild(bg);
  yFill.appendChild(pf); fills.appendChild(yFill);
  const yellowFillId = fills.getElementsByTagName('fill').length - 1;
  fills.setAttribute('count', String(yellowFillId+1));
  const yMap = {};
  const yellowOf = s => {
    s = String(s||0); if(yMap[s]!==undefined) return yMap[s];
    const src = xfs.getElementsByTagName('xf')[Number(s)];
    const xf = src ? src.cloneNode(true) : stDoc.createElementNS(NS,'xf');
    xf.setAttribute('fillId', String(yellowFillId)); xf.setAttribute('applyFill','1');
    xfs.appendChild(xf);
    const idx = xfs.getElementsByTagName('xf').length - 1; xfs.setAttribute('count', String(idx+1));
    return (yMap[s] = String(idx));
  };

  /* ── تعبئة ورقة: start = أول صف بيانات، cols = {حرف العمود: دالة القيمة} ── */
  const printAreas = {};
  async function fillSheet(file, start, numCol, cols, items, highlight, pa){
    const doc = parse(await zip.file(file).async('string'));
    const sd = doc.getElementsByTagName('sheetData')[0];
    const rowsBy = {}; Array.from(sd.getElementsByTagName('row')).forEach(r=>rowsBy[Number(r.getAttribute('r'))] = r);
    const tplRow = rowsBy[start];
    const tplStyle = {};
    if(tplRow) Array.from(tplRow.getElementsByTagName('c')).forEach(c=>tplStyle[_colOf(c.getAttribute('r'))] = c.getAttribute('s'));
    const nearestStyle = col => { if(tplStyle[col]) return tplStyle[col];
      const ks = Object.keys(tplStyle).sort((a,b)=>Math.abs(_colIdx(a)-_colIdx(col))-Math.abs(_colIdx(b)-_colIdx(col))); return ks.length ? tplStyle[ks[0]] : null; };
    function getRow(n){
      if(rowsBy[n]) return rowsBy[n];
      const r = doc.createElementNS(NS,'row'); r.setAttribute('r', String(n));
      if(tplRow){ ['spans','ht','customHeight'].forEach(a=>{ if(tplRow.hasAttribute(a)) r.setAttribute(a, tplRow.getAttribute(a)); }); }
      const after = Object.keys(rowsBy).map(Number).filter(k=>k>n).sort((a,b)=>a-b)[0];
      if(after) sd.insertBefore(r, rowsBy[after]); else sd.appendChild(r);
      return (rowsBy[n] = r);
    }
    function getCell(row, col, n){
      const ref = col + n;
      const cs = Array.from(row.getElementsByTagName('c'));
      let c = cs.find(x=>x.getAttribute('r')===ref);
      if(c) return c;
      c = doc.createElementNS(NS,'c'); c.setAttribute('r', ref);
      const st = nearestStyle(col); if(st) c.setAttribute('s', st);
      const nxt = cs.find(x=>_colIdx(_colOf(x.getAttribute('r'))) > _colIdx(col));
      if(nxt) row.insertBefore(c, nxt); else row.appendChild(c);
      return c;
    }
    function setVal(c, v){
      while(c.firstChild) c.removeChild(c.firstChild);
      c.removeAttribute('t');
      if(v===null || v===undefined || v==='') return;
      if(typeof v==='number'){ const e = doc.createElementNS(NS,'v'); e.textContent = String(v); c.appendChild(e); return; }
      c.setAttribute('t','inlineStr');
      const is = doc.createElementNS(NS,'is'), t = doc.createElementNS(NS,'t');
      t.setAttributeNS(XMLNS,'xml:space','preserve'); t.textContent = String(v); is.appendChild(t); c.appendChild(is);
    }
    let maxRow = start;
    items.forEach((o,i)=>{
      const n = start + i; maxRow = n;
      const row = getRow(n);
      const all = Object.assign({[numCol]: ()=>i+1}, cols);
      Object.entries(all).forEach(([col, fn])=>{ setVal(getCell(row, col, n), fn(o)); });
      if(highlight(o)){
        /* تظليل السطر كله (كل خلايا الجدول في هذا الصف) */
        Object.keys(tplStyle).concat(Object.keys(all)).forEach(col=>{ const c = getCell(row, col, n); c.setAttribute('s', yellowOf(c.getAttribute('s'))); });
      }
    });
    /* منطقة الطباعة تشمل كل البيانات + طباعة أفقية بعرض صفحة واحدة */
    if(pa){
      const last = Math.max(maxRow, start + 4);
      printAreas[pa.sheetIdx] = `'${pa.name}'!$${pa.c1}$${pa.r1}:$${pa.c2}$${last}`;
      const root = doc.documentElement;
      let sp = doc.getElementsByTagName('sheetPr')[0];
      if(!sp){ sp = doc.createElementNS(NS,'sheetPr'); root.insertBefore(sp, root.firstChild); }
      let psp = sp.getElementsByTagName('pageSetUpPr')[0];
      if(!psp){ psp = doc.createElementNS(NS,'pageSetUpPr'); sp.appendChild(psp); }
      psp.setAttribute('fitToPage','1');
      const ps = doc.getElementsByTagName('pageSetup')[0];
      if(ps){ ps.setAttribute('orientation','landscape'); ps.removeAttribute('scale'); ps.setAttribute('fitToWidth','1'); ps.setAttribute('fitToHeight','0'); }
    }
    const dim = doc.getElementsByTagName('dimension')[0];
    if(dim){ const m = (dim.getAttribute('ref')||'').match(/^([A-Z]+\d+):([A-Z]+)(\d+)$/); if(m && maxRow > Number(m[3])) dim.setAttribute('ref', `${m[1]}:${m[2]}${maxRow}`); }
    zip.file(file, ser(doc));
  }

  /* ── المدخلات بنفس صيغة النظام ── */
  const time = o => (o.timeFrom||o.timeTo) ? `من الساعة ${o.timeFrom||'—'} إلى الساعة ${o.timeTo||'—'}` : '';
  const date = o => o.dateTo && o.dateTo!==o.date ? `${fmtDateRaw(o.date)} - ${fmtDateRaw(o.dateTo)}` : fmtDateRaw(o.date);
  const sch = o => state.schools.find(x=>x.id===o.schoolId);
  const place = o => { const s = sch(o); return (s?s.name:'') + (o.venue ? ` — مكان التنفيذ: ${o.venue}` : ''); };
  const trs = o => (o.trainerIds||[]).map(id=>state.trainers.find(t=>t.id===id)).filter(Boolean);
  const contact = o => { const t = trs(o); const ph = t.map(x=>x.phone).filter(Boolean); return t.map(x=>x.name).join('، ') + (ph.length ? ' — ' + ph.join('، ') : ''); };
  const dept = (state.printHeader && state.printHeader.line3) || '';
  const hasVenue = o => !!(o.venue && String(o.venue).trim());
  const pick = key => live.filter(o=>reqsMatching(o,key).length);
  const media = pick('media'), car = pick('car'), rep = pick('rep'), ven = pick('venue');

  /* تغطية اعلامية — sheet12: م، التكليف، الفعالية، التاريخ، الوقت، المكان، للتواصل، ملاحظات */
  await fillSheet('xl/worksheets/sheet12.xml', 4, 'A', {
    B:o=>String(o.serial), C:o=>o.title||'', D:date, E:time, F:place, G:contact, H:o=>reqsMatching(o,'media').join('، ')
  }, media, hasVenue, {sheetIdx:11, name:'تغطية اعلامية', c1:'A', r1:1, c2:'H'});
  /* سيارة المركز — sheet9: م، تكليف، الغرض/المبادرة، تاريخ التسليم، الوقت، المكان، المسؤول، الطلب الإداري، تلفيات، الإجراء */
  await fillSheet('xl/worksheets/sheet9.xml', 3, 'B', {
    C:o=>String(o.serial), D:o=>o.title||'', E:date, F:time, G:place, H:contact, I:o=>reqsMatching(o,'car').join('، ')
  }, car, hasVenue, {sheetIdx:8, name:'سيارة المركز', c1:'B', r1:1, c2:'K'});
  /* طلب مندوب — sheet8: م، تكليف، عنوان الفعالية، التاريخ، الوقت، المكان، للتواصل */
  await fillSheet('xl/worksheets/sheet8.xml', 5, 'A', {
    B:o=>String(o.serial), C:o=>o.title||'', D:date, E:time, F:place, G:contact
  }, rep, hasVenue, {sheetIdx:7, name:'طلب مندوب', c1:'A', r1:1, c2:'G'});
  /* مرافق — sheet5: م، القسم، اسم النشاط، المستفيد، المرافق المطلوبة، دخول/خروج، المسؤول، الجهة */
  await fillSheet('xl/worksheets/sheet5.xml', 9, 'A', {
    B:()=>dept, C:o=>o.title||'', D:o=>Number(o.participantsCount)||'',
    F:o=>{ const need = reqsMatching(o,'venue').join('، '); return o.venue ? `${o.venue} (${need})` : need; },
    H:o=>fmtDateRaw(o.date), I:time, J:o=>fmtDateRaw(o.dateTo||o.date), M:contact, O:o=>{ const s = sch(o); return s?s.name:''; }
  }, ven, hasVenue, {sheetIdx:4, name:'مرافق', c1:'A', r1:4, c2:'O'});

  zip.file('xl/styles.xml', ser(stDoc));
  { const wbDoc = parse(await zip.file('xl/workbook.xml').async('string'));
    Array.from(wbDoc.getElementsByTagName('definedName')).forEach(dn=>{
      const id = dn.getAttribute('localSheetId');
      if(dn.getAttribute('name')==='_xlnm.Print_Area' && printAreas[id]) dn.textContent = printAreas[id];
    });
    zip.file('xl/workbook.xml', ser(wbDoc)); }
  /* يُجبر Excel على إعادة الحساب عند الفتح */
  const blob = await zip.generateAsync({type:'blob', mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression:'DEFLATE'});
  const d = new Date(); const ds = `${String(d.getDate()).padStart(2,'0')}-${String(d.getMonth()+1).padStart(2,'0')}-${d.getFullYear()}`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `نماذج الطلبات الإدارية المعتمدة - ${ds}.xlsx`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 3000);
  toast(`نماذج الطلبات: تغطية ${media.length} · سيارة ${car.length} · مندوب ${rep.length} · مرافق ${ven.length}`);
}

/* ══════════════════════════════════════════════════════════════════
   الطلبات الإدارية المكررة بالاسم (مثل «توفير مقر المركز» مرتين):
   يُبقى واحد، وتُنقل إليه كل الفعاليات التي اختارت المكرر
   ══════════════════════════════════════════════════════════════════ */
function dedupeAdminRequests(){
  const L = state.adminRequestsList || []; const keep = {}; const remap = {}; let removed = 0;
  const out = [];
  L.forEach(r=>{ const k = _pnz(r.name||'').replace(/\s+/g,' '); if(!k){ out.push(r); return; }
    if(keep[k]){ remap[r.id] = keep[k].id; removed++; } else { keep[k] = r; out.push(r); } });
  if(!removed) return 0;
  state.adminRequestsList = out;
  (state.orders||[]).forEach(o=>{ if(!o.adminRequests) return;
    o.adminRequests = Array.from(new Set(o.adminRequests.map(id=>remap[id]||id))); });
  return removed;
}


/* ============ Init ============ */
(async function init(){
  try{ const A = fbAuth();
       await new Promise(r=>{ const un = A.onAuthStateChanged(()=>{ un(); r(); }); setTimeout(r, 2500); });
       if(A.currentUser) await A.signOut();
  }catch(e){ console.warn('auth init', e); }
  await loadState(); renderRoot();
})();



/* ══════ النسخ الاحتياطي في مجلد ثابت يختاره المستخدم (يُحدَّث الملف نفسه كل مرة) ══════ */
const BK_FILE = 'نسخة-احتياطية-طلبات-الفعاليات.json', BK_PREV = 'نسخة-احتياطية-طلبات-الفعاليات-السابقة.json';
function bkIdb(){ return new Promise((res,rej)=>{ const r=indexedDB.open('bramig-backup',1); r.onupgradeneeded=()=>r.result.createObjectStore('h'); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); }
async function bkGetDir(){ try{ const db=await bkIdb(); return await new Promise(res=>{ const q=db.transaction('h').objectStore('h').get('dir'); q.onsuccess=()=>res(q.result||null); q.onerror=()=>res(null); }); }catch(e){ return null; } }
async function bkSetDir(h){ const db=await bkIdb(); await new Promise(res=>{ const t=db.transaction('h','readwrite'); t.objectStore('h').put(h,'dir'); t.oncomplete=res; t.onerror=res; }); }
function bkSupported(){ return typeof window.showDirectoryPicker==='function'; }
/* يكتب: الملف الأحدث (نفس الاسم دائمًا) + السابقة + نسخة يومية بالتاريخ، ويحتفظ بآخر 3 نسخ يومية */
async function bkWriteAll(dir){
  try{ const old = await dir.getFileHandle(BK_FILE); const txt = await (await old.getFile()).text();
       if(txt){ const pv = await dir.getFileHandle(BK_PREV, {create:true}); const w = await pv.createWritable(); await w.write(txt); await w.close(); } }catch(e){}
  const data = bkPayload();
  for(const name of [BK_FILE, `نسخة-احتياطية-طلبات-الفعاليات-${todayStr()}.json`]){
    const fh = await dir.getFileHandle(name, {create:true}); const w = await fh.createWritable(); await w.write(data); await w.close();
  }
  try{ const L=[]; for await (const [n,hd] of dir.entries()) if(hd.kind==='file' && /^نسخة-احتياطية-طلبات-الفعاليات-\d{4}-\d{2}-\d{2}\.json$/.test(n)) L.push(n);
       L.sort().reverse().slice(3).forEach(n=>dir.removeEntry(n).catch(()=>{})); }catch(e){}
  try{ localStorage.setItem('backup_dl_at', new Date().toISOString()); localStorage.setItem('backup_dir_name', dir.name); }catch(e){}
}
function bkStampMsg(dirName){
  const d = new Date();
  return `✅ تم تحديث النسخة الاحتياطية بتاريخ ${fmtDate(todayStr())} الساعة ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')} — في مجلد «${dirName}»`;
}
function bkPayload(){
  const src = __archMode ? Object.assign({}, state, {orders: __archMode.savedOrders, auditLog: __archMode.savedAudit}) : state;
  return JSON.stringify(src, null, 2);
}
function bkInfo(){
  let at='', dir=''; try{ at=localStorage.getItem('backup_dl_at')||''; dir=localStorage.getItem('backup_dir_name')||''; }catch(e){}
  if(!at) return null;
  const d=new Date(at);
  return { at, dir, date: fmtDate(dateToISO(d)), time: `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`,
           days: Math.round((new Date(todayStr()) - new Date(dateToISO(d)))/86400000), day: dayNameOf(dateToISO(d)) };
}
async function bkChooseDir(){
  const h = await window.showDirectoryPicker({id:'bramig-backup', mode:'readwrite', startIn:'documents'});
  await bkSetDir(h); try{ localStorage.setItem('backup_dir_name', h.name); }catch(e){}
  return h;
}
/* ينسخ احتياطيًا: في المجلد المحفوظ (يحدّث الملف ويحتفظ بالنسخة السابقة) أو تنزيلًا عاديًا */
async function backupNow(opts){
  opts = opts||{};
  if(!bkSupported()){ downloadBackupFile(); return 'download'; }
  try{
    let dir = opts.change ? null : await bkGetDir();
    if(dir){
      let p = await dir.queryPermission({mode:'readwrite'});
      if(p!=='granted') p = await dir.requestPermission({mode:'readwrite'});
      if(p!=='granted') dir = null;
    }
    if(!dir) dir = await bkChooseDir();
    await bkWriteAll(dir);
    toast(bkStampMsg(dir.name));
    return 'folder';
  }catch(e){
    if(e && e.name==='AbortError'){ toast('لم يُختر مجلد — لم تُحفظ النسخة'); return 'cancel'; }
    console.warn('backup folder', e);
    downloadBackupFile(); return 'download';
  }
}



/* ══════ جدول المقدّمين: التقويم الزمني (صف لكل مقدّم × عمود لكل يوم) ══════ */
function scTimelineInit(c, ctx){
  const view = window.__schedView || 'tl';
  c.classList.add('sc-page'); c.dataset.view = view;
  const back = c.querySelector('.sc-views');
  if(back && !back.querySelector('.sc-back')) back.insertAdjacentHTML('afterbegin', `<span class="sc-back-lbl">طريقة العرض:</span>`);
  c.querySelectorAll('[data-sv]').forEach(b=>b.onclick=()=>{ window.__schedView=b.dataset.sv; c.dataset.view=b.dataset.sv;
    c.querySelectorAll('[data-sv]').forEach(x=>x.classList.toggle('on', x===b)); });
  const {F, T, trainers, clashBy, isOff} = ctx;
  const spanLen = Math.round((new Date(T)-new Date(F))/86400000)+1;
  c.querySelectorAll('#tl_span [data-tls]').forEach(b=>{
    const n = Number(b.dataset.tls); b.classList.toggle('on', Math.abs(spanLen-n)<=1);
    b.onclick = ()=>{ window.__schedTo = addDaysISO(window.__schedFrom, n-1); render(); };
  });
  const shift = dir=>{ window.__schedFrom = addDaysISO(F, dir*spanLen); window.__schedTo = addDaysISO(T, dir*spanLen); render(); };
  c.querySelector('#tl_prev').onclick = ()=>shift(-1);
  c.querySelector('#tl_next').onclick = ()=>shift(1);
  c.querySelector('#tl_today').onclick = ()=>{ const t=todayStr(); window.__schedFrom=t; window.__schedTo=addDaysISO(t, spanLen-1); render(); };
  c.querySelector('#tl_work').onchange = e=>{ window.__tlWork = e.target.checked; draw(); };
  const today = todayStr();
  const evOf = (tid, d) => (state.orders||[]).filter(o=>isLiveOrder(o) && o.date && (o.trainerIds||[]).includes(tid) && d>=o.date && d<=orderEnd(o))
      .sort((a,b)=>(a.timeFrom||'').localeCompare(b.timeFrom||''));
  const schoolName = o=>{ const s=(state.schools||[]).find(x=>x.id===o.schoolId); return s?s.name:''; };
  const leaveOf = (tid,d)=>{ try{ return trainerLeaveOn(tid,d); }catch(e){ return null; } };
  function cols(){ const out=[]; let d=F, g=0; while(d<=T && g<62){ if(!(window.__tlWork!==false && isOff(d))) out.push(d); d=addDaysISO(d,1); g++; } return out; }
  function draw(){
    const D = cols(), box = c.querySelector('#tl_grid');
    if(!trainers.length){ box.innerHTML = '<div class="pk-empty">لا يوجد مقدّمون مختارون</div>'; return; }
    const DN = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
    let busyT = 0, freeT = 0, clashT = 0;
    const rows = trainers.map(t=>{
      let nEv = 0;
      const cells = D.map(d=>{
        const off = isOff(d), lv = leaveOf(t.id,d), evs = evOf(t.id,d);
        const clash = !!(clashBy[t.id] && clashBy[t.id][d]);
        nEv += evs.length; if(clash) clashT++;
        const cls = ['tl-c', off?'off':'', d===today?'today':'', clash?'clash':''];
        if(evs.length){ busyT++;
          return `<td class="${cls.join(' ')} busy">${clash?`<span class="tl-x" title="تعارض">!</span>`:''}${evs.map(o=>`<button type="button" class="tl-ev" data-oid="${o.id}" title="${escapeHtml((o.title||'')+' — '+schoolName(o))}">
              <b dir="ltr">${escapeHtml(o.timeFrom||'—')}</b><span>${escapeHtml(schoolName(o)||o.title||'')}</span></button>`).join('')}</td>`; }
        if(lv) return `<td class="${cls.join(' ')} leave"><span class="tl-tag">إجازة</span></td>`;
        if(off) return `<td class="${cls.join(' ')}"></td>`;
        freeT++;
        return `<td class="${cls.join(' ')} free"></td>`;
      }).join('');
      return `<tr data-tn="${escapeHtml(_pnz(t.name))}"><th class="tl-tr" scope="row"><b>${escapeHtml(t.name)}</b><em>${nEv?`${nEv} ${eventWord(nEv)}`:'لا فعاليات'}</em></th>${cells}</tr>`;
    }).join('');
    box.innerHTML = `${clashT?`<div class="tl-warn">${icon('alert',15)} يوجد <b>${clashT}</b> تعارض في هذه الفترة — مُعلَّم بإطار أحمر</div>`:''}
      <div class="tl-scroll"><table class="tl-tbl"><thead><tr><th class="tl-tr">المقدّم</th>${D.map(d=>`<th class="${d===today?'today':''}${isOff(d)?' off':''}"><span>${DN[new Date(d+'T00:00:00').getDay()]}</span><b>${Number(d.slice(8,10))}/${Number(d.slice(5,7))}</b></th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody></table></div>`;
    box.querySelectorAll('[data-oid]').forEach(b=>b.onclick=()=>viewOrderReadOnly(b.dataset.oid));
    filt();
    window.__tlPrint = ()=>{
      const H = ['المقدّم', ...D.map(d=>`${DN[new Date(d+'T00:00:00').getDay()]}<br>${fmtDate(d)}`)];
      const R = trainers.map(t=>[escapeHtml(t.name), ...D.map(d=>{
        const evs = evOf(t.id,d); if(evs.length) return evs.map(o=>`<b>${escapeHtml(o.timeFrom||'')}</b> ${escapeHtml(schoolName(o)||o.title||'')}`).join('<br>');
        if(leaveOf(t.id,d)) return '<span style="color:#9A6A00">إجازة</span>';
        if(isOff(d)) return '<span style="color:#aaa">عطلة</span>';
        return '<span style="color:#1E7A46">متاح</span>'; })]);
      doPrintDoc(buildReportDoc({ titleAr:'التقويم الزمني لمقدّمي المبادرات', subtitle:`الفترة من ${fmtDate(F)} إلى ${fmtDate(T)}`,
        kpis:[{v:trainers.length,l:'المقدّمون'},{v:busyT,l:'أيام مشغولة'},{v:freeT,l:'أيام متاحة'}], headers:H, rows:R }), true, 'A4');
    };
  }
  c.querySelector('#tl_print').onclick = ()=>window.__tlPrint && window.__tlPrint();
  function filt(){ const q = _pnz(window.__tlQ||''); c.querySelectorAll('#tl_grid tr[data-tn]').forEach(r=>{ r.style.display = !q || r.dataset.tn.includes(q) ? '' : 'none'; }); }
  const qi = c.querySelector('#tl_q'); if(qi) qi.oninput = ()=>{ window.__tlQ = qi.value.trim(); filt(); };
  const goView = v=>{ window.__schedView = v; c.dataset.view = v; c.querySelectorAll('[data-sv]').forEach(x=>x.classList.toggle('on', x.dataset.sv===v)); try{ window.scrollTo({top:0}); }catch(e){} };
  const clk = id=>{ const el = document.getElementById(id); if(el) el.click(); };
  c.querySelector('#tl_more').onclick = e=>pkMenu(e.currentTarget, [
    {hd:'عروض أخرى'},
    {ic:'list', l:'قائمة الفعاليات والتصفية', run:()=>goView('list')},
    {ic:'users', l:'الإتاحة والتعارضات', run:()=>goView('av')},
    {ic:'clipboard', l:'الطلبات الإدارية لكل مقدّم', run:()=>goView('req')},
    '-', {hd:'أدوات'},
    {ic:'users', l:'مجموعة المقدّمين وكشف الإتاحة', run:()=>openTrainerGroup()},
    {ic:'sparkles', l:'اقتراح توزيع لجهة', run:()=>clk('sc_plan')},
    {ic:'sheet', l:'تصدير Excel', run:()=>clk('sc_excel')},
    {ic:'calendar', l: window.__tlWork!==false ? 'إظهار أيام العطلة' : 'أيام العمل فقط', run:()=>{ window.__tlWork = window.__tlWork===false; draw(); }},
  ]);
  draw();
}



/* ══════ الأرشفة والنسخ تلقائيًا ══════ */
async function archiveRun({key, label, to, auto}){
  const list = (state.orders||[]).filter(o=>o.date && o.date<=to);
  if(!list.length) return 0;
  const ids = new Set(list.map(o=>o.id));
  const audit = (state.auditLog||[]).filter(a=>ids.has(a.orderId));
  const meta = {key, label, to, count:list.length, archivedAt:new Date().toISOString(), by: auto ? 'تلقائي' : curUserName()};
  await archiveWrite(meta, {orders:list, auditLog:audit, meta});
  const back = await archiveRead(key);
  if(!back.data || (back.data.orders||[]).length!==list.length) throw new Error('التحقق من الأرشيف فشل — لم يُنقل شيء');
  /* بعد التحقق فقط: إزالة من العام الحالي */
  const mx = (state.orders||[]).reduce((m,o)=>Math.max(m, Number(o.serial)||0), 0);
  state.nextSerial = Math.max(Number(state.nextSerial)||1, mx+1);
  state.orders = state.orders.filter(o=>!ids.has(o.id));
  state.auditLog = (state.auditLog||[]).filter(a=>!ids.has(a.orderId));
  state.archives = (state.archives||[]).concat([meta]);
  state.archivedIds = (state.archivedIds||[]).concat(list.map(o=>o.id));
  logAudit('archive', null, `أرشفة ${auto?'تلقائية ':''}للعام ${label}: ${list.length} طلب`, true);
  await saveState();
  return list.length;
}
/* آخر 31 مايو مضى ← العام الدراسي المنتهي */
function endedAcadYear(){
  const t = todayStr(), y = Number(t.slice(0,4)), m = Number(t.slice(5,7));
  const cy = m >= 6 ? y : y-1;
  return {to:`${cy}-05-31`, label:`${cy-1}/${cy}`, key:`${cy-1}-${cy}`};
}
/* نسخ صامت في المجلد المحفوظ إن كان الإذن قائمًا (بلا أي نافذة) */
async function bkTrySilent(){
  if(!bkSupported()) return false;
  try{
    const dir = await bkGetDir(); if(!dir) return false;
    if((await dir.queryPermission({mode:'readwrite'}))!=='granted') return false;
    await bkWriteAll(dir);
    return dir.name;
  }catch(e){ console.warn('silent backup', e); return false; }
}
/* عند الدخول: أرشفة العام المنتهي تلقائيًا (للمدير) ثم النسخة اليومية */
async function autoOnLogin(){
  if(currentRole==='admin'){
    try{
      const ey = endedAcadYear();
      const pending = (state.orders||[]).filter(o=>o.date && o.date<=ey.to).length;
      if(pending && !(state.archives||[]).some(a=>a.key===ey.key)){
        toast(`جارٍ أرشفة العام ${ey.label} تلقائيًا…`);
        await (bkTrySilent().then(ok=>{ if(!ok) downloadBackupFile(); }));
        const n = await archiveRun({key:ey.key, label:ey.label, to:ey.to, auto:true});
        render();
        await new Promise(r=>showInfoModal(`${icon('inbox',17)} أرشفة تلقائية`, `<div class="dbk">
          <p>انتهى العام الدراسي <b>${ey.label}</b>، فنُقلت طلباته (<b>${n}</b> طلب حتى ${fmtDate(ey.to)}) إلى «أرشيف العام ${ey.label}» بأرقامها كما هي.</p>
          <div class="dbk-st">العام الحالي يبدأ الآن بطلباته فقط. يمكنك عرض الأرشيف وطباعته في أي وقت من زر «الأرشيف» في صفحة الطلبات.</div>
          <p class="helper">حجم بيانات العام الحالي: ${fmtKB(stateBytes())} من 1024 KB.</p></div>`, box=>{ box.style.maxWidth='480px';
            const ov=document.getElementById('modalOverlay'); const t=setInterval(()=>{ if(!ov.classList.contains('open')){ clearInterval(t); r(); } }, 400); }));
      }
    }catch(e){ console.error('auto archive', e); toast('تعذّرت الأرشفة التلقائية — ستُعاد المحاولة عند الدخول القادم'); }
  }
  /* النسخة الاحتياطية عند كل فتح: صامتة إن كان الإذن قائمًا، وإلا تظهر الرسالة مرة واحدة في اليوم */
  if(currentRole==='admin' || currentRole==='user'){
    const today = todayStr();
    const dirName = await bkTrySilent();
    if(dirName){ try{ localStorage.setItem('dailyBackupShown', today); }catch(e){}
      toast(bkStampMsg(dirName)); return; }
    let shown=''; try{ shown = localStorage.getItem('dailyBackupShown')||''; }catch(e){}
    if(shown===today) return;
    dailyBackupPrompt();
  }
}

