/* ══════════════════════════════════════════════════════════════════
   تحسينات الوضوح وسهولة الاستخدام (مراجعة better-interface)
   1) الإشعار المنبثق (toast): يُقرأ لقارئ الشاشة، ورسائل الخطأ تبقى حتى تُغلق
   2) النوافذ المنبثقة: تُعلن نفسها نافذةً، والمؤشر ينتقل إليها ولا يخرج منها،
      وزر Esc يغلقها، ويعود المؤشر إلى الزر الذي فتحها
   ══════════════════════════════════════════════════════════════════ */
(function(){
  const t = document.getElementById('toast');
  if(t){ t.setAttribute('role','status'); t.setAttribute('aria-live','polite'); }
  const ERR = /^\s*(⚠|❌)|تعذّر|تعذر|لم يتم|فشل|خطأ/;
  window.toast = function(msg){
    const el = document.getElementById('toast'); if(!el) return;
    msg = String(msg==null?'':msg);
    clearTimeout(window.__toastTimer);
    if(ERR.test(msg)){
      el.classList.add('toast-err');
      el.innerHTML = '<span></span><button type="button" class="toast-x">إغلاق</button>';
      el.firstChild.textContent = msg;
      el.querySelector('.toast-x').onclick = ()=>{ el.classList.remove('show','toast-err'); el.textContent=''; };
      el.classList.add('show');
    }else{
      el.classList.remove('toast-err');
      el.textContent = msg; el.classList.add('show');
      window.__toastTimer = setTimeout(()=>el.classList.remove('show'), 5000);
    }
  };
  const ov = document.getElementById('modalOverlay'), box = document.getElementById('modalBox');
  const app = document.getElementById('rootWrap');
  if(!ov || !box) return;
  let back = null, lastOut = null, wasOpen = false;
  document.addEventListener('focusin', e=>{ if(!ov.contains(e.target)) lastOut = e.target; });
  const sync = ()=>{
    const open = ov.classList.contains('open');
    if(open){
      box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true');
      const h = box.querySelector('h1,h2,h3');
      if(h){ if(!h.id) h.id = 'mdlTitle'; box.setAttribute('aria-labelledby', h.id); } else box.removeAttribute('aria-labelledby');
      if(!wasOpen){ back = lastOut; wasOpen = true; }
      if(app) app.inert = true;
      if(!box.contains(document.activeElement)){
        const f = box.querySelector('[autofocus],input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])');
        if(f) f.focus({preventScroll:true}); else { box.setAttribute('tabindex','-1'); box.focus({preventScroll:true}); }
      }
    }else if(wasOpen){
      wasOpen = false; if(app) app.inert = false;
      box.removeAttribute('aria-modal');
      if(back && document.contains(back) && back.focus) back.focus({preventScroll:true});
      back = null;
    }
  };
  new MutationObserver(sync).observe(ov, {attributes:true, attributeFilter:['class']});
  new MutationObserver(()=>{ if(ov.classList.contains('open')) sync(); }).observe(box, {childList:true});
  document.addEventListener('keydown', e=>{
    if(e.key!=='Escape' || !ov.classList.contains('open')) return;
    const c = box.querySelector('#modalClose,#modalCancel,[data-close]') ||
      [...box.querySelectorAll('button')].find(b=>/^(إغلاق|إلغاء|لاحقًا|لاحقاً|رجوع)$/.test(b.textContent.trim()));
    e.preventDefault();
    if(c) c.click(); else if(typeof closeModal==='function') closeModal();
  });
})();
