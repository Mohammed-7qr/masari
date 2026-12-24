/* ═══════════════════════════════════════════════════════════════
   خادم منصة مساري — بسيط ومجاني بالكامل (Node + Express)
   • يقدّم ملفات الموقع من public/
   • واجهة REST اختيارية لحفظ الخطط: /api/health و /api/plans
   • قاعدة بيانات: SQLite إن توفر (Node 22+ عبر node:sqlite) وإلا ملف JSON
   • لا حسابات ولا تتبع — بيانات الطلاب تبقى عندهم
   التشغيل:  npm install  ثم  npm start   (أو: node server.js)
   ═══════════════════════════════════════════════════════════════ */
'use strict';
const path = require('path');
const fs = require('fs');
const express = require('express');

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.MASARI_DATA || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'plans.json');
fs.mkdirSync(DATA_DIR, { recursive: true });

/* ——— طبقة تخزين الخطط: SQLite (اختياري) أو JSON ——— */
let storage;
try {
  const { DatabaseSync } = require('node:sqlite'); // Node 22+
  const db = new DatabaseSync(path.join(DATA_DIR, 'masari.sqlite'));
  db.exec('CREATE TABLE IF NOT EXISTS plans (id TEXT PRIMARY KEY, updatedAt INTEGER, body TEXT)');
  storage = {
    kind: 'sqlite',
    all: () => db.prepare('SELECT body FROM plans ORDER BY updatedAt DESC').all().map(r => JSON.parse(r.body)),
    put: p => { db.prepare('INSERT INTO plans (id, updatedAt, body) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET updatedAt=excluded.updatedAt, body=excluded.body').run(p.id, p.updatedAt || Date.now(), JSON.stringify(p)); },
    del: id => { db.prepare('DELETE FROM plans WHERE id = ?').run(id); }
  };
} catch {
  const readAll = () => { try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { return []; } };
  const writeAll = list => fs.writeFileSync(DB_FILE, JSON.stringify(list, null, 2));
  storage = {
    kind: 'json',
    all: () => readAll(),
    put: p => { const list = readAll().filter(x => x.id !== p.id); list.push(p); writeAll(list); },
    del: id => writeAll(readAll().filter(x => x.id !== id))
  };
}

/* ——— التطبيق ——— */
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

// تقديم الملفات الثابتة
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
app.use(express.static(PUBLIC_DIR, { extensions: ['html'], setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache') }));

// صحة الخادم
app.get('/api/health', (req, res) => res.json({ ok: true, app: 'masari', version: '2.0.0', storage: storage.kind, time: new Date().toISOString() }));

// الخطط: قائمة
app.get('/api/plans', (req, res) => {
  try { res.json({ plans: storage.all() }); }
  catch { res.status(500).json({ error: 'storage' }); }
});
// الخطط: حفظ/تحديث
app.put('/api/plans/:id', (req, res) => {
  const plan = req.body;
  if (!plan || typeof plan !== 'object' || !plan.id || plan.id !== req.params.id) return res.status(400).json({ error: 'bad-plan' });
  if (!plan.name || !plan.schedule) return res.status(400).json({ error: 'incomplete-plan' });
  try { plan.updatedAt = plan.updatedAt || Date.now(); storage.put(plan); res.json({ ok: true }); }
  catch { res.status(500).json({ error: 'storage' }); }
});
// الخطط: حذف
app.delete('/api/plans/:id', (req, res) => {
  try { storage.del(req.params.id); res.json({ ok: true }); }
  catch { res.status(500).json({ error: 'storage' }); }
});

// أي مسار آخر → index.html (تطبيق صفحة واحدة بمسارات hash أصلًا)
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'not-found' });
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✓ مساري يعمل الآن على http://localhost:${PORT}  (التخزين: ${storage.kind})`);
});
