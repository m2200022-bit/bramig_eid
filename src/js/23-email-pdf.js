/* ══════════════════════════════════════════════════════════════════
   الإرسال بالبريد: يُجهَّز ملف PDF من «نسخة الجهة الطالبة» تلقائيًا،
   ثم يُرسل مرفقًا عبر المشاركة (البريد/Outlook) حيث يدعمها الجهاز،
   أو يُنزَّل الملف ويُفتح البريد بالعنوان والموضوع لإرفاقه.
   ══════════════════════════════════════════════════════════════════ */
const PDF_LIBS = ['https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
                  'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'];
function pdfLoadLibs(){
  if(window.html2canvas && window.jspdf) return Promise.resolve();
  return PDF_LIBS.reduce((p, src)=>p.then(()=>new Promise((res, rej)=>{
    if(document.querySelector(`script[src="${src}"]`) && ((src.includes('html2canvas') && window.html2canvas) || (src.includes('jspdf') && window.jspdf))) return res();
    const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = ()=>rej(new Error('تعذّر تحميل مكتبة PDF')); document.head.appendChild(s);
  })), Promise.resolve());
}
/* يحوّل مستند طباعة (HTML كامل) إلى ملف PDF بحجم A4 */
async function htmlDocToPdfBlob(html, landscape){
  await pdfLoadLibs();
  const wmm = landscape ? 297 : 210, hmm = landscape ? 210 : 297;
  const pxW = Math.round((wmm - 8) * 96 / 25.4);
  const css = `<style>html,body{background:#fff!important;margin:0!important;padding:0!important;display:block!important}
    .doc{width:${pxW}px!important;max-width:none!important;box-shadow:none!important;margin:0!important}.no-print{display:none!important}</style>`;
  const ifr = document.createElement('iframe');
  ifr.setAttribute('aria-hidden','true');
  ifr.style.cssText = `position:fixed;left:-10000px;top:0;width:${pxW+40}px;height:1600px;border:0;opacity:0;pointer-events:none;`;
  document.body.appendChild(ifr);
  try{
    await new Promise(res=>{ ifr.onload = res; ifr.srcdoc = html.replace('</head>', css+'</head>'); });
    const d = ifr.contentDocument;
    try{ await d.fonts.ready; }catch(e){}
    await new Promise(r=>setTimeout(r, 350));
    const el = d.querySelector('.doc') || d.body;
    const canvas = await window.html2canvas(el, {scale:2, backgroundColor:'#ffffff', useCORS:true, logging:false, windowWidth:pxW+40});
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({orientation: landscape?'landscape':'portrait', unit:'mm', format:'a4', compress:true});
    const m = 4, cw = wmm - 2*m, ch = hmm - 2*m;
    const imgH = canvas.height * cw / canvas.width;
    if(imgH <= ch + 0.5){
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', m, m, cw, imgH);
    } else {
      /* أكثر من صفحة: نقسم الصورة على صفحات */
      const pagePx = Math.floor(canvas.width * ch / cw); let y = 0, first = true;
      while(y < canvas.height){
        const h = Math.min(pagePx, canvas.height - y);
        const c2 = document.createElement('canvas'); c2.width = canvas.width; c2.height = h;
        c2.getContext('2d').drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
        if(!first) pdf.addPage(); first = false;
        pdf.addImage(c2.toDataURL('image/jpeg', 0.92), 'JPEG', m, m, cw, h * cw / canvas.width);
        y += h;
      }
    }
    return pdf.output('blob');
  } finally { ifr.remove(); }
}
function orderMailTo(o){
  const sch = state.schools.find(s=>s.id===o.schoolId) || {};
  const sup = (sch.supervisors||[]).find(x=>x.id===o.supervisorId) || {};
  return (sup.email || sch.email || '').trim();
}
function downloadBlob(blob, name){
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
emailOrder = async function(id){
  const o = state.orders.find(x=>x.id===id); if(!o) return;
  const field = state.fields.find(f=>f.id===o.fieldId);
  const school = state.schools.find(s=>s.id===o.schoolId);
  const subject = `أمر تكليف رقم ${o.serial} — ${o.title}`;
  const body = `السلام عليكم ورحمة الله وبركاته،\n\nمرفق نسخة الجهة الطالبة من أمر التكليف (PDF):\n\nعنوان المبادرة: ${o.title}\nالمجال: ${field?field.name:''}\nالتاريخ: ${fmtDate(o.date)}${o.dateTo&&o.dateTo!==o.date?' — '+fmtDate(o.dateTo):''}\nالوقت: ${o.timeFrom||''} - ${o.timeTo||''}\n${entityLabelOf(school).replace(/^ال/,'')}: ${school?school.name:''}\nمقدم المبادرة: ${trainerNames(o)}\n\nمع خالص التحية،`;
  const to = orderMailTo(o);
  const fname = (typeof orderFileName==='function' ? orderFileName(o) : 'أمر تكليف '+o.serial).replace(/[\\/:*?"<>|]/g,'-') + ' - نسخة الجهة الطالبة.pdf';
  const overlay = document.getElementById('modalOverlay'), box = document.getElementById('modalBox');
  box.classList.remove('ev-modal'); box.style.maxWidth = '520px';
  box.innerHTML = `<h3>${icon('mail',17)} إرسال أمر التكليف بالبريد</h3><p class="helper">جارٍ تجهيز ملف PDF من نسخة الجهة الطالبة…</p><div class="em-spin" aria-hidden="true"></div>`;
  overlay.classList.add('open');
  let blob = null;
  try{
    const html = await buildOrderPrintDoc(o, {showAdminNote:false}, 'نسخة الجهة الطالبة');
    blob = await htmlDocToPdfBlob(html, true);
  }catch(e){ console.warn('pdf', e); }
  const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  if(!blob){
    box.innerHTML = `<h3>${icon('mail',17)} إرسال أمر التكليف بالبريد</h3>
      <p>تعذّر تجهيز ملف PDF تلقائيًا (تأكد من الاتصال بالإنترنت). سنفتح نسخة الجهة الطالبة لتحفظها PDF ثم ترفقها.</p>
      <div class="modal-actions"><button class="btn btn-outline" onclick="closeModal()">إغلاق</button>
      <button class="btn btn-primary" id="em_fb">${icon('printer',14)} فتح النسخة + البريد</button></div>`;
    box.querySelector('#em_fb').onclick = ()=>{ closeModal(); printOrderSchoolCopy(id); window.location.href = mailto; };
    return;
  }
  const file = new File([blob], fname, {type:'application/pdf'});
  const canShare = !!(navigator.canShare && navigator.canShare({files:[file]}));
  box.innerHTML = `<h3>${icon('mail',17)} إرسال أمر التكليف بالبريد</h3>
    <div class="em-file">${icon('fileText',22)}<div><b>${escapeHtml(fname)}</b><small>نسخة الجهة الطالبة · ${(blob.size/1024).toFixed(0)} KB</small></div></div>
    <p class="helper">إلى: <b>${to?escapeHtml(to):'— (لا يوجد بريد مسجّل للمشرف أو الجهة؛ اكتبه في رسالة البريد)'}</b></p>
    ${canShare?`<p class="helper">«إرسال بالبريد مع المرفق» يفتح قائمة المشاركة؛ اختر البريد أو Outlook فيُرفق الملف تلقائيًا.</p>`
              :`<p class="helper">سيُنزَّل الملف ويُفتح البريد بالعنوان والموضوع والنص — اسحب الملف المنزَّل إلى الرسالة.</p>`}
    <div class="modal-actions" style="flex-wrap:wrap;">
      <button class="btn btn-outline" onclick="closeModal()">إغلاق</button>
      <button class="btn btn-outline" id="em_dl">${icon('download',14)} تنزيل PDF فقط</button>
      ${canShare?`<button class="btn btn-outline" id="em_mail">${icon('mail',14)} تنزيل + فتح البريد</button>
      <button class="btn btn-primary" id="em_share">${icon('mail',14)} إرسال بالبريد مع المرفق</button>`
      :`<button class="btn btn-primary" id="em_mail">${icon('mail',14)} تنزيل PDF + فتح البريد</button>`}
    </div>`;
  box.querySelector('#em_dl').onclick = ()=>{ downloadBlob(blob, fname); toast('نُزّل ملف PDF'); };
  box.querySelector('#em_mail').onclick = ()=>{ downloadBlob(blob, fname); setTimeout(()=>{ window.location.href = mailto; }, 400);
    toast('نُزّل الملف — أرفقه في رسالة البريد'); try{ logAudit('email', o, 'إرسال نسخة الجهة الطالبة بالبريد'+(to?' إلى '+to:'')); }catch(e){} };
  const sh = box.querySelector('#em_share');
  if(sh) sh.onclick = async ()=>{
    try{ await navigator.share({files:[file], title:subject, text:body}); closeModal(); toast('تم فتح الإرسال');
      try{ logAudit('email', o, 'إرسال نسخة الجهة الطالبة بالبريد (مشاركة)'); }catch(e){} }
    catch(e){ if(e && e.name!=='AbortError') toast('تعذّرت المشاركة — استخدم «تنزيل + فتح البريد»'); }
  };
};
