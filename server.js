import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { fal } from '@fal-ai/client';
import { createClient } from '@supabase/supabase-js';

const app = express();
const PORT = Number(process.env.PORT || 3000);
const origins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5500')
  .split(',').map(x => x.trim()).filter(Boolean);
app.use(helmet());
app.use(cors({ origin(origin, cb) {
  if (!origin || origins.includes(origin)) return cb(null, true);
  cb(new Error('Origin not allowed'));
}}));
app.use(express.json({ limit: '32kb' }));
app.use('/api/', rateLimit({ windowMs: 60_000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, cb) {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
    cb(allowed ? null : new Error('Only JPG, PNG and WEBP images are accepted.'), allowed);
  }
});

const hasFal = Boolean(process.env.FAL_KEY);
if (hasFal) fal.config({ credentials: process.env.FAL_KEY });

const supabase = process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
      auth: { autoRefreshToken: false, persistSession: false }
    }) : null;

app.get('/api/health', (_req, res) => res.json({
  ok: true, service: 'ALTER API',
  generationConfigured: hasFal, databaseConfigured: Boolean(supabase)
}));

app.post('/api/generate', upload.single('image'), async (req, res) => {
  try {
    if (!hasFal) return res.status(503).json({ error: 'AI generation is not configured. Add FAL_KEY to backend environment variables.' });
    if (!req.file) return res.status(400).json({ error: 'Upload a JPG, PNG or WEBP image first.' });
    const styles = new Set(['Studio','Cinematic','Anime','3D Avatar','Watercolor','Fantasy','Professional','Minimal']);
    const style = styles.has(req.body.style) ? req.body.style : 'Studio';
    const extra = String(req.body.prompt || '').trim().slice(0, 500);
    const prompt = `Create a polished ${style.toLowerCase()} portrait using the supplied reference image. Preserve the subject's recognizable identity, facial structure, skin tone and expression as closely as the model allows. Keep the result tasteful and high quality. Do not add text, logos or watermarks. ${extra}`;
    const image = new File([req.file.buffer], req.file.originalname || 'upload', { type: req.file.mimetype });
    const imageUrl = await fal.storage.upload(image);
    const result = await fal.subscribe('fal-ai/flux-pro/kontext', {
      input: { prompt, image_url: imageUrl },
      logs: false
    });
    const output = result?.data?.images?.[0]?.url;
    if (!output) throw new Error('No generated image URL returned by provider.');
    res.json({ ok: true, imageUrl: output, prompt, provider: 'fal-ai/flux-pro/kontext' });
  } catch (e) {
    console.error('ALTER generation error:', e?.message || e);
    res.status(500).json({ error: 'Generation failed. Check server logs and provider balance, then retry.' });
  }
});

app.post('/api/history', async (req, res) => {
  if (!supabase) return res.status(503).json({ error: 'Supabase is not configured.' });
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Sign in required.' });
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  if (authError || !user) return res.status(401).json({ error: 'Invalid session.' });
  const { style, prompt, image_url } = req.body || {};
  const { data, error } = await supabase.from('generation_history')
    .insert({ user_id: user.id, style: String(style || '').slice(0,40),
      prompt: String(prompt || '').slice(0,1000), image_url: String(image_url || '').slice(0,2048) })
    .select('id,style,created_at').single();
  if (error) return res.status(500).json({ error: 'Could not save generation history.' });
  res.status(201).json({ ok: true, item: data });
});

app.use((err, _req, res, _next) => res.status(400).json({ error: err.message || 'Invalid request.' }));
app.listen(PORT, () => console.log(`ALTER API listening on ${PORT}`));
