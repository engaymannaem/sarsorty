import React, { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { BUILTIN_STICKERS } from '../data/stickers';
import type { CustomSticker } from '../types';

interface StickerPickerProps {
  customStickers: CustomSticker[];
  onSelectBuiltin: (stickerId: string) => void;
  onSelectCustom: (sticker: CustomSticker) => void;
  onUploadCustomSticker: (file: File, label: string) => Promise<void>;
  onClose: () => void;
}

export const StickerPicker: React.FC<StickerPickerProps> = ({
  customStickers,
  onSelectBuiltin,
  onSelectCustom,
  onUploadCustomSticker,
  onClose,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<'builtin' | 'custom'>('builtin');
  const [uploading, setUploading] = useState(false);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await onUploadCustomSticker(file, file.name.replace(/\.[^.]+$/, '') || 'استيكر');
      setTab('custom');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  return (
    <div className="w-full sm:w-96 rounded-2xl bg-[#FAF8F6] dark:bg-[#1E171C] border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-stone-200 dark:border-stone-800">
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-stone-200/70 dark:bg-stone-800">
          <button
            type="button"
            onClick={() => setTab('builtin')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'builtin'
                ? 'bg-white dark:bg-stone-900 text-[#181415] dark:text-white shadow-sm'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            استيكراتنا
          </button>
          <button
            type="button"
            onClick={() => setTab('custom')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'custom'
                ? 'bg-white dark:bg-stone-900 text-[#181415] dark:text-white shadow-sm'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            مخصصة ({customStickers.length})
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق الاستيكرات"
          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-stone-200/60 dark:hover:bg-stone-800 text-stone-500 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 max-h-72 overflow-y-auto">
        {tab === 'builtin' ? (
          <div className="grid grid-cols-4 gap-2">
            {BUILTIN_STICKERS.map((sticker) => (
              <button
                key={sticker.id}
                type="button"
                onClick={() => {
                  onSelectBuiltin(sticker.id);
                  onClose();
                }}
                title={sticker.label}
                className="aspect-square p-1 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-transform active:scale-95 cursor-pointer"
              >
                {sticker.render()}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="w-full h-11 rounded-xl border border-dashed border-stone-300 dark:border-stone-700 hover:border-rose-500 text-xs font-medium flex items-center justify-center gap-2 text-stone-700 dark:text-stone-300 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4 text-rose-600" />
              <span>{uploading ? 'جاري الرفع...' : 'إضافة استيكر جديد من صورة'}</span>
            </button>

            {customStickers.length === 0 ? (
              <p className="text-center text-xs text-stone-500 py-6">
                لسه مفيش استيكرات مخصصة. ارفعوا صوركم المضحكة أو الرومانسية هنا!
              </p>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {customStickers.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      onSelectCustom(st);
                      onClose();
                    }}
                    title={st.label}
                    className="aspect-square rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 hover:border-rose-500 transition-transform active:scale-95 cursor-pointer"
                  >
                    <img
                      src={st.mediaUrl}
                      alt={st.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
