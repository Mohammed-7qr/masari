/* Masari — محرك المنصة: الحالة، التنقل، الإجراءات، المنطق الحقيقي الكامل */
'use strict';
const { SCREENS: SCR, escapeHTML: esc, icon: ic, NEEDS_REVIEW: NR } = window.Masari;
const PL = window.MasariPlanner;
const DATA = window.MasariData;
const STORE = window.MasariStore;
const PARSER = window.MasariParser;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const ROUTES = { '01': '', '02': 'upload', '03': 'analysis', '04': 'review', '05': 'goals', '06': 'generating', '07': 'options', '08': 'details', '09': 'edit', '10': 'save', '11': 'plans' };
const ROUTE_TO_ID = Object.fromEntries(Object.entries(ROUTES).map(([id, r]) => [r, id]));
const SCREEN_TITLES = { '01': 'مساري | إعداد جدولك الدراسي', '02': 'رفع الخطة الدراسية | مساري', '03': 'تحليل الخطة الدراسية | مساري', '04': 'مراجعة المقررات | مساري', '05': 'الهدف والقيود | مساري', '06': 'إعداد الجداول المقترحة | مساري', '07': 'الجداول المقترحة | مساري', '08': 'تفاصيل الجدول | مساري', '09': 'تعديل الجدول | مساري', '10': 'الحفظ والتصدير | مساري', '11': 'خططي المحفوظة | مساري' };

/* ─────────── الحالة ─────────── */
const freshState = () => ({
  screen: '01',
  uploadStatus: 'empty', fileName: '', fileSize: '', consent: false, consentError: false, demoMode: false, pdfFile: null, pastedText: '',
  analysisState: 'idle', analysisStep: 0, parseErrorText: '',
  courses: [], courseFilter: 'الكل', search: '',
  goal: '', goalError: '', minHours: 12, maxHours: 18, timeMode: 'mandatory', blocked: {}, preferences: new Set(), maxGap: 'ساعتان',
  customSections: [],
  generationState: 'idle', generationStep: 0, genResult: null,
  compareOpen: false, selectedOptionId: null,
  schedule: null, detailCheck: null,
  editCourseCode: null, editCandidateSectionId: null, editCheck: null, undoStack: [],
  scheduleUpdated: false, planName: 'خطة الفصل القادم', saved: false, savedPlanId: null,
  plans: [], draftAvailable: false, serverOn: false
});
let state = freshState();

const pendingCount = () => state.courses.filter(c => NR.includes(c.verify)).length;

/* ─────────── أدوات ─────────── */
const mq = window.matchMedia('(max-width: 860px)');
const applyViewportClass = () => document.documentElement.classList.toggle('mobile', mq.matches);
let timers = [];
function clearTimers() { timers.forEach(t => clearInterval(t) || clearTimeout(t)); timers = []; }

function toast(msg) {
  $('#toastText').textContent = msg;
  const el = $('#toast');
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 3600);
}
function downloadFile(name, mime, content) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ─────────── المسودة (حفظ تلقائي حقيقي) ─────────── */
let draftTimer = null;
function draftSnapshot() {
  return {
    v: 2, screen: state.screen === '03' || state.screen === '06' ? '01' : state.screen,
    uploadStatus: state.uploadStatus === 'valid' ? 'empty' : state.uploadStatus, fileName: state.fileName, consent: state.consent, demoMode: state.demoMode, pastedText: state.pastedText,
    analysisState: state.analysisState === 'running' ? 'idle' : state.analysisState,
    courses: state.courses, goal: state.goal, minHours: state.minHours, maxHours: state.maxHours, timeMode: state.timeMode,
    blocked: state.blocked, preferences: [...state.preferences], maxGap: state.maxGap, customSections: state.customSections,
    generationState: state.generationState === 'running' ? 'idle' : state.generationState,
    genResult: state.genResult ? { options: state.genResult.options, nearest: state.genResult.nearest, cause: state.genResult.cause, skipped: state.genResult.skipped, bank: state.genResult.bank, candidates: state.genResult.candidates } : null,
    selectedOptionId: state.selectedOptionId, schedule: state.schedule, scheduleUpdated: state.scheduleUpdated, planName: state.planName, saved: state.saved, savedPlanId: state.savedPlanId
  };
}
function saveDraft() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    if (state.courses.length || state.schedule) STORE.kvSet('draft', draftSnapshot());
  }, 400);
}
async function loadDraft() { return STORE.kvGet('draft', null); }
function restoreSnapshot(snap) {
  const keep = { plans: state.plans, serverOn: state.serverOn, draftAvailable: false };
  state = Object.assign(freshState(), {
    ...snap,
    preferences: new Set(snap.preferences || []),
    pdfFile: null, undoStack: [], editCheck: null, editCandidateSectionId: null, detailCheck: null,
    ...keep
  });
  if (state.schedule) recomputeDetailCheck();
}

/* ─────────── العرض والتنقل ─────────── */
function render(scrollTop = true) {
  const app = $('#app');
  app.innerHTML = SCR[state.screen](state);
  document.title = SCREEN_TITLES[state.screen] || SCREEN_TITLES['01'];
  applyViewportClass();
  if (scrollTop) { window.scrollTo(0, 0); const h = app.querySelector('h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
}
function rerender() { render(false); }

function navigate(id) {
  if (!SCR[id]) id = '01';
  state.screen = id;
  const route = ROUTES[id];
  const hash = route ? '#/' + route : '#/';
  if (location.hash !== hash) history.pushState(null, '', hash);
  render();
  saveDraft();
  if (id === '03' && state.analysisState === 'running') { /* التحليل يعمل بالفعل */ }
  if (id === '06' && state.generationState === 'running') { /* التوليد يعمل بالفعل */ }
}
window.addEventListener('popstate', () => routeFromHash());
function routeFromHash() {
  const raw = (location.hash || '#/').replace(/^#\/?/, '');
  const key = raw.split('?')[0].replace(/\/+$/, '');
  const id = ROUTE_TO_ID[key] || '01';
  state.screen = id;
  render(false);
}

/* ─────────── النوافذ المنبثقة ─────────── */
const modalLayer = () => $('#modalLayer');
const modalBox = () => $('#modalBox');
let lastFocus = null;
function openModal(html) {
  lastFocus = document.activeElement;
  modalBox().innerHTML = html;
  modalLayer().hidden = false;
  document.body.style.overflow = 'hidden';
  setTimeout(() => { const f = modalBox().querySelector('button,input,select,textarea,[tabindex]'); (f || modalBox()).focus(); }, 30);
}
function closeModal() { modalLayer().hidden = true; modalBox().innerHTML = ''; document.body.style.overflow = ''; if (lastFocus) lastFocus.focus({ preventScroll: true }); }
const modalShell = (title, body, actions) => `<div class="modal-head"><h2 id="modalTitle">${title}</h2><button class="icon-btn" data-action="close-modal" aria-label="إغلاق النافذة">${ic('x')}</button></div><div class="modal-body">${body}</div><div class="modal-foot">${actions}</div>`;

/* ─────────── اشتقاق «يفتح لاحقًا» من المتطلبات ─────────── */
function deriveOpens() {
  const map = {};
  state.courses.forEach(c => PL.prereqList(c).forEach(p => { (map[p] = map[p] || []).push(c.code); }));
  state.courses.forEach(c => { if (map[c.code] && map[c.code].length) c.opens = [...new Set(map[c.code])].join('، '); });
}

/* ─────────── التحليل الحقيقي ─────────── */
async function beginAnalysis() {
  state.analysisState = 'running'; state.analysisStep = 0; state.parseErrorText = '';
  navigate('03');
  const stageTicker = setInterval(() => { if (state.analysisState === 'running' && state.analysisStep < 3) { state.analysisStep++; if (state.screen === '03') rerender(); } }, 450);
  timers.push(stageTicker);
  try {
    let result;
    if (state.uploadStatus === 'demo' || (!state.pdfFile && state.pastedText)) {
      // نص تجريبي أو ملصوق — يمر على المحلل الحقيقي نفسه
      const text = state.uploadStatus === 'demo' ? DATA.DEMO_PLAN_TEXT : state.pastedText;
      await new Promise(r => setTimeout(r, 900));
      const courses = PARSER.parseCoursesFromText(text);
      if (!courses.length) { const e = new Error('NO_COURSES'); e.code = 'NO_COURSES'; throw e; }
      if (state.uploadStatus === 'demo') {
        courses.forEach(c => { const d = DATA.DEMO_PREREQS[c.code]; if (d) { c.prerequisite = d.pre; c.opens = d.opens; } });
      }
      result = { courses };
    } else if (state.pdfFile) {
      result = await PARSER.parsePlanPDF(state.pdfFile, n => { if (n > state.analysisStep) { state.analysisStep = n; if (state.screen === '03') rerender(); } });
    } else {
      const e = new Error('NO_FILE'); e.code = 'NO_FILE'; throw e;
    }
    if (state.analysisState !== 'running') return; // أُوقف
    state.courses = result.courses;
    deriveOpens();
    state.analysisStep = 3;
    clearInterval(stageTicker);
    state.analysisState = 'done';
    state.genResult = null; state.schedule = null; state.saved = false;
    rerender(); saveDraft();
  } catch (err) {
    clearInterval(stageTicker);
    if (state.analysisState !== 'running') return;
    state.analysisState = 'failed';
    const MAP = {
      NO_TEXT: 'يبدو أن الملف صورة ممسوحة دون طبقة نص — لا يمكن استخراجه. ارفع نسخة نصية من النظام الأكاديمي، أو استخدم «لصق نص الخطة»، أو الإدخال اليدوي.',
      NO_COURSES: 'قرأنا الملف لكن لم نجد رموز مقررات (مثل IT201) داخل نصه. تأكد أن الملف هو خطتك الدراسية، أو جرّب لصق نص الخطة.',
      PDF_OPEN_FAILED: 'تعذر فتح الملف — قد يكون تالفًا أو محميًا بكلمة مرور. جرّب نسخة أخرى.',
      PDFJS_MISSING: 'تعذر تحميل محرك قراءة PDF. تحقق من اتصالك أو أعد تحميل الصفحة، أو استخدم لصق النص/الإدخال اليدوي.',
      NO_FILE: 'لم يُحدد ملف للتحليل.'
    };
    state.parseErrorText = MAP[err.code] || 'حدث خطأ غير متوقع أثناء قراءة الملف. جرّب ملفًا آخر أو الإدخال اليدوي.';
    rerender();
  }
}

/* ─────────── توليد الجداول الحقيقي ─────────── */
function currentConstraints() {
  return { goal: state.goal, minHours: state.minHours, maxHours: state.maxHours, blocked: state.blocked, preferences: state.preferences, maxGap: state.maxGap };
}
function beginGeneration() {
  if (!state.goal) { state.goalError = 'اختر هدفًا'; rerender(); return; }
  if (state.minHours > state.maxHours) { rerender(); return; }
  if (pendingCount() > 0) { state.generationState = 'incomplete'; navigate('06'); return; }
  state.generationState = 'running'; state.generationStep = 0;
  state.genResult = null; state.saved = false;
  navigate('06');
  // حساب حقيقي فوري، والعرض متدرج للوضوح
  let result = null;
  try { result = PL.generateSchedules(state.courses, currentConstraints(), state.customSections); }
  catch (e) { result = { options: [], nearest: null, cause: 'حدث خطأ غير متوقع أثناء الحساب.' }; }
  let step = 0;
  const t = setInterval(() => {
    step++; state.generationStep = step;
    if (state.screen === '06') rerender();
    if (step >= 6) {
      clearInterval(t);
      if (state.generationState !== 'running') return;
      state.genResult = result;
      state.generationState = 'done';
      rerender(); saveDraft();
    }
  }, 300);
  timers.push(t);
}

/* ─────────── تحويل بديل إلى جدول قابل للتعديل ─────────── */
function optionToSchedule(o, extra = {}) {
  const items = o.items.map(it => ({ course: { ...it.course }, section: JSON.parse(JSON.stringify(it.section)) }));
  const metrics = PL.evaluateOption(items, currentConstraints(), state.courses);
  return { items, metrics, optionId: o.id || 'nearest', optionName: o.name || 'أقرب جدول متاح', nearest: !!o.nearest, cause: o.cause || '', ...extra };
}
function recomputeDetailCheck() {
  if (!state.schedule) { state.detailCheck = null; return; }
  const conflict = PL.hasInternalConflict(state.schedule.items);
  state.detailCheck = { critical: conflict ? `تداخل بين ${conflict[0].code} و${conflict[1].code} يوم ${PL.DAYS[conflict[0].day]} الساعة ${PL.hourLabel(conflict[0].start)}.` : null };
}
function selectOption(id) {
  const g = state.genResult; if (!g) return;
  const o = g.options.find(x => x.id === id); if (!o) return;
  state.selectedOptionId = id;
  state.schedule = optionToSchedule(o);
  state.scheduleUpdated = false; state.saved = false; state.undoStack = [];
  recomputeDetailCheck();
}

/* ─────────── حفظ الخطة ─────────── */
async function savePlanLocal() {
  const input = $('#planName');
  if (input && input.value.trim()) state.planName = input.value.trim();
  if (!state.schedule) { toast('لا يوجد جدول للحفظ.'); return; }
  const plan = {
    id: state.savedPlanId || STORE.newId(),
    name: state.planName,
    goal: state.goal,
    constraints: { ...currentConstraints(), preferences: [...state.preferences] },
    courses: state.courses,
    schedule: state.schedule,
    customSections: state.customSections,
    updatedAt: Date.now()
  };
  await STORE.savePlan(plan);
  state.saved = true; state.savedPlanId = plan.id;
  state.plans = await STORE.listPlans();
  STORE.kvSet('draft', draftSnapshot());
  rerender();
  toast(`حُفظت «${state.planName}» ${state.serverOn ? 'محليًا وعلى الخادم' : 'داخل متصفحك'}.`);
}

/* ─────────── ورقة الطباعة/ PDF ─────────── */
function buildPrintSheet() {
  const sch = state.schedule; if (!sch) return;
  const grid = PL.gridFromItems(sch.items);
  const m = sch.metrics;
  $('#printSheet').innerHTML = `
    <div class="psheet" dir="rtl">
      <header class="ps-head"><div><h1>مساري — ${esc(state.planName)}</h1><p>جدول الفصل الدراسي المقترح · طُبع في ${new Date().toLocaleDateString('ar-SA')}</p></div><span class="ps-brand">مساري | MASARI</span></header>
      <table class="ps-table"><thead><tr><th>الوقت</th>${PL.DAYS.map(d => `<th>${d}</th>`).join('')}</tr></thead><tbody>
      ${DATA.TIMES.map((t, ri) => `<tr><th>${t}</th>${PL.DAYS.map((d, di) => { const c = grid[`${di}-${ri + PL.DAY_START}`]; return `<td>${c && c.offset === 0 ? `<b>${esc(c.code)}</b><br><small>ش ${esc(c.section.number)}</small>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>
      <h2>المقررات</h2>
      <table class="ps-courses"><thead><tr><th>الرمز</th><th>المقرر</th><th>الساعات</th><th>الشعبة</th><th>المواعيد</th></tr></thead><tbody>
      ${sch.items.map(it => `<tr><td>${esc(it.course.code)}</td><td>${esc(it.course.name)}</td><td>${PL.AR(it.course.hours)}</td><td>${esc(it.section.number)}${it.section.estimated ? ' (تقديرية)' : ''}</td><td>${PL.sectionTimeText(it.section)}</td></tr>`).join('')}</tbody></table>
      <p class="ps-foot">الإجمالي: ${PL.AR(m.hours)} ساعة · ${PL.AR(m.coursesCount)} مقررات · ${PL.AR(m.days)} أيام حضور — مساري أداة مساندة ولا تُغني عن التسجيل عبر النظام الرسمي للجامعة.</p>
    </div>`;
}
function doPrint() {
  buildPrintSheet();
  document.body.classList.add('print-export');
  const done = () => document.body.classList.remove('print-export');
  window.addEventListener('afterprint', done, { once: true });
  window.print();
  setTimeout(done, 4000);
}
function advisorSummary() {
  const sch = state.schedule; if (!sch) return '';
  const m = sch.metrics;
  return `السلام عليكم، هذا ملخص جدولي الدراسي المقترح (أُعدّ عبر منصة مساري):\nالخطة: ${state.planName}\n` +
    sch.items.map(it => `• ${it.course.code} — ${it.course.name} (${it.course.hours} س) — شعبة ${it.section.number}${it.section.estimated ? ' تقديرية' : ''}: ${PL.sectionTimeText(it.section)}`).join('\n') +
    `\nالإجمالي: ${m.hours} ساعة · ${m.coursesCount} مقررات · ${m.days} أيام حضور.\nأرجو إفادتي بأي ملاحظات قبل التسجيل الرسمي. شكرًا لك.`;
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch { return false; } finally { ta.remove(); }
    return true;
  }
}

/* ─────────── النوافذ ─────────── */
function editCourseModal(index) {
  const c = state.courses[index]; if (!c) return;
  openModal(modalShell(`تعديل ${esc(c.code)}`, `
    <p class="muted" style="margin-top:0">طابق الحالة مع ما يظهر في ملف خطتك. سيوسم السجل «عُدلت يدويًا» بعد الحفظ.</p>
    <form id="editCourseForm"><input type="hidden" name="index" value="${index}">
      <fieldset style="border:0;padding:0;margin:0"><legend class="field-label" style="margin-bottom:8px">الحالة الأكاديمية</legend>
        <div class="radio-list" style="display:grid;gap:8px">${['مجتاز', 'مسجل حاليًا', 'متبقٍ', 'غير معادل'].map(v => `<label class="radio" style="border:1px solid var(--border-light);border-radius:10px;padding:12px 14px"><input type="radio" name="academic" value="${v}" ${c.academic === v ? 'checked' : ''}><span><b>${v}</b></span></label>`).join('')}</div>
      </fieldset>
      <div class="demo-grid-2" style="gap:12px;margin-top:14px">
        <div class="field"><label for="editHours">عدد الساعات</label><input class="input" id="editHours" name="hours" type="number" min="1" max="6" value="${c.hours}"></div>
        <div class="field"><label for="editPrereq">المتطلب السابق (رموز مفصولة بفاصلة)</label><input class="input mono" id="editPrereq" name="prerequisite" dir="ltr" style="text-align:right" placeholder="IT102, MATH201" value="${esc(c.prerequisite === 'غير مدخل' || c.prerequisite === '—' ? '' : c.prerequisite)}"></div>
      </div>
      <div class="field" style="margin-top:12px"><label for="editNote">ملاحظة (اختيارية)</label><textarea class="input" id="editNote" name="note" rows="2" placeholder="مثال: صححت من كشف الدرجات">${esc(c.note || '')}</textarea></div>
    </form>`,
    `<button class="btn secondary" data-action="close-modal">إلغاء</button><span class="spacer"></span><button class="btn primary" data-action="save-course-edit">${ic('check', 'sm')} حفظ التعديل</button>`));
}
function addCourseModal() {
  openModal(modalShell('إضافة مقرر يدويًا', `
    <p class="muted" style="margin-top:0">أدخل بيانات المقرر كما تظهر في خطتك — ستُضاف إلى قائمة المراجعة بحالة «عُدلت يدويًا».</p>
    <form id="addCourseForm" style="display:grid;gap:12px">
      <div class="demo-grid-2" style="gap:12px"><div class="field"><label for="newCode">رمز المقرر</label><input class="input mono" id="newCode" name="code" placeholder="IT330" required dir="ltr" style="text-align:right;text-transform:uppercase"></div>
      <div class="field"><label for="newHours">عدد الساعات</label><input class="input" id="newHours" name="hours" type="number" value="3" min="1" max="6" required></div></div>
      <div class="field"><label for="newName">اسم المقرر</label><input class="input" id="newName" name="name" placeholder="مثال: تفاعل الإنسان والحاسب" required></div>
      <div class="field"><label for="newStatus">الحالة</label><select class="input" id="newStatus" name="academic"><option>متبقٍ</option><option>مجتاز</option><option>مسجل حاليًا</option><option>غير معادل</option></select></div>
      <div class="field"><label for="newPrereq">المتطلب السابق (اختياري)</label><input class="input mono" id="newPrereq" name="prerequisite" dir="ltr" style="text-align:right" placeholder="IT201"></div>
    </form>`,
    `<button class="btn secondary" data-action="close-modal">إلغاء</button><span class="spacer"></span><button class="btn primary" data-action="save-new-course">${ic('plus', 'sm')} إضافة المقرر</button>`));
}
function courseMenuModal(index) {
  const c = state.courses[index]; if (!c) return;
  openModal(modalShell(`إجراءات ${esc(c.code)}`, `
    <div style="display:grid;gap:8px">
      <button class="btn secondary" data-action="edit-course" data-index="${index}" style="justify-content:flex-start">${ic('pencil', 'sm')} تعديل الحالة والمتطلبات</button>
      <button class="btn secondary" data-action="show-prereq" data-index="${index}" style="justify-content:flex-start">${ic('branch', 'sm')} عرض التفاصيل الأكاديمية</button>
      <button class="btn secondary" data-action="add-note" data-index="${index}" style="justify-content:flex-start">${ic('pencil', 'sm')} إضافة ملاحظة</button>
      <button class="btn danger" data-action="ask-delete-course" data-index="${index}" style="justify-content:flex-start">${ic('trash', 'sm')} حذف السجل</button>
    </div>`, `<button class="btn secondary" data-action="close-modal">إغلاق</button>`));
}
function prereqModal(index) {
  const c = state.courses[index]; if (!c) return;
  openModal(modalShell(`${esc(c.code)} — التفاصيل الأكاديمية`, `
    <dl class="kv"><dt>الاسم</dt><dd>${esc(c.name)}</dd><dt>الساعات</dt><dd>${PL.AR(c.hours)} ساعات</dd><dt>المتطلبات السابقة</dt><dd>${esc(c.prerequisite || '—')}</dd><dt>مقررات يفتحها لاحقًا</dt><dd>${esc(c.opens || '—')}</dd><dt>الحالة الأكاديمية</dt><dd>${esc(c.academic)}</dd><dt>حالة التحقق</dt><dd>${esc(c.verify)}</dd>${c.note ? `<dt>ملاحظتك</dt><dd>${esc(c.note)}</dd>` : ''}</dl>`,
    `<button class="btn primary" data-action="close-modal">إغلاق</button>`));
}
function noteModal(index) {
  const c = state.courses[index]; if (!c) return;
  openModal(modalShell(`ملاحظة على ${esc(c.code)}`, `<form id="noteForm"><input type="hidden" name="index" value="${index}"><div class="field"><label for="noteText">ملاحظتك</label><textarea class="input" id="noteText" name="note" rows="3" placeholder="تظهر لك فقط أثناء المراجعة">${esc(c.note || '')}</textarea></div></form>`,
    `<button class="btn secondary" data-action="close-modal">إلغاء</button><span class="spacer"></span><button class="btn primary" data-action="save-note">حفظ الملاحظة</button>`));
}
function deleteCourseModal(index) {
  const c = state.courses[index]; if (!c) return;
  openModal(modalShell('حذف السجل؟', `
    <div class="alert warning">${ic('alert')}<div><b>سيُحذف ${esc(c.code)} — ${esc(c.name)} نهائيًا من قائمة المراجعة.</b><br>لن يُستخدم هذا السجل في إعداد الجداول المقترحة. يمكنك إضافته يدويًا لاحقًا.</div></div>`,
    `<button class="btn secondary" data-action="close-modal">إلغاء</button><span class="spacer"></span><button class="btn danger-solid" data-action="delete-course" data-index="${index}">${ic('trash', 'sm')} حذف السجل</button>`));
}
function unconfirmedModal() {
  const pending = state.courses.filter(c => NR.includes(c.verify));
  openModal(modalShell('لا يمكن المتابعة بعد', `
    <div class="alert warning">${ic('alert', 'lg')}<div><b>${PL.AR(pending.length)} مقررات غير مؤكدة</b><br>ستستخدم المنصة البيانات المؤكدة فقط — أكّد كل حالة أو عدّلها قبل عرض الجداول المقترحة.</div></div>
    <p style="margin:14px 0 0;font-size:13px;color:var(--text-2)">بانتظار التأكيد: <b class="mono">${esc(pending.map(c => c.code).join('، '))}</b></p>`,
    `<button class="btn secondary" data-action="close-modal">العودة للمراجعة</button><span class="spacer"></span><button class="btn primary" data-action="confirm-all">${ic('check-circle', 'sm')} تأكيد الكل</button>`));
}
function confirmAllModal() {
  const pending = state.courses.filter(c => NR.includes(c.verify));
  openModal(modalShell('تأكيد جميع الحالات؟', `
    <div class="alert info">${ic('info', 'lg')}<div><b>ستُعتمد الحالات المستخرجة لـ ${PL.AR(pending.length)} مقررًا كما هي.</b><br>استخدم هذا الخيار فقط بعد مطابقتها بخطتك الأصلية: <b class="mono">${esc(pending.map(c => `${c.code} (${c.academic})`).join('، '))}</b></div></div>`,
    `<button class="btn secondary" data-action="close-modal">إلغاء</button><span class="spacer"></span><button class="btn primary" data-action="do-confirm-all">${ic('check', 'sm')} تأكيد الكل</button>`));
}
function helpModal() {
  openModal(modalShell('المساعدة', `
    <p style="margin-top:0">ابدأ برفع خطة PDF (أو الصق نصها)، ثم راجع كل مقرر غير مؤكد وحدد متطلباته السابقة، بعدها حدد هدفك وقيودك، واختر جدولًا مناسبًا وعدّله واحفظه.</p>
    <div class="alert info">${ic('info', 'sm')}<div>لل تجربة سريعة: من شاشة الرفع اختر «استخدام ملف تجريبي» — سيمر النص التجريبي على محرك الاستخراج الحقيقي نفسه.</div></div>
    <p style="margin-bottom:0" class="muted">لأي استفسار أكاديمي، تواصل مع مرشدك الأكاديمي — المنصة تساعدك على الإعداد، ولا تُغني عنه.</p>`,
    `<button class="btn primary" data-action="close-modal">إغلاق</button>`));
}
function privacyModal() {
  openModal(modalShell('كيف نستخدم بيانات الخطة؟', `
    <p style="margin-top:0">يُحلَّل ملفك داخل متصفحك عبر مكتبة PDF.js — لا يُرفع الملف ولا نصه إلى أي خادم، ولا يُطلب رقمك الجامعي.</p>
    <ul style="margin:0;padding-inline-start:20px;color:var(--text-2);font-size:13.5px;line-height:1.9"><li>لا يُشارك الملف مع أي جهة خارج متصفحك.</li><li>تُحفظ الخطط في قاعدة بيانات المتصفح (IndexedDB) على جهازك فقط.</li><li>عند تشغيل نسخة بخادم ذاتي الاستضافة، تُزامَن الخطط مع خادمك أنت — لا طرف ثالث.</li><li>يمكنك مسح كل شيء من إعدادات المتصفح في أي وقت.</li></ul>`,
    `<button class="btn primary" data-action="close-modal">فهمت</button>`));
}
function limitsModal() {
  openModal(modalShell('حدود النسخة الحالية', `
    <ul style="margin:0;padding-inline-start:20px;color:var(--text-2);font-size:13.5px;line-height:2">
      <li>الاستخراج من PDF نصي؛ الملفات الممسوحة ضوئيًا تحتاج لصق النص أو الإدخال اليدوي (لا يوجد OCR حاليًا).</li>
      <li>الشعب المقترحة تقديرية ما لم تُدخل شعب جامعتك الحقيقية من شاشة التعديل — مساري لا تتصل بأنظمة الجامعات.</li>
      <li>المنصة لا تسجل المقررات ولا تضمن توفر المقاعد ولا تُغني عن المرشد الأكاديمي.</li>
      <li>البيانات الافتراضية للعرض تجريبية وهمية بالكامل.</li>
    </ul>`,
    `<button class="btn primary" data-action="close-modal">فهمت</button>`));
}
function pasteTextModal() {
  openModal(modalShell('لصق نص الخطة الدراسية', `
    <p class="muted" style="margin-top:0">انسخ نص خطتك من النظام الأكاديمي (أو من ملف PDF عبر النسخ) والصقه هنا — سيُحلَّل بالمحلل الحقيقي نفسه.</p>
    <form id="pasteForm"><div class="field"><label for="pasteArea">نص الخطة</label><textarea class="input" id="pasteArea" name="text" rows="10" placeholder="مثال:&#10;IT201 نظم التشغيل 3 متبقٍ&#10;MATH101 التفاضل والتكامل 4 مجتاز">${esc(state.pastedText || '')}</textarea></div></form>`,
    `<button class="btn secondary" data-action="close-modal">إلغاء</button><span class="spacer"></span><button class="btn primary" data-action="analyze-pasted">${ic('search', 'sm')} تحليل النص</button>`));
}
function customSectionModal(code) {
  const hours = (state.courses.find(c => c.code === code) || {}).hours || 3;
  const startOpts = []; for (let h = PL.DAY_START; h < PL.DAY_END; h++) startOpts.push(`<option value="${h}">${PL.hourLabel(h)}</option>`);
  openModal(modalShell(`إدخال شعبة حقيقية — ${esc(code)}`, `
    <p class="muted" style="margin-top:0">أدخل الشعبة كما هي معلنة في جدول جامعتك. تُستخدم الشعب المدخلة في التوليد والفحص مباشرة.</p>
    <form id="customSectionForm" style="display:grid;gap:12px"><input type="hidden" name="code" value="${esc(code)}">
      <div class="demo-grid-2" style="gap:12px">
        <div class="field"><label for="csNumber">رقم الشعبة</label><input class="input mono" id="csNumber" name="number" required placeholder="204" dir="ltr" style="text-align:right"></div>
        <div class="field"><label for="csRoom">القاعة (اختياري)</label><input class="input" id="csRoom" name="room" placeholder="مبنى 7 · قاعة 114"></div>
      </div>
      <div class="slots-editor" id="slotsEditor">
        <div class="slot-row demo-grid-2" style="gap:12px">
          <div class="field"><label>اليوم</label><select class="input" name="day0">${PL.DAYS.map((d, i) => `<option value="${i}">${d}</option>`).join('')}</select></div>
          <div class="field"><label>من الساعة</label><select class="input" name="start0">${startOpts.join('')}</select></div>
          <div class="field"><label>المدة (ساعات)</label><select class="input" name="len0"><option value="1">1</option><option value="2" ${hours >= 3 ? 'selected' : ''}>2</option><option value="3">3</option></select></div>
        </div>
        <div class="slot-row demo-grid-2" style="gap:12px;margin-top:8px">
          <div class="field"><label>اليوم الثاني (اختياري)</label><select class="input" name="day1"><option value="-1">لا يوجد</option>${PL.DAYS.map((d, i) => `<option value="${i}">${d}</option>`).join('')}</select></div>
          <div class="field"><label>من الساعة</label><select class="input" name="start1">${startOpts.join('')}</select></div>
          <div class="field"><label>المدة (ساعات)</label><select class="input" name="len1"><option value="1" selected>1</option><option value="2">2</option><option value="3">3</option></select></div>
        </div>
      </div>
    </form>`,
    `<button class="btn secondary" data-action="close-modal">إلغاء</button><span class="spacer"></span><button class="btn primary" data-action="save-custom-section">${ic('check', 'sm')} حفظ الشعبة</button>`));
}
function flexConfirmModal(check, secId) {
  openModal(modalShell('تجاوز تفضيل قابل للتجاوز؟', `
    <div class="alert warning">${ic('alert', 'lg')}<div><b>التعديل صالح أكاديميًا، لكنه يقع في فترات فضّلت تجنبها:</b><br>${check.flexHits.map(esc).join('، ')}. هذا تفضيل قابل للتجاوز وليس شرطًا أساسيًا. هل تريد اعتماده؟</div></div>`,
    `<button class="btn secondary" data-action="close-modal">إلغاء</button><span class="spacer"></span><button class="btn primary" data-action="confirm-flex-edit" data-section="${secId}">${ic('check', 'sm')} اعتماد التعديل</button>`));
}
function unsavedModal() {
  openModal(modalShell('لديك تغييرات غير محفوظة', `
    <div class="alert warning">${ic('alert', 'lg')}<div><b>ستفقد التعديلات غير المحفوظة إذا غادرت الآن.</b><br>احفظ خطتك أولًا، أو تجاهل التغييرات وابدأ من جديد.</div></div>`,
    `<button class="btn secondary" data-action="close-modal">${ic('arrow-right', 'sm')} البقاء في الصفحة</button><span class="spacer"></span><button class="btn danger-solid" data-action="confirm-discard">تجاهل والمتابعة</button>`));
}
function renamePlanModal(id) {
  const p = state.plans.find(x => x.id === id); if (!p) return;
  openModal(modalShell('إعادة تسمية الخطة', `<form id="renameForm"><input type="hidden" name="id" value="${id}"><div class="field"><label for="renameInput">الاسم الجديد</label><input class="input" id="renameInput" name="name" value="${esc(p.name)}" required></div></form>`,
    `<button class="btn secondary" data-action="close-modal">إلغاء</button><span class="spacer"></span><button class="btn primary" data-action="do-rename-plan">${ic('check', 'sm')} حفظ</button>`));
}

/* ─────────── عمليات التعديل على الجدول ─────────── */
function refreshEditCheck() {
  const sch = state.schedule;
  if (!sch || !state.editCandidateSectionId) { state.editCheck = null; return; }
  const bank = (state.genResult && state.genResult.bank[state.editCourseCode]) || [];
  const custom = state.customSections.filter(x => x.courseCode === state.editCourseCode);
  const sec = [...custom, ...bank].find(x => x.id === state.editCandidateSectionId);
  if (!sec) { state.editCheck = null; return; }
  state.editCheck = PL.checkSectionReplacement(sch, state.editCourseCode, sec, currentConstraints());
}
function applySectionEdit(secId, force = false) {
  refreshEditCheck();
  const check = state.editCheck;
  if (!check || !check.canApply) { toast('لا يمكن تطبيق هذا التعديل.'); return; }
  if (check.status === 'flexible' && !force) { flexConfirmModal(check, secId); return; }
  state.undoStack.push(JSON.parse(JSON.stringify(state.schedule.items)));
  if (state.undoStack.length > 10) state.undoStack.shift();
  state.schedule.items = check.items.map(it => ({ course: it.course, section: it.section }));
  state.schedule.metrics = PL.evaluateOption(state.schedule.items, currentConstraints(), state.courses);
  state.scheduleUpdated = true; state.saved = false;
  state.editCandidateSectionId = null; state.editCheck = null;
  recomputeDetailCheck();
  toast('طُبق التعديل وأُعيد فحص الجدول بالكامل.');
  navigate('08');
}

/* ─────────── إعادة الضبط ─────────── */
function resetJourney() {
  const keep = { plans: state.plans, serverOn: state.serverOn };
  state = Object.assign(freshState(), keep);
}

/* ─────────── معالجة النقرات ─────────── */
document.addEventListener('click', async event => {
  const btn = event.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const index = Number(btn.dataset.index);
  const rerenderNow = () => rerender();

  switch (action) {
    /* تنقل عام */
    case 'go': event.preventDefault(); navigate(btn.dataset.screen); break;
    case 'start-new': resetJourney(); navigate('02'); break;
    case 'scroll-how': $('#how')?.scrollIntoView({ behavior: 'smooth' }); break;
    case 'header-how':
      event.preventDefault();
      if (state.screen !== '01') { navigate('01'); setTimeout(() => $('#how')?.scrollIntoView({ behavior: 'smooth' }), 250); }
      else $('#how')?.scrollIntoView({ behavior: 'smooth' });
      break;
    case 'save-progress':
      if (state.schedule) navigate('10');
      else { STORE.kvSet('draft', draftSnapshot()); toast('حُفظ تقدمك — يمكنك الاستكمال لاحقًا من هذه الصفحة.'); }
      break;
    case 'resume-draft': {
      const snap = await loadDraft();
      if (snap) { restoreSnapshot(snap); navigate(SCR[snap.screen] ? snap.screen : (snap.courses.length ? '04' : '01')); toast('تمت استعادة المسودة المحفوظة.'); }
      else toast('لا توجد مسودة محفوظة.');
      break;
    }

    /* الرفع والتحليل */
    case 'use-demo-file':
      state.uploadStatus = 'demo'; state.fileName = 'خطة_تجريبية_تقنية_المعلومات.pdf'; state.fileSize = 'ملف تجريبي مولّد';
      state.demoMode = true; state.consent = true; state.consentError = false; state.pdfFile = null; state.pastedText = '';
      rerenderNow(); toast('جُهز الملف التجريبي — اضغط «بدء تحليل الخطة».'); break;
    case 'remove-file':
      state.uploadStatus = 'empty'; state.fileName = ''; state.fileSize = ''; state.pdfFile = null; state.demoMode = false;
      rerenderNow(); break;
    case 'analyze-plan':
      if (!state.consent) { state.consentError = true; rerenderNow(); return; }
      state.consentError = false; beginAnalysis(); break;
    case 'retry-analysis': beginAnalysis(); break;
    case 'cancel-analysis':
      state.analysisState = 'cancelled'; clearTimers(); rerenderNow(); break;
    case 'manual-entry':
      state.courses = []; state.analysisState = 'idle'; state.demoMode = false;
      navigate('04'); setTimeout(() => addCourseModal(), 250); break;
    case 'paste-text': pasteTextModal(); break;
    case 'analyze-pasted': {
      const form = $('#pasteForm'); const text = String(new FormData(form).get('text') || '').trim();
      if (text.length < 10) { toast('الصق نص الخطة أولًا.'); return; }
      state.pastedText = text; state.pdfFile = null; state.uploadStatus = 'demo'; state.fileName = 'نص ملصوق'; state.fileSize = PL.AR ? '' : ''; state.demoMode = false; state.consent = true;
      closeModal(); beginAnalysis(); break;
    }

    /* المراجعة */
    case 'filter-courses': state.courseFilter = btn.dataset.filter; rerenderNow(); break;
    case 'confirm-course': {
      const c = state.courses[index]; if (!c) break;
      c.verify = 'مؤكدة'; saveDraft(); rerenderNow(); toast(`تأكدت حالة ${c.code}.`); break;
    }
    case 'confirm-all': confirmAllModal(); break;
    case 'do-confirm-all':
      state.courses.forEach(c => { if (NR.includes(c.verify)) c.verify = 'مؤكدة'; });
      closeModal(); saveDraft(); rerenderNow(); toast('تأكدت جميع الحالات.'); break;
    case 'edit-course': editCourseModal(index); break;
    case 'save-course-edit': {
      const form = $('#editCourseForm'); if (!form) break;
      if (!form.reportValidity()) break;
      const fd = new FormData(form); const i = Number(fd.get('index')); const c = state.courses[i];
      c.academic = fd.get('academic'); c.note = String(fd.get('note') || '');
      c.hours = Math.max(1, Math.min(6, Number(fd.get('hours')) || c.hours));
      const pre = String(fd.get('prerequisite') || '').trim().toUpperCase();
      c.prerequisite = pre || 'غير مدخل';
      c.verify = 'عُدلت يدويًا';
      deriveOpens();
      closeModal(); saveDraft(); rerenderNow(); toast(`حُفظ تعديل ${c.code}.`); break;
    }
    case 'add-course': addCourseModal(); break;
    case 'save-new-course': {
      const form = $('#addCourseForm'); if (!form.reportValidity()) break;
      const fd = new FormData(form);
      const code = String(fd.get('code')).toUpperCase().replace(/\s+/g, '');
      if (state.courses.some(c => c.code.toUpperCase() === code)) { toast('هذا الرمز موجود بالفعل في القائمة.'); return; }
      state.courses.push({ code, name: String(fd.get('name')).trim(), hours: Number(fd.get('hours')) || 3, academic: fd.get('academic'), verify: 'عُدلت يدويًا', prerequisite: String(fd.get('prerequisite') || '').trim().toUpperCase() || 'غير مدخل', opens: '—', note: '' });
      deriveOpens();
      closeModal(); saveDraft(); rerenderNow(); toast('أُضيف المقرر إلى قائمة المراجعة.'); break;
    }
    case 'course-menu': courseMenuModal(index); break;
    case 'show-prereq': closeModal(); prereqModal(index); break;
    case 'add-note': closeModal(); noteModal(index); break;
    case 'save-note': {
      const form = $('#noteForm'); const fd = new FormData(form);
      state.courses[Number(fd.get('index'))].note = String(fd.get('note') || '');
      closeModal(); saveDraft(); rerenderNow(); toast('حُفظت الملاحظة.'); break;
    }
    case 'ask-delete-course': closeModal(); deleteCourseModal(index); break;
    case 'delete-course': {
      const code = state.courses[index].code; state.courses.splice(index, 1); deriveOpens();
      closeModal(); saveDraft(); rerenderNow(); toast(`حُذف السجل ${code}.`); break;
    }
    case 'save-review': STORE.kvSet('draft', draftSnapshot()); toast('حُفظت تعديلات المقررات.'); break;
    case 'review-next':
      if (!state.courses.length) { toast('أضف مقررات أولًا — ارفع خطة أو أدخل مقرراتك يدويًا.'); return; }
      if (pendingCount() > 0) unconfirmedModal(); else navigate('05');
      break;

    /* الهدف والقيود */
    case 'hours': {
      const key = btn.dataset.kind === 'min' ? 'minHours' : 'maxHours';
      state[key] = Math.max(1, Math.min(24, state[key] + Number(btn.dataset.delta)));
      state.saved = false; saveDraft(); rerenderNow(); break;
    }
    case 'toggle-time': {
      const key = btn.dataset.key;
      if (state.blocked[key] === state.timeMode) delete state.blocked[key]; else state.blocked[key] = state.timeMode;
      state.saved = false; saveDraft(); rerenderNow(); break;
    }
    case 'set-time-mode': state.timeMode = btn.dataset.kind; rerenderNow(); break;
    case 'save-preferences': STORE.kvSet('draft', draftSnapshot()); toast('حُفظت تفضيلاتك وقيودك.'); break;
    case 'generate-schedule': beginGeneration(); break;
    case 'cancel-generation': clearTimers(); state.generationState = 'idle'; navigate('05'); toast('أُلغي إنشاء الجداول — لم تتغير بياناتك.'); break;
    case 'go-result': {
      if (btn.dataset.result === 'no-match') navigate('07');
      else navigate(btn.dataset.screen);
      break;
    }

    /* البدائل */
    case 'toggle-compare': state.compareOpen = !state.compareOpen; rerenderNow(); break;
    case 'view-option': selectOption(btn.dataset.option); navigate('08'); break;
    case 'choose-option': selectOption(btn.dataset.option); navigate('08'); toast('اختيار مبدئي — راجع التفاصيل قبل الاعتماد.'); break;
    case 'show-nearest': {
      const g = state.genResult;
      if (g && g.nearest) {
        state.schedule = optionToSchedule({ ...g.nearest, id: 'nearest', name: 'أقرب جدول متاح', nearest: true, cause: g.cause });
        state.scheduleUpdated = false; state.saved = false; state.undoStack = [];
        recomputeDetailCheck(); navigate('08');
      }
      break;
    }

    /* التفاصيل والتعديل */
    case 'edit-schedule':
      if (!state.schedule) { toast('اختر جدولًا أولًا.'); return; }
      state.editCourseCode = state.schedule.items[0].course.code;
      state.editCandidateSectionId = null; state.editCheck = null;
      navigate('09'); break;
    case 'approve-schedule':
      if (state.detailCheck && state.detailCheck.critical) { toast('لا يمكن اعتماد جدول متعارض.'); return; }
      state.saved = false; navigate('10'); break;
    case 'select-section':
      state.editCandidateSectionId = btn.dataset.section;
      refreshEditCheck(); rerenderNow(); break;
    case 'add-custom-section': customSectionModal(btn.dataset.code); break;
    case 'save-custom-section': {
      const form = $('#customSectionForm'); if (!form.reportValidity()) break;
      const fd = new FormData(form);
      const slots = [];
      const d0 = Number(fd.get('day0'));
      slots.push({ day: d0, start: Number(fd.get('start0')), len: Number(fd.get('len0')) });
      const d1 = Number(fd.get('day1'));
      if (d1 >= 0) slots.push({ day: d1, start: Number(fd.get('start1')), len: Number(fd.get('len1')) });
      const code = String(fd.get('code'));
      const sec = { id: `${code}-CUS-${Date.now().toString(36)}`, courseCode: code, number: String(fd.get('number')).trim(), room: String(fd.get('room') || '').trim() || 'يُحدد لاحقًا', slots, estimated: false };
      const err = PL.validateCustomSection(sec);
      if (err) { toast(err); return; }
      state.customSections.push(sec);
      // إن كان المقرر ضمن الجدول الحالي حدد الشعبة الجديدة للمعاينة مباشرة
      if (state.schedule && state.schedule.items.some(it => it.course.code === code)) {
        state.editCourseCode = code; state.editCandidateSectionId = sec.id; refreshEditCheck();
      }
      closeModal(); saveDraft(); rerenderNow(); toast(`أُضيفت الشعبة ${sec.number} — يمكنك معاينتها واعتمادها.`); break;
    }
    case 'apply-edit': applySectionEdit(state.editCandidateSectionId); break;
    case 'confirm-flex-edit': { const secId = btn.dataset.section; closeModal(); applySectionEdit(secId, true); break; }
    case 'undo-edit': {
      if (!state.undoStack.length) break;
      state.schedule.items = state.undoStack.pop();
      state.schedule.metrics = PL.evaluateOption(state.schedule.items, currentConstraints(), state.courses);
      state.scheduleUpdated = state.undoStack.length > 0;
      state.saved = false; recomputeDetailCheck(); rerenderNow(); toast('تم التراجع عن التعديل الأخير.'); break;
    }

    /* الحفظ والتصدير */
    case 'save-local': await savePlanLocal(); break;
    case 'export-pdf': case 'print': doPrint(); break;
    case 'export-json': {
      if (!state.schedule) { toast('لا يوجد جدول للتصدير.'); return; }
      const payload = { masari: 2, name: state.planName, goal: state.goal, constraints: { ...currentConstraints(), preferences: [...state.preferences] }, courses: state.courses, schedule: state.schedule, customSections: state.customSections, exportedAt: new Date().toISOString() };
      downloadFile(`masari-plan-${Date.now().toString(36)}.json`, 'application/json', JSON.stringify(payload, null, 2));
      toast('نُزلت النسخة الاحتياطية JSON.'); break;
    }
    case 'share-advisor': {
      const ok = await copyText(advisorSummary());
      toast(ok ? 'نُسخ ملخص الجدول — الصقه في رسالة لمرشدك الأكاديمي.' : 'تعذر النسخ — صدّر PDF بدلًا من ذلك.'); break;
    }
    case 'new-plan':
      if (state.schedule && !state.saved) unsavedModal();
      else { resetJourney(); navigate('02'); }
      break;
    case 'confirm-discard': closeModal(); resetJourney(); navigate('02'); break;

    /* الخطط المحفوظة */
    case 'open-plan': {
      const p = state.plans.find(x => x.id === btn.dataset.id); if (!p) break;
      state.goal = p.goal; state.minHours = p.constraints.minHours; state.maxHours = p.constraints.maxHours;
      state.blocked = p.constraints.blocked || {}; state.preferences = new Set(p.constraints.preferences || []);
      state.maxGap = p.constraints.maxGap || 'ساعتان';
      state.courses = p.courses || []; state.customSections = p.customSections || [];
      state.schedule = p.schedule; state.planName = p.name; state.saved = true; state.savedPlanId = p.id;
      state.schedule.metrics = PL.evaluateOption(state.schedule.items, currentConstraints(), state.courses);
      state.scheduleUpdated = false; state.undoStack = [];
      recomputeDetailCheck();
      navigate('08'); toast(`فُتحت «${p.name}».`); break;
    }
    case 'rename-plan': renamePlanModal(btn.dataset.id); break;
    case 'do-rename-plan': {
      const form = $('#renameForm'); if (!form.reportValidity()) break;
      const fd = new FormData(form);
      const p = state.plans.find(x => x.id === fd.get('id'));
      if (p) { p.name = String(fd.get('name')).trim(); await STORE.savePlan(p); state.plans = await STORE.listPlans(); }
      closeModal(); rerenderNow(); toast('أُعيدت التسمية.'); break;
    }
    case 'export-plan-json': {
      const p = state.plans.find(x => x.id === btn.dataset.id); if (!p) break;
      downloadFile(`masari-${p.id}.json`, 'application/json', JSON.stringify({ masari: 2, ...p }, null, 2));
      toast('نُزلت نسخة الخطة.'); break;
    }
    case 'delete-plan': {
      const p = state.plans.find(x => x.id === btn.dataset.id); if (!p) break;
      openModal(modalShell('حذف الخطة؟', `<div class="alert warning">${ic('alert')}<div><b>ستُحذف «${esc(p.name)}» نهائيًا</b> من ${state.serverOn ? 'المتصفح والخادم' : 'هذا المتصفح'}.</div></div>`,
        `<button class="btn secondary" data-action="close-modal">إلغاء</button><span class="spacer"></span><button class="btn danger-solid" data-action="do-delete-plan" data-id="${p.id}">${ic('trash', 'sm')} حذف</button>`));
      break;
    }
    case 'do-delete-plan': {
      await STORE.deletePlan(btn.dataset.id);
      if (state.savedPlanId === btn.dataset.id) { state.savedPlanId = null; state.saved = false; }
      state.plans = await STORE.listPlans();
      closeModal(); rerenderNow(); toast('حُذفت الخطة.'); break;
    }

    /* النوافذ */
    case 'help-modal': event.preventDefault(); helpModal(); break;
    case 'privacy-modal': event.preventDefault(); privacyModal(); break;
    case 'about-limits': event.preventDefault(); limitsModal(); break;
    case 'close-modal': closeModal(); break;
    default: break;
  }
});

/* ─────────── تغييرات الإدخال ─────────── */
document.addEventListener('change', async event => {
  const el = event.target;
  if (el.id === 'pdfInput') {
    const file = el.files && el.files[0]; if (!file) return;
    state.fileName = file.name; state.fileSize = (file.size / 1024 / 1024).toFixed(1) + ' MB';
    const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
    state.uploadStatus = !isPdf ? 'unsupported' : file.size > 10 * 1024 * 1024 ? 'oversize' : 'valid';
    state.pdfFile = state.uploadStatus === 'valid' ? file : null;
    state.demoMode = false; state.pastedText = '';
    rerender(); return;
  }
  if (el.id === 'consent') { state.consent = el.checked; if (el.checked) state.consentError = false; rerender(); return; }
  if (el.name === 'goal') { state.goal = el.value; state.goalError = ''; state.saved = false; saveDraft(); rerender(); return; }
  if (el.id === 'minHours' || el.id === 'maxHours') {
    state[el.id] = Math.max(1, Math.min(24, Number(el.value) || 1));
    state.saved = false; saveDraft(); rerender(); return;
  }
  if (el.matches('[data-preference]')) {
    el.checked ? state.preferences.add(el.value) : state.preferences.delete(el.value);
    state.saved = false; saveDraft(); return;
  }
  if (el.matches('[data-maxgap]')) { state.maxGap = el.value; saveDraft(); return; }
  if (el.id === 'editCourse') {
    state.editCourseCode = el.value; state.editCandidateSectionId = null; state.editCheck = null; rerender(); return;
  }
  if (el.id === 'importJson') {
    const file = el.files && el.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const plan = data.plan || data;
      if (!plan.schedule || !plan.schedule.items || !plan.schedule.items.length) throw new Error('bad');
      plan.id = plan.id || STORE.newId();
      plan.name = plan.name || 'خطة مستوردة';
      plan.goal = plan.goal || 'progress';
      plan.constraints = plan.constraints || { minHours: 12, maxHours: 18, blocked: {}, preferences: [], maxGap: 'ساعتان' };
      plan.courses = plan.courses || plan.schedule.items.map(it => it.course);
      await STORE.savePlan(plan);
      state.plans = await STORE.listPlans();
      rerender(); toast(`استُوردت «${plan.name}» بنجاح.`);
    } catch { toast('الملف ليس نسخة خطة صالحة من مساري.'); }
    el.value = '';
    return;
  }
});

let searchDebounce = null;
document.addEventListener('input', event => {
  const el = event.target;
  if (el.id === 'courseSearch') {
    state.search = el.value;
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => rerender(), 180);
    return;
  }
  if (el.id === 'planName') { state.planName = el.value; state.saved = false; return; }
});

/* ─────────── لوحة المفاتيح ─────────── */
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !modalLayer().hidden) { closeModal(); return; }
  if (event.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
    const input = $('#courseSearch');
    if (input) { event.preventDefault(); input.focus(); }
  }
});

/* ─────────── السحب والإفلات ─────────── */
document.addEventListener('dragover', event => { const zone = event.target.closest('#dropZone'); if (zone) { event.preventDefault(); zone.classList.add('dragover'); } });
document.addEventListener('dragleave', event => { const zone = event.target.closest('#dropZone'); if (zone) zone.classList.remove('dragover'); });
document.addEventListener('drop', event => {
  const zone = event.target.closest('#dropZone'); if (!zone) return;
  event.preventDefault(); zone.classList.remove('dragover');
  const file = event.dataTransfer.files && event.dataTransfer.files[0]; if (!file) return;
  state.fileName = file.name; state.fileSize = (file.size / 1024 / 1024).toFixed(1) + ' MB';
  const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
  state.uploadStatus = !isPdf ? 'unsupported' : file.size > 10 * 1024 * 1024 ? 'oversize' : 'valid';
  state.pdfFile = state.uploadStatus === 'valid' ? file : null;
  state.demoMode = false;
  rerender();
});

/* ─────────── تهيئة المنصة ─────────── */
const onMqChange = () => { applyViewportClass(); render(false); };
if (mq.addEventListener) mq.addEventListener('change', onMqChange); else mq.addListener(onMqChange);

(async function boot() {
  if (location.hash === '#') history.replaceState(null, '', '#/');
  // كشف الخادم (اختياري — المنصة تعمل بدونه)
  state.serverOn = await STORE.apiAvailable();
  // تحميل الخطط المحفوظة
  state.plans = await STORE.listPlans();
  // وجود مسودة سابقة؟
  const draft = await loadDraft();
  state.draftAvailable = !!(draft && (draft.courses && draft.courses.length));
  const consented = await STORE.kvGet('consent', false);
  if (consented) state.consent = true;
  // حفظ الموافقة للاستخدامات القادمة
  document.addEventListener('change', e => { if (e.target.id === 'consent' && e.target.checked) STORE.kvSet('consent', true); });
  routeFromHash();
})();
