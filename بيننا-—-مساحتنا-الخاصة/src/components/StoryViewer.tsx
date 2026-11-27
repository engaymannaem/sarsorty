import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Heart, Send, Trash2, X } from 'lucide-react';
import type { CoupleStory, PartnerId, PartnerProfile, StoryBgStyle } from '../types';
import { formatRelativeTime, resolveAvatar } from '../utils/format';

interface StoryViewerProps {
  me: PartnerId;
  partnerId: PartnerId;
  partners: Record<PartnerId, PartnerProfile>;
  stories: CoupleStory[];
  initialIndex?: number;
  onClose: () => void;
  onMarkViewed: (storyId: string) => void;
  onReact: (storyId: string, emoji: string) => void;
  onReplyToStory: (story: CoupleStory, text: string) => Promise<void>;
  onDeleteStory: (storyId: string) => Promise<void>;
}

const BG_STYLES: Record<StoryBgStyle, string> = {
  'rose-dusk': 'bg-gradient-to-br from-rose-900 via-rose-700 to-amber-700',
  'obsidian-gold': 'bg-gradient-to-br from-stone-950 via-stone-800 to-amber-900',
  'sage-linen': 'bg-gradient-to-br from-emerald-950 via-teal-800 to-stone-700',
  'midnight-plum': 'bg-gradient-to-br from-[#1C0F18] via-[#4A1936] to-[#831843]',
};

const QUICK_REACTIONS = ['❤️', '😍', '🔥', '🥹', '😂'];

export const StoryViewer: React.FC<StoryViewerProps> = ({
  me,
  partnerId,
  partners,
  stories,
  initialIndex = 0,
  onClose,
  onMarkViewed,
  onReact,
  onReplyToStory,
  onDeleteStory,
}) => {
  const [index, setIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  const currentStory = stories[index];

  useEffect(() => {
    if (!currentStory) {
      onClose();
      return;
    }
    if (!currentStory.viewedBy.includes(me)) {
      onMarkViewed(currentStory.id);
    }
    setProgress(0);
  }, [currentStory?.id]);

  useEffect(() => {
    if (!currentStory || paused || currentStory.type === 'video') return;
    const duration = 6000;
    const stepMs = 50;
    const id = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs / duration) * 100;
        if (next >= 100) {
          if (index < stories.length - 1) {
            setIndex((i) => i + 1);
          } else {
            onClose();
          }
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [index, stories.length, paused, currentStory?.id, currentStory?.type]);

  if (!currentStory) return null;

  const author = partners[currentStory.authorId];
  const authorDisplay =
    currentStory.authorId === me
      ? author.displayName
      : author.nicknameFromPartner || author.displayName;
  const seenByPartner = currentStory.viewedBy.includes(partnerId);

  function goNext() {
    if (index < stories.length - 1) {
      setIndex((i) => i + 1);
    } else {
      onClose();
    }
  }

  function goPrev() {
    if (index > 0) {
      setIndex((i) => i - 1);
    }
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!replyText.trim() || sendingReply) return;
    setSendingReply(true);
    try {
      await onReplyToStory(currentStory, replyText.trim());
      setReplyText('');
      setFeedbackToast('تم إرسال ردك في الشات');
      setTimeout(() => setFeedbackToast(null), 2000);
    } finally {
      setSendingReply(false);
    }
  }

  function handleQuickReaction(emoji: string) {
    onReact(currentStory.id, emoji);
    setFeedbackToast(`بعتّي ${emoji}`);
    setTimeout(() => setFeedbackToast(null), 1600);
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="عرض الستوري"
    >
      <div className="relative w-full h-full sm:max-w-md sm:h-[86vh] sm:rounded-3xl overflow-hidden bg-[#161114] text-white flex flex-col border border-white/10">
        {/* Progress Bars */}
        <div className="absolute top-0 left-0 right-0 z-20 p-3 space-y-2.5 bg-gradient-to-b from-black/75 to-transparent">
          <div className="flex items-center gap-1.5" dir="ltr">
            {stories.map((s, idx) => (
              <div
                key={s.id}
                className="flex-1 h-1 rounded-full bg-white/25 overflow-hidden"
              >
                <div
                  className="h-full bg-white transition-all duration-75"
                  style={{
                    width:
                      idx < index
                        ? '100%'
                        : idx === index
                          ? `${currentStory.type === 'video' ? 100 : progress}%`
                          : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={resolveAvatar(author)}
                alt={authorDisplay}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-white/25 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{authorDisplay}</p>
                <p className="text-xs text-white/70">
                  {formatRelativeTime(currentStory.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {currentStory.authorId === me && (
                <button
                  type="button"
                  onClick={async () => {
                    await onDeleteStory(currentStory.id);
                    if (stories.length <= 1) onClose();
                    else if (index >= stories.length - 1) setIndex(Math.max(0, index - 1));
                  }}
                  aria-label="حذف الستوري"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-white/10 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Media / Text Story Content */}
        <div
          className="relative flex-1 flex items-center justify-center overflow-hidden select-none"
          onMouseDown={() => setPaused(true)}
          onMouseUp={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
        >
          {currentStory.type === 'text' ? (
            <div
              className={`w-full h-full flex items-center justify-center p-8 text-center ${
                BG_STYLES[currentStory.bgStyle || 'rose-dusk']
              }`}
            >
              <p className="text-2xl sm:text-3xl font-bold leading-relaxed text-white text-balance">
                {currentStory.text}
              </p>
            </div>
          ) : currentStory.type === 'image' ? (
            <img
              src={currentStory.mediaUrl}
              alt={currentStory.caption || 'ستوري'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <video
              src={currentStory.mediaUrl}
              autoPlay
              playsInline
              controls
              onEnded={goNext}
              className="w-full h-full object-contain bg-black"
            />
          )}

          {/* Caption Scrim */}
          {currentStory.caption && (
            <div className="absolute bottom-4 left-4 right-4 z-10 p-3 rounded-2xl bg-black/60 backdrop-blur-md text-center">
              <p className="text-sm text-white leading-relaxed">{currentStory.caption}</p>
            </div>
          )}

          {/* Navigation Arrows */}
          {index > 0 && (
            <button
              type="button"
              onClick={goPrev}
              aria-label="الستوري السابقة"
              className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/40 hover:bg-black/65 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={goNext}
            aria-label="الستوري التالية"
            className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/40 hover:bg-black/65 flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {feedbackToast && (
            <div className="absolute top-24 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-medium shadow-lg">
              {feedbackToast}
            </div>
          )}
        </div>

        {/* Footer: Seen Status (Own Story) or Reply & React (Partner Story) */}
        <div className="p-3.5 bg-black/80 border-t border-white/10 space-y-3 z-20">
          {currentStory.authorId === me ? (
            <div className="flex items-center justify-between text-xs text-stone-300 px-1">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-rose-400" />
                <span>
                  {seenByPartner
                    ? `شافها ${partners[partnerId].nicknameFromPartner || partners[partnerId].displayName}`
                    : 'لسه ما شافهاش'}
                </span>
              </div>
              {currentStory.reactions.length > 0 && (
                <div className="flex items-center gap-1">
                  {currentStory.reactions.slice(-4).map((r, i) => (
                    <span key={i}>{r.emoji}</span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {QUICK_REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => handleQuickReaction(emoji)}
                      className="min-w-[40px] min-h-[40px] rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-lg transition-transform active:scale-90 cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickReaction('❤️')}
                  aria-label="إعجاب"
                  className="min-w-[40px] min-h-[40px] rounded-full bg-rose-600/30 hover:bg-rose-600/50 text-rose-300 flex items-center justify-center cursor-pointer"
                >
                  <Heart className="w-4 h-4 fill-current" />
                </button>
              </div>
              <form onSubmit={handleReply} className="flex items-center gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onFocus={() => setPaused(true)}
                  onBlur={() => setPaused(false)}
                  placeholder="رد على الستوري..."
                  className="flex-1 h-11 px-3.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim() || sendingReply}
                  aria-label="إرسال الرد"
                  className="min-w-[44px] min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 flex items-center justify-center text-white cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
