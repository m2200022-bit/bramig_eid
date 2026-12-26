/* ══ تحميل عند الحاجة: صفحات التقارير والأنشطة القرآنية وتقرير PowerPoint تُحمَّل أول مرة تُفتح ══
   الدوال التالية بدائل مؤقتة؛ عند تحميل الحزمة تحلّ محلها الدوال الحقيقية بالاسم نفسه. */
const __lazyP = {};
function lazyLoad(name){
  if(__lazyP[name]) return __lazyP[name];
  const src = (window.__LAZY||{})[name];
  if(!src) return (__lazyP[name] = Promise.resolve());          /* نسخة الملف الواحد: كل شيء محمّل مسبقًا */
  return (__lazyP[name] = new Promise((res, rej)=>{
    const s = document.createElement('script'); s.src = src; s.async = true;
    s.onload = ()=>{ __lazyDone[name] = true; res(); }; s.onerror = ()=>{ delete __lazyP[name]; rej(new Error('تعذّر تحميل جزء من النظام — تحقق من الاتصال')); };
    document.head.appendChild(s);
  }));
}
const __lazyDone = {};
function lazyReady(name){ return !(window.__LAZY||{})[name] || !!__lazyDone[name]; }
/* بديل مؤقت لدالة في حزمة كسولة: يحمّل الحزمة ثم يستدعي الدالة الحقيقية */
function __lazyCall(bundle, n, a){
  const stub = window[n];
  return lazyLoad(bundle).then(()=>{ if(window[n]===stub) throw new Error('تعذّر تحميل '+n); return window[n].apply(null, a); });
}
function lazyPage(c, name){
  name = name || 'reports';
  c.innerHTML = `<div class="lazy-ld" role="status" aria-live="polite"><span class="lazy-sp"></span> جارٍ التحميل…</div>`;
  lazyLoad(name).then(()=>render()).catch(e=>{
    c.innerHTML = `<div class="lazy-ld err">${escapeHtml(e.message)} <button class="btn btn-outline btn-sm" onclick="render()">إعادة المحاولة</button></div>`; });
}
/* تقرير الأيام المتاحة — حزمة tools */
function openAvailReport(...a){ return __lazyCall('tools','openAvailReport',a); }
function renderReportsPage(c){ lazyPage(c); }
function renderAdminPage(c){ lazyPage(c); }
function renderAdminRequestsReportPage(c){ lazyPage(c); }
function renderQuranActivitiesPage(c){ lazyPage(c); }
/* تحميل مسبق هادئ بعد فتح النظام بقليل، حتى تفتح التقارير فورًا عند طلبها */
setTimeout(()=>{ try{ (window.requestIdleCallback||setTimeout)(()=>lazyLoad('reports').catch(()=>{})); }catch(e){} }, 6000);
