const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;
const CONTENT_FILE = path.join(__dirname, 'content.json');

// Admin password — set via env var or change this default
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'cem2026';

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.static(__dirname));

// ── File upload (multer) ──────────────────────────────────────────────────────
const ALLOWED_TYPES = [
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'video/mp4', 'video/webm', 'video/ogg'
];
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, __dirname),
    filename:    (req, file, cb) => cb(null, file.originalname)
  }),
  limits: { fileSize: 200 * 1024 * 1024 }, // 200 MB (videos)
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Type de fichier non supporté'));
  }
});

// Simple Bearer-token auth for write operations
function requireAuth(req, res, next) {
  const auth = req.headers['authorization'] || '';
  if (!auth.startsWith('Bearer ') || auth.slice(7) !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

// ── API routes ────────────────────────────────────────────────────────────────

// GET /api/content  → returns the JSON content file
app.get('/api/content', (req, res) => {
  try {
    const raw = fs.readFileSync(CONTENT_FILE, 'utf8');
    res.json(JSON.parse(raw));
  } catch (err) {
    res.status(500).json({ error: 'Could not read content.json', detail: err.message });
  }
});

// POST /api/content  → overwrites the JSON content file (auth required)
app.post('/api/content', requireAuth, (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }
    fs.writeFileSync(CONTENT_FILE, JSON.stringify(req.body, null, 2), 'utf8');
    res.json({ success: true, message: 'Content saved successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Could not write content.json', detail: err.message });
  }
});

// POST /api/upload  → saves an image file to the project root (auth required)
app.post('/api/upload', requireAuth, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Aucun fichier reçu' });
  res.json({ filename: req.file.filename });
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('  CEM Tunisie CMS Server');
  console.log('  ─────────────────────────────────────');
  console.log(`  Site:   http://localhost:${PORT}`);
  console.log(`  Admin:  http://localhost:${PORT}/admin.html`);
  console.log(`  API:    http://localhost:${PORT}/api/content`);
  console.log(`  Password: ${ADMIN_PASSWORD}`);
  console.log('');
});
