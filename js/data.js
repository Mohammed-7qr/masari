/* Masari — البيانات الثابتة والملف التجريبي */
'use strict';
(function (root) {
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
  // فترات ساعية من 8 صباحًا حتى 5 مساءً (9 فترات)
  const TIMES = ['8–9', '9–10', '10–11', '11–12', '12–1', '1–2', '2–3', '3–4', '4–5'];

  const GOALS = [
    { v: 'progress', t: 'التقدم في الخطة الدراسية', d: 'أولوية للمقررات التي تفتح مقررات لاحقة وتُقرّبك من التخرج' },
    { v: 'balance', t: 'التوازن بين الدراسة والالتزامات', d: 'جدول مريح يحترم أوقاتك والفجوات' },
    { v: 'light', t: 'تخفيف العبء الدراسي', d: 'ساعات أقل وأيام حضور أخف هذا الفصل' }
  ];

  const PREF_LIST = [
    ['تقليل أيام الحضور', 'تجميع المحاضرات في أقل عدد ممكن من الأيام'],
    ['تقليل الفجوات بين المحاضرات', 'تقليل ساعات الانتظار بين محاضرات اليوم نفسه'],
    ['تفضيل الفترة الصباحية', 'محاضرات تبدأ مبكرًا ما أمكن'],
    ['تفضيل الفترة المسائية', 'محاضرات متأخرة ما أمكن']
  ];

  // نص خطة تجريبي — يمر على المستخرج الحقيقي نفسه
  const DEMO_PLAN_TEXT = `
الخطة الدراسية — بكالوريوس تقنية المعلومات (بيانات تجريبية)
الرقم الجامعي: 44XXXXX   المعدل التراكمي: 4.12   الساعات المجتازة: 62

المستوى الأول
IT101 مبادئ تقنية المعلومات 3 مجتاز
MATH101 التفاضل والتكامل 4 مجتاز
ENG101 اللغة الإنجليزية 3 مجتاز

المستوى الثاني
IT102 البرمجة بلغة جافا 3 مجتاز
IT110 أساسيات الحوسبة 3 مجتاز
MATH201 رياضيات متقطعة 3 مجتاز

المستوى الثالث
IT220 قواعد البيانات 3 مسجل حاليًا
IT210 هياكل البيانات 3 مجتاز
ENG102 الكتابة التقنية 3 مجتاز

المستوى الرابع
IT201 نظم التشغيل 3 متبقٍ
IT305 تقنيات الويب 3 متبقٍ
IT310 هندسة البرمجيات 3 متبقٍ
IT190 أسس الحوسبة السحابية 3 غير معادل

المستوى الخامس
IT320 تطبيقات قواعد البيانات 3 متبقٍ
IT330 أمن المعلومات 3 متبقٍ
IT350 شبكات الحاسب 3 متبقٍ

المستوى السادس
IT380 الوسائط المتعددة 3 متبقٍ
IT390 مهارات الاتصال 3 متبقٍ
IT420 مشروع الويب 3 متبقٍ
IT401 الذكاء الاصطناعي 3 متبقٍ
`.trim();

  // مقررات تجريبية جاهزة (مطابقة تمامًا للنص التجريبي أعلاه)
  function demoCourses() {
    return [
      { code: 'IT101', name: 'مبادئ تقنية المعلومات', hours: 3, academic: 'مجتاز', verify: 'مؤكدة', prerequisite: '—', opens: 'IT102', note: '' },
      { code: 'MATH101', name: 'التفاضل والتكامل', hours: 4, academic: 'مجتاز', verify: 'مؤكدة', prerequisite: '—', opens: 'MATH201', note: '' },
      { code: 'ENG101', name: 'اللغة الإنجليزية', hours: 3, academic: 'مجتاز', verify: 'مؤكدة', prerequisite: '—', opens: '—', note: '' },
      { code: 'IT102', name: 'البرمجة بلغة جافا', hours: 3, academic: 'مجتاز', verify: 'مؤكدة', prerequisite: 'IT101', opens: 'IT201، IT220', note: '' },
      { code: 'IT110', name: 'أساسيات الحوسبة', hours: 3, academic: 'مجتاز', verify: 'مؤكدة', prerequisite: '—', opens: '—', note: '' },
      { code: 'MATH201', name: 'رياضيات متقطعة', hours: 3, academic: 'مجتاز', verify: 'مؤكدة', prerequisite: 'MATH101', opens: '—', note: '' },
      { code: 'IT210', name: 'هياكل البيانات', hours: 3, academic: 'مجتاز', verify: 'مؤكدة', prerequisite: 'IT102', opens: '—', note: '' },
      { code: 'ENG102', name: 'الكتابة التقنية', hours: 3, academic: 'مجتاز', verify: 'مؤكدة', prerequisite: 'ENG101', opens: '—', note: '' },
      { code: 'IT220', name: 'قواعد البيانات', hours: 3, academic: 'مسجل حاليًا', verify: 'مؤكدة', prerequisite: 'IT102', opens: 'IT310، IT320', note: '' },
      { code: 'IT201', name: 'نظم التشغيل', hours: 3, academic: 'متبقٍ', verify: 'مؤكدة', prerequisite: 'IT102', opens: 'IT305، IT401', note: '' },
      { code: 'IT305', name: 'تقنيات الويب', hours: 3, academic: 'متبقٍ', verify: 'مؤكدة', prerequisite: 'IT201', opens: 'IT420', note: '' },
      { code: 'IT310', name: 'هندسة البرمجيات', hours: 3, academic: 'متبقٍ', verify: 'مؤكدة', prerequisite: 'IT220', opens: 'IT410', note: '' },
      { code: 'IT190', name: 'أسس الحوسبة السحابية', hours: 3, academic: 'غير معادل', verify: 'مؤكدة', prerequisite: '—', opens: '—', note: '' },
      { code: 'IT320', name: 'تطبيقات قواعد البيانات', hours: 3, academic: 'متبقٍ', verify: 'مؤكدة', prerequisite: 'IT220', opens: '—', note: '' },
      { code: 'IT330', name: 'أمن المعلومات', hours: 3, academic: 'متبقٍ', verify: 'مؤكدة', prerequisite: 'IT110', opens: '—', note: '' },
      { code: 'IT350', name: 'شبكات الحاسب', hours: 3, academic: 'متبقٍ', verify: 'مؤكدة', prerequisite: 'IT110', opens: '—', note: '' },
      { code: 'IT380', name: 'الوسائط المتعددة', hours: 3, academic: 'متبقٍ', verify: 'مؤكدة', prerequisite: '—', opens: '—', note: '' },
      { code: 'IT390', name: 'مهارات الاتصال', hours: 3, academic: 'متبقٍ', verify: 'مؤكدة', prerequisite: 'ENG102', opens: '—', note: '' },
      { code: 'IT420', name: 'مشروع الويب', hours: 3, academic: 'متبقٍ', verify: 'مؤكدة', prerequisite: 'IT305', opens: '—', note: '' },
      { code: 'IT401', name: 'الذكاء الاصطناعي', hours: 3, academic: 'متبقٍ', verify: 'مؤكدة', prerequisite: 'IT201', opens: '—', note: '' }
    ];
  }

  // متطلبات سابقة شائعة للخطة التجريبية (تُحقن بعد الاستخراج التجريبي)
  const DEMO_PREREQS = {
    IT201: { pre: 'IT102', opens: 'IT305، IT401' },
    IT305: { pre: 'IT201', opens: 'IT420' },
    IT310: { pre: 'IT220', opens: 'IT410' },
    IT220: { pre: 'IT102', opens: 'IT320، IT430' },
    IT320: { pre: 'IT220', opens: '—' },
    IT330: { pre: 'IT110', opens: '—' },
    IT350: { pre: 'IT110', opens: '—' },
    IT380: { pre: '—', opens: '—' },
    IT390: { pre: 'ENG102', opens: '—' },
    IT420: { pre: 'IT305', opens: '—' },
    IT401: { pre: 'IT201', opens: '—' },
    IT102: { pre: 'IT101', opens: 'IT201، IT220' },
    MATH201: { pre: 'MATH101', opens: '—' }
  };

  root.MasariData = { DAYS, TIMES, GOALS, PREF_LIST, DEMO_PLAN_TEXT, demoCourses, DEMO_PREREQS };
})(typeof self !== 'undefined' ? self : this);
