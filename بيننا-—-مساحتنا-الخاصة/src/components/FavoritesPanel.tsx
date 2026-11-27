import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search, Star } from 'lucide-react';
import { getBuiltinSticker } from '../data/stickers';
import type { ChatMessage, CustomSticker, PartnerId, PartnerProfile } from '../types';
import { formatRelativeTime } from '../utils/format';

interface FavoritesPanelProps {
  messages: ChatMessage[];
  me: PartnerId;
  partnerId: PartnerId;
  partners: Record<PartnerId, PartnerProfile>;
  customStickers: CustomSticker[];
  onToggleFavorite: (messageId: string) => void;
  onJumpToMessage: (messageId: string) => void;
}

type FilterType = 'all' | 'text' | 'media' | 'voice' | 'sticker';

export const FavoritesPanel: React.FC<FavoritesPanelProps> = ({
  messages,
  me,
  partnerId,
  partners,
  customStickers,
  onToggleFavorite,
  onJumpToMessage,
}) => {
  const [filter, setFilter] = useState<FilterType>('all');
  const [query, setQuery] = useState('');

  const favorites = useMemo(() => {
    return messages
      .filter((m) => m.favoritedBy.length > 0)
      .filter((m) => {
        if (filter === 'text') return m.type === 'text' || m.type === 'story_reply';
        if (filter === 'media') return m.type === 'image' || m.type === 'video';
        if (filter === 'voice') return m.type === 'voice';
        if (filter === 'sticker') return m.type === 'sticker';
        return true;
      })
      .filter((m) => {
        if (!query.trim()) return true;
        return (m.text || '').toLowerCase().includes(query.trim().toLowerCase());
      })
      .slice()
      .reverse();
  }, [messages, filter, query]);

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-stone-200 dark:border-stone-800 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500 fill-current" />
            <span>الرسائل المفضلة</span>
          </h2>
          <span className="text-xs text-stone-500 font-mono-num">
            {favorites.length} محفوظة
          </span>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="دور في المفضلة..."
            className="w-full h-10 pr-9 pl-3 rounded-xl bg-white dark:bg-[#241C21] border border-stone-200 dark:border-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-200/70 dark:bg-stone-800/70 overflow-x-auto">
          {(
            [
              ['all', 'الكل'],
              ['text', 'كلام'],
              ['media', 'صور وفيديو'],
              ['voice', 'فويسات'],
              ['sticker', 'استيكرات'],
            ] as [FilterType, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                filter === id
                  ? 'bg-white dark:bg-stone-900 text-[#181415] dark:text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {favorites.length === 0 ? (
          <div className="text-center py-12 space-y-2">
            <Star className="w-8 h-8 mx-auto text-stone-300 dark:text-stone-700" />
            <p className="text-sm font-medium text-stone-600 dark:text-stone-400">
              مفيش رسائل في المفضلة لسه
            </p>
            <p className="text-xs text-stone-500">
              اضغط على علامة النجمة جنب أي رسالة أو صورة أو فويس عشان تفضل محفوظة هنا.
            </p>
          </div>
        ) : (
          favorites.map((msg) => {
            const senderLabel =
              msg.senderId === me
                ? partners[me].displayName
                : partners[partnerId].nicknameFromPartner || partners[partnerId].displayName;
            const builtin = msg.type === 'sticker' ? getBuiltinSticker(msg.stickerId) : undefined;
            const custom =
              msg.type === 'sticker' && !builtin
                ? customStickers.find((s) => s.id === msg.stickerId)
                : undefined;

            return (
              <div
                key={msg.id}
                className="p-3.5 rounded-2xl bg-white dark:bg-[#241C21] border border-stone-200/80 dark:border-stone-800 space-y-2"
              >
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                  <span className="font-semibold text-[#181415] dark:text-stone-200">
                    {senderLabel}
                  </span>
                  <span>{formatRelativeTime(msg.createdAt)}</span>
                </div>

                {msg.type === 'image' && msg.mediaUrl && (
                  <img
                    src={msg.mediaUrl}
                    alt={msg.text || 'صورة مفضلة'}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-48 object-cover rounded-xl"
                  />
                )}

                {msg.type === 'video' && msg.mediaUrl && (
                  <video
                    src={msg.mediaUrl}
                    controls
                    className="w-full max-h-48 rounded-xl bg-black"
                  />
                )}

                {msg.type === 'voice' && msg.mediaUrl && (
                  <audio src={msg.mediaUrl} controls className="w-full h-10" />
                )}

                {msg.type === 'sticker' && (
                  <div className="w-20 h-20">
                    {builtin ? (
                      builtin.render()
                    ) : custom ? (
                      <img
                        src={custom.mediaUrl}
                        alt={custom.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain rounded-xl"
                      />
                    ) : null}
                  </div>
                )}

                {msg.text && (
                  <p className="text-sm leading-relaxed text-[#181415] dark:text-stone-200 whitespace-pre-wrap">
                    {msg.text}
                  </p>
                )}

                <div className="flex items-center justify-between pt-1 border-t border-stone-100 dark:border-stone-800">
                  <button
                    type="button"
                    onClick={() => onJumpToMessage(msg.id)}
                    className="text-xs font-medium text-rose-700 dark:text-rose-400 hover:underline flex items-center gap-1 py-1 cursor-pointer"
                  >
                    <span>الانتقال للرسالة</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(msg.id)}
                    className="text-xs text-stone-500 hover:text-rose-600 py-1 cursor-pointer"
                  >
                    إزالة من المفضلة
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
