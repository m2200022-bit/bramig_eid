/* تقسيم app.css: القواعد التي لا تخص إلا محتوى حزمة كسولة تنتقل معها وتُحقن عند تحميلها.
   قاعدة محافظة: لا تُنقل القاعدة إلا إذا كان كل محدِّد فيها يحوي صنفًا لا يظهر إطلاقًا في
   الكود الأساسي (ولا كبادئة تُركَّب ديناميكيًا) ويظهر في حزمة كسولة واحدة فقط.            */
const csstree = require('css-tree');
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
module.exports = function splitCss(css, coreText, lazyTexts) {
  const cache = new Map();
  const inText = (t, c) => new RegExp('(^|[^\\w-])' + esc(c) + '(?![\\w-])').test(t);
  const dynPrefix = (t, c) => { for (let i = 2; i < c.length; i++) { const p = c.slice(0, i);
      if (new RegExp('(^|[^\\w-])' + esc(p) + '(\\$\\{|[\'"`]\\s*\\+)').test(t)) return true; } return false; };
  const owner = c => {                              /* null = أساسي/غير معروف، وإلا اسم الحزمة */
    if (cache.has(c)) return cache.get(c);
    let r = null;
    if (!inText(coreText, c) && !dynPrefix(coreText, c)) {
      const hits = Object.keys(lazyTexts).filter(n => inText(lazyTexts[n], c));
      if (hits.length === 1) r = hits[0];
    }
    cache.set(c, r); return r;
  };
  const selOwner = sel => {
    const s = sel.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '');
    const cls = [...s.matchAll(/\.([a-zA-Z_][\w-]*)/g)].map(m => m[1]);
    const os = [...new Set(cls.map(owner).filter(Boolean))];
    return os.length === 1 ? os[0] : null;
  };
  const ruleOwner = rule => {
    const sels = csstree.generate(rule.prelude).split(/,(?![^()]*\))/);
    const os = sels.map(selOwner);
    return os.every(o => o && o === os[0]) ? os[0] : null;
  };
  const ast = csstree.parse(css);
  const out = {}; Object.keys(lazyTexts).forEach(n => out[n] = []);
  const take = (list, wrap) => {
    list.forEach((node, item) => {
      if (node.type === 'Rule') { const o = ruleOwner(node); if (o) { out[o].push(wrap(csstree.generate(node))); list.remove(item); } }
      else if (node.type === 'Atrule' && node.block && /^(media|supports)$/.test(node.name)) {
        const pre = '@' + node.name + ' ' + csstree.generate(node.prelude);
        take(node.block.children, s => wrap(pre + '{' + s + '}'));
        if (node.block.children.isEmpty) list.remove(item);
      }
    });
  };
  take(ast.children, s => s);
  return { core: csstree.generate(ast), lazy: Object.fromEntries(Object.entries(out).map(([n, a]) => [n, a.join('')])) };
};
