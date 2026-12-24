/* Masari — طبقة البيانات: IndexedDB (قاعدة بيانات المتصفح) + مزامنة اختيارية مع خادم ذاتي الاستضافة.
 * تعمل المنصة بالكامل دون خادم؛ و عند توفر الخادم (/api) تنعكس الخطط عليه تلقائيًا.
 */
'use strict';
(function (root) {
  const DB_NAME = 'masari-db', DB_VER = 1;
  const HAS_IDB = typeof indexedDB !== 'undefined';
  let dbPromise = null;
  let serverAvailable = null; // null = لم يُفحص بعد

  function openDB() {
    if (!HAS_IDB) return Promise.reject(new Error('NO_IDB'));
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('plans')) db.createObjectStore('plans', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'k' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }
  function idbTx(store, mode, fn) {
    return openDB().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const st = tx.objectStore(store);
      const out = fn(st);
      tx.oncomplete = () => resolve(out && out.result !== undefined ? out.result : out);
      tx.onerror = () => reject(tx.error);
    }));
  }
  // بديل localStorage عند غياب IndexedDB
  const ls = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('masari:' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('masari:' + k, JSON.stringify(v)); } catch { } }
  };

  const Store = {
    /* ——— مفتاح/قيمة (مسودة الجلسة والإعدادات) ——— */
    async kvGet(k, d = null) {
      try { const r = await idbTx('kv', 'readonly', st => st.get(k)); return r ? r.v : d; }
      catch { return ls.get('kv:' + k, d); }
    },
    async kvSet(k, v) {
      try { await idbTx('kv', 'readwrite', st => st.put({ k, v })); }
      catch { ls.set('kv:' + k, v); }
    },

    /* ——— الخطط المحفوظة ——— */
    async listPlans() {
      let local = [];
      try { local = (await idbTx('plans', 'readonly', st => st.getAll())) || []; }
      catch { local = ls.get('plans', []); }
      const remote = await Store.apiListPlans();
      if (remote) {
        const byId = new Map(local.map(p => [p.id, p]));
        remote.forEach(p => { const l = byId.get(p.id); if (!l || (p.updatedAt || 0) > (l.updatedAt || 0)) byId.set(p.id, p); });
        // خطط محلية غير موجودة على الخادم تُرفع
        local.filter(p => !remote.some(r => r.id === p.id)).forEach(p => Store.apiSavePlan(p));
        return [...byId.values()].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      }
      return local.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    },
    async savePlan(plan) {
      plan.updatedAt = Date.now();
      if (!plan.createdAt) plan.createdAt = plan.updatedAt;
      try { await idbTx('plans', 'readwrite', st => st.put(plan)); }
      catch { const all = ls.get('plans', []).filter(p => p.id !== plan.id); all.push(plan); ls.set('plans', all); }
      Store.apiSavePlan(plan); // مزامنة غير معطِلة
      return plan;
    },
    async deletePlan(id) {
      try { await idbTx('plans', 'readwrite', st => st.delete(id)); }
      catch { ls.set('plans', ls.get('plans', []).filter(p => p.id !== id)); }
      Store.apiDeletePlan(id);
    },

    /* ——— واجهة الخادم (اختيارية) ——— */
    async apiAvailable() {
      if (serverAvailable !== null) return serverAvailable;
      try {
        const r = await fetch('api/health', { cache: 'no-store' });
        serverAvailable = r.ok && (await r.json()).ok === true;
      } catch { serverAvailable = false; }
      return serverAvailable;
    },
    async apiListPlans() {
      if (!(await Store.apiAvailable())) return null;
      try { const r = await fetch('api/plans'); if (!r.ok) return null; return (await r.json()).plans || []; }
      catch { return null; }
    },
    async apiSavePlan(plan) {
      if (!(await Store.apiAvailable())) return false;
      try {
        const r = await fetch('api/plans/' + encodeURIComponent(plan.id), {
          method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(plan)
        });
        return r.ok;
      } catch { return false; }
    },
    async apiDeletePlan(id) {
      if (!(await Store.apiAvailable())) return false;
      try { const r = await fetch('api/plans/' + encodeURIComponent(id), { method: 'DELETE' }); return r.ok; }
      catch { return false; }
    },
    newId() { return 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }
  };

  root.MasariStore = Store;
})(typeof self !== 'undefined' ? self : this);
