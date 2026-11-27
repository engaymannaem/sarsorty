import React from 'react';
import { Plus } from 'lucide-react';
import type { CoupleStory, PartnerId, PartnerProfile } from '../types';
import { resolveAvatar } from '../utils/format';

interface StoriesBarProps {
  me: PartnerId;
  partnerId: PartnerId;
  partners: Record<PartnerId, PartnerProfile>;
  stories: CoupleStory[];
  onOpenStoryCreator: () => void;
  onViewPartnerStories: (authorId: PartnerId) => void;
}

export const StoriesBar: React.FC<StoriesBarProps> = ({
  me,
  partnerId,
  partners,
  stories,
  onOpenStoryCreator,
  onViewPartnerStories,
}) => {
  const myStories = stories.filter((s) => s.authorId === me);
  const partnerStories = stories.filter((s) => s.authorId === partnerId);

  const partnerHasUnviewed = partnerStories.some((s) => !s.viewedBy.includes(me));

  const partnerName = partners[partnerId].nicknameFromPartner || partners[partnerId].displayName;
  const myName = partners[me].displayName;

  return (
    <div className="flex items-center gap-4 overflow-x-auto py-1">
      {/* Add / View My Story */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={myStories.length > 0 ? () => onViewPartnerStories(me) : onOpenStoryCreator}
          className="group flex flex-col items-center gap-1 min-w-[60px] cursor-pointer"
        >
          <div
            className={`relative p-0.5 rounded-full ${
              myStories.length > 0
                ? 'bg-gradient-to-tr from-rose-600 to-amber-400'
                : 'border border-dashed border-stone-400 dark:border-stone-600'
            }`}
          >
            <img
              src={resolveAvatar(partners[me])}
              alt={myName}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover border-2 border-[#FAF8F6] dark:border-[#191317]"
            />
          </div>
          <span className="text-xs font-medium text-stone-700 dark:text-stone-300 truncate max-w-[76px]">
            {myStories.length > 0 ? `ستوريتي (${myStories.length})` : 'ستوريتي'}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenStoryCreator}
          aria-label="إضافة ستوري جديدة"
          title="إضافة ستوري جديدة"
          className="min-w-[44px] min-h-[44px] rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#231B20] hover:border-rose-400 dark:hover:border-rose-500 flex items-center justify-center text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {/* Partner Stories */}
      <button
        type="button"
        onClick={() => partnerStories.length > 0 && onViewPartnerStories(partnerId)}
        disabled={partnerStories.length === 0}
        className={`flex flex-col items-center gap-1 min-w-[68px] shrink-0 ${
          partnerStories.length > 0 ? 'cursor-pointer' : 'opacity-60 cursor-default'
        }`}
      >
        <div
          className={`p-0.5 rounded-full ${
            partnerStories.length === 0
              ? 'border border-stone-300 dark:border-stone-700'
              : partnerHasUnviewed
                ? 'bg-gradient-to-tr from-rose-600 via-pink-500 to-amber-400'
                : 'bg-stone-300 dark:bg-stone-700'
          }`}
        >
          <img
            src={resolveAvatar(partners[partnerId])}
            alt={partnerName}
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-full object-cover border-2 border-[#FAF8F6] dark:border-[#191317]"
          />
        </div>
        <span className="text-xs font-medium text-stone-800 dark:text-stone-200 truncate max-w-[84px]">
          {partnerStories.length > 0
            ? `${partnerName} (${partnerStories.length})`
            : `لا توجد ستوري`}
        </span>
      </button>
    </div>
  );
};
