/* اختبارات منصة مساري — تُشغَّل بـ node tests/run-tests.js */
'use strict';
const path = require('path');
const load = f => require(path.join(__dirname, '..', 'public', 'js', f));

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ FAIL: ' + name); } };

/* ═══ 1) محرك التخطيط ═══ */
console.log('\n[1] محرك التخطيط (planner.js)');
const PL = load('planner.js');
const DATA = load('data.js').MasariData;

ok(PL.DAYS.length === 5 && PL.DAYS[0] === 'الأحد', 'خمسة أيام عمل تبدأ بالأحد');
ok(PL.hourLabel(8) === '8 ص' && PL.hourLabel(13) === '1 م' && PL.hourLabel(17) === '5 م', 'تنسيق الساعات ص/م');
ok(PL.slotLabel(10) === '10–11', 'تسمية الفترة الساعية');
ok(PL.AR(15) === '١٥' && PL.AR('12–18') === '١٢–١٨', 'أرقام عربية');

const courses = DATA.demoCourses();
const cands = PL.candidateCourses(courses);
const codes = cands.candidates.map(c => c.code);
ok(codes.includes('IT201') && codes.includes('IT310') && codes.includes('IT320'), 'المتطلبات المجتازة/المسجلة تفتح الترشيح');
ok(!codes.includes('IT305') && !codes.includes('IT401'), 'مع متطلب متبقٍ (غير مجتاز) → لا يُرشح');
ok(!codes.includes('IT420'), 'IT420 مستبعد (متطلبه IT305 غير مجتاز)');
ok(!codes.includes('IT220'), 'المسجل حاليًا لا يُرشح');
ok(!codes.includes('IT102'), 'المجتاز لا يُرشح');
ok(cands.skipped.some(x => x.code === 'IT420' && x.why.includes('متطلب')), 'سبب الاستبعاد مسجل وواضح');

const mand = { '0-2': 'mandatory' }; // الأحد، الفترة الثالثة (10–11) شرط أساسي
const bank = PL.buildSectionBank(cands.candidates, mand, []);
ok(bank.IT201.length >= 1 && bank.IT201.length <= 3, 'شعب مولدة لكل مقرر (1–3)');
const noMandViol = Object.values(bank).flat().every(sec => sec.slots.every(sl => { for (let h = sl.start; h < sl.start + sl.len; h++) { if (sl.day === 0 && h === 10) return false; } return true; }));
ok(noMandViol, 'لا شعبة مولدة تقع في شرط أساسي');

const constraints = { goal: 'progress', minHours: 12, maxHours: 16, blocked: mand, preferences: new Set(['تقليل أيام الحضور']), maxGap: 'ساعتان' };
const gen = PL.generateSchedules(courses, constraints, []);
ok(gen.options.length >= 1 && gen.options.length <= 3, 'توليد 1–3 بدائل (' + gen.options.length + ')');
ok(gen.options[0].rec === true && gen.options[0].name === 'الأسرع تقدمًا في الخطة', 'البديليات بأسمائها المعتمدة والتوصية للأسرع');
gen.options.forEach((o, i) => {
  ok(o.hours >= 12 && o.hours <= 16, `بديل ${i + 1}: الساعات ${o.hours} ضمن النطاق`);
  const noConflict = !PL.hasInternalConflict(o.items);
  const noMandViol = o.items.every(it => !PL.violatesMandatory(it.section, PL.mandatorySet(mand)));
  ok(o.withinHours && noConflict && noMandViol, `بديل ${i + 1}: الساعات ضمن النطاق، لا تعارض، لا مخالفة أساسية`);
  ok(o.rulesCount >= 4, `بديل ${i + 1}: عدد الشروط ${o.rulesCount}/6`);
});
const distinct = new Set(gen.options.map(o => o.items.map(x => x.section.id).sort().join('|')));
ok(distinct.size === gen.options.length, 'البدائل الثلاثة مختلفة فعليًا');
const recHasReason = gen.options.every(o => o.reason && o.reason.length > 10);
ok(recHasReason, 'كل بديل مرفق بسبب مقنع');

// قيود مستحيلة → أقرب بديل مع سبب
const impossible = PL.generateSchedules(courses, { goal: 'light', minHours: 23, maxHours: 24, blocked: mand, preferences: new Set(), maxGap: '' }, []);
ok(impossible.options.length === 0 && impossible.cause.length > 5, 'حالة الاستحالة: لا بديلات وسبب واضح (nearest=' + !!impossible.nearest + ')');

// استبدال شعبة — كشف التعارض
const opt = gen.options[0];
const sch = { items: opt.items.map(it => ({ course: it.course, section: it.section })) };
const other = opt.items[1];
const clashSec = { id: 'X1', courseCode: opt.items[0].course.code, number: '99', room: 'قاعة', estimated: false, slots: JSON.parse(JSON.stringify(other.section.slots)) };
const chk = PL.checkSectionReplacement(sch, opt.items[0].course.code, clashSec, constraints);
ok(chk.status === 'conflict' && chk.canApply === false, 'كشف تعارض الاستبداد ومنع الاعتماد');
const mandSec = { id: 'X2', courseCode: opt.items[0].course.code, number: '98', room: 'قاعة', estimated: false, slots: [{ day: 0, start: 10, len: 2 }] };
const chk2 = PL.checkSectionReplacement(sch, opt.items[0].course.code, mandSec, constraints);
ok(chk2.status === 'mandatory' && chk2.canApply === false, 'كشف مخالفة الشرط الأساسي ومنع الاعتماد');
const validAlt = bank[opt.items[0].course.code].find(s => s.id !== opt.items[0].section.id);
if (validAlt) {
  const chk3 = PL.checkSectionReplacement(sch, opt.items[0].course.code, validAlt, constraints);
  ok(['valid', 'flexible'].includes(chk3.status) && chk3.checks.length === 5, 'فحص كامل من 5 بنود للاستبدال الصالح');
}
ok(PL.validateCustomSection({ courseCode: 'IT201', number: '5', room: '', slots: [{ day: 1, start: 8, len: 3 }] }) === '', 'قبول شعبة صحيحة (رسالة فارغة)');
ok(PL.validateCustomSection({ courseCode: 'IT201', number: '6', room: '', slots: [{ day: 1, start: 16, len: 2 }] }) !== '', 'رفض شعبة تمتد بعد نهاية اليوم');
ok(PL.gridFromItems(sch.items)['0-8'] !== undefined || Object.keys(PL.gridFromItems(sch.items)).length > 0, 'بناء شبكة الجدول');

/* ═══ 2) محلل PDF ═══ */
console.log('\n[2] محلل الخطة (pdf-parser.js)');
const PARSER = load('pdf-parser.js');
ok(PARSER.normalizeDigits('IT٢٠١ ٣ ساعات') === 'IT201 3 ساعات', 'تطبيع الأرقام العربية');
const parsed = PARSER.parseCoursesFromText(DATA.DEMO_PLAN_TEXT);
ok(parsed.length >= 18, 'استخراج كل مقررات النص التجريبي (' + parsed.length + ')');
const byCode = Object.fromEntries(parsed.map(c => [c.code, c]));
ok(byCode.IT101 && byCode.IT101.academic === 'مجتاز', 'حالة مجتاز');
ok(byCode.IT220 && byCode.IT220.academic === 'مسجل حاليًا', 'حالة مسجل حاليًا');
ok(byCode.IT201 && byCode.IT201.academic === 'متبقٍ', 'حالة متبقٍ');
ok(byCode.IT190 && byCode.IT190.academic === 'غير معادل', 'حالة غير معادل');
ok(byCode.MATH101 && byCode.MATH101.hours === 4, 'قراءة الساعات (4)');
ok(byCode.IT101.verify === 'مؤكدة', 'سطر واضح = مؤكدة');
const p2 = PARSER.parseCoursesFromText('IT301 مشروع التخرج\nIT301 مشروع التخرج 3 متبقٍ');
ok(p2.length === 1 && p2[0].academic === 'متبقٍ', 'دمج المكرر واختيار الحالة الأوضح');
const p3 = PARSER.parseCoursesFromText('CS410 الذكاء الاصطناعي');
ok(p3.length === 1 && p3[0].verify === 'غير مؤكدة', 'بلا حالة = غير مؤكدة ولا تُبنى عليها جداول');
const p4 = PARSER.parseCoursesFromText('خطة بدون رموز مقررات إطلاقًا');
ok(p4.length === 0, 'نص بلا رموز = لا نتائج (يُظهر خطأ واضحًا للمستخدم)');

/* ═══ 3) قوالب الشاشات ═══ */
console.log('\n[3] قوالب الشاشات (screens.js)');
global.window = global.window || {};
global.window.MasariPlanner = PL;
global.window.MasariData = DATA;
eval(require('fs').readFileSync(path.join(__dirname, '..', 'public', 'js', 'screens.js'), 'utf8'));
const M = global.window.Masari || global.Masari;
const baseState = () => ({
  screen: '01', uploadStatus: 'empty', fileName: '', fileSize: '', consent: false, consentError: false, demoMode: false,
  analysisState: 'idle', analysisStep: 0, parseErrorText: '', courses: [], courseFilter: 'الكل', search: '',
  goal: '', goalError: '', minHours: 12, maxHours: 18, timeMode: 'mandatory', blocked: {}, preferences: new Set(), maxGap: 'ساعتان',
  customSections: [], generationState: 'idle', generationStep: 0, genResult: null, compareOpen: false, selectedOptionId: null,
  schedule: null, detailCheck: null, editCourseCode: null, editCandidateSectionId: null, editCheck: null, undoStack: [],
  scheduleUpdated: false, planName: 'خطة الفصل القادم', saved: false, savedPlanId: null, plans: [], draftAvailable: false, serverOn: false
});
const screens = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11'];
screens.forEach(id => {
  try { const html = M.SCREENS[id](baseState()); ok(typeof html === 'string' && html.includes('<'), `شاشة ${id} تُبنى بلا أخطاء (حالة فارغة)`); }
  catch (e) { ok(false, `شاشة ${id} انهارت: ${e.message}`); }
});
// حالات ممتلئة
const full = baseState();
full.courses = DATA.demoCourses(); full.goal = 'progress'; full.uploadStatus = 'demo'; full.consent = true;
full.analysisState = 'done'; full.generationState = 'done'; full.genResult = gen;
full.schedule = { items: gen.options[0].items, metrics: PL.evaluateOption(gen.options[0].items, constraints, courses), optionId: 'o1', optionName: 'x', nearest: false, cause: '' };
full.schedule.metrics = { ...full.schedule.metrics, warnings: [] };
full.editCourseCode = full.schedule.items[0].course.code;
full.plans = [{ id: 'p1', name: 'خطة تجريبية', goal: 'progress', updatedAt: Date.now(), schedule: full.schedule, courses: full.courses, constraints: { minHours: 12, maxHours: 18 } }];
[['04', 'مراجعة ممتلئة'], ['07', 'بدائل حقيقية'], ['08', 'تفاصيل جدول'], ['09', 'تعديل'], ['10', 'حفظ'], ['11', 'مكتبة خطط']].forEach(([id, label]) => {
  try { const html = M.SCREENS[id](full); ok(html.length > 500, `شاشة ${id} (${label}) تُبنى ببيانات حقيقية`); }
  catch (e) { ok(false, `شاشة ${id} (${label}) انهارت: ${e.message}`); }
});
// حالة no-match
const nm = baseState(); nm.generationState = 'done'; nm.genResult = { options: [], nearest: { items: gen.options[0].items, hours: 9, coursesCount: 2, days: 2, violatedCells: [{ day: 0, start: 10 }] }, cause: 'لا يمكن تحقيق الشرط الأساسي في الفترة المحددة.' };
try { const html = M.SCREENS['07'](nm); ok(html.includes('أقرب جدول متاح'), 'شاشة البدائل تعرض حالة «لا مطابقة + أقرب بديل»'); } catch (e) { ok(false, 'حالة no-match انهارت: ' + e.message); }

console.log(`\n═══ النتيجة: ${pass} ناجح / ${fail} فاشل ═══`);
process.exit(fail ? 1 : 0);
