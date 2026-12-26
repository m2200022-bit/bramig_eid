/* ══════════════════════════════════════════════════════════════════
   تقرير «المواعيد المتاحة لحجز المبادرات» — يُرسل إلى المدارس
   بطاقة لكل مقدّم مختار بأيامه وأوقاته الفارغة خلال فترة محددة.
   يستبعد: الجمعة والسبت، الأيام المحجوبة في التقويم الدراسي، الإجازات،
   الأوقات المحجوزة، الأيام الماضية. (يعتمد على slotsFor / ساعات العمل)
   ══════════════════════════════════════════════════════════════════ */
const AR_LS = 'bramig.availReport';
const AR_DUR = [[60,'ساعة'],[90,'ساعة ونصف'],[120,'ساعتان']];
function arPrefs(){ try{ return JSON.parse(localStorage.getItem(AR_LS)||'{}')||{}; }catch(e){ return {}; } }
function arSavePrefs(p){ try{ localStorage.setItem(AR_LS, JSON.stringify(p)); }catch(e){} }
function arRange(kind, f, t){
  const today = todayStr(), d = new Date(today+'T00:00:00'), iso = x=>dateToISO(x);
  const wkStart = x=>{ const y = new Date(x); y.setDate(y.getDate() - y.getDay()); return y; };   /* الأسبوع يبدأ الأحد */
  if(kind==='week'){ const s = wkStart(d), e = new Date(s); e.setDate(s.getDate()+4); return [today, iso(e)]; }
  if(kind==='nextweek'){ const s = wkStart(d); s.setDate(s.getDate()+7); const e = new Date(s); e.setDate(s.getDate()+4); return [iso(s), iso(e)]; }
  if(kind==='month'){ return [today, iso(new Date(d.getFullYear(), d.getMonth()+1, 0))]; }
  if(kind==='nextmonth'){ return [iso(new Date(d.getFullYear(), d.getMonth()+1, 1)), iso(new Date(d.getFullYear(), d.getMonth()+2, 0))]; }
  return [f||today, t||f||today];
}
/* الأوقات الفارغة لمقدّم في يوم: نوافذ متصلة «من – إلى» تتسع لمدة الفعالية */
function arWindows(starts, dur){
  if(!starts || !starts.length) return [];
  const S = [...new Set(starts)].sort((a,b)=>a-b), out = [];
  let a = S[0], last = S[0];
  for(let i=1;i<S.length;i++){ if(S[i]-last <= 30){ last = S[i]; continue; } out.push([a, last+dur]); a = last = S[i]; }
  out.push([a, last+dur]);
  return out;
}
function arCompute(from, to, tids, dur){
  const today = todayStr(), res = [];
  const days = []; { const c = new Date(from+'T00:00:00'), e = new Date(to+'T00:00:00'); while(c<=e){ days.push(dateToISO(c)); c.setDate(c.getDate()+1); } }
  tids.forEach(tid=>{
    const t = (state.trainers||[]).find(x=>x.id===tid); if(!t) return;
    const rows = [];
    days.forEach(day=>{
      if(day < today) return;
      const w = new Date(day+'T00:00:00').getDay(); if(w===5 || w===6) return;
      try{ if(checkAcademicDate(day,day).some(x=>x.level==='block')) return; }catch(e){}
      const S = slotsFor(day, dur, [tid]);
      const r = S.find(x=>x.tid===tid);
      const win = r ? arWindows(r.starts, dur) : [];
      if(win.length) rows.push({day, win});
    });
    res.push({id:tid, name:t.name, rows});
  });
  return res;
}
const arDayLbl = d=>`${dayNameOf(d)} ${Number(d.slice(8))}/${Number(d.slice(5,7))}`;
const arWinTxt = w=>`${tStr(w[0])} – ${tStr(w[1])}`;
function arDocHtml(R, from, to, dur){
  const ph = Object.assign({line1:'مؤسسة عيد الخيرية', line2:'مركز عيد الثقافي', line3:'قسم البرامج المجتمعية', phone:'5560 7826', email:'cultural@eidcharity.net', web:'www.eidcharity.net'}, state.printHeader||{});
  const avail = R.filter(r=>r.rows.length), none = R.filter(r=>!r.rows.length);
  const durL = (AR_DUR.find(x=>x[0]===dur)||[0, durTxt(dur)])[1];
  const logo = state.logo ? `<img src="${state.logo}" alt="">` : BRAND_MARK_SVG;
  const now = new Date();
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>المواعيد المتاحة لحجز المبادرات</title>
  <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">
  <style>
  @page{size:A4 portrait;margin:10mm;}
  *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  body{margin:0;font-family:'Lusail','Tajawal',sans-serif;color:#1F1A1B;background:#fff;font-size:10.5pt;}
  h1,h2,h3,.ttl,.cd h4{font-family:'Tajawal',sans-serif;}
  .hd{display:flex;justify-content:space-between;align-items:center;background:#5C1730;color:#fff;border-radius:4mm 4mm 0 0;padding:4mm 6mm;border-bottom:1.4mm solid #D9B779;}
  .hd .o b{display:block;font-size:12.5pt;font-family:'Tajawal',sans-serif;} .hd .o small{color:#E9D3A6;font-size:9pt;display:block;}
  .hd .t{text-align:center;} .hd .t b{display:block;font-size:17pt;font-weight:800;} .hd .t small{color:#E9D3A6;font-size:8pt;letter-spacing:.6pt;}
  .lg{width:15mm;height:15mm;border:.4mm solid #D9B779;border-radius:3mm;display:flex;align-items:center;justify-content:center;background:#fff;color:#5C1730;overflow:hidden;}
  .lg img,.lg svg{width:12mm;height:12mm;object-fit:contain;}
  .meta{display:flex;gap:2.5mm;flex-wrap:wrap;padding:3.5mm 0 1mm;}
  .chip{font-size:9.5pt;border-radius:99px;padding:1mm 3.5mm;background:#FBF6EE;border:.3mm solid #E8DFD3;color:#5C1730;} .chip b{font-weight:700;}
  .cards{display:grid;grid-template-columns:1fr 1fr;gap:3.5mm;padding-top:3mm;}
  .cd{border:.3mm solid #E8DFD3;border-radius:3mm;overflow:hidden;break-inside:avoid;page-break-inside:avoid;}
  .cd h4{margin:0;background:#5C1730;color:#fff;font-size:11pt;font-weight:700;padding:2mm 3.5mm;display:flex;justify-content:space-between;align-items:center;}
  .cd h4 em{font-style:normal;color:#D9B779;font-size:9pt;font-weight:500;}
  .r{display:flex;justify-content:space-between;gap:2mm;padding:1.8mm 3.5mm;border-top:.25mm solid #F1EAE1;align-items:center;}
  .r:nth-child(odd){background:#FCFAF7;}
  .r b{color:#5C1730;font-weight:700;white-space:nowrap;font-family:'Tajawal',sans-serif;}
  .r span.w{display:flex;flex-wrap:wrap;gap:1mm;justify-content:flex-end;}
  .s{display:inline-block;direction:ltr;unicode-bidi:isolate;background:#E7F3EA;color:#22593A;border-radius:1.6mm;padding:.4mm 2.2mm;font-size:9.5pt;font-weight:700;white-space:nowrap;}
  .none{margin-top:4mm;font-size:9.5pt;color:#7A6F71;border:.3mm dashed #E8DFD3;border-radius:2.5mm;padding:2mm 3.5mm;}
  .empty{margin-top:8mm;text-align:center;color:#7A6F71;font-size:11pt;}
  .ft{display:flex;justify-content:space-between;gap:3mm;margin-top:5mm;padding:2.5mm 4mm;background:#FBF6EE;border:.3mm solid #E8DFD3;border-radius:2.5mm;font-size:9pt;color:#5C1730;flex-wrap:wrap;}
  .pr{margin-top:2mm;text-align:center;font-size:7.5pt;color:#9A8B90;}
  @media screen{ body{background:#f4f1ec;padding:8mm;} .doc{max-width:190mm;margin:0 auto;background:#fff;padding:6mm;border-radius:3mm;box-shadow:0 2px 12px rgba(0,0,0,.08);} }
  </style></head><body><div class="doc">
  <div class="hd"><div class="lg">${logo}</div>
    <div class="t"><b>المواعيد المتاحة لحجز المبادرات</b><small>AVAILABLE BOOKING SLOTS</small></div>
    <div class="o"><b>${escapeHtml(ph.line2||'')}</b><small>${escapeHtml(ph.line3||'')}</small><small>${escapeHtml(ph.line1||'')}</small></div></div>
  <div class="meta"><span class="chip">الفترة: <b>من ${fmtDateRaw(from)} إلى ${fmtDateRaw(to)}</b></span>
    <span class="chip">المقدّمون: <b>${avail.length}</b></span><span class="chip">مدة الفعالية: <b>${escapeHtml(durL)}</b></span></div>
  ${avail.length ? `<div class="cards">${avail.map(r=>`<div class="cd"><h4>${escapeHtml(r.name)} <em>${r.rows.length} ${r.rows.length===1?'يوم متاح':r.rows.length===2?'يومان متاحان':r.rows.length<=10?'أيام متاحة':'يومًا متاحًا'}</em></h4>
      ${r.rows.map(x=>`<div class="r"><b>${escapeHtml(arDayLbl(x.day))}</b><span class="w">${x.win.map(w=>`<span class="s">${arWinTxt(w)}</span>`).join('')}</span></div>`).join('')}</div>`).join('')}</div>`
    : `<div class="empty">لا توجد مواعيد متاحة للمقدّمين المختارين في هذه الفترة.</div>`}
  ${none.length ? `<div class="none">غير متاح في هذه الفترة: ${none.map(r=>escapeHtml(r.name)).join('، ')}</div>` : ''}
  <div class="ft"><span>للحجز: بوابة الجهات أو التواصل مع القسم${ph.phone?` · <b dir="ltr">${escapeHtml(ph.phone)}</b>`:''}${ph.email?` · ${escapeHtml(ph.email)}`:''}</span><span>المواعيد متاحة وقت إصدار التقرير وتُؤكَّد عند الحجز</span></div>
  <div class="pr">صدر بتاريخ ${fmtDateRaw(todayStr())} الساعة ${now.toLocaleTimeString('ar-QA-u-nu-latn',{hour:'2-digit',minute:'2-digit'})}</div>
  </div></body></html>`;
}
function arWhatsText(R, from, to, dur){
  const L = [`*المواعيد المتاحة لحجز المبادرات*`, `الفترة: من ${fmtDateRaw(from)} إلى ${fmtDateRaw(to)} — مدة الفعالية: ${(AR_DUR.find(x=>x[0]===dur)||[0,durTxt(dur)])[1]}`, ''];
  R.filter(r=>r.rows.length).forEach(r=>{ L.push(`*${r.name}*`); r.rows.forEach(x=>L.push(`• ${arDayLbl(x.day)}: ${x.win.map(arWinTxt).join(' ، ')}`)); L.push(''); });
  const none = R.filter(r=>!r.rows.length); if(none.length) L.push(`غير متاح في هذه الفترة: ${none.map(r=>r.name).join('، ')}`, '');
  L.push('المواعيد متاحة وقت إصدار التقرير وتُؤكَّد عند الحجز.');
  return L.join('\n');
}
function openAvailReport(){
  const P = arPrefs();
  const TR = (state.trainers||[]).filter(t=>t && t.name);
  const sel = new Set(Array.isArray(P.tids) ? P.tids.filter(id=>TR.some(t=>t.id===id)) : TR.map(t=>t.id));
  const kinds = [['week','هذا الأسبوع'],['nextweek','الأسبوع القادم'],['month','هذا الشهر'],['nextmonth','الشهر القادم'],['custom','من تاريخ إلى تاريخ']];
  const kind = P.kind || 'nextweek', dur = P.dur || 90;
  openModal('تقرير الأيام المتاحة للمقدّمين', [], ()=>false);
  setTimeout(()=>{
    const fc = document.getElementById('modalFields'); if(!fc) return; fc.style.display = 'block';
    const mb = document.getElementById('modalBox'); if(mb) mb.style.maxWidth = '760px';
    const [f0,t0] = arRange('custom');
    fc.innerHTML = `<div class="ar">
      <div class="ar-sec"><div class="ar-h">${icon('calendar',15)} الفترة</div>
        <div class="ar-seg">${kinds.map(k=>`<button type="button" data-k="${k[0]}" class="${k[0]===kind?'on':''}">${k[1]}</button>`).join('')}</div>
        <div class="ar-dates" id="arDates" ${kind==='custom'?'':'hidden'}><label>من <input type="date" id="arFrom" value="${P.from||f0}"></label><label>إلى <input type="date" id="arTo" value="${P.to||t0}"></label></div>
        <div class="ar-hint" id="arHint"></div></div>
      <div class="ar-sec"><div class="ar-h">${icon('users',15)} المقدّمون <span class="ar-cnt" id="arCnt"></span>
          <span class="sp"><button type="button" class="pk-btn sm" id="arAll">تحديد الكل</button><button type="button" class="pk-btn sm" id="arNone">إلغاء الكل</button></span></div>
        <div class="ar-tr">${TR.map(t=>`<label class="${sel.has(t.id)?'on':''}"><input type="checkbox" value="${t.id}" ${sel.has(t.id)?'checked':''}> ${escapeHtml(t.name)}</label>`).join('')}</div></div>
      <div class="ar-sec"><div class="ar-h">${icon('clock',15)} مدة الفعالية</div>
        <div class="ar-seg">${AR_DUR.map(d=>`<button type="button" data-d="${d[0]}" class="${d[0]===dur?'on':''}">${d[1]}</button>`).join('')}</div></div>
      <div class="ar-act"><button type="button" class="btn btn-primary" id="arPrint">${icon('printer',15)} طباعة / PDF</button>
        <button type="button" class="btn btn-outline" id="arWa">${icon('copy',15)} نسخ نص للواتساب</button></div>
    </div>`;
    const $ = s=>fc.querySelector(s);
    let K = kind, D = dur;
    const cur = ()=>{ const ids = Array.from(fc.querySelectorAll('.ar-tr input:checked')).map(x=>x.value);
      const [f,t] = arRange(K, $('#arFrom').value, $('#arTo').value); return {ids, f, t}; };
    const hint = ()=>{ const c = cur(); $('#arCnt').textContent = `(${c.ids.length} من ${TR.length})`;
      $('#arHint').textContent = c.f && c.t ? `من ${fmtDateRaw(c.f)} إلى ${fmtDateRaw(c.t)}` : '';
      fc.querySelectorAll('.ar-tr label').forEach(l=>l.classList.toggle('on', l.querySelector('input').checked));
      arSavePrefs({kind:K, dur:D, tids:c.ids, from:$('#arFrom').value, to:$('#arTo').value}); };
    fc.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{ K=b.dataset.k; fc.querySelectorAll('[data-k]').forEach(x=>x.classList.toggle('on',x===b)); $('#arDates').hidden = K!=='custom'; hint(); });
    fc.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{ D=+b.dataset.d; fc.querySelectorAll('[data-d]').forEach(x=>x.classList.toggle('on',x===b)); hint(); });
    fc.querySelectorAll('.ar-tr input, #arFrom, #arTo').forEach(x=>x.onchange = hint);
    $('#arAll').onclick = ()=>{ fc.querySelectorAll('.ar-tr input').forEach(x=>x.checked=true); hint(); };
    $('#arNone').onclick = ()=>{ fc.querySelectorAll('.ar-tr input').forEach(x=>x.checked=false); hint(); };
    const run = ()=>{ const c = cur();
      if(!c.ids.length){ toast('اختر مقدّمًا واحدًا على الأقل'); return null; }
      if(!c.f || !c.t || c.t < c.f){ toast('حدّد فترة صحيحة'); return null; }
      const days = (new Date(c.t)-new Date(c.f))/864e5; if(days > 92){ toast('الحد الأقصى للفترة ثلاثة أشهر'); return null; }
      return {R: arCompute(c.f, c.t, c.ids, D), ...c}; };
    $('#arPrint').onclick = ()=>{ const x = run(); if(!x) return;
      doPrintDoc(arDocHtml(x.R, x.f, x.t, D), false, 'A4', `المواعيد المتاحة ${fmtDateRaw(x.f).replace(/\//g,'-')} إلى ${fmtDateRaw(x.t).replace(/\//g,'-')}`); };
    $('#arWa').onclick = async ()=>{ const x = run(); if(!x) return; const txt = arWhatsText(x.R, x.f, x.t, D);
      try{ await navigator.clipboard.writeText(txt); }catch(e){ const ta=document.createElement('textarea'); ta.value=txt; document.body.appendChild(ta); ta.select(); try{document.execCommand('copy');}catch(_){} ta.remove(); }
      toast('نُسخ النص — الصقه في الواتساب'); };
    const sv = document.getElementById('modalSave'); if(sv) sv.style.display = 'none';
    const cc = document.getElementById('modalCancel'); if(cc) cc.textContent = 'إغلاق';
    hint();
  }, 0);
}
