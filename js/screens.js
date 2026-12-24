/* Masari — قوالب الشاشات (بيانات حقيقية من محرك التخطيط) */
'use strict';
const escapeHTML = (v = '') => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (name, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const P = () => window.MasariPlanner;
const D = () => window.MasariData;

const JOURNEY_STEPS = ['رفع الخطة', 'مراجعة المقررات', 'الهدف والقيود', 'الجداول المقترحة', 'الحفظ والتصدير'];

function productHeader(s) {
  const plansCount = (s.plans || []).length;
  const storageChip = s.serverOn
    ? `<span class="storage-chip on" title="الخطط تُحفظ في المتصفح وتُزامَن مع الخادم">${icon('layers', 'xs')} متصل بخادم — مزامنة مفعلة</span>`
    : `<span class="storage-chip" title="الخطط تُحفظ محليًا في متصفحك">${icon('lock', 'xs')} حفظ محلي على جهازك</span>`;
  return `<header class="app-header">
    <a class="brand" href="#/" data-action="go" data-screen="01" aria-label="مساري — الصفحة الرئيسية">
      <svg class="mark" width="40" height="40" viewBox="0 0 44 44" aria-hidden="true"><rect width="44" height="44" rx="10" fill="#2166A5"/><path d="M12 30c8 0 5.5-12 13.5-12H31" stroke="#BFE0FF" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="12" cy="30" r="3" fill="#BFE0FF"/><path d="M26 13.5L32 18l-6 4.5" stroke="#fff" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span><span class="word">مساري</span><span class="latin">MASARI</span></span>
    </a>
    <nav class="app-nav" aria-label="التنقل العام">
      <a href="#/plans" data-action="go" data-screen="11">${icon('layers', 'sm')} خططي${plansCount ? ` <span class="nav-count">${P().AR(plansCount)}</span>` : ''}</a>
      <a href="#" data-action="header-how">${icon('route', 'sm')} كيف تعمل المنصة؟</a>
      <a href="#" data-action="privacy-modal">${icon('shield', 'sm')} الخصوصية</a>
      <a href="#" data-action="help-modal">${icon('help', 'sm')} المساعدة</a>
    </nav>
    <div class="header-user">
      ${storageChip}
      <button class="btn sm" style="background:rgba(255,255,255,.10);border-color:rgba(255,255,255,.3);color:#fff" data-action="save-progress">${icon('save', 'sm')} حفظ التقدم</button>
    </div>
  </header>`;
}

function productFooter() {
  return `<footer class="app-footer">
    <span>مساري — أداة مساندة للتخطيط الأكاديمي. لا تُغني عن التسجيل عبر النظام الرسمي.</span>
    <span style="display:flex;gap:16px"><a href="#" data-action="help-modal">المساعدة</a><a href="#" data-action="privacy-modal">الخصوصية</a><a href="#" data-action="about-limits">حدود النسخة الحالية</a></span>
  </footer>`;
}

function stepper(current) {
  return `<div class="stepper-band"><ol class="stepper" aria-label="خطوات إعداد الجدول">
    ${JOURNEY_STEPS.map((label, i) => {
      const n = i + 1;
      const cls = n < current ? 'done' : n === current ? 'current' : '';
      const inner = n < current
        ? `<button class="step-btn" data-action="go" data-screen="${['02', '04', '05', '07', '10'][n - 1]}" aria-label="العودة إلى: ${label}">${label}</button>`
        : `<span>${label}</span>`;
      return `<li class="step ${cls}" data-step="${n}" ${n === current ? 'aria-current="step"' : ''}>${inner}</li>`;
    }).join('')}
  </ol><div class="step-count"><span class="sc-full">الخطوة ${current} من 5 — تُحفظ بياناتك المؤكدة ويمكنك الرجوع دون فقدها</span><span class="sc-short">الخطوة ${current} من 5</span></div></div>`;
}

const demoNote = (t) => `<span class="demo-note">${icon('info', 'xs')} ${t}</span>`;

/* ════════════ 01 — الرئيسية ════════════ */
function homeScreen(s) {
  const plansCount = (s.plans || []).length;
  return `${productHeader(s)}
  <main id="homeMain">
    <section class="hero">
      <div>
        <span class="eyebrow">${icon('shield', 'sm')} أداة مساندة للتخطيط الأكاديمي</span>
        <h1>خطط لجدولك الدراسي بما يتناسب مع خطتك وأهدافك</h1>
        <p class="sub">ارفع ملف خطتك الدراسية (PDF)، وسنستخرج مقرراتك فعليًا، ثم نولّد لك جداول مقترحة وفق قيودك — كل ذلك داخل متصفحك وبدون أي تكلفة.</p>
        <div class="hero-actions">
          <button class="btn primary" data-action="start-new">ابدأ إعداد جدولك ${icon('arrow-left', 'sm')}</button>
          ${s.draftAvailable ? `<button class="btn secondary" data-action="resume-draft">${icon('refresh', 'sm')} استئناف المسودة المحفوظة</button>` : ''}
          ${plansCount ? `<button class="btn ghost" data-action="go" data-screen="11">${icon('layers', 'sm')} خططي المحفوظة (${P().AR(plansCount)})</button>` : `<button class="btn ghost" data-action="scroll-how">طريقة عمل المنصة ${icon('chevron-down', 'sm')}</button>`}
        </div>
        <div class="hero-micro">
          <span>${icon('check-circle')} استخراج حقيقي من ملف PDF</span>
          <span>${icon('check-circle')} بدون إنشاء حساب</span>
          <span>${icon('check-circle')} ملفك لا يغادر جهازك</span>
        </div>
      </div>
      <div class="hero-art" role="img" aria-label="رسم توضيحي: ملف خطة دراسية بجانب جدول أسبوعي مقترح">
        <svg viewBox="0 0 520 400" fill="none" xmlns="http://www.w3.org/2000/svg" font-family="'IBM Plex Sans Arabic',sans-serif">
          <rect x="8" y="8" width="504" height="384" rx="18" fill="#EEF4FA"/>
          <rect x="52" y="54" width="146" height="206" rx="10" fill="#FFFFFF" stroke="#D0D5DD" stroke-width="1.5" transform="rotate(-4 125 157)"/>
          <rect x="80" y="88" width="84" height="11" rx="5.5" fill="#17365D" transform="rotate(-4 125 157)"/>
          <rect x="80" y="116" width="92" height="7" rx="3.5" fill="#E4E7EC" transform="rotate(-4 125 157)"/>
          <rect x="80" y="133" width="76" height="7" rx="3.5" fill="#E4E7EC" transform="rotate(-4 125 157)"/>
          <rect x="80" y="150" width="88" height="7" rx="3.5" fill="#E4E7EC" transform="rotate(-4 125 157)"/>
          <rect x="80" y="167" width="62" height="7" rx="3.5" fill="#E4E7EC" transform="rotate(-4 125 157)"/>
          <rect x="92" y="204" width="46" height="17" rx="8.5" fill="#17365D" transform="rotate(-4 125 157)"/>
          <text x="115" y="216.5" font-size="9.5" fill="#FFFFFF" text-anchor="middle" transform="rotate(-4 125 157)" font-weight="700" letter-spacing="1">PDF</text>
          <path d="M204 118 C 232 118 226 152 254 152" stroke="#2166A5" stroke-width="2.4" stroke-dasharray="5 6" fill="none" stroke-linecap="round"/>
          <path d="M249 147 L257 152.5 L249 158" stroke="#2166A5" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
          <g transform="translate(218,64)">
            <rect width="250" height="238" rx="12" fill="#FFFFFF" stroke="#C9D6E8" stroke-width="1.5"/>
            <path d="M0 12 a12 12 0 0 1 12 -12 H238 a12 12 0 0 1 12 12 V40 H0 Z" fill="#17365D"/>
            <rect x="86" y="17" width="78" height="10" rx="5" fill="#7FB2E5"/>
            ${[0, 1, 2, 3, 4].map(i => `<rect x="${16 + i * 46}" y="52" width="30" height="7" rx="3.5" fill="#E4E7EC"/>`).join('')}
            ${[['IT201', '#EAF2FF', '#175CD3', '#C7DCFF', 14, 74], ['IT201', '#EAF2FF', '#175CD3', '#C7DCFF', 105, 74], ['IT305', '#E8F5EE', '#18794E', '#BFE3D2', 60, 122], ['IT305', '#E8F5EE', '#18794E', '#BFE3D2', 152, 122], ['IT310', '#FFF4E5', '#A15C00', '#F5D9B8', 14, 170], ['IT310', '#FFF4E5', '#A15C00', '#F5D9B8', 105, 170]].map(([t, bg, tx, bd, x, y]) => `<rect x="${x}" y="${y}" width="44" height="32" rx="6" fill="${bg}" stroke="${bd}"/><text x="${x + 22}" y="${y + 20.5}" font-size="10.5" fill="${tx}" text-anchor="middle" font-weight="700">${t}</text>`).join('')}
            <rect x="14" y="212" width="222" height="12" rx="6" fill="#F2F6FB"/><circle cx="22" cy="218" r="3.4" fill="#2166A5"/><circle cx="34" cy="218" r="3.4" fill="#2166A5" opacity=".55"/><circle cx="46" cy="218" r="3.4" fill="#2166A5" opacity=".25"/>
          </g>
          <g transform="translate(330,262)"><rect width="150" height="32" rx="16" fill="#E8F5EE" stroke="#BFE3D2"/><circle cx="18" cy="16" r="9.5" fill="#18794E"/><path d="M14 16.2l2.8 2.8 5-5.6" stroke="#fff" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="36" y="11" width="88" height="9" rx="4.5" fill="#18794E" opacity=".65"/></g>
          <g transform="translate(34,286)"><rect width="158" height="32" rx="16" fill="#FFFFFF" stroke="#D0D5DD"/><circle cx="18" cy="16" r="9.5" fill="#2166A5"/><text x="18" y="20" font-size="11" fill="#fff" text-anchor="middle" font-weight="700">3</text><rect x="36" y="11" width="92" height="9" rx="4.5" fill="#17365D" opacity=".7"/></g>
        </svg>
      </div>
    </section>

    <section class="how" id="how" aria-labelledby="howTitle">
      <h2 id="howTitle">كيف تعمل المنصة؟</h2>
      <div class="how-grid">
        ${[['1', 'ارفع خطتك', 'PDF واضح بحد أقصى 10 MB — يُحلَّل داخل متصفحك ولا يُرفع لأي خادم.'],
           ['2', 'راجع المقررات', 'استخراج حقيقي للرموز والساعات والحالات؛ تؤكد أنت كل حالة قبل البناء.'],
           ['3', 'حدد هدفك وقيودك', 'الهدف، نطاق الساعات، الأوقات غير المناسبة، والتفضيلات.'],
           ['4', 'راجع جدولك وعدّله', 'ثلاثة بدائل حقيقية، أسباب كل اقتراح، وفحص فوري للتعارضات.']]
          .map(([n, t, d]) => `<article class="how-card"><span class="step-no">${n}</span><h3>${t}</h3><p>${d}</p></article>`).join('')}
      </div>
    </section>

    <section class="benefits" aria-labelledby="benefitsTitle">
      <h2 id="benefitsTitle">ماذا تقدم لك مساري؟</h2>
      <div class="benefits-grid">
        ${[['shield', 'التحقق من المتطلبات السابقة', 'تفحص المنصة أن كل مقرر مقترح يستوفي متطلباته قبل اقتراحه.'],
           ['calendar', 'اكتشاف التعارضات', 'تنبيه فوري عند تداخل شعبتين، ومنع اعتماد جدول متعارض.'],
           ['clock', 'مراعاة أوقاتك', 'تستبعد الفترات التي تحددها كشرط أساسي، وتفضّل ما يناسبك.'],
           ['bulb', 'توضيح أسباب الاقتراحات', 'كل مقرر مرفق بسبب اقتراحه: ماذا يفتح لاحقًا ولماذا الآن.']]
          .map(([i, b, d]) => `<div class="benefit">${icon(i)}<div><b>${b}</b><p>${d}</p></div></div>`).join('')}
      </div>
    </section>
    <div class="home-notice">
      <div class="official-note" role="note">${icon('building')}<div><b>تنبيه مهم:</b> تساعدك منصة مساري على إعداد جدولك، لكنها لا تُغني عن التسجيل عبر النظام الرسمي للجامعة.</div></div>
    </div>
  </main>
  ${productFooter()}`;
}

/* ════════════ 02 — رفع الخطة ════════════ */
function uploadStatusBlock(s) {
  const dzIcon = `<svg class="dz-icon" viewBox="0 0 72 88" fill="none" aria-hidden="true"><path d="M8 12a6 6 0 0 1 6-6h32l18 18v52a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V12z" fill="#fff" stroke="#2166A5" stroke-width="2.4"/><path d="M46 6v12a6 6 0 0 0 6 6h12" fill="#EEF4FA" stroke="#2166A5" stroke-width="2.4" stroke-linejoin="round"/><text x="36" y="56" text-anchor="middle" font-size="15" font-weight="700" fill="#17365D" font-family="'IBM Plex Sans Arabic'">PDF</text></svg>`;
  const emptyZone = `<div class="dropzone" id="dropZone">${dzIcon}<h3>اسحب ملف الخطة الدراسية هنا</h3><p>أو اختر ملفًا من جهازك — يُقبل PDF فقط بحد أقصى 10 MB</p>
    <div class="dz-actions"><label class="btn primary" for="pdfInput" tabindex="0">${icon('upload', 'sm')} اختيار ملف PDF</label><button class="btn ghost" data-action="use-demo-file">${icon('file-check', 'sm')} استخدام ملف تجريبي</button></div>
    <input id="pdfInput" type="file" accept="application/pdf,.pdf" hidden></div>`;
  const fileCard = (name, size, ok) => `<div class="file-card">${dzIcon.replace('class="dz-icon"', 'class="ficon"')}<div class="file-meta"><b>${escapeHTML(name)}</b><small>${escapeHTML(size)} · ${ok ? 'تم التحقق من الصيغة والحجم — جاهز للاستخراج' : 'بانتظار المعالجة'}</small></div><span class="spacer"></span><span class="chip ${ok ? 'success' : 'warning'}">${icon(ok ? 'check' : 'alert')} ${ok ? 'جاهز للتحليل' : 'يحتاج انتباهًا'}</span><button class="btn xs secondary" data-action="remove-file">إزالة</button></div>`;
  if (s.uploadStatus === 'empty') return emptyZone;
  if (s.uploadStatus === 'valid' || s.uploadStatus === 'demo') {
    const isDemo = s.uploadStatus === 'demo';
    return `<div class="dropzone" style="border-style:solid;border-color:var(--success-border);background:#FBFEFD">${fileCard(s.fileName || 'plan.pdf', s.fileSize || '', true)}<div class="dz-actions">${isDemo ? '' : `<label class="btn secondary" for="pdfInput">${icon('refresh', 'sm')} استبدال الملف</label><input id="pdfInput" type="file" accept="application/pdf,.pdf" hidden>`}</div></div>`;
  }
  const errMap = {
    unsupported: { t: 'تنسيق الملف غير مدعوم', d: 'المنصة تقبل ملفات PDF فقط. حوّل خطتك إلى PDF ثم ارفعها من جديد — لن تُحفظ أي بيانات من هذا الملف.' },
    oversize: { t: 'حجم الملف أكبر من الحد المسموح', d: 'الحد الأقصى 10 MB. صغّر الملف أو ارفع نسخة أصغر ثم حاول مرة أخرى.' },
    unreadable: { t: 'تعذرت قراءة الملف', d: 'يبدو أن الملف صورة ممسوحة دون طبقة نص، أو أنه تالف. ارفع نسخة نصية من النظام الأكاديمي، أو استخدم الإدخال اليدوي — يمكنك أيضًا لصق نص خطتك يدويًا.' }
  };
  const e = errMap[s.uploadStatus] || errMap.unreadable;
  return `<div class="dropzone" style="border-color:var(--error-border);background:#FFFDFD">${dzIcon}
    <div class="err-card" role="alert">${icon('x-circle', 'lg')}<div><b>${e.t}</b><p>${e.d}</p></div></div>
    <div class="dz-actions"><label class="btn primary" for="pdfInput">${icon('upload', 'sm')} اختيار ملف آخر</label><input id="pdfInput" type="file" accept="application/pdf,.pdf" hidden><button class="btn secondary" data-action="manual-entry">${icon('pencil', 'sm')} الإدخال يدويًا</button><button class="btn ghost" data-action="paste-text">${icon('file-text', 'sm')} لصق نص الخطة</button></div>
  </div>`;
}
function uploadScreen(s) {
  const ready = ['valid', 'demo'].includes(s.uploadStatus);
  const consentError = s.consentError;
  return `${productHeader(s)}${stepper(1)}
  <main class="page narrow" style="max-width:1120px">
    <div class="page-head"><div><span class="eyebrow">${icon('upload', 'sm')} الخطوة 1 من 5</span><h1>رفع الخطة الدراسية</h1><p class="lede">ارفع ملف الخطة الدراسية الذي يوضح المقررات المجتازة والمتبقية، وسنستخرج بياناتها داخل متصفحك لمراجعتك.</p></div></div>
    <div class="split">
      <div>
        ${uploadStatusBlock(s)}
        <div class="file-rules" aria-label="شروط الملف"><span>${icon('check')} PDF فقط</span><span>${icon('check')} حتى 10 MB</span><span>${icon('check')} نص واضح وقابل للقراءة</span></div>
        <div class="consent"><input type="checkbox" id="consent" ${s.consent ? 'checked' : ''} aria-describedby="${consentError ? 'consentError' : ''}"><div><label for="consent">أوافق على تحليل هذا الملف داخل متصفحي لاستخراج المقررات وإعداد جدول مقترح. <a class="link" href="#" data-action="privacy-modal">كيف نستخدم بيانات الخطة؟</a></label>${consentError ? `<span class="inline-error" id="consentError" role="alert">${icon('alert', 'sm')} يلزم تفعيل الموافقة قبل بدء التحليل.</span>` : ''}</div></div>
        <div class="actions-row"><div class="group"><button class="btn primary" data-action="analyze-plan" ${ready ? '' : 'disabled'}>بدء تحليل الخطة ${icon('arrow-left', 'sm')}</button><button class="btn secondary" data-action="manual-entry">${icon('pencil', 'sm')} إدخال المقررات يدويًا</button></div><button class="btn ghost" data-action="go" data-screen="01">رجوع</button></div>
      </div>
      <aside class="side-tips" aria-label="نصائح للحصول على نتيجة دقيقة">
        <h2>${icon('bulb')} للحصول على نتيجة دقيقة</h2>
        <ul>
          <li>${icon('check-circle')}<span>استخدم النسخة الأصلية من خطتك كما صدرت من النظام الأكاديمي، لا صورة ممسوحة ضوئيًا.</span></li>
          <li>${icon('check-circle')}<span>تأكد أن الحالة الأكاديمية لكل مقرر ظاهرة بوضوح (مجتاز / متبقٍ / مسجل حاليًا / غير معادل).</span></li>
          <li>${icon('check-circle')}<span>ستراجع كل مقرر بعد الاستخراج؛ يمكنك تصحيح أي حالة وإدخال المتطلبات السابقة قبل بناء الجداول.</span></li>
          <li>${icon('lock')}<span>يُحلَّل الملف داخل متصفحك فقط — لا يُرفع لأي خادم، ولا يُطلب رقمك الجامعي.</span></li>
        </ul>
      </aside>
    </div>
  </main>
  ${productFooter()}`;
}

/* ════════════ 03 — التحليل (حقيقي) ════════════ */
const ANALYSIS_STAGES = [['قراءة الملف', 'فتح المستند والتحقق من بنيته'], ['استخراج المقررات', 'قراءة الرموز والأسماء والساعات من نص الخطة'], ['تحديد الحالات الأكاديمية', 'مطابقة كل مقرر مع حالته في الخطة'], ['التحقق من البيانات', 'فحص الاكتمال والمنطقية قبل العرض']];
function analysisScreen(s) {
  if (s.analysisState !== 'running') {
    const uncertainCodes = (s.courses || []).filter(c => c.verify !== 'مؤكدة').map(c => c.code);
    const boxes = {
      done: uncertainCodes.length
        ? ['warning', 'alert', 'اكتمل التحليل مع عناصر تحتاج مراجعتك', `استخرجنا ${P().AR((s.courses || []).length)} مقررًا. ${P().AR(uncertainCodes.length)} منها يحتاج إلى مراجعتك قبل المتابعة (${escapeHTML(uncertainCodes.slice(0, 6).join('، '))}${uncertainCodes.length > 6 ? '…' : ''}). لن تُبنى الجداول على بيانات غير مؤكدة.`]
        : ['success', 'check-circle', 'اكتمل التحليل بنجاح', `استخرجنا ${P().AR((s.courses || []).length)} مقررًا وحددنا حالاتها — كلها جاهزة للمراجعة النهائية.`],
      failed: ['error', 'x-circle', 'تعذر استخراج مقررات من هذا الملف', s.parseErrorText || 'لم نجد رموز مقررات واضحة داخل الملف. ارفع نسخة أوضح، أو الصق نص خطتك، أو أدخل مقرراتك يدويًا.'],
      cancelled: ['info', 'info-circle', 'أُوقف التحليل', 'لم تُحفظ أي نتائج جزئية. يمكنك بدء التحليل من جديد في أي وقت.']
    };
    const [tone, icn, title, desc] = boxes[s.analysisState] || boxes.cancelled;
    const done = s.analysisState === 'done';
    return `${productHeader(s)}${stepper(1)}
    <main class="page narrow"><div class="page-head"><div><span class="eyebrow">${icon('file-check', 'sm')} التحليل</span><h1>تحليل الخطة الدراسية</h1><p class="lede">نتيجة معالجة الملف — يمكنك مراجعة كل مرحلة على حدة.</p></div></div>
      <div class="proc-card">
        <div class="alert ${tone}" role="status">${icon(icn, 'lg')}<div><b>${title}</b><br>${desc}</div></div>
        <ul class="stage-list" style="margin-top:16px">${ANALYSIS_STAGES.map(([t, d]) => `<li class="stage-item ${s.analysisState === 'failed' ? '' : 'done'}"><span class="stage-icon">${s.analysisState === 'failed' ? icon('minus') : icon('check')}</span><span><b>${t}</b><small>${d}</small></span><span class="stage-state">${s.analysisState === 'failed' ? 'توقفت' : 'مكتملة'}</span></li>`).join('')}</ul>
        <div class="actions-row"><div class="group">${done ? `<button class="btn primary" data-action="go" data-screen="04">مراجعة المقررات ${icon('arrow-left', 'sm')}</button>` : `<button class="btn primary" data-action="go" data-screen="02">${icon('upload', 'sm')} العودة إلى الرفع</button>`}${s.analysisState === 'failed' ? `<button class="btn secondary" data-action="paste-text">${icon('file-text', 'sm')} لصق نص الخطة</button><button class="btn secondary" data-action="manual-entry">${icon('pencil', 'sm')} الإدخال يدويًا</button>` : ''}${s.analysisState === 'cancelled' ? `<button class="btn secondary" data-action="retry-analysis">${icon('refresh', 'sm')} بدء التحليل من جديد</button>` : ''}</div></div>
      </div>
    </main>${productFooter()}`;
  }
  const step = Math.max(0, s.analysisStep);
  const pct = Math.min(95, step * 25 + 12);
  return `${productHeader(s)}${stepper(1)}
  <main class="page narrow"><div class="page-head"><div><span class="eyebrow">${icon('refresh', 'sm')} قيد المعالجة</span><h1>جارٍ تحليل الخطة الدراسية</h1><p class="lede">يجري الاستخراج الفعلي من الملف داخل متصفحك — عادة أقل من 10 ثوانٍ.</p></div></div>
    <div class="proc-card">
      <div class="progress-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="تقدم تحليل الملف"><div class="progress-bar" id="analysisBar" style="width:${pct}%"></div></div>
      <div class="proc-head"><b id="analysisPercent">${P().AR(pct)}٪</b><span>المرحلة ${P().AR(Math.min(step + 1, 4))} من ٤</span></div>
      <ul class="stage-list" id="analysisList">${ANALYSIS_STAGES.map(([t, d], i) => `<li class="stage-item ${i < step ? 'done' : i === step ? 'running' : ''}"><span class="stage-icon">${i < step ? icon('check') : i === step ? icon('refresh') : icon('clock')}</span><span><b>${t}</b><small>${d}</small></span><span class="stage-state">${i < step ? 'مكتملة' : i === step ? 'جارية…' : 'بانتظار'}</span></li>`).join('')}</ul>
      <div class="alert info" style="margin-top:16px">${icon('info')}<div>قد تظهر بعض المقررات التي تتطلب المراجعة بعد اكتمال التحليل — وهذا متوقع، وستراجعها في الخطوة التالية.</div></div>
      <div class="actions-row"><button class="btn danger" data-action="cancel-analysis">${icon('x', 'sm')} إيقاف التحليل</button></div>
    </div>
  </main>${productFooter()}`;
}

/* ════════════ 04 — مراجعة المقررات ════════════ */
const NEEDS_REVIEW = ['غير مؤكدة', 'تحتاج إلى مراجعة'];
function reviewScreen(s) {
  const pending = s.courses.filter(c => NEEDS_REVIEW.includes(c.verify));
  const q = (s.search || '').trim();
  let rows = s.courses.map((c, i) => ({ c, i }));
  if (s.courseFilter !== 'الكل') rows = rows.filter(r => r.c.academic === s.courseFilter);
  if (q) rows = rows.filter(r => (r.c.code + ' ' + r.c.name).includes(q) || (r.c.code + ' ' + r.c.name).toUpperCase().includes(q.toUpperCase()));
  const counts = { 'الكل': s.courses.length };
  ['متبقٍ', 'مجتاز', 'مسجل حاليًا', 'غير معادل'].forEach(k => counts[k] = s.courses.filter(c => c.academic === k).length);
  const verifyChip = v => v === 'مؤكدة' ? `<span class="chip success">${icon('check', 'xs')} مؤكدة</span>`
    : v === 'عُدلت يدويًا' ? `<span class="chip info">${icon('pencil', 'xs')} عُدلت يدويًا</span>`
    : v === 'تحتاج إلى مراجعة' ? `<span class="chip warning">${icon('alert', 'xs')} تحتاج إلى مراجعة</span>`
    : `<span class="chip error">${icon('x-circle', 'xs')} غير مؤكدة</span>`;
  const statusChip = v => ({ 'مجتاز': 'success', 'متبقٍ': 'navy', 'مسجل حاليًا': 'info', 'غير معادل': 'error' }[v] || 'navy');
  return `${productHeader(s)}${stepper(2)}
  <main class="page">
    <div class="page-head"><div><span class="eyebrow">${icon('book', 'sm')} الخطوة 2 من 5</span><h1>مراجعة المقررات المستخرجة</h1><p class="lede">قارن كل سجل بخطتك وعدّل ما يلزم. لن تُبنى الجداول إلا على بيانات مؤكدة.</p></div>
      ${s.demoMode ? demoNote('الخطة التجريبية — بيانات وهمية للتوضيح') : ''}</div>

    ${pending.length ? `<div class="alert warning" role="status" style="margin-bottom:14px">${icon('alert')}<div><b>${P().AR(pending.length)} من المقررات بانتظار التأكيد</b> — <span class="mono">${escapeHTML(pending.map(c => c.code).join('، '))}</span>. أكّد كل حالة أو عدّلها، أو استخدم «تأكيد الكل» بعد مطابقتها بخطتك.</div></div>` : `<div class="alert success" role="status" style="margin-bottom:14px">${icon('check-circle')}<div><b>جميع المقررات مؤكدة</b> — يمكنك المتابعة لتحديد الهدف والقيود.</div></div>`}

    <div class="review-toolbar">
      <div class="filter-chips" role="tablist" aria-label="تصفية حسب الحالة">
        ${Object.keys(counts).map(k => `<button class="fchip ${s.courseFilter === k ? 'active' : ''}" data-action="filter-courses" data-filter="${k}" role="tab" aria-selected="${s.courseFilter === k}">${k} <span>${P().AR(counts[k])}</span></button>`).join('')}
      </div>
      <div class="toolbar-actions">
        ${pending.length ? `<button class="btn sm secondary" data-action="confirm-all">${icon('check-circle', 'sm')} تأكيد الكل</button>` : ''}
        <button class="btn sm secondary" data-action="add-course">${icon('plus', 'sm')} إضافة مقرر</button>
        <div class="search-box">${icon('search', 'sm')}<input id="courseSearch" type="search" placeholder="بحث بالرمز أو الاسم…" value="${escapeHTML(s.search || '')}" aria-label="بحث في المقررات"></div>
      </div>
    </div>

    <div class="table-wrap"><table class="data review-table"><thead><tr>
      <th scope="col">الرمز</th><th scope="col">اسم المقرر</th><th scope="col">الساعات</th><th scope="col">الحالة الأكاديمية</th><th scope="col">حالة التحقق</th><th scope="col">المتطلب السابق</th><th scope="col"><span class="sr-only">إجراءات</span></th></tr></thead>
      <tbody>${rows.length ? rows.map(({ c, i }) => `<tr class="${NEEDS_REVIEW.includes(c.verify) ? 'row-pending' : ''}">
        <td><b class="mono">${escapeHTML(c.code)}</b></td>
        <td>${escapeHTML(c.name)}${c.note ? `<small class="row-note">${icon('info', 'xs')} ${escapeHTML(c.note)}</small>` : ''}</td>
        <td style="font-variant-numeric:tabular-nums">${P().AR(c.hours)}</td>
        <td><span class="chip ${statusChip(c.academic)}">${c.academic}</span></td>
        <td>${verifyChip(c.verify)}</td>
        <td class="mono" style="font-size:12.5px">${escapeHTML(c.prerequisite || '—')}</td>
        <td><div class="row-actions">
          ${NEEDS_REVIEW.includes(c.verify) ? `<button class="btn xs primary" data-action="confirm-course" data-index="${i}">${icon('check', 'xs')} تأكيد</button>` : ''}
          <button class="btn xs secondary" data-action="edit-course" data-index="${i}">${icon('pencil', 'xs')} تعديل</button>
          <button class="icon-btn" data-action="course-menu" data-index="${i}" aria-label="إجراءات ${escapeHTML(c.code)}">${icon('more')}</button>
        </div></td></tr>`).join('') : `<tr><td colspan="7" style="text-align:center;color:var(--text-3);padding:26px">لا توجد نتائج مطابقة للبحث أو التصفية.</td></tr>`}</tbody></table></div>

    <div class="alert info" style="margin-top:14px">${icon('bulb')}<div><b>خطوة اختيارية مفيدة:</b> أدخل «المتطلب السابق» لكل مقرر متبقٍ (من دليل خطتك) — بدقة أعلى، يفحص المحرك المتطلبات ويقترح ما يفتح لك مقررات لاحقة. تُدخل المتطلبات من زر «تعديل» على كل مقرر.</div></div>

    <div class="actions-row"><div class="group"><button class="btn ghost" data-action="go" data-screen="02">${icon('arrow-right', 'sm')} رجوع</button><button class="btn secondary" data-action="save-review">${icon('save', 'sm')} حفظ التعديلات</button></div><button class="btn primary" data-action="review-next">متابعة: الهدف والقيود ${icon('arrow-left', 'sm')}</button></div>
  </main>${productFooter()}`;
}

/* ════════════ 05 — الهدف والقيود ════════════ */
function goalsScreen(s) {
  const hoursInvalid = s.minHours > s.maxHours;
  const mandatoryCount = Object.values(s.blocked).filter(v => v === 'mandatory').length;
  const flexibleCount = Object.values(s.blocked).filter(v => v === 'flexible').length;
  const minPct = Math.min(100, (s.minHours / 24) * 100);
  const maxPct = Math.min(100, (s.maxHours / 24) * 100);
  return `${productHeader(s)}${stepper(3)}
  <main class="page">
    <div class="page-head"><div><span class="eyebrow">${icon('target', 'sm')} الخطوة 3 من 5</span><h1>الهدف والقيود</h1><p class="lede">حدد هدفك وقيودك — سيُولَّد لك حتى ثلاثة جداول حقيقية وفق هذه المعطيات بالضبط.</p></div></div>

    <form class="goals-form" onsubmit="return false">
    <section class="form-section" aria-labelledby="goalTitle">
      <div class="fs-head"><span class="fs-no">1</span><h2 id="goalTitle">هدفك هذا الفصل</h2><span class="fs-side">اختر هدفًا واحدًا</span></div>
      <fieldset style="border:0;padding:0;margin:8px 0 0"><legend class="sr-only">هدف التخطيط</legend>
        <div class="goal-grid">${D().GOALS.map(g => `<label class="goal-card ${s.goal === g.v ? 'selected' : ''}"><input type="radio" name="goal" value="${g.v}" ${s.goal === g.v ? 'checked' : ''}><span><b>${g.t}</b><small>${g.d}</small></span></label>`).join('')}</div>
        ${s.goalError ? `<span class="inline-error" role="alert">${icon('alert', 'sm')} اختر هدفًا واحدًا للمتابعة.</span>` : ''}
      </fieldset>
    </section>

    <section class="form-section" aria-labelledby="hoursTitle">
      <div class="fs-head"><span class="fs-no">2</span><h2 id="hoursTitle">عدد الساعات</h2><span class="fs-side">النطاق المقترح: 12–18 ساعة</span></div>
      <div class="hours-grid">
        <div class="field"><label for="minHours">الحد الأدنى للساعات</label>
          <div class="number-control"><button data-action="hours" data-kind="min" data-delta="-1" aria-label="إنقاص الحد الأدنى">${icon('minus')}</button><input id="minHours" type="number" min="1" max="24" value="${s.minHours}" inputmode="numeric"><button data-action="hours" data-kind="min" data-delta="1" aria-label="زيادة الحد الأدنى">${icon('plus')}</button></div>
        </div>
        <div class="field"><label for="maxHours">الحد الأعلى للساعات</label>
          <div class="number-control"><button data-action="hours" data-kind="max" data-delta="-1" aria-label="إنقاص الحد الأعلى">${icon('minus')}</button><input id="maxHours" type="number" min="1" max="24" value="${s.maxHours}" inputmode="numeric"><button data-action="hours" data-kind="max" data-delta="1" aria-label="زيادة الحد الأعلى">${icon('plus')}</button></div>
        </div>
        <div class="range-viz" aria-hidden="true"><small>سيُقترح جدول بين <b>${P().AR(s.minHours)}</b> و <b>${P().AR(s.maxHours)}</b> ساعة معتمدة</small><div class="range-bar"><div class="range-fill" style="right:${minPct}%;width:${Math.max(0, maxPct - minPct)}%"></div></div><div class="range-scale"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div></div>
      </div>
      ${hoursInvalid ? `<span class="inline-error" role="alert">${icon('alert', 'sm')} الحد الأدنى للساعات لا يمكن أن يزيد على الحد الأعلى.</span>` : ''}
    </section>

    <section class="form-section" aria-labelledby="timesTitle">
      <div class="fs-head"><span class="fs-no">3</span><h2 id="timesTitle">الأوقات غير المناسبة</h2><span class="fs-side">اضغط الفترات لتحديدها أو إلغائها</span></div>
      <p class="section-sub" style="margin-top:2px">اختر نوع القيد من القسم 4، ثم اضغط الفترات على الشبكة — اضغط مرة أخرى لإلغاء أي فترة. تُستبعد الشعب الواقعة في «شرط أساسي» استبعادًا تامًا.</p>
      <div class="time-grid"><table aria-label="شبكة الأوقات غير المناسبة — الأحد إلى الخميس">
        <thead><tr><th scope="col">الوقت</th>${D().DAYS.map(d => `<th scope="col">${d}</th>`).join('')}</tr></thead>
        <tbody>${D().TIMES.map((t, ri) => `<tr><th scope="row">${t}</th>${D().DAYS.map((d, di) => { const key = `${di}-${ri}`; const type = s.blocked[key] || ''; return `<td><button class="time-cell ${type}" data-action="toggle-time" data-key="${key}" aria-pressed="${!!type}" aria-label="${d} ${t}: ${type === 'mandatory' ? 'شرط أساسي (لا يمكن تجاوزه)' : type === 'flexible' ? 'تفضيل قابل للتجاوز' : 'متاح'}">${type === 'mandatory' ? icon('lock') : type === 'flexible' ? icon('alert') : ''}</button></td>`; }).join('')}</tr>`).join('')}</tbody>
      </table></div>
      <div class="legend" aria-label="دلالة الألوان"><span><i class="lg-open"></i> متاح</span><span><i class="lg-mand"></i> شرط أساسي — لا يُتجاوز</span><span><i class="lg-flex"></i> تفضيل قابل للتجاوز</span></div>
    </section>

    <section class="form-section" aria-labelledby="typeTitle">
      <div class="fs-head"><span class="fs-no">4</span><h2 id="typeTitle">نوع القيد</h2><span class="fs-side">${P().AR(mandatoryCount)} فترة إلزامية · ${P().AR(flexibleCount)} تفضيل مرن</span></div>
      <p class="section-sub" style="margin-top:2px">يسري النوع المحدد على الفترات التي تضغطها في الشبكة أعلاه.</p>
      <div class="seg-ctrl" role="radiogroup" aria-label="نوع القيد للفترات الجديدة">
        <button data-action="set-time-mode" data-kind="mandatory" class="${s.timeMode === 'mandatory' ? 'active' : ''}" role="radio" aria-checked="${s.timeMode === 'mandatory'}">${icon('lock')} شرط أساسي</button>
        <button data-action="set-time-mode" data-kind="flexible" class="${s.timeMode === 'flexible' ? 'active' : ''}" role="radio" aria-checked="${s.timeMode === 'flexible'}">${icon('alert')} تفضيل قابل للتجاوز</button>
      </div>
      <div class="alert info" style="margin-top:12px">${icon('bulb')}<div><b>الفرق بينهما — مثال:</b> «لدي التزام عمل كل اثنين من 10 إلى 11» <u>شرط أساسي</u> لا تُقترح فيه أي شعبة. أما «أفضل ألا تبدأ المحاضرات قبل 9» فـ<u>تفضيل قابل للتجاوز</u>: يُحترم عند توفر جدول مناسب، ويُتجاوز عند الحاجة مع إشعارك بذلك.</div></div>
    </section>

    <section class="form-section" aria-labelledby="prefsTitle">
      <div class="fs-head"><span class="fs-no">5</span><h2 id="prefsTitle">التفضيلات</h2><span class="fs-side">اختيارية — تُحترم ما أمكن</span></div>
      <div class="pref-grid">${D().PREF_LIST.map(([p, d]) => `<label class="check-card"><input type="checkbox" value="${p}" data-preference ${s.preferences.has(p) ? 'checked' : ''}><span><b>${p}</b><small>${d}</small></span></label>`).join('')}
        <label class="check-card"><input type="checkbox" value="الحد الأقصى للفترة الفارغة" data-preference ${s.preferences.has('الحد الأقصى للفترة الفارغة') ? 'checked' : ''}><span><b>الحد الأقصى للفترة الفارغة</b><small>أطول فراغ بين محاضرتين في اليوم نفسه</small><select aria-label="الحد الأقصى للفترة الفارغة" data-maxgap><option ${s.maxGap === 'ساعة واحدة' ? 'selected' : ''}>ساعة واحدة</option><option ${s.maxGap === 'ساعتان' ? 'selected' : ''}>ساعتان</option><option ${s.maxGap === '3 ساعات' ? 'selected' : ''}>3 ساعات</option></select></span></label>
      </div>
    </section>

    <div class="actions-row"><div class="group"><button class="btn ghost" data-action="go" data-screen="04">${icon('arrow-right', 'sm')} رجوع</button><button class="btn secondary" data-action="save-preferences">${icon('save', 'sm')} حفظ الخيارات</button></div><button class="btn primary" data-action="generate-schedule">عرض الجداول المقترحة ${icon('arrow-left', 'sm')}</button></div>
    </form>
  </main>${productFooter()}`;
}

/* ════════════ 06 — إعداد الجداول ════════════ */
const GEN_STAGES = [['التحقق من المتطلبات السابقة', 'مطابقة كل مقرر مع متطلباته المجتازة'], ['تحديد المقررات المتاحة', 'المتبقية في خطتك وغير المقيدة'], ['توليد الشعب وفحص تعارضها', 'بناء الشعب المتاحة واستبعاد المتداخلة'], ['التحقق من عدد الساعات', 'ضمن النطاق الذي حددته'], ['تطبيق الأوقات والتفضيلات', 'الشروط الأساسية ثم المرنة ثم التفضيلات'], ['ترتيب الجداول', 'ترتيب البدائل وفق هدفك المعلن']];
function generatingScreen(s) {
  if (s.generationState !== 'running') {
    const g = s.genResult;
    let box;
    if (s.generationState === 'incomplete') {
      box = ['error', 'x-circle', 'بيانات الخطة غير مكتملة', 'لا تزال هناك مقررات غير مؤكدة. أكّدها في شاشة المراجعة، ثم أعد إنشاء الجداول.', 'مراجعة البيانات', '04', ''];
    } else if (!g || (!g.options.length && !g.nearest)) {
      box = ['warning', 'alert', 'تعذر إيجاد جدول ضمن قيودك الحالية', (g && g.cause) || 'لا توجد شعب كافية ضمن القيود الحالية. وسّع نطاق الساعات أو خفف الشروط الأساسية ثم أعد المحاولة.', 'تعديل القيود', '05', ''];
    } else if (!g.options.length && g.nearest) {
      box = ['warning', 'alert', 'لا يوجد جدول يحقق جميع الشروط الأساسية', escapeHTML(g.cause) + ' لن نغيّر هذا القيد دون موافقتك — إليك أقرب بديل متاح.', 'عرض أقرب بديل متاح', '07', 'no-match'];
    } else {
      box = ['success', 'check-circle', 'اكتمل إعداد الجداول', `وجدنا ${P().AR(g.options.length)} ${g.options.length === 1 ? 'جدولًا' : 'جداول'} قابلة للمراجعة — ولا توجد تعارضات زمنية أو مخالفات للشروط الأساسية في أي منها.`, 'عرض الجداول المقترحة', '07', ''];
    }
    const [tone, icn, title, desc, cta, target, result] = box;
    return `${productHeader(s)}${stepper(4)}
    <main class="page narrow"><div class="page-head"><div><span class="eyebrow">${icon('zap', 'sm')} الإنشاء</span><h1>إعداد الجداول المقترحة</h1><p class="lede">نتيجة تطبيق القواعد الأكاديمية والزمنية.</p></div></div>
      <div class="proc-card"><div class="alert ${tone}" role="status">${icon(icn, 'lg')}<div><b>${title}</b><br>${desc}</div></div>
        <ul class="stage-list" style="margin-top:16px">${GEN_STAGES.map(([t, d]) => `<li class="stage-item ${s.generationState === 'incomplete' ? '' : 'done'}"><span class="stage-icon">${s.generationState === 'incomplete' ? icon('minus') : icon('check')}</span><span><b>${t}</b><small>${d}</small></span><span class="stage-state">${s.generationState === 'incomplete' ? 'لم تكتمل' : 'مكتملة'}</span></li>`).join('')}</ul>
        <div class="actions-row"><div class="group"><button class="btn primary" data-action="go-result" data-screen="${target}" data-result="${result}">${cta} ${icon('arrow-left', 'sm')}</button></div></div>
      </div>
    </main>${productFooter()}`;
  }
  const step = Math.max(0, s.generationStep);
  const pct = Math.min(94, step * 16 + 8);
  return `${productHeader(s)}${stepper(4)}
  <main class="page narrow"><div class="page-head"><div><span class="eyebrow">${icon('zap', 'sm')} قيد التنفيذ</span><h1>جارٍ إعداد الجداول المقترحة</h1><p class="lede">نطبق القواعد الأكاديمية والزمنية بترتيب ثابت ومعلن.</p></div></div>
    <div class="proc-card">
      <div class="progress-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="تقدم إنشاء الجداول"><div class="progress-bar" id="generationBar" style="width:${pct}%"></div></div>
      <div class="proc-head"><b id="generationPercent">${P().AR(pct)}٪</b><span>المرحلة ${P().AR(Math.min(step + 1, 6))} من ٦</span></div>
      <ul class="stage-list" id="generationList">${GEN_STAGES.map(([t, d], i) => `<li class="stage-item ${i < step ? 'done' : i === step ? 'running' : ''}"><span class="stage-icon">${i < step ? icon('check') : i === step ? icon('refresh') : icon('clock')}</span><span><b>${t}</b><small>${d}</small></span><span class="stage-state">${i < step ? 'مكتملة' : i === step ? 'جارية…' : 'بانتظار'}</span></li>`).join('')}</ul>
      <div class="alert info" style="margin-top:16px">${icon('info')}<div>نفحص كل التركيبات الممكنة من المقررات المتبقية وشعبها، ثم نرتب البدائل وفق هدفك.</div></div>
      <div class="actions-row"><button class="btn secondary" data-action="cancel-generation">${icon('x', 'sm')} إلغاء والعودة</button></div>
    </div>
  </main>${productFooter()}`;
}

/* ════════════ 07 — الجداول المقترحة ════════════ */
const fmtH = h => h === null || h === undefined ? '—' : P().hourLabel(h).replace(' ص', ' ص');
const optionStats = o => [
  ['الساعات', P().AR(o.hours)], ['المقررات', P().AR(o.coursesCount)], ['أيام الحضور', P().AR(o.days)],
  ['أول محاضرة', fmtH(o.first)], ['آخر محاضرة', fmtH(o.last)], ['أطول انتظار', o.gap ? P().AR(o.gap) + ' س' : 'لا يوجد']
];
function optionCard(o) {
  return `<article class="option-card ${o.rec ? 'recommended' : ''}" aria-label="${o.name}">${o.rec ? `<span class="rec-badge">${icon('flag', 'sm')} الخيار الموصى به</span>` : ''}
    <h3>${o.name}</h3>
    <div class="reason-line">${icon('bulb')}<span>${o.reason}</span></div>
    <div class="opt-stats">${optionStats(o).map(([l, v]) => `<div class="opt-stat"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
    <div class="opt-rules"><span style="white-space:nowrap;font-weight:700;color:var(--navy)">الشروط المحققة ${P().AR(o.rulesCount)} / ٦</span><div class="rules-track"><div class="rules-fill" style="width:${(o.rulesCount / 6) * 100}%"></div></div></div>
    ${o.warnings.length ? `<div class="alert warning" style="padding:9px 12px;font-size:11.5px">${icon('alert', 'sm')}<div>${o.warnings.map(escapeHTML).join('، ')}</div></div>` : `<div class="alert success" style="padding:9px 12px;font-size:11.5px">${icon('check-circle', 'sm')}<div>كل التفضيلات محققة</div></div>`}
    <div class="option-actions"><button class="btn secondary" data-action="view-option" data-option="${o.id}">${icon('eye', 'sm')} عرض الجدول</button><button class="btn primary" data-action="choose-option" data-option="${o.id}">اختيار هذا الجدول</button></div>
  </article>`;
}
function optionsScreen(s) {
  const g = s.genResult;
  const mandN = Object.values(s.blocked).filter(v => v === 'mandatory').length;
  const flexN = Object.values(s.blocked).filter(v => v === 'flexible').length;
  const goalTitle = (D().GOALS.find(x => x.v === s.goal) || {}).t || '—';
  const chips = `<div class="constraint-summary"><span class="sum-chip">${icon('target', 'sm')} الهدف: <b>${escapeHTML(goalTitle)}</b></span><span class="sum-chip">${icon('zap', 'sm')} <b>${P().AR(s.minHours)}–${P().AR(s.maxHours)}</b> ساعة</span><span class="sum-chip">${icon('lock', 'sm')} <b>${P().AR(mandN)}</b> شرط أساسي</span><span class="sum-chip">${icon('alert', 'sm')} <b>${P().AR(flexN)}</b> تفضيل مرن</span><button class="btn xs ghost" data-action="go" data-screen="05">${icon('pencil', 'sm')} تعديل الهدف والخيارات</button></div>`;
  const noReal = (g ? g.options.every(o => o.items.every(it => it.section.estimated)) : true);
  const secNote = noReal ? demoNote('الشعب تقديرية — يمكنك استبدالها بشعب جامعتك الفعلية في الخطوة التالية') : '';

  if (!g || !g.options.length) {
    const n = g && g.nearest;
    return `${productHeader(s)}${stepper(4)}
    <main class="page"><div class="page-head"><div><span class="eyebrow">${icon('grid', 'sm')} النتائج</span><h1>الجداول المقترحة</h1><p class="lede">نعرض أقرب نتيجة دون تغيير قيودك تلقائيًا.</p></div></div>
      ${chips}
      <div class="alert error" style="margin-top:16px" role="alert">${icon('x-circle')}<div><b>لم يتوفر جدول يحقق جميع الشروط الأساسية ونطاق الساعات.</b><br>${escapeHTML((g && g.cause) || 'جرّب توسيع نطاق الساعات أو تخفيف القيود.')}</div></div>
      ${n ? `<div class="nearest-card"><span class="chip warning" style="margin-bottom:8px">${icon('alert')} أقرب جدول متاح</span><h3 style="margin:6px 0 4px;color:var(--navy);font-size:17px">جدول بـ ${P().AR(n.hours)} ساعة · ${P().AR(n.coursesCount)} مقررات · ${P().AR(n.days)} أيام حضور</h3><p style="margin:0 0 12px;font-size:13px;color:var(--text-2)">يخالف ${n.violatedCells && n.violatedCells.length ? 'الشرط الأساسي في ' + escapeHTML(P().DAYS[n.violatedCells[0].day] + ' ' + P().hourLabel(n.violatedCells[0].start)) : 'بعض الشروط'} فقط، ويحقق بقية شروطك. لن يُطبَّق دون موافقتك.</p><div class="group" style="display:flex;gap:12px;flex-wrap:wrap"><button class="btn primary" data-action="go" data-screen="05">${icon('sliders', 'sm')} تعديل القيود</button><button class="btn secondary" data-action="show-nearest">${icon('eye', 'sm')} عرض الأقرب دون اختياره</button></div></div>` : `<div class="nearest-card"><p style="margin:0 0 12px;font-size:13px;color:var(--text-2)">لا توجد شعب كافية أصلًا — أضف مقررات متبقية أو وسّع القيود.</p><button class="btn primary" data-action="go" data-screen="05">${icon('sliders', 'sm')} تعديل القيود</button></div>`}
      <div class="alert info">${icon('info')}<div>سيبقى القيد كما هو حتى تعدله بنفسك — القرار النهائي بيدك.</div></div>
    </main>${productFooter()}`;
  }
  const opts = g.options;
  return `${productHeader(s)}${stepper(4)}
  <main class="page"><div class="page-head"><div><span class="eyebrow">${icon('grid', 'sm')} الخطوة 4 من 5</span><h1>الجداول المقترحة</h1><p class="lede">${P().AR(opts.length)} بدائل محسوبة من مقرراتك وقيودك — كل جدول مرفق بسبب اقتراحه.</p></div>${secNote}</div>
    <div style="margin-bottom:4px">${chips}</div>
    ${g.skipped && g.skipped.length ? `<div class="alert info" style="margin-top:12px">${icon('info')}<div>لم تُدرج في الاقتراح: ${g.skipped.map(x => `<b class="mono">${escapeHTML(x.code)}</b> (${escapeHTML(x.why)})`).join('، ')}.</div></div>` : ''}
    <div class="option-grid">${opts.map(optionCard).join('')}</div>
    <div class="actions-row" style="border-top:0;padding-top:0;margin-top:0"><div class="group"><button class="btn ghost" data-action="go" data-screen="05">${icon('arrow-right', 'sm')} رجوع</button><button class="btn secondary" data-action="toggle-compare" aria-expanded="${s.compareOpen}">${icon('scale', 'sm')} ${s.compareOpen ? 'إخفاء المقارنة' : 'مقارنة الجداول'}</button></div><span class="muted" style="font-size:12px">اختيار جدول لا يعني التسجيل به — ستنتقل للمراجعة النهائية أولًا</span></div>
    ${s.compareOpen ? `<div class="table-wrap compare-wrap"><table class="data"><thead><tr><th scope="col">المعيار</th>${opts.map(o => `<th scope="col">${o.name}</th>`).join('')}</tr></thead><tbody>${[['الساعات', o => P().AR(o.hours)], ['المقررات', o => P().AR(o.coursesCount)], ['أيام الحضور', o => P().AR(o.days)], ['أول محاضرة', o => fmtH(o.first)], ['آخر محاضرة', o => fmtH(o.last)], ['أطول انتظار', o => o.gap ? P().AR(o.gap) + ' س' : 'لا يوجد'], ['الشروط المحققة', o => P().AR(o.rulesCount) + ' / ٦']].map(([l, f]) => `<tr><td><b>${l}</b></td>${opts.map(o => `<td style="font-variant-numeric:tabular-nums">${f(o)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
  </main>${productFooter()}`;
}

/* ════════════ 08 — تفاصيل الجدول ════════════ */
function scheduleGridTable(items) {
  const grid = P().gridFromItems(items);
  const TIMES = D().TIMES, DAYS = D().DAYS;
  return `<div class="table-wrap desktop-schedule"><table class="schedule-table"><thead><tr><th scope="col">الوقت</th>${DAYS.map(d => `<th scope="col">${d}</th>`).join('')}</tr></thead><tbody>${TIMES.map((t, ri) => `<tr><th scope="row">${t}</th>${DAYS.map((d, di) => { const cell = grid[`${di}-${ri + P().DAY_START}`]; return `<td>${cell && cell.offset === 0 ? `<div class="course-block cb-${cell.color}"><b>${escapeHTML(cell.code)}</b><small>ش ${escapeHTML(cell.section.number)} · ${t}${cell.len > 1 ? ' (' + P().AR(cell.len) + ' س)' : ''}</small><span class="room">${escapeHTML(cell.section.room || '')}</span></div>` : cell ? `<div class="course-block cb-${cell.color} cont"><small>${escapeHTML(cell.code)} — تكملة</small></div>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function mobileDayList(items) {
  const DAYS = D().DAYS;
  return `<div class="day-list">${DAYS.map((d, di) => {
    const slots = [];
    items.forEach(it => it.section.slots.forEach(sl => { if (sl.day === di) slots.push({ t: `${P().hourLabel(sl.start)}–${P().hourLabel(sl.start + sl.len)}`, code: it.course.code, sec: it.section.number }); }));
    slots.sort((a, b) => a.t.localeCompare(b.t));
    return `<section class="card pad" style="padding:12px 14px"><h3 style="margin:0 0 8px;font-size:13px;color:var(--navy);display:flex;justify-content:space-between"><span>${d}</span><span class="muted" style="font-weight:400">${slots.length ? P().AR(slots.length) + ' محاضرات' : 'لا محاضرات'}</span></h3>${slots.length ? slots.map(x => `<div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border-light);padding:8px 2px;font-size:12.5px"><span class="mono muted">${x.t}</span><b class="mono" style="color:var(--navy)">${escapeHTML(x.code)} · ش ${escapeHTML(x.sec)}</b></div>`).join('') : '<div class="muted" style="font-size:12px">—</div>'}</section>`;
  }).join('')}</div>`;
}
function detailsScreen(s) {
  const sch = s.schedule;
  if (!sch) return `${productHeader(s)}${stepper(4)}<main class="page"><div class="alert warning">${icon('alert')}<div>لا يوجد جدول محدد بعد. <button class="btn xs primary" data-action="go" data-screen="07">العودة إلى البدائل</button></div></div></main>${productFooter()}`;
  const m = sch.metrics;
  const nearest = !!sch.nearest;
  const critical = s.detailCheck && s.detailCheck.critical;
  const warns = m.warnings || [];
  const alert = critical
    ? `<div class="alert error" role="alert">${icon('x-circle', 'lg')}<div><b>يوجد تعارض زمني يمنع المتابعة بهذا الجدول</b><br>${escapeHTML(critical)}</div></div>`
    : nearest
      ? `<div class="alert warning" role="status">${icon('alert', 'lg')}<div><b>هذا أقرب جدول متاح — يخالف شرطًا أساسيًا</b><br>${escapeHTML(sch.cause || '')} يمكنك تعديل الشعب أو القيود قبل الاعتماد.</div></div>`
      : warns.length
        ? `<div class="alert warning" role="status">${icon('alert', 'lg')}<div><b>الجدول صالح، مع ملاحظات</b><br>${warns.map(escapeHTML).join('، ')}. يمكنك المتابعة، أو تعديل الشعب أولًا.</div></div>`
        : `<div class="alert success" role="status">${icon('check-circle', 'lg')}<div><b>تم إنشاء جدول خالٍ من التعارضات</b><br>تحققت جميع الشروط الأساسية والتفضيلات.</div></div>`;
  const anyEstimated = sch.items.some(it => it.section.estimated);
  return `${productHeader(s)}${stepper(4)}
  <main class="page">
    <div class="page-head"><div><span class="eyebrow">${icon('calendar', 'sm')} ${s.scheduleUpdated ? 'الجدول المحدث' : 'الخطوة 4 من 5'}</span><h1>${s.scheduleUpdated ? 'تفاصيل الجدول المحدث' : 'تفاصيل الجدول المقترح'}</h1><p class="lede">راجع الأوقات والأسباب والتحذيرات قبل الاعتماد — كل قرار مثبت بسببه.</p></div>${anyEstimated ? demoNote('بعض الشعب تقديرية — استبدلها بشعب جامعتك من «تعديل الجدول»') : ''}</div>
    ${alert}
    <div class="schedule-layout">
      <section aria-label="الجدول الأسبوعي">
        <h2 class="section-title">${icon('calendar')} الجدول الأسبوعي</h2>
        ${scheduleGridTable(sch.items)}
        ${mobileDayList(sch.items)}
        <div class="stat-strip" style="margin-top:14px">${[[P().AR(m.coursesCount), 'مقررات'], [P().AR(m.hours), 'ساعة'], [P().AR(m.days), 'أيام حضور'], [warns.length ? P().AR(warns.length) : '0', 'ملاحظات']].map(([v, l]) => `<div class="stat-cell"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
      </section>
      <aside aria-label="المقررات وأسباب اقتراحها">
        <h2 class="section-title">${icon('bulb')} لماذا هذه المقررات؟</h2>
        <ul class="reason-list">${sch.items.map(it => `<li><div class="rl-head"><span class="code-badge">${escapeHTML(it.course.code)}</span><b>${escapeHTML(it.course.name)}</b><span class="muted">${P().AR(it.course.hours)} س</span></div><p>${escapeHTML(P().courseReason(it.course, s.courses))}</p><small class="muted">${P().sectionTimeText(it.section)} · شعبة ${escapeHTML(it.section.number)}${it.section.estimated ? ' (تقديرية)' : ''}</small></li>`).join('')}</ul>
      </aside>
    </div>
    <div class="official-note" style="margin-top:16px" role="note">${icon('building')}<div><b>مساري لا تسجل المقررات ولا تضمن توفر المقاعد.</b> الشعب التقديرية أداة تخطيط — طابقها مع الشعب الرسمية المعلنة في جامعتك وأكمل التسجيل عبر النظام الرسمي.</div></div>
    <div class="actions-row"><div class="group"><button class="btn secondary" data-action="go" data-screen="07">${icon('arrow-right', 'sm')} العودة إلى البدائل</button><button class="btn secondary" data-action="edit-schedule">${icon('pencil', 'sm')} تعديل الجدول</button><button class="btn secondary" data-action="save-progress">${icon('save', 'sm')} حفظ أو تصدير</button></div><button class="btn primary" data-action="approve-schedule" ${critical ? 'disabled' : ''}>المتابعة بهذا الجدول ${icon('arrow-left', 'sm')}</button></div>
  </main>${productFooter()}`;
}

/* ════════════ 09 — تعديل الجدول ════════════ */
function editScreen(s) {
  const sch = s.schedule;
  if (!sch) return `${productHeader(s)}${stepper(5)}<main class="page"><div class="alert warning">${icon('alert')}<div>لا يوجد جدول للتعديل.</div></div></main>${productFooter()}`;
  const code = s.editCourseCode && sch.items.some(it => it.course.code === s.editCourseCode) ? s.editCourseCode : sch.items[0].course.code;
  const current = sch.items.find(it => it.course.code === code);
  const bank = (s.genResult && s.genResult.bank[code]) || [current.section];
  const custom = s.customSections.filter(x => x.courseCode === code);
  let allSecs = [...custom, ...bank.filter(b => !custom.some(c => c.id === b.id))];
  // ترتيب ذكي: البدائل الصالحة أولًا (فحص مبدئي سريع لكل شعبة)
  const rank = { valid: 0, flexible: 1, hours: 2, mandatory: 3, conflict: 4 };
  const cons = { goal: s.goal, minHours: s.minHours, maxHours: s.maxHours, blocked: s.blocked, preferences: s.preferences, maxGap: s.maxGap };
  allSecs = allSecs.map(sec => ({ sec, r: sec.id === current.section.id ? -1 : (rank[(P().checkSectionReplacement(sch, code, sec, cons) || {}).status] ?? 5) }))
    .sort((a, b) => a.r - b.r).map(x => x.sec);
  const candSec = s.editCandidateSectionId ? allSecs.find(x => x.id === s.editCandidateSectionId) : null;
  const check = s.editCheck;

  const secBtn = (sec, isCurrent) => {
    const active = candSec && candSec.id === sec.id;
    let stateHtml = '';
    if (!isCurrent && active && check) {
      const st = check.status;
      stateHtml = st === 'valid' ? `<span class="chip success">${icon('check', 'xs')} صالحة — لا تعارضات</span>`
        : st === 'flexible' ? `<span class="chip warning">${icon('alert', 'xs')} صالحة مع تجاوز تفضيل</span>`
        : st === 'conflict' ? `<span class="chip error">${icon('x-circle', 'xs')} متعارضة</span>`
        : st === 'mandatory' ? `<span class="chip error">${icon('lock', 'xs')} تخالف شرطًا أساسيًا</span>`
        : `<span class="chip warning">${icon('alert', 'xs')} خارج نطاق الساعات</span>`;
    }
    return `<button class="alt-item ${active ? 'selected' : ''} ${isCurrent ? 'current' : ''}" data-action="select-section" data-section="${sec.id}" ${isCurrent ? 'disabled' : ''}>
      <span class="alt-radio" aria-hidden="true"></span>
      <span class="alt-main"><b>شعبة ${escapeHTML(sec.number)} ${sec.estimated ? '<small class="muted">(تقديرية)</small>' : '<small class="muted">(مدخلة)</small>'}</b><small>${P().sectionTimeText(sec)} · ${escapeHTML(sec.room || '')}</small>${stateHtml}</span>
      ${isCurrent ? '<span class="chip navy">الحالية</span>' : ''}</button>`;
  };

  const checkLabel = t => t === 'ok' ? 'سليم' : t === 'warn' ? 'تجاوز' : 'مخالفة';
  const checkIcon = t => t === 'ok' ? icon('check') : t === 'bad' ? icon('x-circle') : icon('alert');
  let statusBox;
  if (!candSec) statusBox = ['info', 'info-circle', 'اختر شعبة بديلة للمعاينة', 'ستُفحص الشعبة المختارة فحصًا كاملًا (تعارضات، شروط أساسية، ساعات، تفضيلات) قبل أي اعتماد.'];
  else if (!check) statusBox = ['info', 'info-circle', 'جارٍ الفحص…', ''];
  else if (check.status === 'valid') statusBox = ['success', 'check-circle', 'التعديل صالح بالكامل', 'لا تعارضات ولا مخالفات — يمكنك اعتماده مباشرة.'];
  else if (check.status === 'flexible') statusBox = ['warning', 'alert', 'صالح مع تجاوز تفضيل قابل للتجاوز', `يقع في فترات فضّلت تجنبها: ${check.flexHits.map(escapeHTML).join('، ')}. يمكنك اعتماده أو اختيار شعبة أخرى.`];
  else if (check.status === 'conflict') statusBox = ['error', 'x-circle', 'تعارض زمني — لا يمكن الاعتماد', check.conflicts.map(escapeHTML).join('؛ ')];
  else if (check.status === 'mandatory') statusBox = ['error', 'x-circle', 'مخالفة شرط أساسي — لا يمكن الاعتماد', check.mandHits.map(escapeHTML).join('؛ ')];
  else statusBox = ['warning', 'alert', 'خارج نطاق الساعات', `ساعات الجدول بعد التعديل ${P().AR(check.metrics.hours)} — خارج نطاقك ${P().AR(s.minHours)}–${P().AR(s.maxHours)}.`];

  const beforeM = sch.metrics;
  const afterM = check ? check.metrics : null;
  return `${productHeader(s)}${stepper(5)}
  <main class="page">
    <div class="page-head"><div><span class="eyebrow">${icon('pencil', 'sm')} الخطوة 5 من 5</span><h1>تعديل الجدول</h1><p class="lede">استبدل شعبة، أو أدخل شعب جامعتك الحقيقية — ثم راجع نتيجة الفحص الكامل قبل الاعتماد.</p></div></div>

    <div class="edit-course-pick"><label for="editCourse">المقرر المراد تعديل شعبته:</label>
      <select id="editCourse" class="input" style="max-width:340px">${sch.items.map(it => `<option value="${it.course.code}" ${it.course.code === code ? 'selected' : ''}>${it.course.code} — ${escapeHTML(it.course.name)}</option>`).join('')}</select>
      <span class="chip navy">الشعبة الحالية: ${escapeHTML(current.section.number)}</span>
    </div>

    <div class="edit-grid">
      <section aria-labelledby="currentTitle"><h2 class="section-title" id="currentTitle">${icon('calendar')} الجدول الحالي</h2><p class="section-sub">المقرر المحدد: ${escapeHTML(code)} — ${escapeHTML(current.course.name)}</p>
        ${scheduleGridTable(sch.items)}
      </section>
      <aside aria-labelledby="altTitle"><h2 class="section-title" id="altTitle">${icon('layers')} بدائل الشعب — ${escapeHTML(code)}</h2><p class="section-sub">اختر شعبة لمعاينة أثرها قبل الاعتماد.</p>
        <div class="alt-list">${allSecs.map(sec => secBtn(sec, sec.id === current.section.id)).join('')}</div>
        <button class="btn secondary block" style="margin-top:10px" data-action="add-custom-section" data-code="${code}">${icon('plus', 'sm')} إدخال شعبة حقيقية من جامعتك</button>
      </aside>
    </div>

    <section class="impact-panel" aria-labelledby="impactTitle"><h2 class="section-title" id="impactTitle" style="margin-bottom:10px">${icon('zap')} أثر التعديل ونتيجة الفحص</h2>
      <div class="alert ${statusBox[0]}" role="status">${icon(statusBox[1])}<div><b>${statusBox[2]}</b><br>${statusBox[3]}</div></div>
      ${check ? `<div class="check-results" aria-label="نتائج الفحص">${check.checks.map(([name, t]) => `<div class="check-item ${t}">${checkIcon(t)}<span>${name}<br><small style="font-weight:400">${checkLabel(t)}</small></span></div>`).join('')}</div>
      <div class="before-after">
        <div class="impact-box"><b>قبل التعديل</b><div class="impact-stats"><div><b>${escapeHTML(current.section.number)}</b><span>الشعبة</span></div><div><b>${P().AR(beforeM.days)}</b><span>أيام حضور</span></div><div><b>${beforeM.gap ? P().AR(beforeM.gap) + ' س' : '0'}</b><span>أطول انتظار</span></div><div><b>0</b><span>تعارضات</span></div></div></div>
        <div class="impact-arrow">${icon('arrow-left', 'lg')}</div>
        <div class="impact-box after"><b>بعد اعتماد التعديل</b><div class="impact-stats"><div><b>${escapeHTML(candSec ? candSec.number : '—')}</b><span>الشعبة</span></div><div><b>${afterM ? P().AR(afterM.days) : '—'}</b><span>أيام حضور</span></div><div><b>${afterM ? (afterM.gap ? P().AR(afterM.gap) + ' س' : '0') : '—'}</b><span>أطول انتظار</span></div><div><b>${check.conflicts.length ? P().AR(check.conflicts.length) : '0'}</b><span>تعارضات</span></div></div></div>
      </div>` : ''}
    </section>
    <div class="actions-row"><div class="group"><button class="btn ghost" data-action="go" data-screen="08">${icon('arrow-right', 'sm')} إلغاء</button><button class="btn secondary" data-action="undo-edit" ${s.undoStack.length ? '' : 'disabled'}>${icon('undo', 'sm')} التراجع عن التعديل الأخير</button></div><button class="btn primary" data-action="apply-edit" ${check && check.canApply ? '' : 'disabled'}>${icon('check', 'sm')} اعتماد التعديل</button></div>
  </main>${productFooter()}`;
}

/* ════════════ 10 — الحفظ والتصدير ════════════ */
function saveScreen(s) {
  const sch = s.schedule;
  if (!sch) return `${productHeader(s)}${stepper(5)}<main class="page"><div class="alert warning">${icon('alert')}<div>لا يوجد جدول للحفظ بعد.</div></div></main>${productFooter()}`;
  const m = sch.metrics;
  const warns = m.warnings || [];
  return `${productHeader(s)}${stepper(5)}
  <main class="page">
    <div class="page-head"><div><span class="eyebrow">${icon('check-circle', 'sm')} الخطوة 5 من 5</span><h1>الجدول جاهز للمراجعة النهائية</h1><p class="lede">احفظ نسخة أو صدّرها، ثم أكمل التسجيل عبر النظام الرسمي للجامعة.</p></div></div>
    ${s.saved ? `<div class="alert success" role="status" style="margin-bottom:14px">${icon('check-circle')}<div><b>حُفظت الخطة</b><br>«${escapeHTML(s.planName)}» — تجدها في «خططي»${s.serverOn ? ' (محليًا وعلى الخادم)' : ' (محليًا في هذا المتصفح)'}.</div></div>` : ''}
    <div class="save-grid">
      <section class="card pad" aria-labelledby="sumTitle"><h2 class="section-title" id="sumTitle" style="margin-bottom:12px">${icon('file-text')} ملخص الجدول النهائي</h2>
        <div class="stat-strip" style="grid-template-columns:repeat(4,1fr);margin:0 0 14px">${[[P().AR(m.coursesCount), 'مقررات'], [P().AR(m.hours), 'ساعة'], [P().AR(m.days), 'أيام حضور'], [warns.length ? P().AR(warns.length) : '0', 'ملاحظات']].map(([v, l]) => `<div class="stat-cell"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
        <ul class="final-courses">${sch.items.map(it => `<li><span><span class="code-badge" style="margin-left:8px">${escapeHTML(it.course.code)}</span> ${escapeHTML(it.course.name)} <small class="muted">· ش ${escapeHTML(it.section.number)}${it.section.estimated ? ' تقديرية' : ''}</small></span><span class="muted">${P().AR(it.course.hours)} ساعات</span></li>`).join('')}</ul>
        ${warns.length ? `<div class="alert warning" style="margin-top:14px">${icon('alert', 'sm')}<div><b>ملاحظات متبقية:</b> ${warns.map(escapeHTML).join('، ')}.</div></div>` : `<div class="alert success" style="margin-top:14px">${icon('check-circle', 'sm')}<div>لا توجد ملاحظات — الجدول سليم.</div></div>`}
      </section>
      <section class="card pad" aria-labelledby="expTitle"><h2 class="section-title" id="expTitle" style="margin-bottom:4px">${icon('download')} الحفظ والتصدير</h2><p class="section-sub" style="margin-bottom:12px">كل الخيارات مجانية وتعمل دون حساب.</p>
        <div class="field" style="margin-bottom:12px"><label for="planName">اسم الخطة</label><input class="input" id="planName" value="${escapeHTML(s.planName)}" autocomplete="off"></div>
        <div class="export-grid">
          <button class="export-btn" data-action="save-local">${icon('save')}<b>حفظ داخل المنصة</b><small>${s.serverOn ? 'في متصفحك + مزامنة مع الخادم' : 'في متصفحك — يُستعاد من «خططي»'}</small></button>
          <button class="export-btn" data-action="export-pdf"><span class="ext">PDF</span><b>تصدير PDF</b><small>يفتح نافذة الطباعة للحفظ كـ PDF</small></button>
          <button class="export-btn" data-action="export-json">${icon('download')}<b>تصدير نسخة JSON</b><small>نسخة احتياطية تُستورد لاحقًا</small></button>
          <button class="export-btn" data-action="print">${icon('printer')}<b>طباعة</b><small>نسخة مختصرة بصفحة واحدة</small></button>
        </div>
        <button class="btn secondary block" style="margin-top:12px" data-action="share-advisor">${icon('share', 'sm')} نسخ ملخص الجدول للمرشد الأكاديمي</button>
      </section>
    </div>
    <div class="official-note" style="margin-top:16px" role="note">${icon('building', 'lg')}<div><b>لم تُسجل المقررات في نظام الجامعة.</b> يرجى إكمال التسجيل عبر النظام الرسمي والتأكد من توفر المقاعد — مساري لا تسجل المقررات ولا تضمن توفر المقاعد.</div></div>
    <div class="actions-row"><div class="group"><button class="btn secondary" data-action="go" data-screen="08">${icon('arrow-right', 'sm')} العودة إلى الجدول</button><button class="btn ghost" data-action="new-plan">${icon('plus', 'sm')} إعداد جدول جديد</button></div><button class="btn primary" data-action="save-local">${icon('save', 'sm')} حفظ الخطة</button></div>
  </main>${productFooter()}`;
}

/* ════════════ 11 — خططي المحفوظة ════════════ */
function plansScreen(s) {
  const plans = s.plans || [];
  return `${productHeader(s)}
  <main class="page">
    <div class="page-head"><div><span class="eyebrow">${icon('layers', 'sm')} مكتبتي</span><h1>خططي المحفوظة</h1><p class="lede">خططك محفوظة ${s.serverOn ? 'في متصفحك ومزامَنة مع الخادم' : 'محليًا في هذا المتصفح'} — صدّر نسخة JSON لحفظها خارج جهازك أو لنقلها لجهاز آخر.</p></div>
      <div class="group" style="display:flex;gap:10px"><label class="btn secondary" for="importJson">${icon('upload', 'sm')} استيراد نسخة JSON</label><input id="importJson" type="file" accept="application/json,.json" hidden><button class="btn primary" data-action="start-new">${icon('plus', 'sm')} خطة جديدة</button></div></div>
    ${plans.length ? `<div class="plans-grid">${plans.map(p => `<article class="plan-card">
        <div class="plan-head"><h3>${escapeHTML(p.name)}</h3><span class="chip navy">${P().AR((p.schedule && p.schedule.items || []).length)} مقررات · ${P().AR((p.schedule && p.schedule.metrics ? p.schedule.metrics.hours : 0))} ساعة</span></div>
        <p class="muted" style="font-size:12.5px;margin:4px 0 10px">حُفظت ${new Date(p.updatedAt || p.createdAt).toLocaleDateString('ar-SA')} · الهدف: ${escapeHTML((D().GOALS.find(g => g.v === p.goal) || {}).t || '—')}</p>
        <div class="plan-courses mono">${((p.schedule && p.schedule.items) || []).map(it => `<span class="code-badge">${escapeHTML(it.course.code)}</span>`).join(' ')}</div>
        <div class="plan-actions">
          <button class="btn sm primary" data-action="open-plan" data-id="${p.id}">${icon('eye', 'sm')} فتح</button>
          <button class="btn sm secondary" data-action="rename-plan" data-id="${p.id}">${icon('pencil', 'sm')} إعادة تسمية</button>
          <button class="btn sm secondary" data-action="export-plan-json" data-id="${p.id}">${icon('download', 'sm')} تصدير</button>
          <button class="btn sm danger" data-action="delete-plan" data-id="${p.id}">${icon('trash', 'sm')} حذف</button>
        </div>
      </article>`).join('')}</div>`
      : `<div class="card pad" style="text-align:center;padding:44px 20px">${icon('layers', 'xl')}<h2 style="color:var(--navy);margin:12px 0 6px">لا توجد خطط محفوظة بعد</h2><p class="muted" style="max-width:440px;margin:0 auto 16px">عندما تكمل إعداد جدولك اضغط «حفظ داخل المنصة» — سيظهر هنا ويمكنك فتحه في أي وقت.</p><button class="btn primary" data-action="start-new">ابدأ إعداد جدولك ${icon('arrow-left', 'sm')}</button></div>`}
    <div class="alert info" style="margin-top:16px">${icon('shield')}<div><b>أين تُخزن بياناتي؟</b> ${s.serverOn ? 'في قاعدة بيانات متصفحك (IndexedDB)، ونسخة على الخادم الذاتي الذي يستضيف هذه المنصة — لا طرف ثالث إطلاقًا.' : 'في قاعدة بيانات متصفحك (IndexedDB) فقط — لا تُرسل لأي خادم. صدّر نسخة JSON إن أردت نقلها أو الاحتفاظ بها.'}</div></div>
  </main>${productFooter()}`;
}

/* registry */
const SCREENS = {
  '01': homeScreen, '02': uploadScreen, '03': analysisScreen, '04': reviewScreen, '05': goalsScreen,
  '06': generatingScreen, '07': optionsScreen, '08': detailsScreen, '09': editScreen, '10': saveScreen, '11': plansScreen
};
window.Masari = { SCREENS, escapeHTML, icon, NEEDS_REVIEW };
