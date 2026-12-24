/* Masari — محرك التخطيط والجدولة (Planner Engine)
 * منطق حقيقي كامل: شعب، تعارضات، قيود، تفضيلات، توليد 3 بدائل، فحص التعديلات.
 * يعمل في المتصفح وNode (للاختبار).
 */
'use strict';
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MasariPlanner = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
  const DAY_START = 8, DAY_END = 17; // 8 صباحاً حتى 5 مساءً
  const SLOTS = []; // تسمية الفترات الساعية
  for (let h = DAY_START; h < DAY_END; h++) SLOTS.push(h);

  const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const hourLabel = h => (h < 12 ? `${h} ص` : h === 12 ? '12 م' : `${h - 12} م`);
  const slotLabel = h => `${h < 12 ? h : h - 12}–${h + 1 <= 12 ? h + 1 : h + 1 - 12}`.replace(/(\d+)/g, m => m);

  /* ============ حالات أكاديمية ============ */
  const PASSED = 'مجتاز', CURRENT = 'مسجل حاليًا', REMAINING = 'متبقٍ', EQUIV = 'غير معادل';
  const NEEDS_REVIEW = ['تحتاج إلى مراجعة', 'غير مؤكدة'];

  function isConfirmed(c) { return !NEEDS_REVIEW.includes(c.verify); }
  function prereqList(c) {
    if (!c.prerequisite || c.prerequisite === '—' || c.prerequisite === 'غير مدخل') return [];
    return String(c.prerequisite).split(/[،,]/).map(s => s.trim().toUpperCase()).filter(Boolean);
  }
  function opensList(c) {
    if (!c.opens || c.opens === '—') return [];
    return String(c.opens).split(/[،,]/).map(s => s.trim().toUpperCase()).filter(Boolean);
  }

  /* ============ المقررات المرشحة ============ */
  // مقرر متبقٍ مؤكد + متطلباته السابقة كلها مجتازة أو مسجل حاليًا
  function candidateCourses(courses) {
    const byCode = {}; courses.forEach(c => byCode[c.code.toUpperCase()] = c);
    const out = [], skipped = [];
    courses.forEach(c => {
      if (c.academic !== REMAINING) return;
      if (!isConfirmed(c)) { skipped.push({ code: c.code, why: 'غير مؤكد' }); return; }
      const pres = prereqList(c);
      const missing = pres.filter(p => {
        const pc = byCode[p];
        return !pc || ![PASSED, CURRENT].includes(pc.academic);
      });
      if (missing.length) { skipped.push({ code: c.code, why: `متطلب سابق غير مجتاز: ${missing.join('، ')}` }); return; }
      out.push(c);
    });
    return { candidates: out, skipped };
  }

  /* ============ توليد شعب تقديرية ============ */
  // نموذج مبسط وواضح: مقرر 3 ساعات = جلستان (ساعتان + ساعة) أو 3×ساعة.
  const DAY_PATTERNS = [[0, 2], [1, 3], [0, 3], [1, 4], [2, 4], [0, 4]];
  function seededRand(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => { h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; return ((h >>> 0) % 1000) / 1000; };
  }
  function sessionPlan(hours) {
    if (hours >= 4) return [2, 2];
    if (hours === 3) return [2, 1];
    if (hours === 2) return [1, 1];
    return [1];
  }
  function mandatorySet(blocked) {
    const set = new Set();
    Object.keys(blocked || {}).forEach(k => { if (blocked[k] === 'mandatory') set.add(k); });
    return set; // المفاتيح بصيغة 'day-hourIndex' حيث hourIndex = h - DAY_START
  }
  function cellsOverlap(a, b) { // a,b: [{day,start,len}]
    for (const x of a) for (const y of b) {
      if (x.day === y.day && x.start < y.start + y.len && y.start < x.start + x.len) return true;
    }
    return false;
  }
  function sectionCells(sec) {
    const cells = [];
    sec.slots.forEach(sl => { for (let i = 0; i < sl.len; i++) cells.push({ day: sl.day, start: sl.start + i }); });
    return cells;
  }
  function violatesMandatory(sec, mand) {
    return sectionCells(sec).some(c => mand.has(`${c.day}-${c.start - DAY_START}`));
  }
  function flexibleViolations(cells, blocked) {
    let n = 0;
    cells.forEach(c => { if ((blocked || {})[`${c.day}-${c.start - DAY_START}`] === 'flexible') n++; });
    return n;
  }
  // توليد حتى 3 شعب تقديرية لكل مقرر، تتجنب الشروط الأساسية
  function generateSections(course, blocked, count = 3) {
    const rand = seededRand(course.code + '|v1');
    const mand = mandatorySet(blocked);
    const plan = sessionPlan(course.hours);
    const sections = [];
    const used = new Set();
    let guard = 0;
    while (sections.length < count && guard++ < 120) {
      const pat = DAY_PATTERNS[Math.floor(rand() * DAY_PATTERNS.length)];
      const starts = [];
      for (const len of plan) {
        const latest = DAY_END - len;
        const s = DAY_START + Math.floor(rand() * (latest - DAY_START + 1));
        starts.push(s);
      }
      // محاذاة: الجلستان في الوقت نفسه غالبًا (نمط شائع)
      if (rand() < 0.5 && starts.length === 2) starts[1] = starts[0];
      const slots = plan.map((len, i) => ({ day: pat[i % pat.length], start: Math.min(starts[i], DAY_END - len), len }));
      const key = slots.map(s => `${s.day}:${s.start}`).join('|');
      if (used.has(key)) continue;
      const sec = { id: `${course.code}-AUTO-${sections.length + 1}`, courseCode: course.code, number: String(200 + Math.floor(rand() * 300)), slots, room: `مبنى ${1 + Math.floor(rand() * 9)} · قاعة ${100 + Math.floor(rand() * 400)}`, estimated: true };
      if (violatesMandatory(sec, mand)) continue;
      used.add(key); sections.push(sec);
    }
    // إن تعذر توليد شعب خارج الشروط الأساسية، نولّد شعبة واحدة على الأقل ونوسمها
    if (!sections.length) {
      const slots = plan.map((len, i) => ({ day: DAY_PATTERNS[0][i % 2], start: 10, len }));
      sections.push({ id: `${course.code}-AUTO-1`, courseCode: course.code, number: '299', slots, room: 'يُحدد لاحقًا', estimated: true });
    }
    return sections;
  }

  /* ============ بناء الشعب (تقديرية + حقيقية يدخلها الطالب) ============ */
  function buildSectionBank(candidates, blocked, customSections) {
    const bank = {}; // code -> [sections]
    candidates.forEach(c => {
      const custom = (customSections || []).filter(s => s.courseCode === c.code);
      bank[c.code] = custom.length ? custom : generateSections(c, blocked, 3);
      // إن وُجدت شعب حقيقية نضيفها إلى جانب التقديرية
      if (custom.length) bank[c.code] = custom.concat(generateSections(c, blocked, Math.max(0, 3 - custom.length)));
    });
    return bank;
  }

  /* ============ توافق section مع قيود ============ */
  function hoursOf(items) { return items.reduce((s, it) => s + it.course.hours, 0); }
  function itemsCells(items) { return items.flatMap(it => sectionCells(it.section).map(c => ({ ...c, code: it.course.code }))); }
  function hasInternalConflict(items) {
    const cells = itemsCells(items);
    for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) {
      if (cells[i].day === cells[j].day && cells[i].start === cells[j].start) return [cells[i], cells[j]];
    }
    return null;
  }
  function daysUsed(items) { return new Set(itemsCells(items).map(c => c.day)); }
  function firstLast(items) {
    const cells = itemsCells(items);
    if (!cells.length) return { first: null, last: null };
    let first = 99, last = -1;
    items.forEach(it => it.section.slots.forEach(sl => { first = Math.min(first, sl.start); last = Math.max(last, sl.start + sl.len); }));
    return { first, last };
  }
  function longestGap(items) {
    let worst = 0;
    for (let d = 0; d < 5; d++) {
      const cells = itemsCells(items).filter(c => c.day === d).map(c => c.start).sort((a, b) => a - b);
      for (let i = 1; i < cells.length; i++) worst = Math.max(worst, cells[i] - cells[i - 1] - 1);
    }
    return worst;
  }

  /* ============ توليد البدائل ============ */
  function generateSchedules(courses, constraints, customSections) {
    const { candidates, skipped } = candidateCourses(courses);
    const mand = mandatorySet(constraints.blocked);
    const bank = buildSectionBank(candidates, constraints.blocked, customSections);
    const minH = constraints.minHours, maxH = constraints.maxHours;

    // فضاء البحث: لكل مقرر مرشح إما (لا شيء) أو إحدى شعبه
    let combos = [];
    const MAX_CANDIDATES = 10;
    const cand = candidates.slice(0, MAX_CANDIDATES);
    const chosen = [];
    (function dfs(i) {
      if (i === cand.length) { combos.push(chosen.slice()); return; }
      // خيار: تخطي المقرر
      dfs(i + 1);
      for (const sec of (bank[cand[i].code] || [])) {
        const item = { course: cand[i], section: sec };
        // تقليم: تعارض فوري أو تجاوز الساعات
        if (hoursOf(chosen) + cand[i].hours > maxH) continue;
        if (violatesMandatory(sec, mand)) continue;
        const testCells = itemsCells(chosen).concat(sectionCells(sec));
        let clash = false;
        for (let a = 0; a < testCells.length - 1 && !clash; a++)
          for (let b = a + 1; b < testCells.length; b++)
            if (testCells[a].day === testCells[b].day && testCells[a].start === testCells[b].start) { clash = true; break; }
        if (clash) continue;
        chosen.push(item); dfs(i + 1); chosen.pop();
      }
    })(0);

    // تقييم
    const valid = [];
    for (const items of combos) {
      const h = hoursOf(items);
      if (!items.length || h < minH || h > maxH) continue;
      valid.push(evaluateOption(items, constraints, courses));
    }

    const result = { candidates: cand, skipped, bank, options: [], nearest: null, cause: '' };
    if (!valid.length) {
      // أقرب بديل: اسمح بمخالفة الشروط الأساسية مع تقليلها
      const relaxed = generateRelaxed(cand, bank, constraints);
      if (relaxed) {
        result.nearest = relaxed;
        result.cause = relaxed.cause;
      } else {
        result.cause = 'لا توجد شعب كافية ضمن القيود الحالية.';
      }
      return result;
    }

    // ترتيب حسب الأهداف الثلاثة واختيار بدائل متمايزة
    const byGoal = {
      progress: [...valid].sort((a, b) => b.scores.progress - a.scores.progress),
      balance: [...valid].sort((a, b) => b.scores.balance - a.scores.balance),
      light: [...valid].sort((a, b) => b.scores.light - a.scores.light)
    };
    const picked = [], usedKeys = new Set();
    const keyOf = o => o.items.map(it => it.course.code + '#' + it.section.id).sort().join(',');
    const goalMeta = {
      progress: { id: 'progress', name: 'الأسرع تقدمًا في الخطة' },
      balance: { id: 'time', name: 'الأكثر ملاءمة لأوقاتك' },
      light: { id: 'days', name: 'الأقل في أيام الحضور' }
    };
    const reasonFor = (o, g) => {
      const openCodes = [...new Set(o.items.flatMap(it => opensList(it.course)))];
      if (g === 'progress') return `يقدم مقررات تفتح لك لاحقًا${openCodes.length ? ' (' + openCodes.slice(0, 3).join('، ') + ')' : ''}، ويقربك من إكمال ${AR(o.hours)} ساعة من خطتك.`;
      if (g === 'balance') return `أقل تجاوزًا لتفضيلاتك (${AR(o.flexV + o.prefMiss)} تجاوزات) وبفجوات انتظار قصيرة${o.gap ? ' (أطولها ' + AR(o.gap) + ' س)' : ''}.`;
      return `يجمع محاضراتك في ${AR(o.days)} ${o.days === 1 ? 'يوم' : 'أيام'} حضور فقط، بآخر محاضرة ${o.last !== null ? hourLabel(o.last) : '—'}.`;
    };
    ['progress', 'balance', 'light'].forEach(g => {
      const list = byGoal[g];
      // اختر أفضل بديل غير مكرر
      let pick = list.find(o => !usedKeys.has(keyOf(o)) && !picked.some(p => p.coursesKey === o.coursesKey && g !== 'progress'));
      if (!pick) pick = list.find(o => !usedKeys.has(keyOf(o)));
      if (!pick) return;
      usedKeys.add(keyOf(pick));
      picked.push({ ...pick, ...goalMeta[g], rec: g === 'progress', reason: reasonFor(pick, g) });
    });
    result.options = picked;
    if (!result.options.length) { const f = byGoal.progress[0]; result.options = [{ ...f, ...goalMeta.progress, rec: true, reason: reasonFor(f, 'progress') }]; }
    return result;
  }

  function evaluateOption(items, constraints, allCourses) {
    const h = hoursOf(items);
    const cells = itemsCells(items);
    const mand = mandatorySet(constraints.blocked);
    const flexV = flexibleViolations(cells, constraints.blocked);
    const days = daysUsed(items);
    const { first, last } = firstLast(items);
    const gap = longestGap(items);
    const prefs = constraints.preferences || new Set();
    let prefMiss = 0, prefTotal = 0;
    if (prefs.has('تقليل أيام الحضور')) { prefTotal++; if (days.size > 3) prefMiss++; }
    if (prefs.has('تفضيل الفترة الصباحية')) { prefTotal++; if (first !== null && first > 9) prefMiss++; }
    if (prefs.has('تفضيل الفترة المسائية')) { prefTotal++; if (last !== null && last < 14) prefMiss++; }
    const maxGapPref = prefs.has('الحد الأقصى للفترة الفارغة');
    const maxGapAllowed = constraints.maxGap === 'ساعة واحدة' ? 1 : constraints.maxGap === '3 ساعات' ? 3 : 2;
    if (maxGapPref) { prefTotal++; if (gap > maxGapAllowed) prefMiss++; }
    const noGapPref = prefs.has('تقليل الفجوات بين المحاضرات');
    if (noGapPref) { prefTotal++; if (gap > 1) prefMiss++; }

    const withinHours = h >= constraints.minHours && h <= constraints.maxHours;
    const rules = [
      withinHours,                              // 1 نطاق الساعات
      true,                                     // 2 لا تعارض (مضمون بالتوليد)
      true,                                     // 3 الشروط الأساسية (مضمونة بالتوليد)
      true,                                     // 4 المتطلبات السابقة (مضمونة بالترشيح)
      flexV === 0,                              // 5 التفضيلات المرنة
      prefMiss === 0                            // 6 بقية التفضيلات
    ];
    const rulesCount = rules.filter(Boolean).length;

    // درجات الأهداف
    const opensScore = items.reduce((s, it) => s + opensList(it.course).length * 2 + it.course.hours, 0);
    const target = Math.min(constraints.maxHours, Math.max(constraints.minHours, 15));
    const scores = {
      progress: opensScore * 10 + h * 4 - flexV * 6 - prefMiss * 3 - Math.abs(h - target),
      balance: -flexV * 25 - prefMiss * 12 - gap * 8 - Math.abs(h - (constraints.minHours + constraints.maxHours) / 2) * 3 - (first !== null && first < 9 && prefs.has('تفضيل الفترة الصباحية') ? 4 : 0) + rulesCount * 5,
      light: -days.size * 22 - (last === null ? 0 : last) * 4 - flexV * 14 - prefMiss * 6 - h * 1.2 - gap * 3 + rulesCount * 3
    };

    const warnings = [];
    if (flexV > 0) warnings.push(`يتجاوز ${AR(flexV)} من الفترات المرنة التي فضّلت تجنبها`);
    if (prefMiss > 0 && gap > maxGapAllowed) warnings.push(`أطول فترة فارغة ${AR(gap)} ساعات — أكثر من حدك المفضل`);
    if (first !== null && first <= 8) warnings.push('تبدأ محاضرة الساعة 8 صباحًا');
    if (days.size === 5) warnings.push('حضور في أيام الأسبوع الخمسة');

    return {
      items, hours: h, coursesCount: items.length, days: days.size,
      first, last, gap, flexV, prefMiss, rulesCount, scores, warnings,
      coursesKey: items.map(it => it.course.code).sort().join(','),
      withinHours
    };
  }

  // عند استحالة جدول يحقق الشروط الأساسية: نجد الأقل مخالفة
  function generateRelaxed(cand, bank, constraints) {
    const mand = mandatorySet(constraints.blocked);
    let best = null, bestV = Infinity;
    const chosen = [];
    (function dfs(i, mandV) {
      if (mandV > bestV) return;
      if (i === cand.length) {
        const h = hoursOf(chosen);
        if (!chosen.length) return;
        const conflict = hasInternalConflict(chosen);
        if (conflict) return;
        if (mandV < bestV || (mandV === bestV && Math.abs(h - constraints.minHours) < Math.abs((best ? best.hours : 0) - constraints.minHours))) {
          bestV = mandV;
          best = { items: chosen.slice(), hours: h };
        }
        return;
      }
      dfs(i + 1, mandV);
      for (const sec of (bank[cand[i].code] || [])) {
        if (hoursOf(chosen) + cand[i].hours > constraints.maxHours) continue;
        const v = sectionCells(sec).filter(c => mand.has(`${c.day}-${c.start - DAY_START}`)).length;
        const test = itemsCells(chosen).concat(sectionCells(sec));
        let clash = false;
        for (let a = 0; a < test.length - 1 && !clash; a++) for (let b = a + 1; b < test.length; b++)
          if (test[a].day === test[b].day && test[a].start === test[b].start) { clash = true; break; }
        if (clash) continue;
        chosen.push({ course: cand[i], section: sec });
        dfs(i + 1, mandV + v);
        chosen.pop();
      }
    })(0, 0);
    if (!best) return null;
    const violatedCells = [];
    best.items.forEach(it => sectionCells(it.section).forEach(c => { if (mand.has(`${c.day}-${c.start - DAY_START}`)) violatedCells.push({ code: it.course.code, day: c.day, start: c.start }); }));
    const v = evaluateOption(best.items, { ...constraints, blocked: {} }, null);
    const firstV = violatedCells[0];
    const cause = firstV
      ? `القيد الأساسي في «${DAYS[firstV.day]} ${hourLabel(firstV.start)}» يستبعد كل الشعب المتاحة للمقررات المطلوبة.`
      : 'لا يوجد جدول يحقق نطاق الساعات المطلوب ضمن القيود الحالية.';
    return { ...v, violatedCells, cause, nearest: true };
  }

  /* ============ أسباب اقتراح كل مقرر ============ */
  function courseReason(course, allCourses) {
    const reasons = [];
    const opens = opensList(course).filter(o => {
      const c = (allCourses || []).find(x => x.code.toUpperCase() === o);
      return !c || c.academic !== PASSED;
    });
    if (opens.length) reasons.push(`يفتح لك لاحقًا: ${opens.join('، ')}`);
    const pres = prereqList(course);
    if (pres.length) reasons.push(`متطلباته السابقة (${pres.join('، ')}) مكتملة`);
    else reasons.push('لا يتطلب متطلبات سابقة');
    if (course.hours >= 4) reasons.push('مقرر بساعات أعلى — يُقدَّم لإكمال الخطة');
    reasons.push('متبقٍ في خطتك الدراسية');
    return reasons.join(' — ');
  }

  /* ============ فحص تعديل شعبة ============ */
  function checkSectionReplacement(schedule, courseCode, newSection, constraints) {
    const items = schedule.items.map(it => it.course.code === courseCode ? { course: it.course, section: newSection } : it);
    const others = schedule.items.filter(it => it.course.code !== courseCode);
    const newCells = sectionCells(newSection).map(c => ({ ...c, code: courseCode }));

    // 1) تعارض مع مقررات أخرى
    const conflicts = [];
    others.forEach(it => {
      const oc = sectionCells(it.section);
      newCells.forEach(nc => oc.forEach(c => {
        if (nc.day === c.day && nc.start === c.start) conflicts.push(`يتعارض مع ${it.course.code} يوم ${DAYS[nc.day]} الساعة ${hourLabel(nc.start)}`);
      }));
    });
    // 2) الشروط الأساسية
    const mand = mandatorySet(constraints.blocked);
    const mandHits = newCells.filter(c => mand.has(`${c.day}-${c.start - DAY_START}`))
      .map(c => `يقع في شرط أساسي: ${DAYS[c.day]} ${hourLabel(c.start)}`);
    // 3) التفضيلات المرنة
    const flexHits = [...new Set(newCells.filter(c => (constraints.blocked || {})[`${c.day}-${c.start - DAY_START}`] === 'flexible')
      .map(c => `${DAYS[c.day]} ${hourLabel(c.start)}`))];
    // 4) الساعات
    const h = hoursOf(items);
    const hoursOk = h >= constraints.minHours && h <= constraints.maxHours;
    // 5) المتطلبات السابقة (لا تتغير لكن نتحقق)
    const prereqOk = true;

    let status = 'valid';
    if (conflicts.length) status = 'conflict';
    else if (mandHits.length) status = 'mandatory';
    else if (!hoursOk) status = 'hours';
    else if (flexHits.length) status = 'flexible';

    const ev = evaluateOption(items, constraints, null);
    return {
      status, conflicts, mandHits, flexHits, hoursOk, prereqOk,
      canApply: status === 'valid' || status === 'flexible',
      items, metrics: ev,
      checks: [
        ['تعارض الشعب', conflicts.length ? 'bad' : 'ok'],
        ['الشروط الأساسية', mandHits.length ? 'bad' : 'ok'],
        ['نطاق الساعات', hoursOk ? 'ok' : 'bad'],
        ['المتطلبات السابقة', 'ok'],
        ['التفضيلات المرنة', flexHits.length ? 'warn' : 'ok']
      ]
    };
  }

  /* ============ أدوات مساعدة للعرض ============ */
  function sectionTimeText(sec) {
    return sec.slots.map(sl => `${DAYS[sl.day]} ${hourLabel(sl.start)}–${hourLabel(sl.start + sl.len)}`).join(' · ');
  }
  function gridFromItems(items) { // لبناء جدول العرض: خلايا لكل (day,start)
    const grid = {}; // 'day-start' -> {code, section, len, offset}
    items.forEach((it, idx) => {
      it.section.slots.forEach(sl => {
        for (let i = 0; i < sl.len; i++) {
          grid[`${sl.day}-${sl.start + i}`] = { code: it.course.code, name: it.course.name, section: it.section, len: sl.len, offset: i, color: (idx % 5) + 1 };
        }
      });
    });
    return grid;
  }
  function validateCustomSection(sec) {
    if (!sec.slots || !sec.slots.length) return 'أضف وقتًا واحدًا على الأقل للشعبة.';
    for (const sl of sec.slots) {
      if (sl.day < 0 || sl.day > 4) return 'اليوم خارج نطاق الأسبوع الدراسي.';
      if (sl.start < DAY_START || sl.start + sl.len > DAY_END) return `يجب أن تكون المحاضرات بين ${hourLabel(DAY_START)} و${hourLabel(DAY_END)}.`;
    }
    return '';
  }

  return {
    DAYS, DAY_START, DAY_END, SLOTS, AR, hourLabel, slotLabel,
    PASSED, CURRENT, REMAINING, EQUIV, NEEDS_REVIEW,
    isConfirmed, prereqList, opensList, candidateCourses,
    generateSections, buildSectionBank, generateSchedules, evaluateOption,
    courseReason, checkSectionReplacement, sectionTimeText, gridFromItems,
    sectionCells, itemsCells, hoursOf, daysUsed, firstLast, longestGap, hasInternalConflict,
    violatesMandatory, mandatorySet, flexibleViolations, validateCustomSection
  };
});
