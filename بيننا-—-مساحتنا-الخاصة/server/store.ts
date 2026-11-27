import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import type {
  ChatMessage,
  CoupleStatePayload,
  CoupleStory,
  CustomSticker,
  PartnerId,
  PartnerProfile,
} from '../src/types';

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.resolve(DATA_DIR, 'vault.json');

export const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface StoredCodeHash {
  salt: string;
  hash: string;
}

export interface MediaRecord {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  uploadedBy: PartnerId;
  createdAt: string;
}

interface StoredVault {
  spaceTitle: string;
  codes: {
    partner1: StoredCodeHash | null;
    partner2: StoredCodeHash | null;
  };
  partners: Record<PartnerId, PartnerProfile & { avatarMediaId?: string | null }>;
  messages: ChatMessage[];
  stories: CoupleStory[];
  customStickers: CustomSticker[];
  media: Record<string, MediaRecord>;
}

const DEFAULT_VAULT: StoredVault = {
  spaceTitle: 'بيننا',
  codes: {
    partner1: null,
    partner2: null,
  },
  partners: {
    partner1: {
      id: 'partner1',
      displayName: 'حبيبي',
      nicknameFromPartner: 'حبيبي',
      avatarUrl: null,
      avatarMediaId: null,
      statusNote: 'في عالمنا الخاص',
      lastSeenAt: new Date().toISOString(),
    },
    partner2: {
      id: 'partner2',
      displayName: 'حبيبتي',
      nicknameFromPartner: 'حبيبتي',
      avatarUrl: null,
      avatarMediaId: null,
      statusNote: 'دايماً معاك',
      lastSeenAt: new Date().toISOString(),
    },
  },
  messages: [],
  stories: [],
  customStickers: [],
  media: {},
};

let vault: StoredVault = structuredClone(DEFAULT_VAULT);
let writeQueue: Promise<void> = Promise.resolve();

// Optional env-configured codes (override claimed codes when both are set)
function getEnvCodes(): { code1: string; code2: string } | null {
  const c1 = (process.env.COUPLE_CODE_1 || '').trim();
  const c2 = (process.env.COUPLE_CODE_2 || '').trim();
  if (c1.length >= 2 && c2.length >= 2 && c1 !== c2) {
    return { code1: c1, code2: c2 };
  }
  return null;
}

const envCodeHashes = (() => {
  const env = getEnvCodes();
  if (!env) return null;
  return {
    partner1: hashCode(env.code1),
    partner2: hashCode(env.code2),
  };
})();

export function hashCode(code: string): StoredCodeHash {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(code, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyCodeHash(code: string, stored: StoredCodeHash): boolean {
  const derived = crypto.scryptSync(code, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export async function initStore(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoredVault>;
    vault = {
      ...structuredClone(DEFAULT_VAULT),
      ...parsed,
      codes: {
        ...DEFAULT_VAULT.codes,
        ...(parsed.codes || {}),
      },
      partners: {
        partner1: { ...DEFAULT_VAULT.partners.partner1, ...(parsed.partners?.partner1 || {}) },
        partner2: { ...DEFAULT_VAULT.partners.partner2, ...(parsed.partners?.partner2 || {}) },
      },
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      stories: Array.isArray(parsed.stories) ? parsed.stories : [],
      customStickers: Array.isArray(parsed.customStickers) ? parsed.customStickers : [],
      media: parsed.media || {},
    };
  } catch {
    await persistVault();
  }
}

function persistVault(): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    const tempPath = `${STORE_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(vault, null, 2), 'utf-8');
    await fs.rename(tempPath, STORE_PATH);
  });
  return writeQueue;
}

export function isEnvCodesActive(): boolean {
  return envCodeHashes !== null;
}

export function isConfigured(): boolean {
  if (envCodeHashes) return true;
  return Boolean(vault.codes.partner1 && vault.codes.partner2);
}

export async function setupInitialCodes(params: {
  code1: string;
  code2: string;
  name1?: string;
  name2?: string;
  spaceTitle?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isConfigured()) {
    return { ok: false, error: 'تم إعداد الأكواد مسبقاً بالفعل.' };
  }
  const c1 = params.code1.trim();
  const c2 = params.code2.trim();
  if (c1.length < 4 || c2.length < 4) {
    return { ok: false, error: 'كل كود لازم يكون ٤ حروف أو أرقام على الأقل.' };
  }
  if (c1 === c2) {
    return { ok: false, error: 'لازم الكودين يكونوا مختلفين عشان كل واحد يدخل بحسابه.' };
  }

  vault.codes.partner1 = hashCode(c1);
  vault.codes.partner2 = hashCode(c2);
  if (params.name1?.trim()) {
    const clean1 = params.name1.trim().slice(0, 32);
    vault.partners.partner1.displayName = clean1;
    vault.partners.partner1.nicknameFromPartner = clean1;
  }
  if (params.name2?.trim()) {
    const clean2 = params.name2.trim().slice(0, 32);
    vault.partners.partner2.displayName = clean2;
    vault.partners.partner2.nicknameFromPartner = clean2;
  }
  if (params.spaceTitle?.trim()) {
    vault.spaceTitle = params.spaceTitle.trim().slice(0, 40);
  }
  await persistVault();
  return { ok: true };
}

export function authenticateCode(code: string): PartnerId | null {
  const clean = code.trim();
  if (!clean) return null;
  const activeHashes = envCodeHashes || vault.codes;
  if (!activeHashes.partner1 || !activeHashes.partner2) return null;
  if (verifyCodeHash(clean, activeHashes.partner1)) return 'partner1';
  if (verifyCodeHash(clean, activeHashes.partner2)) return 'partner2';
  return null;
}

export async function changePartnerCode(
  partnerId: PartnerId,
  currentCode: string,
  newCode: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (envCodeHashes) {
    return { ok: false, error: 'الأكواد مُدارة من إعدادات البيئة حالياً.' };
  }
  const currentHash = vault.codes[partnerId];
  const otherId: PartnerId = partnerId === 'partner1' ? 'partner2' : 'partner1';
  const otherHash = vault.codes[otherId];
  if (!currentHash || !otherHash) {
    return { ok: false, error: 'الأكواد غير مهيأة.' };
  }
  if (!verifyCodeHash(currentCode.trim(), currentHash)) {
    return { ok: false, error: 'الكود الحالي غير صحيح.' };
  }
  const cleanNew = newCode.trim();
  if (cleanNew.length < 4 || cleanNew.length > 64) {
    return { ok: false, error: 'الكود الجديد لازم يكون بين ٤ و ٦٤ حرف أو رقم.' };
  }
  if (verifyCodeHash(cleanNew, otherHash)) {
    return { ok: false, error: 'مينفعش تستخدم نفس كود شريكك.' };
  }
  vault.codes[partnerId] = hashCode(cleanNew);
  await persistVault();
  return { ok: true };
}

// --- Session Tokens (HMAC-SHA256) ---

export function createSessionToken(partnerId: PartnerId): string {
  const payload = {
    sub: partnerId,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    jti: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): PartnerId | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as {
      sub?: string;
      exp?: number;
    };
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    if (parsed.sub !== 'partner1' && parsed.sub !== 'partner2') return null;
    return parsed.sub;
  } catch {
    return null;
  }
}

// --- Signed Media URLs ---

export function signMediaUrl(mediaId: string): string {
  const exp = Date.now() + 12 * 60 * 60 * 1000;
  const msg = `${mediaId}:${exp}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(msg).digest('base64url');
  return `/api/media/${encodeURIComponent(mediaId)}?exp=${exp}&sig=${sig}`;
}

export function verifyMediaSignature(mediaId: string, expStr: string, sig: string): boolean {
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const msg = `${mediaId}:${exp}`;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(msg).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function registerMedia(record: MediaRecord): Promise<MediaRecord> {
  vault.media[record.id] = record;
  await persistVault();
  return record;
}

export function getMediaRecord(mediaId: string): MediaRecord | null {
  return vault.media[mediaId] || null;
}

// --- Hydrated State Helpers ---

function hydrateMessage(msg: ChatMessage): ChatMessage {
  const hydrated: ChatMessage = { ...msg };
  if (hydrated.mediaId) {
    hydrated.mediaUrl = signMediaUrl(hydrated.mediaId);
  }
  if (hydrated.storyReplyRef) {
    const story = vault.stories.find((s) => s.id === hydrated.storyReplyRef?.storyId);
    hydrated.storyReplyRef = {
      ...hydrated.storyReplyRef,
      mediaUrl: story?.mediaId ? signMediaUrl(story.mediaId) : hydrated.storyReplyRef.mediaUrl,
    };
  }
  return hydrated;
}

function hydrateStory(story: CoupleStory): CoupleStory {
  return {
    ...story,
    mediaUrl: story.mediaId ? signMediaUrl(story.mediaId) : undefined,
  };
}

function hydratePartner(p: PartnerProfile & { avatarMediaId?: string | null }): PartnerProfile {
  return {
    id: p.id,
    displayName: p.displayName,
    nicknameFromPartner: p.nicknameFromPartner,
    avatarUrl: p.avatarMediaId ? signMediaUrl(p.avatarMediaId) : p.avatarUrl,
    statusNote: p.statusNote,
    lastSeenAt: p.lastSeenAt,
  };
}

function hydrateSticker(s: CustomSticker): CustomSticker {
  return {
    ...s,
    mediaUrl: signMediaUrl(s.mediaId),
  };
}

export function getActiveStories(): CoupleStory[] {
  const now = Date.now();
  return vault.stories
    .filter((s) => new Date(s.expiresAt).getTime() > now)
    .map(hydrateStory);
}

export function getStateForPartner(
  me: PartnerId,
  presence: Record<PartnerId, boolean>
): CoupleStatePayload {
  const partnerId: PartnerId = me === 'partner1' ? 'partner2' : 'partner1';
  return {
    me,
    partnerId,
    spaceTitle: vault.spaceTitle,
    partners: {
      partner1: hydratePartner(vault.partners.partner1),
      partner2: hydratePartner(vault.partners.partner2),
    },
    messages: vault.messages.map(hydrateMessage),
    stories: getActiveStories(),
    customStickers: vault.customStickers.map(hydrateSticker),
    presence,
    canChangeOwnCode: !isEnvCodesActive(),
  };
}

// --- Domain Mutations ---

export async function updateLastSeen(partnerId: PartnerId): Promise<void> {
  vault.partners[partnerId].lastSeenAt = new Date().toISOString();
  await persistVault();
}

export async function addMessage(input: {
  senderId: PartnerId;
  type: ChatMessage['type'];
  text?: string;
  mediaId?: string;
  mediaMime?: string;
  durationSec?: number;
  stickerId?: string;
  replyToId?: string;
  storyReplyRef?: ChatMessage['storyReplyRef'];
}): Promise<ChatMessage> {
  const msg: ChatMessage = {
    id: crypto.randomUUID(),
    senderId: input.senderId,
    type: input.type,
    text: input.text?.trim() ? input.text.trim().slice(0, 4000) : undefined,
    mediaId: input.mediaId,
    mediaMime: input.mediaMime,
    durationSec: input.durationSec,
    stickerId: input.stickerId,
    replyToId: input.replyToId,
    storyReplyRef: input.storyReplyRef,
    reactions: {},
    favoritedBy: [],
    readByPartner: false,
    createdAt: new Date().toISOString(),
  };
  vault.messages.push(msg);
  if (vault.messages.length > 2000) {
    vault.messages = vault.messages.slice(-2000);
  }
  await persistVault();
  return hydrateMessage(msg);
}

export async function toggleMessageFavorite(
  messageId: string,
  partnerId: PartnerId
): Promise<ChatMessage | null> {
  const msg = vault.messages.find((m) => m.id === messageId);
  if (!msg) return null;
  const idx = msg.favoritedBy.indexOf(partnerId);
  if (idx >= 0) {
    msg.favoritedBy.splice(idx, 1);
  } else {
    msg.favoritedBy.push(partnerId);
  }
  await persistVault();
  return hydrateMessage(msg);
}

export async function toggleMessageReaction(
  messageId: string,
  partnerId: PartnerId,
  emoji: string
): Promise<ChatMessage | null> {
  const msg = vault.messages.find((m) => m.id === messageId);
  if (!msg) return null;
  if (msg.reactions[partnerId] === emoji) {
    delete msg.reactions[partnerId];
  } else {
    msg.reactions[partnerId] = emoji.slice(0, 8);
  }
  await persistVault();
  return hydrateMessage(msg);
}

export async function markMessagesReadBy(readerId: PartnerId): Promise<string[]> {
  const otherId: PartnerId = readerId === 'partner1' ? 'partner2' : 'partner1';
  const updatedIds: string[] = [];
  for (const msg of vault.messages) {
    if (msg.senderId === otherId && !msg.readByPartner) {
      msg.readByPartner = true;
      updatedIds.push(msg.id);
    }
  }
  if (updatedIds.length > 0) {
    await persistVault();
  }
  return updatedIds;
}

export async function deleteMessage(
  messageId: string,
  requesterId: PartnerId
): Promise<boolean> {
  const idx = vault.messages.findIndex(
    (m) => m.id === messageId && m.senderId === requesterId
  );
  if (idx === -1) return false;
  vault.messages.splice(idx, 1);
  await persistVault();
  return true;
}

export async function addStory(input: {
  authorId: PartnerId;
  type: CoupleStory['type'];
  mediaId?: string;
  mediaMime?: string;
  text?: string;
  caption?: string;
  bgStyle?: CoupleStory['bgStyle'];
}): Promise<CoupleStory> {
  const now = Date.now();
  const story: CoupleStory = {
    id: crypto.randomUUID(),
    authorId: input.authorId,
    type: input.type,
    mediaId: input.mediaId,
    mediaMime: input.mediaMime,
    text: input.text?.trim().slice(0, 600),
    caption: input.caption?.trim().slice(0, 300),
    bgStyle: input.bgStyle || 'rose-dusk',
    viewedBy: [input.authorId],
    reactions: [],
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
  };
  vault.stories.push(story);
  // Prune expired stories older than 48h
  vault.stories = vault.stories.filter(
    (s) => new Date(s.expiresAt).getTime() > now - 24 * 60 * 60 * 1000
  );
  await persistVault();
  return hydrateStory(story);
}

export async function markStoryViewed(
  storyId: string,
  viewerId: PartnerId
): Promise<CoupleStory | null> {
  const story = vault.stories.find((s) => s.id === storyId);
  if (!story) return null;
  if (!story.viewedBy.includes(viewerId)) {
    story.viewedBy.push(viewerId);
    await persistVault();
  }
  return hydrateStory(story);
}

export async function reactToStory(
  storyId: string,
  partnerId: PartnerId,
  emoji: string
): Promise<CoupleStory | null> {
  const story = vault.stories.find((s) => s.id === storyId);
  if (!story) return null;
  story.reactions.push({
    partnerId,
    emoji: emoji.slice(0, 8),
    createdAt: new Date().toISOString(),
  });
  await persistVault();
  return hydrateStory(story);
}

export async function deleteStory(
  storyId: string,
  requesterId: PartnerId
): Promise<boolean> {
  const idx = vault.stories.findIndex(
    (s) => s.id === storyId && s.authorId === requesterId
  );
  if (idx === -1) return false;
  vault.stories.splice(idx, 1);
  await persistVault();
  return true;
}

export async function updateCustomization(
  actorId: PartnerId,
  payload: {
    myDisplayName?: string;
    myStatusNote?: string;
    myAvatarMediaId?: string | null;
    partnerNickname?: string;
    spaceTitle?: string;
  }
): Promise<{
  spaceTitle: string;
  partners: Record<PartnerId, PartnerProfile>;
}> {
  const otherId: PartnerId = actorId === 'partner1' ? 'partner2' : 'partner1';
  if (typeof payload.myDisplayName === 'string' && payload.myDisplayName.trim()) {
    vault.partners[actorId].displayName = payload.myDisplayName.trim().slice(0, 32);
  }
  if (typeof payload.myStatusNote === 'string') {
    vault.partners[actorId].statusNote = payload.myStatusNote.trim().slice(0, 60);
  }
  if (payload.myAvatarMediaId !== undefined) {
    vault.partners[actorId].avatarMediaId = payload.myAvatarMediaId;
  }
  if (typeof payload.partnerNickname === 'string' && payload.partnerNickname.trim()) {
    vault.partners[otherId].nicknameFromPartner = payload.partnerNickname.trim().slice(0, 32);
  }
  if (typeof payload.spaceTitle === 'string' && payload.spaceTitle.trim()) {
    vault.spaceTitle = payload.spaceTitle.trim().slice(0, 40);
  }
  await persistVault();
  return {
    spaceTitle: vault.spaceTitle,
    partners: {
      partner1: hydratePartner(vault.partners.partner1),
      partner2: hydratePartner(vault.partners.partner2),
    },
  };
}

export async function addCustomSticker(input: {
  mediaId: string;
  label: string;
  addedBy: PartnerId;
}): Promise<CustomSticker> {
  const sticker: CustomSticker = {
    id: `custom_${crypto.randomUUID()}`,
    mediaId: input.mediaId,
    mediaUrl: '',
    label: input.label.trim().slice(0, 32) || 'استيكر خاص',
    addedBy: input.addedBy,
    createdAt: new Date().toISOString(),
  };
  vault.customStickers.push(sticker);
  await persistVault();
  return hydrateSticker(sticker);
}

export function getStoryById(storyId: string): CoupleStory | null {
  const s = vault.stories.find((item) => item.id === storyId);
  return s ? hydrateStory(s) : null;
}
