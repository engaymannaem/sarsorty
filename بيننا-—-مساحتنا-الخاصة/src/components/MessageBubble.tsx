import React, { useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  Pause,
  Play,
  Reply,
  Smile,
  Star,
  Trash2,
} from 'lucide-react';
import { getBuiltinSticker } from '../data/stickers';
import type { ChatMessage, CustomSticker, PartnerId, PartnerProfile } from '../types';
import { formatClock, formatDuration } from '../utils/format';

interface MessageBubbleProps {
  message: ChatMessage;
  me: PartnerId;
  partnerId: PartnerId;
  partners: Record<PartnerId, PartnerProfile>;
  replyTarget?: ChatMessage;
  customStickers: CustomSticker[];
  onToggleFavorite: (messageId: string) => void;
  onReact: (messageId: string, emoji: string) => void;
  onReply: (message: ChatMessage) => void;
  onDelete: (messageId: string) => void;
  onOpenImage: (url: string, caption?: string) => void;
  onJumpToMessage?: (messageId: string) => void;
}

const REACTION_CHOICES = ['❤️', '😍', '😂', '🥹', '🔥'];

const VoicePlayer: React.FC<{
  url: string;
  durationSec?: number;
  isMe: boolean;
}> = ({ url, durationSec, isMe }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(durationSec || 0);

  function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
    } else {
      audio.play().catch(() => {});
    }
  }

  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="flex items-center gap-3 min-w-[210px] sm:min-w-[240px] py-1">
      <audio
        ref={audioRef}
        src={url}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrentTime(0);
        }}
      />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'إيقاف الفويس' : 'تشغيل الفويس'}
        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer ${
          isMe
            ? 'bg-white text-rose-800'
            : 'bg-rose-700 text-white'
        }`}
      >
        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
      </button>

      <div className="flex-1 space-y-1.5">
        <div
          className={`h-1.5 rounded-full overflow-hidden ${
            isMe ? 'bg-white/30' : 'bg-stone-300 dark:bg-stone-700'
          }`}
        >
          <div
            className={`h-full transition-all duration-100 ${
              isMe ? 'bg-white' : 'bg-rose-600'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div
          className={`flex items-center justify-between text-[11px] font-mono-num ${
            isMe ? 'text-rose-100' : 'text-stone-500 dark:text-stone-400'
          }`}
        >
          <span>{formatDuration(playing ? currentTime : duration)}</span>
          <span>فويس</span>
        </div>
      </div>
    </div>
  );
};

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  me,
  partnerId,
  partners,
  replyTarget,
  customStickers,
  onToggleFavorite,
  onReact,
  onReply,
  onDelete,
  onOpenImage,
  onJumpToMessage,
}) => {
  const [showReactions, setShowReactions] = useState(false);

  const isMe = message.senderId === me;
  const isStarred = message.favoritedBy.length > 0;
  const isStarredByMe = message.favoritedBy.includes(me);
  const reactionValues = Object.values(message.reactions).filter(Boolean) as string[];

  const builtinSticker =
    message.type === 'sticker' ? getBuiltinSticker(message.stickerId) : undefined;
  const customSticker =
    message.type === 'sticker' && !builtinSticker
      ? customStickers.find((s) => s.id === message.stickerId)
      : undefined;

  const isStickerOnly = message.type === 'sticker';

  return (
    <div
      id={`msg-${message.id}`}
      className={`group flex flex-col ${isMe ? 'items-start' : 'items-end'} gap-1`}
    >
      <div className={`flex items-end gap-2 max-w-[86%] sm:max-w-[70%] ${isMe ? '' : 'flex-row-reverse'}`}>
        {/* Message Content Container */}
        <div
          className={`relative transition-colors ${
            isStickerOnly
              ? 'p-1'
              : isMe
                ? 'rounded-2xl rounded-br-sm px-4 py-2.5 bg-rose-700 text-white shadow-sm'
                : 'rounded-2xl rounded-bl-sm px-4 py-2.5 bg-white dark:bg-[#241C21] text-[#181415] dark:text-stone-100 border border-stone-200/80 dark:border-stone-800 shadow-sm'
          }`}
        >
          {/* Story Reply Reference */}
          {message.storyReplyRef && (
            <div
              className={`mb-2 p-2 rounded-xl text-xs border ${
                isMe
                  ? 'bg-black/20 border-white/15 text-rose-100'
                  : 'bg-stone-100 dark:bg-stone-800/70 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
              }`}
            >
              <span className="font-medium block mb-0.5">
                رد على ستوري {message.storyReplyRef.authorId === me ? 'بتاعتك' : partners[partnerId].nicknameFromPartner || partners[partnerId].displayName}
              </span>
              {message.storyReplyRef.previewText && (
                <p className="truncate opacity-85">{message.storyReplyRef.previewText}</p>
              )}
            </div>
          )}

          {/* Quoted Reply Preview */}
          {replyTarget && (
            <button
              type="button"
              onClick={() => onJumpToMessage?.(replyTarget.id)}
              className={`w-full text-right mb-2 p-2 rounded-xl text-xs border transition-opacity hover:opacity-90 cursor-pointer ${
                isMe
                  ? 'bg-black/20 border-white/15 text-rose-100'
                  : 'bg-stone-100 dark:bg-stone-800/70 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
              }`}
            >
              <span className="font-semibold block">
                {replyTarget.senderId === me
                  ? partners[me].displayName
                  : partners[partnerId].nicknameFromPartner || partners[partnerId].displayName}
              </span>
              <span className="truncate block opacity-85">
                {replyTarget.text ||
                  (replyTarget.type === 'voice'
                    ? 'رسالة صوتية'
                    : replyTarget.type === 'image'
                      ? 'صورة'
                      : replyTarget.type === 'video'
                        ? 'فيديو'
                        : 'استيكر')}
              </span>
            </button>
          )}

          {/* Media / Sticker / Voice / Text Body */}
          {message.type === 'image' && message.mediaUrl && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onOpenImage(message.mediaUrl!, message.text)}
                className="block rounded-xl overflow-hidden max-w-[280px] sm:max-w-[320px] cursor-pointer"
              >
                <img
                  src={message.mediaUrl}
                  alt={message.text || 'صورة'}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-80 object-cover"
                />
              </button>
              {message.text && <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{message.text}</p>}
            </div>
          )}

          {message.type === 'video' && message.mediaUrl && (
            <div className="space-y-2">
              <video
                src={message.mediaUrl}
                controls
                playsInline
                className="rounded-xl max-w-[280px] sm:max-w-[340px] max-h-80 bg-black"
              />
              {message.text && <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{message.text}</p>}
            </div>
          )}

          {message.type === 'voice' && message.mediaUrl && (
            <VoicePlayer
              url={message.mediaUrl}
              durationSec={message.durationSec}
              isMe={isMe}
            />
          )}

          {message.type === 'sticker' && (
            <div className="w-32 h-32 sm:w-36 sm:h-36">
              {builtinSticker ? (
                builtinSticker.render()
              ) : customSticker ? (
                <img
                  src={customSticker.mediaUrl}
                  alt={customSticker.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-2xl"
                />
              ) : (
                <div className="w-full h-full rounded-2xl bg-stone-200 dark:bg-stone-800 flex items-center justify-center text-xs text-stone-500">
                  استيكر
                </div>
              )}
            </div>
          )}

          {(message.type === 'text' || message.type === 'story_reply') && message.text && (
            <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">
              {message.text}
            </p>
          )}

          {/* Reactions & Favorite Footer inside bubble */}
          <div
            className={`mt-1.5 flex items-center gap-2 text-[11px] ${
              isStickerOnly
                ? 'text-stone-500 dark:text-stone-400 justify-center'
                : isMe
                  ? 'text-rose-100/90'
                  : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            <span className="font-mono-num">{formatClock(message.createdAt)}</span>
            {isMe && (
              <span title={message.readByPartner ? 'تمت القراءة' : 'تم الإرسال'}>
                {message.readByPartner ? (
                  <CheckCheck className="w-3.5 h-3.5 inline" />
                ) : (
                  <Check className="w-3.5 h-3.5 inline opacity-75" />
                )}
              </span>
            )}
            {isStarred && (
              <span
                className={`inline-flex items-center gap-0.5 ${
                  isMe && !isStickerOnly ? 'text-amber-300' : 'text-amber-500'
                }`}
                title="في المفضلة"
              >
                <Star className="w-3 h-3 fill-current" />
              </span>
            )}
            {reactionValues.length > 0 && (
              <span className="inline-flex items-center gap-0.5">
                {reactionValues.map((em, idx) => (
                  <span key={idx}>{em}</span>
                ))}
              </span>
            )}
          </div>
        </div>

        {/* Message Quick Actions */}
        <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
          <button
            type="button"
            onClick={() => onToggleFavorite(message.id)}
            aria-label={isStarredByMe ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
            title={isStarredByMe ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
            className={`min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              isStarredByMe
                ? 'text-amber-500 bg-amber-500/10'
                : 'text-stone-400 hover:text-amber-500 hover:bg-stone-200/60 dark:hover:bg-stone-800'
            }`}
          >
            <Star className={`w-4 h-4 ${isStarredByMe ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowReactions((v) => !v)}
            aria-label="تفاعل"
            className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-stone-400 hover:text-rose-600 hover:bg-stone-200/60 dark:hover:bg-stone-800 cursor-pointer"
          >
            <Smile className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onReply(message)}
            aria-label="رد على الرسالة"
            className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 cursor-pointer"
          >
            <Reply className="w-4 h-4" />
          </button>

          {isMe && (
            <button
              type="button"
              onClick={() => onDelete(message.id)}
              aria-label="حذف الرسالة"
              className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-stone-400 hover:text-rose-600 hover:bg-stone-200/60 dark:hover:bg-stone-800 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Reaction Tray */}
      {showReactions && (
        <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-white dark:bg-[#241C21] border border-stone-200 dark:border-stone-800 shadow-lg">
          {REACTION_CHOICES.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                onReact(message.id, emoji);
                setShowReactions(false);
              }}
              className="w-8 h-8 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-center text-base transition-transform active:scale-90 cursor-pointer"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
