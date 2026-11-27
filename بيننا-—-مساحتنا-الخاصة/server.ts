import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import multer from 'multer';
import path from 'path';
import { WebSocket, WebSocketServer } from 'ws';
import type { PartnerId } from './src/types';
import {
  addCustomSticker,
  addMessage,
  addStory,
  authenticateCode,
  changePartnerCode,
  createSessionToken,
  deleteMessage,
  deleteStory,
  getMediaRecord,
  getStateForPartner,
  getStoryById,
  initStore,
  isConfigured,
  isEnvCodesActive,
  markMessagesReadBy,
  markStoryViewed,
  reactToStory,
  registerMedia,
  setupInitialCodes,
  signMediaUrl,
  toggleMessageFavorite,
  toggleMessageReaction,
  updateCustomization,
  updateLastSeen,
  UPLOADS_DIR,
  verifyMediaSignature,
  verifySessionToken,
} from './server/store';

const PORT = Number(process.env.PORT) || 3000;

interface AuthedRequest extends Request {
  partnerId?: PartnerId;
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/mpeg',
  'audio/wav',
]);

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'audio/webm': '.webm',
  'audio/mp4': '.m4a',
  'audio/ogg': '.ogg',
  'audio/mpeg': '.mp3',
  'audio/wav': '.wav',
};

// Rate limiter for unlock attempts
const unlockAttempts = new Map<string, { count: number; resetAt: number }>();

function checkUnlockRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = unlockAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    unlockAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 10) {
    return false;
  }
  entry.count += 1;
  return true;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const partnerId = verifySessionToken(token);
  if (!partnerId) {
    res.status(401).json({ error: 'الجلسة غير صالحة أو منتهية، أدخل الكود الخاص بك.' });
    return;
  }
  req.partnerId = partnerId;
  next();
}

async function startServer() {
  await initStore();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  const upload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => {
        cb(null, UPLOADS_DIR);
      },
      filename: (_req, file, cb) => {
        const baseMime = file.mimetype.split(';')[0].trim().toLowerCase();
        const ext = EXT_BY_MIME[baseMime] || '';
        cb(null, `${crypto.randomUUID()}${ext}`);
      },
    }),
    limits: { fileSize: 35 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const baseMime = file.mimetype.split(';')[0].trim().toLowerCase();
      if (ALLOWED_MIME_TYPES.has(baseMime)) {
        cb(null, true);
      } else {
        cb(new Error('نوع الملف غير مدعوم.'));
      }
    },
  });

  // WebSocket client registry
  const socketsByPartner: Record<PartnerId, Set<WebSocket>> = {
    partner1: new Set(),
    partner2: new Set(),
  };

  function getPresence(): Record<PartnerId, boolean> {
    return {
      partner1: socketsByPartner.partner1.size > 0,
      partner2: socketsByPartner.partner2.size > 0,
    };
  }

  function broadcastEvent(event: string, payload: unknown, target?: PartnerId) {
    const serialized = JSON.stringify({ event, payload });
    const targets: PartnerId[] = target ? [target] : ['partner1', 'partner2'];
    for (const pid of targets) {
      for (const client of socketsByPartner[pid]) {
        if (client.readyState === WebSocket.OPEN) {
          client.send(serialized);
        }
      }
    }
  }

  // --- Auth Routes ---

  app.get('/api/auth/status', (_req, res) => {
    res.json({
      configured: isConfigured(),
      envManaged: isEnvCodesActive(),
    });
  });

  app.post('/api/auth/setup', async (req, res) => {
    const { code1, code2, name1, name2, spaceTitle } = req.body || {};
    if (typeof code1 !== 'string' || typeof code2 !== 'string') {
      res.status(400).json({ error: 'يرجى إدخال الكودين.' });
      return;
    }
    const result = await setupInitialCodes({
      code1,
      code2,
      name1: typeof name1 === 'string' ? name1 : undefined,
      name2: typeof name2 === 'string' ? name2 : undefined,
      spaceTitle: typeof spaceTitle === 'string' ? spaceTitle : undefined,
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    const token = createSessionToken('partner1');
    res.json({
      token,
      state: getStateForPartner('partner1', getPresence()),
    });
  });

  app.post('/api/auth/unlock', async (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkUnlockRateLimit(ip)) {
      res.status(429).json({ error: 'محاولات كثيرة، انتظر دقيقة وجرب تاني.' });
      return;
    }
    if (!isConfigured()) {
      res.status(409).json({ error: 'المساحة لسه محتاجة إعداد الكودين الأول.' });
      return;
    }
    const { code } = req.body || {};
    if (typeof code !== 'string' || !code.trim()) {
      res.status(400).json({ error: 'أدخل الكود الخاص بك.' });
      return;
    }
    const partnerId = authenticateCode(code);
    if (!partnerId) {
      res.status(401).json({ error: 'الكود ده مش صحيح، اتأكد منه وجرب تاني.' });
      return;
    }
    await updateLastSeen(partnerId);
    const token = createSessionToken(partnerId);
    res.json({
      token,
      state: getStateForPartner(partnerId, getPresence()),
    });
  });

  app.post('/api/auth/change-code', requireAuth, async (req: AuthedRequest, res) => {
    const { currentCode, newCode } = req.body || {};
    if (typeof currentCode !== 'string' || typeof newCode !== 'string') {
      res.status(400).json({ error: 'أدخل الكود الحالي والجديد.' });
      return;
    }
    const result = await changePartnerCode(req.partnerId!, currentCode, newCode);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
  });

  // --- State & Customization ---

  app.get('/api/state', requireAuth, (req: AuthedRequest, res) => {
    res.json(getStateForPartner(req.partnerId!, getPresence()));
  });

  app.patch('/api/profile', requireAuth, async (req: AuthedRequest, res) => {
    const { myDisplayName, myStatusNote, myAvatarMediaId, partnerNickname, spaceTitle } =
      req.body || {};
    const updated = await updateCustomization(req.partnerId!, {
      myDisplayName,
      myStatusNote,
      myAvatarMediaId,
      partnerNickname,
      spaceTitle,
    });
    broadcastEvent('profile:updated', updated);
    res.json(updated);
  });

  // --- Media Upload & Signed Streaming ---

  app.post(
    '/api/upload',
    requireAuth,
    (req: AuthedRequest, res: Response, next: NextFunction) => {
      upload.single('file')(req, res, (err: unknown) => {
        if (err) {
          const message = err instanceof Error ? err.message : 'فشل رفع الملف.';
          res.status(400).json({ error: message });
          return;
        }
        next();
      });
    },
    async (req: AuthedRequest, res: Response) => {
      if (!req.file) {
        res.status(400).json({ error: 'لم يتم إرفاق أي ملف.' });
        return;
      }
      const mediaId = crypto.randomUUID();
      const baseMime = req.file.mimetype.split(';')[0].trim().toLowerCase();
      await registerMedia({
        id: mediaId,
        filename: req.file.filename,
        mimeType: baseMime,
        size: req.file.size,
        uploadedBy: req.partnerId!,
        createdAt: new Date().toISOString(),
      });
      res.json({
        mediaId,
        mediaUrl: signMediaUrl(mediaId),
        mimeType: baseMime,
        size: req.file.size,
      });
    }
  );

  app.get('/api/media/:mediaId', (req, res) => {
    const mediaId = String(req.params.mediaId || '');
    const exp = String(req.query.exp || '');
    const sig = String(req.query.sig || '');
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    const sigValid = exp && sig && verifyMediaSignature(mediaId, exp, sig);
    const tokenValid = bearer && verifySessionToken(bearer);
    if (!sigValid && !tokenValid) {
      res.status(403).json({ error: 'غير مصرح بعرض هذا الملف.' });
      return;
    }

    const record = getMediaRecord(mediaId);
    if (!record) {
      res.status(404).json({ error: 'الملف غير موجود.' });
      return;
    }

    const resolvedPath = path.resolve(UPLOADS_DIR, record.filename);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'الملف غير موجود.' });
      return;
    }

    const stat = fs.statSync(resolvedPath);
    const total = stat.size;
    const range = req.headers.range;

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.setHeader('Accept-Ranges', 'bytes');

    if (range) {
      const match = /^bytes=(\d+)-(\d*)$/.exec(range);
      if (!match) {
        res.status(416).end();
        return;
      }
      const start = Number(match[1]);
      const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
      if (start >= total || start > end) {
        res.status(416).end();
        return;
      }
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', end - start + 1);
      res.setHeader('Content-Type', record.mimeType);
      fs.createReadStream(resolvedPath, { start, end }).pipe(res);
      return;
    }

    res.setHeader('Content-Length', total);
    res.setHeader('Content-Type', record.mimeType);
    fs.createReadStream(resolvedPath).pipe(res);
  });

  // --- Messages ---

  app.post('/api/messages', requireAuth, async (req: AuthedRequest, res) => {
    const {
      type,
      text,
      mediaId,
      mediaMime,
      durationSec,
      stickerId,
      replyToId,
      storyId,
    } = req.body || {};

    const validTypes = new Set(['text', 'image', 'video', 'voice', 'sticker', 'story_reply']);
    if (!validTypes.has(type)) {
      res.status(400).json({ error: 'نوع الرسالة غير صالح.' });
      return;
    }
    if (type === 'text' && (!text || typeof text !== 'string' || !text.trim())) {
      res.status(400).json({ error: 'الرسالة فارغة.' });
      return;
    }
    if ((type === 'image' || type === 'video' || type === 'voice') && (!mediaId || !getMediaRecord(String(mediaId)))) {
      res.status(400).json({ error: 'الملف غير موجود أو مفقود.' });
      return;
    }
    if (type === 'sticker' && !stickerId) {
      res.status(400).json({ error: 'الاستيكر مفقود.' });
      return;
    }

    let storyReplyRef;
    if (type === 'story_reply' && typeof storyId === 'string') {
      const story = getStoryById(storyId);
      if (story) {
        storyReplyRef = {
          storyId: story.id,
          authorId: story.authorId,
          previewText: story.text || story.caption || undefined,
          mediaUrl: story.mediaUrl,
          storyType: story.type,
        };
      }
    }

    const msg = await addMessage({
      senderId: req.partnerId!,
      type,
      text: typeof text === 'string' ? text : undefined,
      mediaId: typeof mediaId === 'string' ? mediaId : undefined,
      mediaMime: typeof mediaMime === 'string' ? mediaMime : undefined,
      durationSec: typeof durationSec === 'number' ? durationSec : undefined,
      stickerId: typeof stickerId === 'string' ? stickerId : undefined,
      replyToId: typeof replyToId === 'string' ? replyToId : undefined,
      storyReplyRef,
    });

    broadcastEvent('message:created', msg);
    res.json(msg);
  });

  app.post('/api/messages/:id/favorite', requireAuth, async (req: AuthedRequest, res) => {
    const updated = await toggleMessageFavorite(String(req.params.id), req.partnerId!);
    if (!updated) {
      res.status(404).json({ error: 'الرسالة غير موجودة.' });
      return;
    }
    broadcastEvent('message:updated', updated);
    res.json(updated);
  });

  app.post('/api/messages/:id/react', requireAuth, async (req: AuthedRequest, res) => {
    const { emoji } = req.body || {};
    if (typeof emoji !== 'string' || !emoji.trim()) {
      res.status(400).json({ error: 'التفاعل غير صالح.' });
      return;
    }
    const updated = await toggleMessageReaction(String(req.params.id), req.partnerId!, emoji);
    if (!updated) {
      res.status(404).json({ error: 'الرسالة غير موجودة.' });
      return;
    }
    broadcastEvent('message:updated', updated);
    res.json(updated);
  });

  app.post('/api/messages/read', requireAuth, async (req: AuthedRequest, res) => {
    const updatedIds = await markMessagesReadBy(req.partnerId!);
    if (updatedIds.length > 0) {
      broadcastEvent('messages:read', { readerId: req.partnerId!, messageIds: updatedIds });
    }
    res.json({ updatedIds });
  });

  app.delete('/api/messages/:id', requireAuth, async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const deleted = await deleteMessage(id, req.partnerId!);
    if (!deleted) {
      res.status(404).json({ error: 'مش ممكن مسح الرسالة دي.' });
      return;
    }
    broadcastEvent('message:deleted', { id });
    res.json({ ok: true });
  });

  // --- Stories ---

  app.post('/api/stories', requireAuth, async (req: AuthedRequest, res) => {
    const { type, mediaId, mediaMime, text, caption, bgStyle } = req.body || {};
    if (type !== 'image' && type !== 'video' && type !== 'text') {
      res.status(400).json({ error: 'نوع الستوري غير صالح.' });
      return;
    }
    if (type === 'text' && (!text || typeof text !== 'string' || !text.trim())) {
      res.status(400).json({ error: 'اكتب نص للستوري.' });
      return;
    }
    if ((type === 'image' || type === 'video') && (!mediaId || !getMediaRecord(String(mediaId)))) {
      res.status(400).json({ error: 'ملف الستوري غير موجود أو مفقود.' });
      return;
    }
    const story = await addStory({
      authorId: req.partnerId!,
      type,
      mediaId: typeof mediaId === 'string' ? mediaId : undefined,
      mediaMime: typeof mediaMime === 'string' ? mediaMime : undefined,
      text: typeof text === 'string' ? text : undefined,
      caption: typeof caption === 'string' ? caption : undefined,
      bgStyle,
    });
    broadcastEvent('story:created', story);
    res.json(story);
  });

  app.post('/api/stories/:id/view', requireAuth, async (req: AuthedRequest, res) => {
    const story = await markStoryViewed(String(req.params.id), req.partnerId!);
    if (!story) {
      res.status(404).json({ error: 'الستوري غير موجودة.' });
      return;
    }
    broadcastEvent('story:updated', story);
    res.json(story);
  });

  app.post('/api/stories/:id/react', requireAuth, async (req: AuthedRequest, res) => {
    const { emoji } = req.body || {};
    if (typeof emoji !== 'string' || !emoji.trim()) {
      res.status(400).json({ error: 'التفاعل غير صالح.' });
      return;
    }
    const story = await reactToStory(String(req.params.id), req.partnerId!, emoji);
    if (!story) {
      res.status(404).json({ error: 'الستوري غير موجودة.' });
      return;
    }
    broadcastEvent('story:updated', story);
    res.json(story);
  });

  app.delete('/api/stories/:id', requireAuth, async (req: AuthedRequest, res) => {
    const id = String(req.params.id);
    const deleted = await deleteStory(id, req.partnerId!);
    if (!deleted) {
      res.status(404).json({ error: 'مش ممكن مسح الستوري دي.' });
      return;
    }
    broadcastEvent('story:deleted', { id });
    res.json({ ok: true });
  });

  // --- Custom Stickers ---

  app.post('/api/stickers', requireAuth, async (req: AuthedRequest, res) => {
    const { mediaId, label } = req.body || {};
    if (typeof mediaId !== 'string' || !mediaId || !getMediaRecord(mediaId)) {
      res.status(400).json({ error: 'صورة الاستيكر مطلوبة.' });
      return;
    }
    const sticker = await addCustomSticker({
      mediaId,
      label: typeof label === 'string' ? label : 'استيكر خاص',
      addedBy: req.partnerId!,
    });
    broadcastEvent('sticker:created', sticker);
    res.json(sticker);
  });

  // --- Vite / Static Frontend ---

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);

  // --- WebSocket Server ---
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (url.pathname !== '/ws') {
      return;
    }
    const token = url.searchParams.get('token');
    const partnerId = verifySessionToken(token);
    if (!partnerId) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, partnerId);
    });
  });

  wss.on('connection', (ws: WebSocket, partnerId: PartnerId) => {
    socketsByPartner[partnerId].add(ws);
    broadcastEvent('presence:update', getPresence());

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as { event?: string; payload?: Record<string, unknown> };
        const otherId: PartnerId = partnerId === 'partner1' ? 'partner2' : 'partner1';

        if (msg.event === 'typing') {
          broadcastEvent(
            'typing:update',
            { partnerId, isTyping: Boolean(msg.payload?.isTyping) },
            otherId
          );
        } else if (
          msg.event === 'call:offer' ||
          msg.event === 'call:answer' ||
          msg.event === 'call:ice' ||
          msg.event === 'call:hangup' ||
          msg.event === 'call:reject'
        ) {
          broadcastEvent(msg.event, { from: partnerId, ...(msg.payload || {}) }, otherId);
        }
      } catch {
        // Ignore malformed socket frames
      }
    });

    ws.on('close', async () => {
      socketsByPartner[partnerId].delete(ws);
      await updateLastSeen(partnerId);
      broadcastEvent('presence:update', {
        ...getPresence(),
        lastSeenUpdate: { partnerId, lastSeenAt: new Date().toISOString() },
      });
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
