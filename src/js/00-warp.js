/* انتقال الصفحات: الصفحة القديمة تنثني وتنطوي من زاويتها كاشفة الصفحة الجديدة تحتها.
   خفيف: نسخة من الجزء الظاهر فقط، تحريك transform وopacity فقط، ثم تُحذف. */
window.pageWarp=function(el){try{
  if(!el||matchMedia('(prefers-reduced-motion: reduce)').matches||(navigator.webdriver&&!window.__warpTest))return;
  var r=el.getBoundingClientRect(),vh=innerHeight;if(r.width<50||r.bottom<=0||r.top>=vh)return;
  var old=document.querySelector('.page-warp');if(old)old.remove();
  var top=Math.max(r.top,0),h=Math.min(r.bottom,vh)-top,cl=el.cloneNode(true);
  cl.removeAttribute('id');cl.removeAttribute('hidden');
  cl.querySelectorAll('[id]').forEach(function(n){n.removeAttribute('id')});
  cl.style.margin='0';cl.style.maxWidth='none';cl.style.width=r.width+'px';cl.style.transform='translateY('+(r.top-top)+'px)';
  var bg=getComputedStyle(document.body).backgroundColor;if(!bg||bg==='rgba(0, 0, 0, 0)')bg=getComputedStyle(document.documentElement).backgroundColor;if(!bg||bg==='rgba(0, 0, 0, 0)')bg='#fff';
  var L=document.createElement('div');L.className='page-warp';L.setAttribute('aria-hidden','true');L.inert=true;
  L.style.cssText='top:'+top+'px;left:'+r.left+'px;width:'+r.width+'px;height:'+h+'px;background:'+bg;
  L.appendChild(cl);document.body.appendChild(L);
  var done=function(){L.remove()};L.addEventListener('animationend',done,{once:true});setTimeout(done,900);
}catch(e){}};
