import React, { useState } from 'react';
import { Eye, EyeOff, Heart, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import type { CoupleStatePayload } from '../types';
import { setupCodes, unlockWithCode } from '../utils/api';
import { LOCK_BACKDROP_URL } from '../utils/format';

interface LockScreenProps {
  needsSetup: boolean;
  onUnlocked: (token: string, state: CoupleStatePayload) => void;
}

export const LockScreen: React.FC<LockScreenProps> = ({ needsSetup, onUnlocked }) => {
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);

  // First-run two-code setup state
  const [code1, setCode1] = useState('');
  const [code2, setCode2] = useState('');
  const [name1, setName1] = useState('حبيبي');
  const [name2, setName2] = useState('حبيبتي');
  const [spaceTitle, setSpaceTitle] = useState('بيننا');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backdropFailed, setBackdropFailed] = useState(false);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim() || loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await unlockWithCode(code);
      onUnlocked(res.token, res.state);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'الكود غير صحيح');
    } finally {
      setLoading(false);
    }
  }

  async function handleSetup(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await setupCodes({ code1, code2, name1, name2, spaceTitle });
      onUnlocked(res.token, res.state);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ الأكواد');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center p-4 sm:p-8 bg-[#140F12]">
      {/* Editorial backdrop with measured contrast scrim */}
      {!backdropFailed && (
        <img
          src={LOCK_BACKDROP_URL}
          alt="مساحتنا الخاصة"
          referrerPolicy="no-referrer"
          onError={() => setBackdropFailed(true)}
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/65 to-black/50"
      />

      <div className="relative z-10 w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden bg-[#FAF8F6]/95 dark:bg-[#191317]/95 backdrop-blur-xl shadow-2xl border border-white/15">
        {/* Editorial Side Panel */}
        <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between bg-[#1C1418] text-[#FAF8F6] relative overflow-hidden">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-rose-300 text-xs font-medium">
              <Lock className="w-4 h-4" />
              <span>مساحة ثنائية مغلقة</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold leading-tight text-balance">
              بيننا
            </h1>
            <p className="text-sm sm:text-base text-stone-300 leading-relaxed">
              مكانكم الخاص للشات، الستوريز اليومية، الفويسات، الكاميرا، الاستيكرات، وحفظ أجمل اللحظات في المفضلة.
            </p>
          </div>

          <div className="mt-10 pt-6 border-t border-white/10 space-y-2 text-xs text-stone-300">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-rose-400 shrink-0" />
              <span>دخول مباشر بكودين فقط — بدون تسجيل دخول أو إيميلات</span>
            </div>
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-400 shrink-0" />
              <span>تقدروا تسموا بعض وتخصصوا كل تفاصيل مساحتكم</span>
            </div>
          </div>
        </div>

        {/* Interactive Auth / Setup Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          {needsSetup ? (
            <form onSubmit={handleSetup} className="space-y-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#181415] dark:text-stone-100">
                  إعداد الكودين لأول مرة
                </h2>
                <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                  اختار كود خاص ليك وكود خاص لحبيبتك. الكودين دول بس اللي هيقدروا يفتحوا الموقع.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300">
                    اسمك (الطرف الأول)
                  </label>
                  <input
                    type="text"
                    value={name1}
                    onChange={(e) => setName1(e.target.value)}
                    placeholder="مثلاً: أحمد"
                    maxLength={32}
                    className="w-full h-11 px-3.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300">
                    الكود السري الأول
                  </label>
                  <input
                    type="text"
                    value={code1}
                    onChange={(e) => setCode1(e.target.value)}
                    placeholder="4 حروف/أرقام على الأقل"
                    required
                    minLength={4}
                    className="w-full h-11 px-3.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300">
                    اسم شريكتك (الطرف الثاني)
                  </label>
                  <input
                    type="text"
                    value={name2}
                    onChange={(e) => setName2(e.target.value)}
                    placeholder="مثلاً: سارة"
                    maxLength={32}
                    className="w-full h-11 px-3.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300">
                    الكود السري الثاني
                  </label>
                  <input
                    type="text"
                    value={code2}
                    onChange={(e) => setCode2(e.target.value)}
                    placeholder="كود مختلف لشريكتك"
                    required
                    minLength={4}
                    className="w-full h-11 px-3.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-stone-700 dark:text-stone-300">
                  اسم مساحتكم
                </label>
                <input
                  type="text"
                  value={spaceTitle}
                  onChange={(e) => setSpaceTitle(e.target.value)}
                  placeholder="بيننا"
                  maxLength={40}
                  className="w-full h-11 px-3.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm text-rose-600 dark:text-rose-400 font-medium">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                {loading ? 'جاري حفظ الأكواد...' : 'حفظ الأكواد والدخول الآن'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleUnlock} className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-[#181415] dark:text-stone-100">
                  أهلاً بيكم في مساحتكم
                </h2>
                <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400">
                  الموقع مقفول بكلمة مرور. أدخل الكود الخاص بيك للدخول مباشرة.
                </p>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="couple-code-input"
                  className="block text-xs font-medium text-stone-700 dark:text-stone-300"
                >
                  كود الدخول السري
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-stone-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="couple-code-input"
                    type={showCode ? 'text' : 'password'}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="اكتب الكود الخاص بيك..."
                    autoFocus
                    required
                    className="w-full h-12 pr-10 pl-12 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-base font-mono-num focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCode((v) => !v)}
                    aria-label={showCode ? 'إخفاء الكود' : 'إظهار الكود'}
                    className="absolute left-1.5 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 rounded-lg cursor-pointer"
                  >
                    {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="text-sm text-rose-600 dark:text-rose-400 font-medium">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || !code.trim()}
                className="w-full h-12 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                {loading ? 'جاري التحقق...' : 'فتح الشات والستوريز'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
