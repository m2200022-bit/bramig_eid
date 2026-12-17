/* ══════════════════════════════════════════════════════════════════
   توحيد شكل الصفحات على تصميم صفحة التقارير (عنابي فاتح + ذهبي + عاجي)
   • ترويسة خفيفة لكل صفحة: أيقونة + العنوان + وصف الصفحة
   • لا يغيّر أي وظيفة أو بيانات — طبقة عرض فقط
   ══════════════════════════════════════════════════════════════════ */
const UX_HERO = {
  ordersList:     ['clipboard','الطلبات','كل طلبات الفعاليات والمبادرات'],
  schedule:       ['calendar','جدول المقدّمين','أحدث الفعاليات وإتاحة مقدّمي المبادرات خلال الفترة'],
  quranActivities:['bookOpen','الأنشطة القرآنية','سجّل البيانات الشهرية، ثم أنشئ التقارير القابلة للطباعة.'],
  distributions:  ['clipboard','الطلبات الإدارية','تقرير مفرز بكل الطلبات الإدارية للبرامج'],
  tasks:          ['checkCircle','المهام','قائمة المهام الإدارية'],
  trainerPortal:  ['users','بوابة مقدم الفعالية','متابعة فعالياتك وتقييمها'],
  approvals:      ['checkCircle','الموافقات','مراجعة طلبات تنفيذ المبادرات المقدَّمة من مقدمي الفعاليات'],
  stats:          ['barChart','الإحصائيات','تصنيفات وأعداد البرامج'],
};
function uxHero(){
  try{
    document.body.dataset.page = currentPage;
    const c = document.getElementById('content'); if(!c) return;
    const d = UX_HERO[currentPage]; if(!d || c.querySelector(':scope > .ux-hero')) return;
    const h = document.createElement('div');
    h.className = 'rp3-hero ux-hero';
    h.innerHTML = `<span class="rp3-hic">${icon(d[0],22)}</span><div><h2>${escapeHtml(d[1])}</h2><p>${escapeHtml(d[2])}</p></div>`;
    const cr = c.querySelector(':scope > .crumbs');
    if(cr) cr.insertAdjacentElement('afterend', h); else c.insertBefore(h, c.firstChild);
  }catch(e){}
}
(function(){
  if(typeof render!=='function') return;
  const _render = render;
  render = function(){ const r = _render.apply(this, arguments); uxHero(); return r; };
})();
