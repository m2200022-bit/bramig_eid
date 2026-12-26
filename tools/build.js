/* بناء النظام: src/ (ملفات مقسّمة للتطوير) ← نسخة النشر المضغوطة + نسخة الملف الواحد
   الاستخدام:  node tools/build.js [مسار-الملف-الواحد-الاختياري]            */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { minify } = require('terser'); const csso = require('csso'); const splitCss = require('./css-split');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src');
(async () => {
  const html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
  const css  = fs.readFileSync(path.join(SRC, 'app.css'), 'utf8');
  const tags = [...html.matchAll(/<script src="(js\/[^"]+)"(?: data-lazy="([a-z]+)")?><\/script>/g)].map(m => ({f:m[1], lazy:m[2]||''}));
  const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');
  const js = tags.map(t => read(t.f)).join('');                         /* الملف الواحد: كل شيء */
  const coreJs = tags.filter(t => !t.lazy).map(t => read(t.f)).join('');
  const lazyNames = [...new Set(tags.filter(t => t.lazy).map(t => t.lazy))];
  /* تقسيم التنسيق: قواعد محتوى الحِزم الكسولة تُحمَّل معها */
  const lazySrc = Object.fromEntries(lazyNames.map(n => [n, tags.filter(t => t.lazy === n).map(t => read(t.f)).join('')]));
  const sp = splitCss(css, coreJs + html, lazySrc);
  const lazyCss = Object.fromEntries(lazyNames.map(n => [n, sp.lazy[n] ? csso.minify(sp.lazy[n], { restructure: false }).css : '']));
  const cssInject = n => lazyCss[n] ? `(function(){var s=document.createElement('style');s.id='lzcss-${n}';s.textContent=${JSON.stringify(lazyCss[n])};document.head.appendChild(s);})();\n` : '';
  const strip = h => h.replace(/\n?<script src="js\/[^"]+"(?: data-lazy="[a-z]+")?><\/script>/g, '');
  /* 1) ملف واحد (للاختبار والتسليم) — مطابق تمامًا للبنية الأصلية */
  const single = strip(html).replace('<link rel="stylesheet" href="app.css">', `<style>${sp.core}</style>` + lazyNames.map(n => lazyCss[n] ? `<style id="lzcss-${n}">${lazyCss[n]}</style>` : '').join(''))
    .replace('</body>', `<script>\n${js}</script>\n</body>`);
  if (process.argv[2]) fs.writeFileSync(process.argv[2], single);
  /* 2) نسخة النشر: ملف CSS وملف JS مضغوطان بأسماء تتغيّر مع كل إصدار */
  const TO = { compress: { keep_fnames: true, keep_classnames: true }, mangle: { keep_fnames: true }, format: { comments: false, ascii_only: false } };
  const mj = (await minify(coreJs, TO)).code;
  const mc = csso.minify(sp.core, { restructure: false }).css;
  const h = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10);
  const A = path.join(ROOT, 'assets'); fs.mkdirSync(A, { recursive: true });
  for (const f of fs.readdirSync(A)) if (/^(app|lz-[a-z]+)\.[0-9a-f]+\.(js|css)$/.test(f)) fs.unlinkSync(path.join(A, f));
  /* حِزم تُحمَّل عند الحاجة */
  const lazyMap = {}; let lazyLog = '';
  for (const n of lazyNames) {
    const code = cssInject(n) + (await minify(lazySrc[n], TO)).code;
    const fn = `lz-${n}.${h(code)}.js`; fs.writeFileSync(path.join(A, fn), code); lazyMap[n] = 'assets/' + fn;
    lazyLog += ` ${fn} ${(code.length/1024|0)}KB(css ${(lazyCss[n].length/1024|0)}KB)`;
  }
  const jn = `app.${h(mj)}.js`, cn = `app.${h(mc)}.css`;
  fs.writeFileSync(path.join(A, jn), mj); fs.writeFileSync(path.join(A, cn), mc);
  const out = strip(html).replace('<link rel="stylesheet" href="app.css">', `<link rel="stylesheet" href="assets/${cn}">`)
    .replace('</body>', `<script>window.__LAZY=${JSON.stringify(lazyMap)};</script>\n<script src="assets/${jn}"></script>\n</body>`);
  fs.writeFileSync(path.join(ROOT, 'index.html'), out);
  console.log('built', jn, (mj.length/1024|0)+'KB', cn, (mc.length/1024|0)+'KB', 'index', (out.length/1024|0)+'KB', '| lazy:'+lazyLog);
})().catch(e => { console.error(e); process.exit(1); });
