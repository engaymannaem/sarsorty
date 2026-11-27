import React from 'react';
import { X } from 'lucide-react';

interface MediaLightboxProps {
  url: string;
  caption?: string;
  onClose: () => void;
}

export const MediaLightbox: React.FC<MediaLightboxProps> = ({ url, caption, onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex flex-col items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="عرض الصورة"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="إغلاق"
        className="absolute top-4 left-4 min-w-[44px] min-h-[44px] rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>

      <div
        className="max-w-4xl max-h-[85vh] flex flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={url}
          alt={caption || 'صورة'}
          referrerPolicy="no-referrer"
          className="max-w-full max-h-[78vh] object-contain rounded-2xl"
        />
        {caption && (
          <p className="text-sm text-white/90 text-center max-w-xl px-4">{caption}</p>
        )}
      </div>
    </div>
  );
};
