/* ══════════════════════════════════════════════════════════════════
   نوع النشاط — المستوى الأعلى لتصنيف الطلب (فوق المجال والمسار)
   • الأنشطة العامة: المصلى المتنقل، أواصر، ملتقى المربين، أخرى
   • الأنشطة الطلابية والشبابية: برامج المدارس — البرنامج هو «مجال المبادرة»
   • الأنشطة النوعية: الرحيق، روح، الدورات القرآنية الصيفية والربيعية
   الطلبات القديمة تُصنَّف تلقائيًا مرة واحدة من العنوان والمسار والمجال والجهة.
   ══════════════════════════════════════════════════════════════════ */
const ACT_TYPES = [
  {id:'general', name:'الأنشطة العامة', ic:'users', progs:['المصلى المتنقل','أواصر','ملتقى المربين','أخرى']},
  {id:'student', name:'الأنشطة الطلابية والشبابية', ic:'school', progs:null /* = مجالات المبادرة */},
  {id:'special', name:'الأنشطة النوعية', ic:'bookOpen', progs:['الرحيق','روح','الدورات القرآنية الصيفية والربيعية']},
];
/* مجالات الأنشطة الطلابية كما حددتها الإدارة (تُطابق أسماء المجالات تقريبيًا) */
const ACT_STUDENT_FIELDS = ['ثقافي إجتماعي صحي','البرامج القيمية الترفيهية','ثقافي تنافسي','ثقافي تطويري معرفي','نبراس الحياة','البرامج القيمية'];
/* أسماء قديمة للأنشطة تُعرض بالاسم المعتمد */
const actIsNabras = n => /^(ال)?حملات$|نبراس الحياه/.test(actNorm(n));
function actNorm(t){ return String(t||'').replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ًٌٍَُِّْـ]/g,'').replace(/\s+/g,' ').trim(); }


/* التصنيف التلقائي — يُستخدم للطلبات القديمة ولاقتراح النوع في النموذج */
function actGuess(o){
  const fld = (state.fields.find(f=>f.id===o.fieldId)||{}).name || '';
  const pth = (state.programTypes.find(p=>p.id===o.programTypeId)||{}).name || '';
  const t = ' '+actNorm([o.title, pth, fld].join(' '))+' ';
  if(/مصلي/.test(t)) return {type:'general', prog:'المصلى المتنقل'};
  if(/اواصر/.test(t)) return {type:'general', prog:'أواصر'};
  if(/ملتقي المربين|المربين/.test(t)) return {type:'general', prog:'ملتقى المربين'};
  if(/رحيق/.test(t)) return {type:'special', prog:'الرحيق'};
  if(/ روح /.test(t)) return {type:'special', prog:'روح'};
  if(/(دوره|دورات).{0,20}قران|قران.{0,20}(صيفي|ربيعي)|(صيفي|ربيعي).{0,20}قران/.test(t)) return {type:'special', prog:'الدورات القرآنية الصيفية والربيعية'};
  const sch = state.schools.find(x=>x.id===o.schoolId);
  const isStuField = fld && ACT_STUDENT_FIELDS.some(n=>actNorm(n).replace(/ي/g,'')===actNorm(fld).replace(/ي/g,''));
  if(isStuField || (sch && typeof isSchoolEntity==='function' && isSchoolEntity(sch))) return {type:'student', prog:fld||'أخرى'};
  if(fld) return {type:'student', prog:fld};
  return {type:'general', prog:'أخرى'};
}
/* التصنيف الفعلي للطلب: المحفوظ أولًا، ثم التلقائي */
function actOf(o){
  if(o && o.actType){
    const prog = o.actProgram || (o.actType==='student' ? ((state.fields.find(f=>f.id===o.fieldId)||{}).name || 'أخرى') : 'أخرى');
    return {type:o.actType, prog};
  }
  return actGuess(o||{});
}
/* إدخال الطلبات السابقة ضمن نوع النشاط — مرة واحدة (للمدير) */
async function actMigrateOnce(){
  if(currentRole!=='admin' || state.actMigrated || !(state.orders||[]).length) return;   /* لا نضع العلامة قبل تحميل البيانات */
  let n = 0;
  (state.orders||[]).forEach(o=>{ if(!o.actType){ const g = actGuess(o); o.actType = g.type; o.actProgram = g.prog; n++; } });
  state.actMigrated = todayStr();
  try{ await saveState(); }catch(e){ console.warn('act migrate', e); }
  if(n) try{ logAudit('migrate', {id:'', serial:'', title:'نوع النشاط'}, `تصنيف ${n} طلبًا سابقًا ضمن نوع النشاط تلقائيًا`, true); }catch(e){}
}
/* مرة واحدة (بطلب المستخدم): شهرا فبراير ومارس 2026 لم يُعمل لهما تقرير — يُستنسخ سجل ديسمبر 2026
   لبرنامجي روح والرحيق إليهما (لا يُستبدل أي سجل موجود لنفس البرنامج والشهر) */
async function quranCloneFebMar2026(){
  if(currentRole!=='admin' || state.qCloneFM26 || !Array.isArray(state.quranActivities)) return;
  if(typeof __readFailed!=='undefined' && __readFailed) return;
  const made = []; let anyDec = false;
  ['روح','الرحيق'].forEach(p=>{
    const dec = state.quranActivities.find(x=>x.programName===p && x.month==='2026-12'); if(!dec) return; anyDec = true;
    ['2026-02','2026-03'].forEach(m=>{
      if(state.quranActivities.some(x=>x.programName===p && x.month===m)) return;
      const [y,mm] = m.split('-').map(Number), last = new Date(y,mm,0).getDate();
      state.quranActivities.push(Object.assign({}, dec, {id:uid(), month:m, dateFrom:`${m}-01`, dateTo:`${m}-${String(last).padStart(2,'0')}`, createdAt:Date.now(), clonedFrom:dec.id}));
      made.push(`${p} — ${monthNameAr(m)}`); }); });
  if(!anyDec) return;                 /* ننتظر حتى يُدخل سجل ديسمبر */
  state.qCloneFM26 = 1;
  try{ await saveState(); }catch(e){ console.warn('quran clone', e); }
  if(made.length){ try{ logAudit('migrate', {id:'', serial:'', title:'الأنشطة القرآنية'}, 'استنساخ ديسمبر 2026 إلى: ' + made.join('، '), true); }catch(e){}
    toast('استُنسخت بيانات ديسمبر إلى: ' + made.join('، ')); }
}
/* إعادة التسمية المعتمدة في النظام — مرة واحدة (للمدير)، تسمية فقط بلا حذف:
   مجال «حملات» ← «نبراس الحياة»، مسار «حملات» ← «دورة تدريبية»، مسار «التعلم باللعب» ← «الفعاليات الحركية» */
async function actMigrateNames(){
  if(currentRole!=='admin' || state.actNamesV>=1 || !(state.orders||[]).length) return;
  if(typeof __readFailed!=='undefined' && __readFailed) return;
  const log = [];
  const byN = (arr, n)=>(arr||[]).find(x=>actNorm(x.name)===actNorm(n));
  /* إن وُجد الاسم الجديد مسبقًا: تُنقل الطلبات إليه ويبقى السجل القديم كما هو (لا يُحذف) */
  const ren = (arr, froms, to, label, key)=>froms.forEach(fn=>{ const x = byN(arr, fn); if(!x) return; const y = byN(arr, to);
    if(!y){ log.push(`${label} «${x.name}» ← «${to}»`); x.name = to; return; }
    let m = 0; (state.orders||[]).forEach(o=>{ if(o[key]===x.id){ o[key] = y.id; m++; } });
    (state.fields||[]).forEach(f=>{ if(key==='programTypeId' && Array.isArray(f.paths) && f.paths.includes(x.id)){ f.paths = f.paths.filter(id=>id!==x.id); if(!f.paths.includes(y.id)) f.paths.push(y.id); } });
    log.push(`${label} «${x.name}»: نُقل ${m} طلبًا إلى «${to}» (السجل القديم باقٍ)`); });
  ren(state.fields, ['حملات','الحملات'], 'نبراس الحياة', 'مجال', 'fieldId');
  ren(state.programTypes, ['حملات','الحملات'], 'دورة تدريبية', 'مسار', 'programTypeId');
  ren(state.programTypes, ['التعلم باللعب'], 'الفعاليات الحركية', 'مسار', 'programTypeId');
  (state.fields||[]).forEach(f=>{ if(Array.isArray(f.activities)) f.activities = f.activities.map(a=>actNorm(a)===actNorm('التعلم باللعب') ? 'الفعاليات الحركية' : a); });
  let n = 0; (state.orders||[]).forEach(o=>{ if(o.actProgram && /^(ال)?حملات$/.test(actNorm(o.actProgram))){ o.actProgram = 'نبراس الحياة'; n++; } });
  if(n) log.push(`${n} طلبًا من «حملات» إلى «نبراس الحياة»`);
  /* بند الإحصائية «التعلم باللعب» يبقى يلتقط المسار بعد تسميته الجديدة */
  (state.statItems||[]).forEach(it=>{ if(it.id==='st7' && typeof it.kw==='string' && !/الفعاليات الحركية/.test(it.kw)) it.kw = it.kw.replace(/[،,\s]*$/,'') + '،الفعاليات الحركية،فعاليات حركية'; });
  state.actNamesV = 1;
  try{ await saveState(); }catch(e){ console.warn('act names', e); }
  if(log.length) try{ logAudit('migrate', {id:'', serial:'', title:'نوع النشاط'}, 'إعادة تسمية: ' + log.join('، '), true); }catch(e){}
}
(function(){
  if(typeof autoOnLogin!=='function') return;
  const _a = autoOnLogin;
  autoOnLogin = async function(){ const r = await _a.apply(this, arguments); setTimeout(async ()=>{ await actMigrateOnce(); await actMigrateNames(); await quranCloneFebMar2026(); }, 2500); return r; };
})();

/* ── خانة نوع النشاط في نموذج الطلب: قائمتان منسدلتان (النوع ← البرنامج) ── */
/* ── صيغة البرنامج: الصيغ المعتمدة لكل مسار (الطلابية) أو برنامج (العامة والنوعية) ── */
const ACT_FORMATS = {
  student:{
    'فرسان التحدي':['مسابقات','تحدي معرفي','مسابقة ثقافية ومهارية','مسابقة قرآنية'],
    'بقيمي أسمو':['ورش تدريبية','مخيم / رحلات','زيارة ميدانية','خاطرة إيمانية','كلمات إيمانية','لقاء تربوي','مبادرة تطوعية'],
    'الفعاليات الحركية':['فعاليات حركية / ألعاب تربوية','مسابقة حركية','يوم مفتوح'],
    'دورة تدريبية':['دورة تدريبية','ورشة تدريبية','ورشة مهارية','برنامج تدريبي'],
    'لغتي هويتي':['مسرحية / عرض مسرحي','أمسية ثقافية','معرض','جلسة حوارية / نقاش'],
    'رمضاني غير':['برنامج رمضاني','إفطار صائم','موعظة'],
    'جيل المبادرة / التطوع':['حملة توعوية','محاضرة توعوية','محتوى توعوي (منشورات / مقاطع)'],
    'مدارك':['درس علمي','حلقة نقاش','ندوة'],
    'صحبة':['لقاء تربوي','جلسة حوارية / نقاش','خاطرة إيمانية'],
  },
  general:{
    'المصلى المتنقل':['المصلى المتنقل','كلمات إيمانية','موعظة'],
    'أواصر':['لقاء تربوي أخوي','تحديات رياضية','مسابقات حركية وثقافية','جلسة إيمانية'],
    'ملتقى المربين':['لقاء تربوي','ندوة','محاضرة توعوية','جلسة حوارية / نقاش'],
    'أخرى':['ملتقى','مهرجان','حفل تكريم','إفطار صائم','برنامج رمضاني','بث مباشر / لقاء عن بُعد','محتوى توعوي (منشورات / مقاطع)','حملة توعوية','معرض'],
  },
  special:{
    'الرحيق':['دورة علمية','درس علمي','برنامج تدريبي'],
    'روح':['حلقات قرآن'],
    'الدورات القرآنية الصيفية والربيعية':['حلقات الحفظ والمراجعة','تأمل أسماء الله الحسنى','جوائز تحفيزية'],
  }
};
/* مسارات كل نشاط طلابي — حين لا يطابق المسارُ المختار مسارًا معتمدًا */
const ACT_FMT_FIELD = {
  'ثقافي تنافسي':['فرسان التحدي'], 'نبراس الحياة':['دورة تدريبية'], 'البرامج القيمية':['بقيمي أسمو','صحبة'],
  'البرامج القيمية الترفيهية':['الفعاليات الحركية','فرسان التحدي','بقيمي أسمو'],
  'ثقافي إجتماعي صحي':['بقيمي أسمو','جيل المبادرة / التطوع'],
  'ثقافي تطويري معرفي':['لغتي هويتي','مدارك','رمضاني غير','جيل المبادرة / التطوع','دورة تدريبية'],
};
/* كلمات الاقتراح التلقائي من العنوان */
const ACT_FMT_KW = [
  ['مسابقة ثقافية ومهارية',/مسابق.*(ثقاف|مهار)/], ['مسابقة قرآنية',/مسابق.*(قران|حفظ|تلاو)|(قران|حفظ).*مسابق/], ['مسابقة حركية',/مسابق.*حرك|حرك.*مسابق/],
  ['تحدي معرفي',/تحدي|تحديات/], ['مسابقات',/مسابق|دوري/],
  ['مخيم / رحلات',/رحله|رحلات|مخيم/], ['زيارة ميدانية',/زياره|زيارات/], ['يوم مفتوح',/يوم مفتوح/],
  ['فعاليات حركية / ألعاب تربوية',/حركي|العاب|لعب/], ['مسرحية / عرض مسرحي',/مسرح/], ['أمسية ثقافية',/امسيه/], ['معرض',/معرض/],
  ['إفطار صائم',/افطار/], ['برنامج رمضاني',/رمضان/], ['حفل تكريم',/تكريم/], ['مهرجان',/مهرجان/], ['ملتقى',/ملتقي/],
  ['حلقات قرآن',/حلق.*(قران|تحفيظ)|تحفيظ/], ['برنامج تجويد',/تجويد|تلاوه/], ['دورة قرآنية مكثفة',/دوره.*قران|قران.*مكثف/],
  ['ورشة مهارية',/ورش.*مهار/], ['ورشة تدريبية',/ورشه|ورش/], ['دورة علمية',/دوره علميه|دوره شرعيه/], ['دورة تدريبية',/دوره/], ['برنامج تدريبي',/تدريب/],
  ['ندوة',/ندوه/], ['درس تربوي',/درس تربوي/], ['لقاء أخوي',/اخوي|اخويه/], ['محاضرة توعوية',/محاضر/], ['درس علمي',/درس/], ['حلقة نقاش',/حلقه نقاش/], ['جلسة حوارية / نقاش',/حوار|نقاش/],
  ['حملة توعوية',/حمله/], ['مبادرة تطوعية',/مبادر|تطوع|حفظ النعمه/], ['لقاء تربوي',/لقاء/],
  ['خاطرة إيمانية',/خاطر/], ['كلمات إيمانية',/كلمه|كلمات/], ['موعظة',/موعظ/],
  ['بث مباشر / لقاء عن بُعد',/بث|عن بعد|زووم|تيمز/], ['محتوى توعوي (منشورات / مقاطع)',/منشور|مقاطع|محتوي/], ['المصلى المتنقل',/مصلي/],
];
const ACT_FMT_ALL = [...new Set(Object.values(ACT_FORMATS).flatMap(m=>Object.values(m).flat()))];
function actFmtGuess(title, allowed){
  const t = actNorm(title); if(!t) return '';
  for(const [f, re] of ACT_FMT_KW) if(re.test(t) && (!allowed || allowed.includes(f))) return f;
  return '';
}
/* ── مكتبة الصيغ لكل برنامج/مسار: state.fmtLib[key] = [أسماء]؛ تبدأ من التوزيع المعتمد أعلاه
   المفتاح: student|<المسار المعتمد أو النشاط>  /  general|<البرنامج>  /  special|<البرنامج> ── */
function fmtKey(type, prog, pathName){
  if(!type) return '';
  if(type==='student'){
    const pk = pathName ? actPathName({__pn:pathName}) : '';
    const k = pk && pk!=='بلا مسار' ? (Object.keys(ACT_FORMATS.student).find(x=>actNorm(x)===actNorm(pk)) || pk) : actCanonProg('student', prog);
    return 'student|' + k;
  }
  return type + '|' + actCanonProg(type, prog);
}
const fmtKeyName = key => String(key||'').split('|').slice(1).join('|');
function fmtDefault(key){
  const t = key.split('|')[0], k = fmtKeyName(key);
  if(t==='student'){ if(ACT_FORMATS.student[k]) return ACT_FORMATS.student[k].slice();
    return [...new Set((ACT_FMT_FIELD[k]||[]).flatMap(x=>ACT_FORMATS.student[x]||[]))]; }
  return ((ACT_FORMATS[t]||{})[k] || []).slice();
}
/* تحديث المكتبات المحفوظة مرة واحدة بالتوزيع الجديد (مع إبقاء ما أضافه المستخدم بنفسه) */
const FMT_LIB_V = 3;
function fmtLibUpgrade(){
  if((state.fmtLibV||0) >= FMT_LIB_V) return false;
  const v = state.fmtLibV||0, L = state.fmtLib;
  if(L && v < 2){
    const OLD = {'student|فرسان التحدي':['مسابقات','تحدي معرفي','مسابقة إلكترونية','مسابقة قرآنية'],
      'general|أواصر':['لقاء تربوي','فعاليات حركية / ألعاب تربوية','درس تربوي','لقاء أخوي'],
      'special|الدورات القرآنية الصيفية والربيعية':['حلقات قرآن','دورة قرآنية مكثفة','برنامج تجويد','مسابقة قرآنية','حفل تكريم'],
      'student|بقيمي أسمو':['مخيم / رحلات','زيارة ميدانية','خاطرة إيمانية','كلمات إيمانية','لقاء تربوي','مبادرة تطوعية']};
    Object.keys(OLD).forEach(k=>{ const cur = L[k]; if(!Array.isArray(cur)) return;
      L[k] = [...new Set(fmtDefault(k).concat(cur.filter(x=>!OLD[k].includes(x))))]; });
  }
  /* v3: بقيمي أسمو «ورشة تدريبية» ← «ورش تدريبية»؛ فرسان التحدي: حذف «مسابقة إلكترونية» ودمج الثقافية والمهارية */
  const REN = {'student|بقيمي أسمو':{'ورشة تدريبية':'ورش تدريبية'},
               'student|فرسان التحدي':{'مسابقة ثقافية':'مسابقة ثقافية ومهارية','مسابقة مهارية':'مسابقة ثقافية ومهارية'}};
  const DROP = {'student|فرسان التحدي':['مسابقة إلكترونية']};
  if(L) Object.keys(REN).forEach(k=>{ if(!Array.isArray(L[k])) return;
    L[k] = [...new Set(L[k].filter(x=>!(DROP[k]||[]).includes(x)).map(x=>REN[k][x]||x))]; });
  /* الطلبات المسجّلة بهذه الأسماء تتبع الاسم الجديد */
  (state.orders||[]).forEach(o=>{ const f = fmtsOf(o); if(!f.length) return; const k = fmtOrderKey(o), R = REN[k]; if(!R) return;
    const nf = [...new Set(f.map(x=>R[x]||x))]; if(nf.join('|')!==f.join('|')){ o.programFormats = nf; o.programFormat = nf[0]; } });
  state.fmtLibV = FMT_LIB_V; return true;
}
function fmtLib(key){ fmtLibUpgrade(); const L = state.fmtLib || {}; return Array.isArray(L[key]) ? L[key].slice() : fmtDefault(key); }
function fmtSetLib(key, arr){ state.fmtLib = Object.assign({}, state.fmtLib||{}, {[key]:[...new Set(arr.filter(Boolean))]}); }
function fmtsOf(o){ return Array.isArray(o.programFormats) && o.programFormats.length ? o.programFormats : (o.programFormat ? [o.programFormat] : []); }
function fmtOrderKey(o){ const a = actOf(o); return fmtKey(a.type, a.prog, (state.programTypes.find(p=>p.id===o.programTypeId)||{}).name || ''); }
/* عدد مرات استخدام كل صيغة لكل مفتاح — من الطلبات المحفوظة */
function fmtUsageAll(){
  const U = {};
  (state.orders||[]).forEach(o=>{ const f = fmtsOf(o); if(!f.length || (typeof isLiveOrder==='function' && !isLiveOrder(o) && o.status!=='done')) return;
    const k = fmtOrderKey(o); const u = U[k] = U[k] || {}; f.forEach(x=>{ u[x] = (u[x]||0) + 1; }); });
  return U;
}
/* الصيغ المرتبة: الأكثر استخدامًا أولًا ثم ترتيب المكتبة */
function fmtSorted(key, U){ const u = (U||{})[key] || {}, L = fmtLib(key); return L.map((x,i)=>[x,i]).sort((a,b)=>(u[b[0]]||0)-(u[a[0]]||0) || a[1]-b[1]).map(x=>x[0]); }
const fmtCanEdit = ()=> ['admin','user'].includes(typeof currentRole!=='undefined' ? currentRole : '');
/* صيغ الطلب للتقارير: المختارة، وإلا المقترحة من العنوان (للطلبات القديمة) */
function actFmtOf(o){ const f = fmtsOf(o); if(f.length) return f; const g = actFmtGuess(o.title); return [g || 'غير محدد']; }
function actFormProgs(type){ const t = ACT_TYPES.find(x=>x.id===type); return t ? (t.progs || ACT_STUDENT_FIELDS) : []; }
function actFieldByName(n){ const k = actNorm(n).replace(/ي/g,''); return state.fields.find(f=>actNorm(f.name).replace(/ي/g,'')===k); }
function actFormCellHtml(editing){
  const cur = editing ? actOf(editing) : null;
  return `<tr><td colspan="5" id="f_actCell"><div class="act-row">
    <div class="act-col"><label for="f_actType">${icon('layoutGrid',13)} نوع النشاط</label>
      <select id="f_actType"><option value="">-- اختر نوع النشاط --</option>${ACT_TYPES.map(t=>`<option value="${t.id}" ${cur&&cur.type===t.id?'selected':''}>${t.name}</option>`).join('')}</select></div>
    <div class="act-col"><label for="f_actProg">${icon('list',13)} النشاط</label>
      <select id="f_actProg" ${cur?'':'disabled'}><option value="">-- اختر النوع أولًا --</option></select></div>
  </div>
  <div class="fmt-box" id="f_fmtBox" hidden>
    <div class="fmt-head">${icon('layoutGrid',13)} <b>البرامج المقدمة</b><span class="fmt-for" id="f_fmtFor" hidden></span><span class="fmt-tip">اختر برنامجًا أو أكثر — الأكثر استخدامًا يأتي أولًا</span></div>
    <div class="fmt-chips" id="f_fmtMain"></div>
    <button type="button" class="fmt-more" id="f_fmtMoreBtn">${icon('chevronDown',12)} صيغ أخرى</button>
    <div class="fmt-chips fmt-rest" id="f_fmtRest" hidden></div>
  </div><p class="helper act-hint" id="f_actHint"></p></td></tr>`;
}
function actFormWire(editing){
  const tSel = document.getElementById('f_actType'), pSel = document.getElementById('f_actProg'), hint = document.getElementById('f_actHint');
  if(!tSel || !pSel) return;
  const fEl = document.getElementById('f_field');
  let touched = !!(editing && editing.actType), syncing = false;
  const fill = (type, prog, keepOld)=>{
    tSel.value = type || '';
    const L = actFormProgs(type);
    pSel.disabled = !type;
    pSel.innerHTML = type ? `<option value="">-- اختر النشاط --</option>` + L.map(p=>`<option ${p===prog||(prog&&actNorm(p).replace(/ي/g,'')===actNorm(prog).replace(/ي/g,''))?'selected':''}>${escapeHtml(p)}</option>`).join('')
                          : `<option value="">-- اختر النوع أولًا --</option>`;
    if(keepOld && type && prog && !pSel.value && L.length){ /* طلب قديم ببرنامج خارج القائمة: نُبقيه ظاهرًا */
      pSel.insertAdjacentHTML('beforeend', `<option selected>${escapeHtml(prog)}</option>`); }
    hint.textContent = '';
  };
  /* الطلابية: النشاط = مجال المبادرة (تزامن في الاتجاهين) */
  /* المجال صار يُحدَّد من «اسم النشاط / البرنامج» (مجالات الوزارة) — لم يعد النشاط يغيّر المجال */
  const toField = ()=>{ if(state.goalsV || tSel.value!=='student' || !fEl) return; const f = actFieldByName(pSel.value); if(f && fEl.value!==f.id){ syncing=true; fEl.value = f.id; fEl.dispatchEvent(new Event('change')); syncing=false; } };
  const guess = ()=>{
    if(touched || syncing) return;
    const o = { title:(document.getElementById('f_title')||{}).value, fieldId:fEl?fEl.value:'',
      programTypeId:(document.getElementById('f_ptype')||{}).value, schoolId:(document.getElementById('f_school')||{}).value };
    const g = actGuess(o); fill(g.type, g.prog);
  };
  tSel.addEventListener('change', ()=>{ touched = true; fill(tSel.value, null); });
  pSel.addEventListener('change', ()=>{ touched = true; toField(); });
  if(fEl) fEl.addEventListener('change', ()=>{ if(syncing) return;
    if(tSel.value==='student'){ if(state.goalsV) return; const f = state.fields.find(x=>x.id===fEl.value); if(f) fill('student', f.name); } else guess(); });
  ['f_title','f_ptype','f_school'].forEach(id=>{ const el = document.getElementById(id); if(el) el.addEventListener('change', guess); });
  if(editing){ const c = actOf(editing); fill(c.type, c.prog, true); } else fill('', null);
  /* صيغة البرنامج: أزرار تتعلّم — صيغ البرنامج/المسار أولًا (الأكثر استخدامًا)، ثم «صيغ أخرى» */
  const box = document.getElementById('f_fmtBox');
  if(box){
    const ptEl = document.getElementById('f_ptype'), tEl = document.getElementById('f_title');
    const mainEl = document.getElementById('f_fmtMain'), restEl = document.getElementById('f_fmtRest'), forEl = document.getElementById('f_fmtFor');
    const sel = new Set(editing ? fmtsOf(editing) : []);
    if(fmtLibUpgrade()) try{ saveState(); }catch(e){}
    let fTouched = sel.size > 0, U = fmtUsageAll();
    const keyNow = ()=> fmtKey(tSel.value, pSel.value, ptEl ? (state.programTypes.find(p=>p.id===ptEl.value)||{}).name : '');
    window.__fmtSel = ()=>({key:keyNow(), list:[...sel]});
    const chip = (f, on, n, del)=>`<button type="button" class="fmt-chip${on?' on':''}" data-f="${escapeHtml(f)}">${on?icon('check',11)+' ':''}${escapeHtml(f)}${n?`<small>${n}</small>`:''}${del?`<span class="fmt-x" data-x="${escapeHtml(f)}" title="حذف من صيغ هذا البرنامج">×</span>`:''}</button>`;
    const draw = ()=>{
      const key = keyNow();
      box.hidden = !key || !pSel.value;
      if(box.hidden) return;
      const main = fmtSorted(key, U), u = U[key] || {};
      if(!fTouched && !sel.size){ const g = actFmtGuess(tEl && tEl.value, main.length ? main : null); if(g) sel.add(g); }
      const extra = [...sel].filter(x=>!main.includes(x));        /* مختارة من «صيغ أخرى» تظهر هنا أيضًا */
      const all = [...new Set(ACT_FMT_ALL.concat(Object.values(state.fmtLib||{}).flat()))];
      mainEl.innerHTML = main.concat(extra).map(f=>chip(f, sel.has(f), u[f], fmtCanEdit() && main.includes(f))).join('')
        + (fmtCanEdit() ? `<span class="fmt-add"><button type="button" class="fmt-chip fmt-addbtn" id="f_fmtAdd">${icon('plus',11)} إضافة صيغة</button></span>` : '')
        + (!main.length && !extra.length && !fmtCanEdit() ? '<span class="helper">لا توجد صيغ لهذا البرنامج بعد — اختر من «صيغ أخرى».</span>' : '');
      restEl.innerHTML = all.filter(x=>!main.includes(x) && !sel.has(x)).map(f=>chip(f, false)).join('');
    };
    box.addEventListener('click', ev=>{
      const x = ev.target.closest('.fmt-x');
      if(x){ ev.stopPropagation(); const key = keyNow(), f = x.dataset.x, n = (U[key]||{})[f] || 0;
        if(n && !confirm(`الصيغة «${f}» مستخدمة في ${n} طلبًا لهذا البرنامج.\nحذفها يزيلها من القائمة فقط، وتبقى الطلبات السابقة كما هي. متابعة؟`)) return;
        fmtSetLib(key, fmtLib(key).filter(y=>y!==f)); sel.delete(f); saveState(); toast(`حُذفت «${f}» من صيغ ${fmtKeyName(key)}`); draw(); return; }
      if(ev.target.closest('#f_fmtAdd')){
        const wrap = ev.target.closest('.fmt-add');
        wrap.innerHTML = `<input type="text" class="fmt-input" id="f_fmtNew" placeholder="اسم الصيغة ثم Enter" maxlength="40">`;
        const inp = wrap.querySelector('input'); inp.focus();
        const done = ()=>{ const v = inp.value.trim().replace(/\s+/g,' ');
          if(v){ const key = keyNow(); fmtSetLib(key, fmtLib(key).concat([v])); sel.add(v); fTouched = true; saveState(); toast(`أُضيفت «${v}» إلى صيغ ${fmtKeyName(key)}`); }
          draw(); };
        inp.addEventListener('keydown', e=>{ if(e.key==='Enter'){ e.preventDefault(); done(); } if(e.key==='Escape'){ inp.value=''; done(); } });
        inp.addEventListener('blur', done, {once:true});
        return; }
      const c = ev.target.closest('.fmt-chip[data-f]');
      if(c){ const f = c.dataset.f; fTouched = true; sel.has(f) ? sel.delete(f) : sel.add(f); draw(); }
    });
    document.getElementById('f_fmtMoreBtn').onclick = ()=>{ restEl.hidden = !restEl.hidden; };
    [tSel, pSel, ptEl, fEl].forEach(el=>{ if(el) el.addEventListener('change', ()=>setTimeout(draw, 0)); });
    /* تغيّر العنوان يُطلق عند مغادرة الحقل — نؤخّر الاقتراح حتى لا يضيع نقر المستخدم على زر صيغة */
    if(tEl) tEl.addEventListener('change', ()=>setTimeout(()=>{ if(!fTouched){ const before = [...sel].join('|'); sel.clear(); draw(); if([...sel].join('|')===before) return; } }, 300));
    draw();
  }
}
function actFormRead(){
  const tSel = document.getElementById('f_actType'), pSel = document.getElementById('f_actProg');
  if(!tSel || !tSel.value) return null;
  const r = {actType:tSel.value, actProgram:(pSel && pSel.value) || 'أخرى'};
  const F = typeof window.__fmtSel==='function' ? window.__fmtSel() : null;
  if(F && F.list.length){
    r.programFormats = F.list; r.programFormat = F.list[0];
    /* التعلّم: الصيغة المختارة من «صيغ أخرى» تنضم لصيغ هذا البرنامج للمرات القادمة */
    if(F.key){ const L = fmtLib(F.key); const add = F.list.filter(x=>!L.includes(x)); if(add.length) fmtSetLib(F.key, L.concat(add)); }
  }
  return r;
}

/* ── تقرير «نوع النشاط»: تجميع البرامج تحت الأنواع الثلاثة ── */
function actReportData(list, from, to){
  const stat = o => ({ events:1, days:daysCount(o.date, orderEnd(o)),
    hours:computeHours(o.timeFrom, o.timeTo, o.date, o.dateTo), people:Number(o.participantsCount)||0 });
  /* موقع كل طلب في الشجرة، مع دمج المسارات المتشابهة وجعل كل مسار ومجال في مكان واحد فقط */
  const LOC = actLocate(list);
  const T = ACT_TYPES.map(t=>({id:t.id, name:t.name, progs:new Map(), list:[]}));
  list.forEach(o=>{ const a = LOC.get(o.id); const g = T.find(x=>x.id===a.type) || T[0];
    g.list.push(o); const p = g.progs.get(a.prog) || {name:a.prog, list:[]}; p.list.push(o); g.progs.set(a.prog, p); });
  const sum = (L)=>{ const r = {events:0, days:0, hours:0, people:0}; L.forEach(o=>{ const s=stat(o); r.events++; r.days+=s.days; r.hours+=s.hours; r.people+=s.people; });
    r.hours = Math.round(r.hours*10)/10; r.trainers = trCount(L); r.places = new Set(L.map(o=>o.schoolId).filter(Boolean)).size; return r; };
  /* سجلات الأنشطة القرآنية (روح والرحيق) تدخل تحت الأنشطة النوعية — الطلاب بالعدد الأكبر */
  const Q = typeof quranAgg==='function' ? quranAgg(from, to) : null;
  const qByProg = {};
  if(Q && Q.records){
    (state.quranActivities||[]).forEach(x=>{ const s = x.dateFrom || (x.month?x.month+'-01':''), e = x.dateTo || s; if(!s || (from && e<from) || (to && s>to)) return;
      const k = /رحيق/.test(x.programName||'') ? 'الرحيق' : (/روح/.test(x.programName||'') ? 'روح' : (x.programName||'أخرى'));
      const b = qByProg[k] = qByProg[k] || {students:0, teachers:0, days:0, recs:0};
      b.students = Math.max(b.students, Number(x.studentsCount)||0); b.teachers = Math.max(b.teachers, Number(x.teachersCount)||0); b.days += Number(x.execDays)||0; b.recs++; });
  }
  return T.map(g=>{
    const order = ACT_TYPES.find(t=>t.id===g.id).progs;
    /* تحت كل نشاط: المجال ← المسار */
    const nm = (arr,id,d)=>(arr.find(x=>x.id===id)||{}).name || d;
    const sub = L=>{ const fm = new Map();
      L.forEach(o=>{ const a = LOC.get(o.id), fn = a.field, pn = a.path;
        const f = fm.get(fn) || {name:fn, list:[], pm:new Map()}; f.list.push(o);
        const pp = f.pm.get(pn) || {name:pn, list:[]}; pp.list.push(o); f.pm.set(pn, pp); fm.set(fn, f); });
      const withPlaces = x=>{ if(x.name!=='بقيمي أسمو') return x.name;   /* مع ذكر مكان التنفيذ */
        const pm = new Map(); x.list.forEach(o=>{ const n = (typeof placeNameOf==='function' ? placeNameOf(o) : o.venue) || 'غير محدد'; pm.set(n, (pm.get(n)||0)+1); });
        return x.name + ' — مكان التنفيذ: ' + [...pm].sort((a,b)=>b[1]-a[1]).map(([n,c])=>c>1?`${n} (${c})`:n).join('، '); };
      return [...fm.values()].map(f=>({name:f.name, ...sum(f.list), paths:[...f.pm.values()].map(x=>({name:withPlaces(x), ...sum(x.list)})).sort((a,b)=>b.events-a.events)}))
        .sort((a,b)=>b.events-a.events); };
    let progs = [...g.progs.values()].map(p=>({name:p.name, ...sum(p.list), fields:sub(p.list)}));
    if(g.id==='special') Object.entries(qByProg).forEach(([k,b])=>{
      let p = progs.find(x=>x.name===k); if(!p){ p = {name:k, events:0, days:0, hours:0, people:0, trainers:0, places:0, fields:[]}; progs.push(p); }
      p.quran = b; p.days += b.days; p.people += b.students; p.trainers += b.teachers; });
    progs.sort((a,b)=> order ? (order.indexOf(a.name)<0?99:order.indexOf(a.name)) - (order.indexOf(b.name)<0?99:order.indexOf(b.name)) : b.events-a.events);
    const tot = sum(g.list);
    if(g.id==='special') Object.values(qByProg).forEach(b=>{ tot.days += b.days; tot.people += b.students; tot.trainers += b.teachers; });
    return {id:g.id, name:g.name, progs, tot};
  });
}

/* دمج المسارات في التقرير: كل مجموعة تُعرض باسم واحد */
const ACT_PATH_MERGE = [
  {to:'دورة تدريبية', re:/^(ال)?حملات$|دوره تدريبيه|نبراس الحياه/},
  {to:'فرسان التحدي', re:/فرسان التحدي|مواهب ومسابقات|مسابق|تنافس/},
  {to:'بقيمي أسمو', re:/بقيمي اسمو|حفظ النعمه/},
  {to:'الفعاليات الحركية', re:/التعلم باللعب|الفعاليات الحركيه/},
  {to:'لغتي هويتي', re:/لغتي هويتي/},
];
/* قواعد المسار من محتوى الطلب (للأنشطة الطلابية والشبابية):
   • رحلة، أو نشاط نُفِّذ خارج مكان الجهة الطالبة (له مكان تنفيذ)، أو «حفظ النعمة» ← بقيمي أسمو
   • كل ما فيه مسابقة أو تنافس ← فرسان التحدي                                                 */
function actPathRule(o){
  const fld = (state.fields.find(f=>f.id===o.fieldId)||{}).name || '';
  const pth = (state.programTypes.find(p=>p.id===o.programTypeId)||{}).name || '';
  const body = actNorm([o.title, o.activities, o.notes].filter(Boolean).join(' '));
  if(/حفظ النعمه|رحله|رحلات/.test(body) || String(o.venue||'').trim() || /بقيمي اسمو/.test(actNorm(pth))) return 'بقيمي أسمو';
  if(/مسابق|تنافس/.test(actNorm([o.title, pth, fld].join(' ')))) return 'فرسان التحدي';
  return null;
}
function actPathName(o){
  const n = o.__pn || (state.programTypes.find(p=>p.id===o.programTypeId)||{}).name || '';
  if(!n) return 'بلا مسار';
  const k = actNorm(n); const m = ACT_PATH_MERGE.find(x=>x.re.test(k));
  return m ? m.to : n.trim();
}
/* يحدد لكل طلب: نوع النشاط والنشاط والمجال والمسار في التقرير.
   • نوع النشاط يبقى كما في الطلب (لا ينتقل طلب من نوع إلى آخر).
   • النشاط يُسمّى بأسماء القائمة المعتمدة (مثل «ثقافي تطويري معرفي»)، والمسار الذي اسمه نشاط في القائمة (مثل «حملات») يوضع تحت ذلك النشاط.
   • داخل كل نوع: المسار تحت المجال الذي يتكرر معه أكثر، والمجال تحت النشاط الذي يتكرر معه أكثر،
     فلا يتكرر مسار ولا مجال في أكثر من مكان، وتُجمع أعداده كلها في موضعه. */
function actCanonProg(type, prog){
  const L = actFormProgs(type); if(!prog) return 'أخرى';
  if(type==='student' && actIsNabras(prog)) return 'نبراس الحياة';
  const k = actNorm(prog).replace(/ي/g,'');
  return L.find(x=>actNorm(x).replace(/ي/g,'')===k) || (type==='student' ? prog : (L.includes(prog) ? prog : 'أخرى'));
}
function actLocate(list){
  const base = new Map();
  list.forEach(o=>{ const a = actOf(o);
    const b = {type:a.type, prog:actCanonProg(a.type, a.prog), field:(state.fields.find(f=>f.id===o.fieldId)||{}).name || 'بلا مجال', path:actPathName(o)};
    /* الطلابية: المجال في هذا التقرير هو النشاط نفسه (مجالات الوزارة تُعرض في «ملخص مجال المبادرة») */
    if(a.type==='student' && ACT_STUDENT_FIELDS.some(x=>actNorm(x)===actNorm(b.prog))) b.field = b.prog;
    if(b.type==='student'){
      if(actIsNabras(b.field)) b.field = 'نبراس الحياة';
      const r = actPathRule(o);
      if(r) b.path = r;
      else if(b.prog==='نبراس الحياة' || b.field==='نبراس الحياة') b.path = 'دورة تدريبية';   /* كل برامج الحملات ← نبراس الحياة / دورة تدريبية */
    }
    base.set(o.id, b); });
  const SEP = '\u0001';
  const top = m => { const r = {}; m.forEach((cnt,key)=>{ const i = key.lastIndexOf(SEP); const k = key.slice(0,i), v = key.slice(i+1); if(!r[k] || cnt > r[k].c) r[k] = {v, c:cnt}; }); const o = {}; Object.keys(r).forEach(k=>o[k]=r[k].v); return o; };
  const cnt = (fn)=>{ const m = new Map(); base.forEach(b=>{ const k = fn(b); if(k) m.set(k, (m.get(k)||0)+1); }); return top(m); };
  /* المسار ← المجال الأكثر تكرارًا معه (داخل نفس النوع) */
  const pathHome = cnt(b=> b.path==='بلا مسار' ? null : b.type+'|'+b.path+SEP+b.field);
  base.forEach(b=>{ const h = pathHome[b.type+'|'+b.path]; if(h) b.field = h; });
  /* المجال ← النشاط الأكثر تكرارًا معه — للطلابية فقط (فيها النشاط هو المجال).
     في العامة والنوعية النشاط مختار صراحةً (أواصر، المصلى المتنقل…) فلا يُغيَّر وإن اشتركا في مجال */
  const fieldHome = cnt(b=> b.type!=='student' || b.field==='بلا مجال' ? null : b.type+'|'+b.field+SEP+b.prog);
  base.forEach(b=>{ if(b.type!=='student') return; const h = fieldHome[b.type+'|'+b.field]; if(h) b.prog = h; });
  /* مسار اسمه نشاط في القائمة (مثل «حملات») يوضع تحت ذلك النشاط */
  base.forEach(b=>{ const L = actFormProgs(b.type); const k = actNorm(b.path).replace(/ي/g,'');
    const m = L.find(x=>actNorm(x).replace(/ي/g,'')===k); if(m && m!==b.prog){ b.prog = m; b.field = m; } });
  /* نبراس الحياة: مساره «دورة تدريبية» — في موضع واحد تحته */
  base.forEach(b=>{ if(b.type==='student' && b.path==='دورة تدريبية'){ b.prog = 'نبراس الحياة'; b.field = 'نبراس الحياة'; } });
  return base;
}
/* صفوف التقرير الهرمي: نوع النشاط ← النشاط ← المجال ← المسار
   (في الأنشطة الطلابية النشاط هو المجال نفسه، فلا يتكرر مستوى المجال) */
function actFlatRows(D){
  const out = [];
  D.forEach(g=>{
    out.push({lv:0, name:g.name, r:g.tot, id:g.id});
    g.progs.forEach(p=>{
      out.push({lv:1, name:p.name, r:p, quran:p.quran});
      (p.fields||[]).forEach(f=>{
        const same = actNorm(f.name).replace(/ي/g,'')===actNorm(p.name).replace(/ي/g,'');
        if(!same) out.push({lv:2, name:f.name, r:f, kind:'المجال'});
        f.paths.forEach(x=>{ if(same && actNorm(x.name).replace(/ي/g,'')===actNorm(p.name).replace(/ي/g,'')) return; out.push({lv:same?2:3, name:x.name, r:x, kind:'المسار'}); });
      });
    });
  });
  return out;
}

/* ── الإعدادات: «صيغ البرامج» — لكل برنامج/مسار أزرار صيغه، إضافة وحذف ── */
function renderFmtTab(body){
  const U = fmtUsageAll(), can = fmtCanEdit();
  const keys = [];
  ACT_TYPES.forEach(t=>{
    const names = t.id==='student' ? Object.keys(ACT_FORMATS.student) : (t.progs||[]);
    const extra = Object.keys(state.fmtLib||{}).concat(Object.keys(U)).filter(k=>k.startsWith(t.id+'|')).map(fmtKeyName);
    [...new Set(names.concat(extra))].forEach(n=>keys.push([t, t.id+'|'+n]));
  });
  body.innerHTML = `<div class="card"><h3 style="margin-top:0;">${icon('layoutGrid',16)} صيغ البرامج</h3>
    <p class="helper">لكل برنامج أو مسار صيغه التي تظهر أولًا في نموذج الطلب (الأكثر استخدامًا في المقدمة). الرقم الصغير = عدد مرات الاستخدام.
    الحذف يزيل الصيغة من القائمة فقط، ولا يغيّر الطلبات السابقة.</p>
    ${ACT_TYPES.map(t=>`<div class="fmt-sec"><div class="fmt-sec-t">${icon(t.ic,14)} ${t.name}</div>
      ${keys.filter(([tt])=>tt.id===t.id).map(([,k])=>{ const u = U[k]||{};
        return `<div class="fmt-row" data-k="${escapeHtml(k)}"><div class="fmt-row-n">${escapeHtml(fmtKeyName(k))}</div><div class="fmt-chips">
          ${fmtSorted(k, U).map(f=>`<span class="fmt-chip on">${escapeHtml(f)}${u[f]?`<small>${u[f]}</small>`:''}${can?`<span class="fmt-x" data-x="${escapeHtml(f)}" title="حذف">×</span>`:''}</span>`).join('') || '<span class="helper">لا صيغ</span>'}
          ${can?`<input type="text" class="fmt-input" placeholder="+ صيغة جديدة ثم Enter" maxlength="40">`:''}</div></div>`; }).join('')}</div>`).join('')}
    ${can?`<div style="margin-top:12px;"><button class="btn btn-outline btn-sm" id="fmt_reset">${icon('refresh',13)} استعادة التوزيع المعتمد</button></div>`:''}</div>`;
  if(!can) return;
  body.querySelectorAll('.fmt-row').forEach(row=>{
    const k = row.dataset.k;
    row.addEventListener('click', ev=>{ const x = ev.target.closest('.fmt-x'); if(!x) return;
      const f = x.dataset.x, n = (U[k]||{})[f]||0;
      if(n && !confirm(`«${f}» مستخدمة في ${n} طلبًا. حذفها من القائمة فقط؟`)) return;
      fmtSetLib(k, fmtLib(k).filter(y=>y!==f)); saveState(); renderFmtTab(body); });
    const inp = row.querySelector('.fmt-input');
    if(inp) inp.addEventListener('keydown', e=>{ if(e.key!=='Enter') return; e.preventDefault(); const v = inp.value.trim().replace(/\s+/g,' ');
      if(v){ fmtSetLib(k, fmtLib(k).concat([v])); saveState(); renderFmtTab(body); } });
  });
  const r = document.getElementById('fmt_reset');
  if(r) r.onclick = ()=>{ if(!confirm('استعادة صيغ كل البرامج إلى التوزيع المعتمد؟ (الصيغ المضافة يدويًا ستُزال من القوائم، والطلبات لا تتغير)')) return;
    state.fmtLib = {}; saveState(); renderFmtTab(body); };
}

/* ══ أسماء الأنشطة / البرامج المعتمدة: المجال والهدف من النشاط ══
   [الأسماء المطابقة (أولها الاسم المعتمد)، المجال، الهدف] */
const ACT_GOALS = [
  [['وطني مسؤوليتي'], 'أنشطة الهوية الوطنية', 'تعزيز الهوية الوطنية والانتماء للوطن'],
  [['لغتي هويتي (جيل يقرأ)','لغتي هويتي','جيل يقرأ'], 'أنشطة المدارك الأدبية', 'غرس وتعزيز حب اللغة العربية والقراءة'],
  [['جيل المبادرة / التطوع','جيل المبادرة','التطوع'], 'أنشطة العمل التطوعي', 'تعزيز المسؤوليات المجتمعية والمدنية'],
  [['التعلم باللعب','الفعاليات الحركية'], 'أنشطة القيم التربوية', 'اعتزاز الفرد بنفسه واكتشاف المواهب والطاقات'],
  [['فرسان التحدي','فرسان التحدي / مسابقات ذهنية','مسابقات ذهنية','فرسان التحدي مسابقات ذهنية'], 'أنشطة القيم التربوية', 'خلق جو من التنافس واكتشاف المواهب'],
  [['رمضان غيرني','رمضاني غير','رمضان غيرني'], 'الأنشطة الدينية', 'تعزيز الروح الإيمانية والاستفادة من مواسم الطاعات'],
  [['مدرسة بلا تنمر'], 'الأنشطة الاجتماعية', 'تعزيز العلاقات الاجتماعية واحترام الآخرين'],
  [['بقيمي أسمو'], 'أنشطة القيم التربوية', 'تعزيز القيم الأخلاقية وتمكينها في حياتهم'],
  [['حفظ النعمة'], 'الأنشطة الاجتماعية', 'غرس وتعزيز الحفاظ على النعم وشكرها'],
  [['نبراس الحياة - الإبحار الآمن','نبراس الحياة الإبحار الآمن','الإبحار الآمن'], 'الأنشطة الاجتماعية', 'وقاية الطلاب من الانحرافات الفكرية والسلوكية'],
];
const goalNorm = n => actNorm(String(n||'')).replace(/[\/\-–()]/g,' ').replace(/\s+/g,' ').trim();
/* هدف اسم النشاط/البرنامج: المحفوظ عليه، وإلا من الجدول المعتمد */
function ptGoal(pt){
  if(!pt) return '';
  if(pt.goal) return pt.goal;
  const n = goalNorm(pt.name), r = ACT_GOALS.find(([ns])=>ns.some(x=>goalNorm(x)===n));
  return r ? r[2] : '';
}
/* مرة واحدة (للمدير): إضافة المجالات وربط أسماء الأنشطة/البرامج بها مع الهدف — إضافة وربط فقط، بلا حذف */
async function actGoalsMigrate(){
  if(currentRole!=='admin' || (state.goalsV||0) >= 2) return;
  if(typeof __readFailed!=='undefined' && __readFailed) return;
  state.fields = state.fields || []; state.programTypes = state.programTypes || [];
  /* تثبيت روابط كل مجال كقائمة صريحة (لا بالاسم) حتى لا يعود الربط القديم بعد تغيير الأسماء */
  state.fields.forEach(x=>{ if(!Array.isArray(x.paths)) x.paths = (typeof fPaths==='function' ? fPaths(x) : []).slice(); });
  const log = [];
  const fieldBy = name=>{ let f = state.fields.find(x=>goalNorm(x.name)===goalNorm(name));
    if(!f){ f = {id:uid(), name, paths:[]}; state.fields.push(f); log.push(`مجال جديد «${name}»`); }
    if(!Array.isArray(f.paths)) f.paths = (typeof fPaths==='function' ? fPaths(f).slice() : []);
    return f; };
  ACT_GOALS.forEach(([names, fname, goal])=>{
    const f = fieldBy(fname);
    let pts = state.programTypes.filter(p=>names.some(x=>goalNorm(x)===goalNorm(p.name)));
    if(!pts.length){ const p = {id:uid(), name:names[0]}; state.programTypes.push(p); pts = [p]; log.push(`اسم نشاط جديد «${names[0]}»`); }
    pts.forEach(p=>{
      p.goal = goal;
      /* الربط بمجاله فقط: يُزال من قوائم المجالات الأخرى حتى يُختار مجاله تلقائيًا */
      state.fields.forEach(x=>{ if(x!==f){ const cur = Array.isArray(x.paths) ? x.paths : (typeof fPaths==='function' ? fPaths(x) : []);
        if(cur.includes(p.id)) x.paths = cur.filter(id=>id!==p.id); } });
      if(!f.paths.includes(p.id)) f.paths.push(p.id);
      log.push(`«${p.name}» ← ${fname}`); });
  });
  state.goalsV = 2; state.fieldMetaV = Math.max(1, state.fieldMetaV||0);   /* لا يُعاد ربط المجالات القديمة بالأسماء بعد الآن */
  try{ await saveState(); }catch(e){ console.warn('goals', e); }
  try{ logAudit('migrate', {id:'', serial:'', title:'أسماء الأنشطة / البرامج'}, 'ربط بالمجالات والأهداف: ' + log.join('، '), true); }catch(e){}
  try{ if(currentPage==='newOrder' || currentPage==='settings') render(); }catch(e){}
}
(function(){
  if(typeof autoOnLogin!=='function') return;
  const _a = autoOnLogin;
  autoOnLogin = async function(){ const r = await _a.apply(this, arguments); setTimeout(()=>{ actGoalsMigrate(); }, 3500); return r; };
})();

/* مرة واحدة (بطلب المستخدم): حذف الأسماء المكررة في «اسم النشاط / البرنامج» — تُنقل طلباتها إلى الاسم الواحد ثم يُحذف المكرر.
   مثال: «فرسان التحدي / مسابقات ذهنية» و«مسابقات ذهنية» و«فرسان التحدي» ← «فرسان التحدي» */
async function actPathDedupe(){
  if(currentRole!=='admin' || !state.goalsV || (state.ptDedupV||0) >= 1) return;
  if(typeof __readFailed!=='undefined' && __readFailed) return;
  (state.fields||[]).forEach(x=>{ if(!Array.isArray(x.paths)) x.paths = (typeof fPaths==='function' ? fPaths(x) : []).slice(); });
  const P = state.programTypes || [], log = [];
  const groups = [];
  ACT_GOALS.forEach(([names])=>{ const g = P.filter(p=>names.some(x=>goalNorm(x)===goalNorm(p.name))); if(g.length) groups.push([names[0], g]); });
  /* أسماء متطابقة تمامًا خارج الجدول */
  const seen = new Map(); P.forEach(p=>{ if(groups.some(([,g])=>g.includes(p))) return; const k = goalNorm(p.name); (seen.get(k) || seen.set(k, []).get(k)).push(p); });
  seen.forEach(g=>{ if(g.length>1) groups.push([g[0].name, g]); });
  const used = id=>(state.orders||[]).filter(o=>o.programTypeId===id).length;
  groups.forEach(([canon, g])=>{
    if(g.length<2){ if(g[0].name!==canon){ log.push(`«${g[0].name}» ← «${canon}»`); g[0].name = canon; } return; }
    const keep = g.slice().sort((a,b)=>(goalNorm(b.name)===goalNorm(canon)) - (goalNorm(a.name)===goalNorm(canon)) || used(b.id)-used(a.id))[0];
    const goal = g.map(p=>p.goal).find(Boolean);
    g.filter(p=>p!==keep).forEach(d=>{
      let n = 0; (state.orders||[]).forEach(o=>{ if(o.programTypeId===d.id){ o.programTypeId = keep.id; n++; } });
      (state.fields||[]).forEach(f=>{ if(Array.isArray(f.paths) && f.paths.includes(d.id)){ f.paths = f.paths.filter(x=>x!==d.id); if(!f.paths.includes(keep.id)) f.paths.push(keep.id); } });
      (state.catalog||[]).forEach(c=>{ if(c.programTypeId===d.id) c.programTypeId = keep.id; });
      log.push(`حُذف «${d.name}» (${n} طلبًا نُقلت إلى «${canon}»)`); });
    state.programTypes = state.programTypes.filter(p=>p===keep || !g.includes(p));
    keep.name = canon; if(goal && !keep.goal) keep.goal = goal;
  });
  /* كل اسم معتمد مرتبط بمجال الوزارة فقط */
  ACT_GOALS.forEach(([names, fname, goal])=>{
    const pt = (state.programTypes||[]).find(p=>names.some(x=>goalNorm(x)===goalNorm(p.name))); if(!pt) return;
    const mf = (state.fields||[]).find(f=>goalNorm(f.name)===goalNorm(fname)); if(!mf) return;
    if(!pt.goal) pt.goal = goal;
    (state.fields||[]).forEach(f=>{ if(f!==mf && Array.isArray(f.paths) && f.paths.includes(pt.id)) f.paths = f.paths.filter(x=>x!==pt.id); });
    if(!mf.paths.includes(pt.id)) mf.paths.push(pt.id); });
  state.ptDedupV = 1;
  try{ await saveState(); }catch(e){ console.warn('dedupe', e); }
  if(log.length) try{ logAudit('migrate', {id:'', serial:'', title:'أسماء الأنشطة / البرامج'}, 'توحيد المكرر: ' + log.join('، '), true); }catch(e){}
}
(function(){
  if(typeof autoOnLogin!=='function') return;
  const _a = autoOnLogin;
  autoOnLogin = async function(){ const r = await _a.apply(this, arguments); setTimeout(async ()=>{ await actGoalsMigrate(); await actPathDedupe(); try{ if(currentPage==='newOrder') render(); }catch(e){} }, 4200); return r; };
})();

/* ══ الفترات: من الأصغر إلى الأكبر (يوم ← أسبوع ← شهر ← سنة)، و«إلى» تُحسب تلقائيًا من «من» حسب نوع الفترة ══ */
function perIso(d){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function perAutoTo(g, from){
  if(!from) return '';
  const d = new Date(from+'T00:00:00'), y = d.getFullYear(), m = d.getMonth();
  if(g==='day') return from;
  if(g==='week'){ const e = new Date(d); e.setDate(d.getDate()+6); return perIso(e); }
  if(g==='month') return perIso(new Date(y, m+1, 0));
  if(g==='quarter') return perIso(new Date(y, Math.floor(m/3)*3+3, 0));
  if(g==='year') return `${y}-12-31`;
  return '';
}
/* نوع الفترة لكل اختيار جاهز */
const PER_GRAN = {today:'day', week:'week', month:'month', prev:'month', lastMonth:'month', quarter:'quarter', year:'year'};

/* مرة واحدة (بطلب المستخدم): الطلبات الطلابية السابقة المرتبطة بـ«البرامج القيمية» ← «بقيمي أسمو»،
   وبـ«ثقافي تنافسي» ← «فرسان التحدي»، مع مجال الاسم المعتمد (لا تُمس الطلبات التي لها اسم نشاط معتمد) */
async function actLegacyToMinistry(){
  if(currentRole!=='admin' || !state.goalsV || (state.legacyMinV||0) >= 1) return;
  if(typeof __readFailed!=='undefined' && __readFailed) return;
  const P = state.programTypes||[], F = state.fields||[];
  const ptBy = n=>P.find(p=>goalNorm(p.name)===goalNorm(n));
  const mfOf = pt=>{ const r = ACT_GOALS.find(([ns])=>ns.some(x=>goalNorm(x)===goalNorm(pt.name))); return r ? F.find(f=>goalNorm(f.name)===goalNorm(r[1])) : null; };
  const isMin = id=>{ const p = P.find(x=>x.id===id); return !!(p && ACT_GOALS.some(([ns])=>ns.some(x=>goalNorm(x)===goalNorm(p.name)))); };
  const MAP = [['البرامج القيمية', 'بقيمي أسمو'], ['ثقافي تنافسي', 'فرسان التحدي']];
  const cnt = {};
  (state.orders||[]).forEach(o=>{
    if(isMin(o.programTypeId)) return;
    const a = actOf(o); if(a.type!=='student') return;
    const fn = (F.find(f=>f.id===o.fieldId)||{}).name || '';
    const row = MAP.find(([src])=>goalNorm(a.prog)===goalNorm(src) || goalNorm(o.actProgram||'')===goalNorm(src) || goalNorm(fn)===goalNorm(src));
    if(!row) return;
    const pt = ptBy(row[1]); if(!pt) return;
    const mf = mfOf(pt);
    o.programTypeId = pt.id; if(mf) o.fieldId = mf.id; if(!o.goal && pt.goal) o.goal = pt.goal;
    cnt[row[1]] = (cnt[row[1]]||0) + 1;
  });
  state.legacyMinV = 1;
  try{ await saveState(); }catch(e){ console.warn('legacy', e); }
  const msg = Object.entries(cnt).map(([k,n])=>`${n} طلبًا ← «${k}»`).join('، ');
  if(msg){ try{ logAudit('migrate', {id:'', serial:'', title:'أسماء الأنشطة / البرامج'}, 'ربط الطلبات السابقة: ' + msg, true); }catch(e){} toast('رُبطت الطلبات السابقة: ' + msg); }
}
(function(){
  if(typeof autoOnLogin!=='function') return;
  const _a = autoOnLogin;
  autoOnLogin = async function(){ const r = await _a.apply(this, arguments); setTimeout(()=>{ actLegacyToMinistry(); }, 6000); return r; };
})();
