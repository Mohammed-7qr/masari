/* Masari — مستخرج الخطة الدراسية من ملف PDF (استخراج حقيقي في المتصفح عبر PDF.js)
 * لا يرفع الملف لأي خادم — التحليل كله محلي على جهاز المستخدم.
 */
'use strict';
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MasariParser = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  /* ——— تطبيع الأرقام العربية/الفارسية ——— */
  function normalizeDigits(s) {
    return String(s)
      .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/٫/g, '.').replace(/٬/g, ',');
  }

  /* ——— كلمات دالة على الحالة الأكاديمية ——— */
  const STATUS_PATTERNS = [
    { re: /(مجتاز|اجتاز|ناجح|ناجحة|مكتمل|منجز|passed|completed|complete)/i, v: 'مجتاز' },
    { re: /(مسجل حالي|مسجل حالياً|مسجل حاليا|جاري التسجيل|مسجل الآن|current(ly)?\s*(registered|enrolled)?|enrolled|registered|in\s*progress)/i, v: 'مسجل حاليًا' },
    { re: /(غير معادل|غير مطابق|not\s*equivalent|non-?equiv)/i, v: 'غير معادل' },
    { re: /(متبق|متبقي|لم يدرس|لم يُدرس|لم يجتز|مخطط له|مقرر لاحق|remaining|not\s*taken|pending|planned|to\s*be\s*taken)/i, v: 'متبقٍ' }
  ];
  function detectStatus(line) {
    for (const p of STATUS_PATTERNS) if (p.re.test(line)) return p.v;
    return null;
  }

  /* ——— رمز مقرر: حرفان إلى أربعة + 3 أرقام (IT201 / CS 101 / MATH101) ——— */
  const CODE_RE = /\b([A-Z]{2,4})[\s\-]?(\d{3,4})\b/g;

  /* ——— تحليل سطور نصية إلى مقررات ——— */
  function parseCoursesFromText(rawText) {
    const text = normalizeDigits(rawText).replace(/\u200f|\u200e|\u00a0/g, ' ');
    const lines = text.split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const found = new Map(); // code -> course
    let seq = 0;

    for (const line of lines) {
      CODE_RE.lastIndex = 0;
      let m;
      const codesInLine = [];
      while ((m = CODE_RE.exec(line))) codesInLine.push({ code: m[1] + m[2], index: m.index, len: m[0].length });
      if (!codesInLine.length) continue;

      for (const ci of codesInLine) {
        const code = ci.code;
        // اسم المقرر: كلمات عربية بعد الرمز غالبًا (أو بين رمزين)
        const after = line.slice(ci.index + ci.len).trim();
        const before = line.slice(0, ci.index).trim();
        const arabicRun = s => {
          const m2 = s.match(/([\u0600-\u06FF][\u0600-\u06FF\s\-()،]{2,60})/);
          return m2 ? m2[1].replace(/\s+/g, ' ').trim() : '';
        };
        const latinRun = s => {
          // كلمات لاتينية بعد الرمز (أسماء المقررات في الخطط الإنجليزية)
          let t = s.replace(/\b(passed|completed|complete|current(ly)?(\s*(registered|enrolled))?|enrolled|registered|in\s*progress|remaining|not\s*taken|pending|planned|to\s*be\s*taken|not\s*equivalent|non-?equiv\w*)\b/ig, ' ');
          const m3 = t.match(/([A-Za-z][A-Za-z&\-\s]{3,60})/);
          return m3 ? m3[1].replace(/\s+/g, ' ').trim() : '';
        };
        let name = arabicRun(after) || arabicRun(before) || latinRun(after) || '';
        // إزالة كلمات الحالة من الاسم
        name = name.replace(/(مجتاز|متبق|متبقي|مسجل حاليًا|مسجل حالياً|غير معادل|ناجح|مكتمل)/g, '').replace(/\s+/g, ' ').trim();

        // الساعات: رقم من 1 إلى 6 قريب من الرمز
        let hours = null;
        const ctx = normalizeDigits(line);
        const hm = ctx.match(/(?:^|[^\d])([1-6])(?:[^\d]|$)/g) || [];
        const afterCode = normalizeDigits(after);
        const hm2 = afterCode.match(/(?:^|\s)([1-6])(?:\s|$)/);
        if (hm2) hours = Number(hm2[1]);
        else if (hm.length) {
          const nums = ctx.match(/(?:^|[^\d])([1-6])(?=[^\d]|$)/);
          if (nums) hours = Number(nums[1]);
        }

        const status = detectStatus(line);

        if (!found.has(code)) {
          const note = [];
          let verify = 'مؤكدة';
          if (!status) { verify = 'غير مؤكدة'; note.push('لم تُكتشف الحالة الأكاديمية بوضوح في الملف'); }
          if (!hours) { if (verify === 'مؤكدة') verify = 'تحتاج إلى مراجعة'; note.push('عدد الساعات غير واضح — افترضنا 3'); }
          if (!name) { if (verify === 'مؤكدة') verify = 'تحتاج إلى مراجعة'; note.push('اسم المقرر غير واضح في الملف'); }
          found.set(code, {
            code,
            name: name || code,
            hours: hours || 3,
            academic: status || 'متبقٍ',
            verify,
            prerequisite: 'غير مدخل',
            opens: '—',
            note: note.join('، '),
            _seq: seq++
          });
        } else {
          // دمج: أكمل الحقول الناقصة من سطور لاحقة
          const c = found.get(code);
          if (c.name === code && name) c.name = name;
          if (!status && c.academic === 'متبقٍ' && detectStatus(line)) c.academic = detectStatus(line);
          if (c.verify !== 'مؤكدة' && status && hours && name) {
            c.academic = status; c.verify = 'مؤكدة'; c.note = '';
          }
        }
      }
    }

    const courses = [...found.values()].sort((a, b) => a._seq - b._seq).map(c => { delete c._seq; return c; });
    return courses;
  }

  /* ——— استخراج النص من ملف PDF عبر PDF.js ——— */
  async function extractTextFromPDF(file, onProgress) {
    const pdfjsLib = (typeof window !== 'undefined' && window.pdfjsLib) ? window.pdfjsLib : null;
    if (!pdfjsLib) { const e = new Error('PDFJS_MISSING'); e.code = 'PDFJS_MISSING'; throw e; }
    if (pdfjsLib.GlobalWorkerOptions && typeof document !== 'undefined') pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';

    let buf = await file.arrayBuffer();
    if (buf instanceof ArrayBuffer) buf = new Uint8Array(buf);
    let doc;
    try {
      doc = await pdfjsLib.getDocument({ data: buf }).promise;
    } catch (err) {
      const e = new Error('PDF_OPEN_FAILED'); e.code = 'PDF_OPEN_FAILED'; throw e;
    }
    const maxPages = Math.min(doc.numPages, 30);
    let full = '';
    for (let p = 1; p <= maxPages; p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      // إعادة بناء السطور اعتمادًا على الإحداثي الرأسي
      let lastY = null, line = [];
      for (const item of tc.items) {
        const y = item.transform ? Math.round(item.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) { full += line.join(' ') + '\n'; line = []; }
        line.push(item.str);
        if (y !== null) lastY = y;
      }
      if (line.length) full += line.join(' ') + '\n';
      if (onProgress) onProgress(p / maxPages);
    }
    if (full.replace(/\s/g, '').length < 20) {
      const e = new Error('NO_TEXT'); e.code = 'NO_TEXT'; throw e;
    }
    return full;
  }

  /* ——— الواجهة الرئيسية: ملف ← مقررات ——— */
  async function parsePlanPDF(file, onStage) {
    const stage = (n) => { if (onStage) onStage(n); };
    stage(0); // قراءة الملف
    const text = await extractTextFromPDF(file, p => { if (p > 0.4) stage(1); });
    stage(1); // استخراج المقررات
    await new Promise(r => setTimeout(r, 60));
    const courses = parseCoursesFromText(text);
    stage(2); // تحديد الحالات
    await new Promise(r => setTimeout(r, 60));
    if (!courses.length) { const e = new Error('NO_COURSES'); e.code = 'NO_COURSES'; throw e; }
    stage(3); // التحقق
    await new Promise(r => setTimeout(r, 60));
    return { courses, textLength: text.length, uncertain: courses.filter(c => c.verify !== 'مؤكدة').length };
  }

  return { parseCoursesFromText, extractTextFromPDF, parsePlanPDF, normalizeDigits, detectStatus };
});
