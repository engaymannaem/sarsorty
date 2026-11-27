import React, { useRef, useState } from 'react';
import { Camera, ImagePlus, Type, X } from 'lucide-react';
import type { StoryBgStyle } from '../types';

interface StoryCreatorModalProps {
  onClose: () => void;
  onOpenCameraForStory: () => void;
  onPublishTextStory: (text: string, bgStyle: StoryBgStyle) => Promise<void>;
  onPublishMediaStory: (file: File, caption: string) => Promise<void>;
}

const BACKGROUNDS: { id: StoryBgStyle; label: string; cls: string }[] = [
  { id: 'rose-dusk', label: 'غروب وردي', cls: 'bg-gradient-to-br from-rose-900 via-rose-700 to-amber-700' },
  { id: 'midnight-plum', label: 'ليل دافئ', cls: 'bg-gradient-to-br from-[#1C0F18] via-[#4A1936] to-[#831843]' },
  { id: 'obsidian-gold', label: 'ذهبي داكن', cls: 'bg-gradient-to-br from-stone-950 via-stone-800 to-amber-900' },
  { id: 'sage-linen', label: 'أخضر هادي', cls: 'bg-gradient-to-br from-emerald-950 via-teal-800 to-stone-700' },
];

export const StoryCreatorModal: React.FC<StoryCreatorModalProps> = ({
  onClose,
  onOpenCameraForStory,
  onPublishTextStory,
  onPublishMediaStory,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<'text' | 'media'>('text');
  const [text, setText] = useState('');
  const [bgStyle, setBgStyle] = useState<StoryBgStyle>('rose-dusk');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [publishing, setPublishing] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setMode('media');
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (publishing) return;
    setPublishing(true);
    try {
      if (mode === 'text') {
        if (!text.trim()) return;
        await onPublishTextStory(text.trim(), bgStyle);
      } else if (selectedFile) {
        await onPublishMediaStory(selectedFile, caption.trim());
      }
      onClose();
    } finally {
      setPublishing(false);
    }
  }

  const activeBg = BACKGROUNDS.find((b) => b.id === bgStyle) || BACKGROUNDS[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="نشر ستوري جديدة"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#FAF8F6] dark:bg-[#1B1519] text-[#181415] dark:text-stone-100 border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 dark:border-stone-800">
          <h2 className="text-lg font-bold">نشر ستوري جديدة</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-stone-200/70 dark:hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handlePublish} className="p-5 space-y-4">
          {/* Source Selector */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setMode('text')}
              className={`h-11 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                mode === 'text'
                  ? 'bg-rose-700 text-white border-rose-700'
                  : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800'
              }`}
            >
              <Type className="w-4 h-4" />
              <span>كلام</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`h-11 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                mode === 'media'
                  ? 'bg-rose-700 text-white border-rose-700'
                  : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800'
              }`}
            >
              <ImagePlus className="w-4 h-4" />
              <span>صورة / فيديو</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCameraForStory();
              }}
              className="h-11 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 border bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 hover:border-rose-400 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>كاميرا</span>
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {mode === 'text' ? (
            <>
              <div className={`rounded-2xl p-6 min-h-[220px] flex items-center justify-center ${activeBg.cls}`}>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="اكتب حاجة من قلبك..."
                  maxLength={400}
                  rows={4}
                  className="w-full bg-transparent text-white placeholder:text-white/60 text-center text-xl font-bold resize-none focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                {BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setBgStyle(bg.id)}
                    aria-label={bg.label}
                    className={`flex-1 h-9 rounded-xl ${bg.cls} border-2 transition-transform cursor-pointer ${
                      bgStyle === bg.id
                        ? 'border-rose-500 scale-105'
                        : 'border-transparent opacity-75'
                    }`}
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              {previewUrl && selectedFile ? (
                <div className="rounded-2xl overflow-hidden bg-black max-h-[260px] flex items-center justify-center">
                  {selectedFile.type.startsWith('video/') ? (
                    <video src={previewUrl} controls className="max-h-[260px] w-full object-contain" />
                  ) : (
                    <img src={previewUrl} alt="معاينة" className="max-h-[260px] w-full object-contain" />
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-44 rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 flex flex-col items-center justify-center gap-2 text-sm text-stone-500 cursor-pointer"
                >
                  <ImagePlus className="w-6 h-6" />
                  <span>اختار صورة أو فيديو من جهازك</span>
                </button>
              )}
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="تعليق على الستوري (اختياري)..."
                maxLength={250}
                className="w-full h-11 px-3.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={
              publishing ||
              (mode === 'text' ? !text.trim() : !selectedFile)
            }
            className="w-full h-12 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            {publishing ? 'جاري النشر...' : 'نشر الستوري (تظهر ٢٤ ساعة)'}
          </button>
        </form>
      </div>
    </div>
  );
};
