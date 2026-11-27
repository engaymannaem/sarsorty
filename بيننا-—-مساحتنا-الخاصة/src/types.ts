export type PartnerId = 'partner1' | 'partner2';

export interface PartnerProfile {
  id: PartnerId;
  displayName: string;
  /** Custom nickname given by the other partner ("تسمي حبيبتك/حبيبك براحتك") */
  nicknameFromPartner: string;
  avatarUrl: string | null;
  statusNote: string;
  lastSeenAt: string;
}

export type MessageType = 'text' | 'image' | 'video' | 'voice' | 'sticker' | 'story_reply';

export interface StoryReplyRef {
  storyId: string;
  authorId: PartnerId;
  previewText?: string;
  mediaUrl?: string;
  storyType: 'image' | 'video' | 'text';
}

export interface ChatMessage {
  id: string;
  senderId: PartnerId;
  type: MessageType;
  text?: string;
  mediaId?: string;
  mediaUrl?: string;
  mediaMime?: string;
  durationSec?: number;
  stickerId?: string;
  replyToId?: string;
  storyReplyRef?: StoryReplyRef;
  reactions: Partial<Record<PartnerId, string>>;
  favoritedBy: PartnerId[];
  readByPartner: boolean;
  createdAt: string;
}

export type StoryBgStyle = 'rose-dusk' | 'obsidian-gold' | 'sage-linen' | 'midnight-plum';

export interface StoryReaction {
  partnerId: PartnerId;
  emoji: string;
  createdAt: string;
}

export interface CoupleStory {
  id: string;
  authorId: PartnerId;
  type: 'image' | 'video' | 'text';
  mediaId?: string;
  mediaUrl?: string;
  mediaMime?: string;
  text?: string;
  caption?: string;
  bgStyle?: StoryBgStyle;
  viewedBy: PartnerId[];
  reactions: StoryReaction[];
  createdAt: string;
  expiresAt: string;
}

export interface CustomSticker {
  id: string;
  mediaId: string;
  mediaUrl: string;
  label: string;
  addedBy: PartnerId;
  createdAt: string;
}

export interface CoupleStatePayload {
  me: PartnerId;
  partnerId: PartnerId;
  spaceTitle: string;
  partners: Record<PartnerId, PartnerProfile>;
  messages: ChatMessage[];
  stories: CoupleStory[];
  customStickers: CustomSticker[];
  presence: Record<PartnerId, boolean>;
  canChangeOwnCode: boolean;
}
