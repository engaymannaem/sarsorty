import React from 'react';

export interface BuiltInSticker {
  id: string;
  label: string;
  render: () => React.ReactNode;
}

export const BUILTIN_STICKERS: BuiltInSticker[] = [
  {
    id: 'miss_you',
    label: 'وحشتني أوي',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="وحشتني أوي">
        <defs>
          <linearGradient id="st_miss" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFE4E6" />
            <stop offset="100%" stopColor="#FECDD3" />
          </linearGradient>
        </defs>
        <rect x="8" y="14" width="124" height="112" rx="28" fill="url(#st_miss)" stroke="#FB7185" strokeWidth="2.5" />
        <path d="M70 58 C65 44, 42 44, 42 62 C42 78, 70 92, 70 92 C70 92, 98 78, 98 62 C98 44, 75 44, 70 58 Z" fill="#E11D48" />
        <path d="M52 38 Q70 28 88 38" fill="none" stroke="#BE123C" strokeWidth="2.5" strokeLinecap="round" />
        <text x="70" y="114" textAnchor="middle" fill="#881337" fontSize="15" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">وحشتني أوي</text>
      </svg>
    ),
  },
  {
    id: 'love_you',
    label: 'بحبك موت',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="بحبك موت">
        <rect x="8" y="14" width="124" height="112" rx="28" fill="#FFF1F2" stroke="#F43F5E" strokeWidth="2.5" />
        <circle cx="52" cy="58" r="18" fill="#FDA4AF" />
        <circle cx="88" cy="58" r="18" fill="#FB7185" />
        <path d="M70 46 C64 34, 46 36, 46 52 C46 66, 70 82, 70 82 C70 82, 94 66, 94 52 C94 36, 76 34, 70 46 Z" fill="#BE123C" />
        <text x="70" y="112" textAnchor="middle" fill="#9F1239" fontSize="16" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">بحبك موت</text>
      </svg>
    ),
  },
  {
    id: 'good_morning',
    label: 'صباح الفل',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="صباح الفل">
        <rect x="8" y="14" width="124" height="112" rx="28" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2.5" />
        <circle cx="70" cy="56" r="22" fill="#FBBF24" />
        <g stroke="#D97706" strokeWidth="2.5" strokeLinecap="round">
          <line x1="70" y1="24" x2="70" y2="30" />
          <line x1="42" y1="36" x2="47" y2="41" />
          <line x1="98" y1="36" x2="93" y2="41" />
          <line x1="34" y1="58" x2="41" y2="58" />
          <line x1="99" y1="58" x2="106" y2="58" />
        </g>
        <path d="M40 84 Q70 72 100 84" fill="none" stroke="#B45309" strokeWidth="2.5" strokeLinecap="round" />
        <text x="70" y="112" textAnchor="middle" fill="#92400E" fontSize="16" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">صباح الفل</text>
      </svg>
    ),
  },
  {
    id: 'good_night',
    label: 'تصبح على خير',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="تصبح على خير">
        <rect x="8" y="14" width="124" height="112" rx="28" fill="#1E1B4B" stroke="#818CF8" strokeWidth="2.5" />
        <path d="M82 36 A24 24 0 1 0 98 74 A18 18 0 1 1 82 36 Z" fill="#FDE68A" />
        <circle cx="44" cy="44" r="2.5" fill="#FDE68A" />
        <circle cx="102" cy="48" r="2" fill="#C7D2FE" />
        <circle cx="52" cy="76" r="1.8" fill="#C7D2FE" />
        <text x="70" y="110" textAnchor="middle" fill="#E0E7FF" fontSize="14" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">تصبح على خير</text>
      </svg>
    ),
  },
  {
    id: 'big_hug',
    label: 'حضن كبير',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="حضن كبير">
        <rect x="8" y="14" width="124" height="112" rx="28" fill="#FFEDD5" stroke="#FB923C" strokeWidth="2.5" />
        <circle cx="54" cy="58" r="16" fill="#FDBA74" stroke="#C2410C" strokeWidth="2" />
        <circle cx="86" cy="58" r="16" fill="#FED7AA" stroke="#C2410C" strokeWidth="2" />
        <path d="M36 82 Q70 96 104 82" fill="none" stroke="#EA580C" strokeWidth="4" strokeLinecap="round" />
        <path d="M70 34 C67 28, 58 29, 58 36 C58 43, 70 50, 70 50 C70 50, 82 43, 82 36 C82 29, 73 28, 70 34 Z" fill="#E11D48" />
        <text x="70" y="114" textAnchor="middle" fill="#9A3412" fontSize="15" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">حضن كبير</text>
      </svg>
    ),
  },
  {
    id: 'sorry',
    label: 'حقك عليا',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="حقك عليا">
        <rect x="8" y="14" width="124" height="112" rx="28" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="2.5" />
        <circle cx="70" cy="58" r="24" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
        <circle cx="62" cy="54" r="3" fill="#0369A1" />
        <circle cx="78" cy="54" r="3" fill="#0369A1" />
        <path d="M62 70 Q70 64 78 70" fill="none" stroke="#0369A1" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M88 42 C86 38, 80 38, 80 43 C80 47, 88 52, 88 52 C88 52, 96 47, 96 43 C96 38, 90 38, 88 42 Z" fill="#F43F5E" />
        <text x="70" y="112" textAnchor="middle" fill="#075985" fontSize="16" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">حقك عليا</text>
      </svg>
    ),
  },
  {
    id: 'tea_mint',
    label: 'كوباية شاي سوا',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="شاي سوا">
        <rect x="8" y="14" width="124" height="112" rx="28" fill="#ECFDF5" stroke="#10B981" strokeWidth="2.5" />
        <rect x="48" y="54" width="44" height="34" rx="8" fill="#D97706" stroke="#78350F" strokeWidth="2" />
        <path d="M92 60 H102 A6 6 0 0 1 102 78 H92" fill="none" stroke="#78350F" strokeWidth="2.5" />
        <path d="M60 44 Q64 36 60 30 M76 44 Q80 36 76 30" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" />
        <text x="70" y="112" textAnchor="middle" fill="#065F46" fontSize="14" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">كوباية شاي سوا</text>
      </svg>
    ),
  },
  {
    id: 'my_moon',
    label: 'يا قمر',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="يا قمر">
        <rect x="8" y="14" width="124" height="112" rx="28" fill="#FDF2F8" stroke="#EC4899" strokeWidth="2.5" />
        <circle cx="70" cy="58" r="24" fill="#FBCFE8" stroke="#DB2777" strokeWidth="2" />
        <circle cx="62" cy="54" r="2.8" fill="#9D174D" />
        <circle cx="78" cy="54" r="2.8" fill="#9D174D" />
        <path d="M62 66 Q70 74 78 66" fill="none" stroke="#9D174D" strokeWidth="2.5" strokeLinecap="round" />
        <text x="70" y="112" textAnchor="middle" fill="#831843" fontSize="16" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">يا قمر</text>
      </svg>
    ),
  },
  {
    id: 'on_my_way',
    label: 'في الطريق ليك',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="في الطريق ليك">
        <rect x="8" y="14" width="124" height="112" rx="28" fill="#F3E8FF" stroke="#A855F7" strokeWidth="2.5" />
        <path d="M36 74 L52 52 H88 L104 74 Z" fill="#C084FC" stroke="#6B21A8" strokeWidth="2" />
        <rect x="30" y="72" width="80" height="16" rx="8" fill="#9333EA" />
        <circle cx="48" cy="88" r="7" fill="#1F2937" />
        <circle cx="92" cy="88" r="7" fill="#1F2937" />
        <text x="70" y="114" textAnchor="middle" fill="#581C87" fontSize="14" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">في الطريق ليك</text>
      </svg>
    ),
  },
  {
    id: 'hungry',
    label: 'هناكل إيه؟',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="هناكل إيه؟">
        <rect x="8" y="14" width="124" height="112" rx="28" fill="#FEF9C3" stroke="#EAB308" strokeWidth="2.5" />
        <circle cx="70" cy="60" r="26" fill="#FFFFFF" stroke="#CA8A04" strokeWidth="2.5" />
        <circle cx="70" cy="60" r="16" fill="#FDE047" />
        <text x="70" y="112" textAnchor="middle" fill="#713F12" fontSize="15" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">هناكل إيه؟</text>
      </svg>
    ),
  },
  {
    id: 'laughing',
    label: 'أحلى ضحكة',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="أحلى ضحكة">
        <rect x="8" y="14" width="124" height="112" rx="28" fill="#FFF7ED" stroke="#F97316" strokeWidth="2.5" />
        <circle cx="70" cy="58" r="24" fill="#FDBA74" />
        <path d="M56 54 Q61 48 66 54 M74 54 Q79 48 84 54" fill="none" stroke="#7C2D12" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M56 64 Q70 78 84 64 Z" fill="#9A3412" />
        <text x="70" y="112" textAnchor="middle" fill="#7C2D12" fontSize="15" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">أحلى ضحكة</text>
      </svg>
    ),
  },
  {
    id: 'happy_with_you',
    label: 'مبسوط بوجودك',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="مبسوط بوجودك">
        <rect x="8" y="14" width="124" height="112" rx="28" fill="#FCE7F3" stroke="#F472B6" strokeWidth="2.5" />
        <path d="M70 36 L76 52 L93 52 L80 62 L85 78 L70 68 L55 78 L60 62 L47 52 L64 52 Z" fill="#EC4899" />
        <text x="70" y="110" textAnchor="middle" fill="#831843" fontSize="14" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">مبسوط بوجودك</text>
      </svg>
    ),
  },
  {
    id: 'heartbeat',
    label: 'قلبي بيدق',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="قلبي بيدق">
        <rect x="8" y="14" width="124" height="112" rx="28" fill="#FFE4E6" stroke="#E11D48" strokeWidth="2.5" />
        <path d="M24 62 H48 L56 42 L68 82 L80 48 L88 62 H116" fill="none" stroke="#BE123C" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x="70" y="112" textAnchor="middle" fill="#881337" fontSize="15" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">قلبي بيدق</text>
      </svg>
    ),
  },
  {
    id: 'light_of_eyes',
    label: 'نور عيني',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="نور عيني">
        <rect x="8" y="14" width="124" height="112" rx="28" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
        <path d="M36 60 Q70 34 104 60 Q70 86 36 60 Z" fill="#FFFFFF" stroke="#B45309" strokeWidth="2.5" />
        <circle cx="70" cy="60" r="10" fill="#B45309" />
        <circle cx="73" cy="57" r="3" fill="#FEF3C7" />
        <text x="70" y="112" textAnchor="middle" fill="#78350F" fontSize="16" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">نور عيني</text>
      </svg>
    ),
  },
  {
    id: 'surprise',
    label: 'ليك مفاجأة',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="ليك مفاجأة">
        <rect x="8" y="14" width="124" height="112" rx="28" fill="#ECFCCB" stroke="#65A30D" strokeWidth="2.5" />
        <rect x="44" y="52" width="52" height="36" rx="6" fill="#BEF264" stroke="#4D7C0F" strokeWidth="2" />
        <rect x="40" y="44" width="60" height="12" rx="4" fill="#84CC16" stroke="#4D7C0F" strokeWidth="2" />
        <line x1="70" y1="44" x2="70" y2="88" stroke="#E11D48" strokeWidth="4" />
        <text x="70" y="112" textAnchor="middle" fill="#365314" fontSize="15" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">ليك مفاجأة</text>
      </svg>
    ),
  },
  {
    id: 'dua',
    label: 'ربنا يخليك ليا',
    render: () => (
      <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="ربنا يخليك ليا">
        <rect x="8" y="14" width="124" height="112" rx="28" fill="#F0FDFA" stroke="#14B8A6" strokeWidth="2.5" />
        <path d="M70 36 C64 26, 48 28, 48 42 C48 56, 70 72, 70 72 C70 72, 92 56, 92 42 C92 28, 76 26, 70 36 Z" fill="#0D9488" />
        <path d="M46 82 Q70 92 94 82" fill="none" stroke="#115E59" strokeWidth="2.5" strokeLinecap="round" />
        <text x="70" y="112" textAnchor="middle" fill="#134E4A" fontSize="14" fontWeight="700" fontFamily="Readex Pro, Tajawal, sans-serif">ربنا يخليك ليا</text>
      </svg>
    ),
  },
];

export function getBuiltinSticker(id: string | undefined): BuiltInSticker | undefined {
  if (!id) return undefined;
  return BUILTIN_STICKERS.find((s) => s.id === id);
}
