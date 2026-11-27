import React, { useRef, useState } from 'react';
import { Camera, KeyRound, Moon, Sun, X } from 'lucide-react';
import type { PartnerId, PartnerProfile } from '../types';
import { changeOwnCode, updateProfile, uploadMediaFile } from '../utils/api';
import { resolveAvatar } from '../utils/format';

interface SettingsModalProps {
  token: string;
  me: PartnerId;
  partnerId: PartnerId;
  partners: Record<PartnerId, PartnerProfile>;
  spaceTitle: string;
  canChangeOwnCode: boolean;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onProfileUpdated: (spaceTitle: string, partners: Record<PartnerId, PartnerProfile>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  token,
  me,
  partnerId,
  partners,
  spaceTitle: initialSpaceTitle,
  canChangeOwnCode,
  darkMode,
  onToggleDarkMode,
  onProfileUpdated,
  onClose,
}) => {
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [myDisplayName, setMyDisplayName] = useState(partners[me].displayName);
  const [myStatusNote, setMyStatusNote] = useState(partners[me].statusNote);
  const [partnerNickname, setPartnerNickname] = useState(
    partners[partnerId].nicknameFromPartner || partners[partnerId].displayName
  );
  const [spaceTitle, setSpaceTitle] = useState(initialSpaceTitle);
  const [avatarPreview, setAvatarPreview] = useState(resolveAvatar(partners[me]));
  const [uploadedAvatarMediaId, setUploadedAvatarMediaId] = useState<string | null | undefined>(
    undefined
  );

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  // Change secret code
  const [currentCode, setCurrentCode] = useState('');
  const [newCode, setNewCode] = useState('');
  const [savingCode, setSavingCode] = useState(false);
  const [codeMsg, setCodeMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleAvatarSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const localUrl = URL.createObjectURL(file);
    setAvatarPreview(localUrl);
    try {
      const uploaded = await uploadMediaFile(file, file.name, token);
      setUploadedAvatarMediaId(uploaded.mediaId);
    } catch {
      setProfileMsg('تعذر رفع الصورة.');
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const updated = await updateProfile(token, {
        myDisplayName,
        myStatusNote,
        myAvatarMediaId: uploadedAvatarMediaId,
        partnerNickname,
        spaceTitle,
      });
      onProfileUpdated(updated.spaceTitle, updated.partners);
      setProfileMsg('تم حفظ التعديلات بنجاح');
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : 'فشل الحفظ');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangeCode(e: React.FormEvent) {
    e.preventDefault();
    if (savingCode) return;
    setSavingCode(true);
    setCodeMsg(null);
    try {
      await changeOwnCode(token, currentCode, newCode);
      setCurrentCode('');
      setNewCode('');
      setCodeMsg({ ok: true, text: 'تم تغيير الكود الخاص بيك بنجاح.' });
    } catch (err) {
      setCodeMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'تعذر تغيير الكود',
      });
    } finally {
      setSavingCode(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="تخصيص الأسماء والإعدادات"
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-3xl bg-[#FAF8F6] dark:bg-[#1B1519] text-[#181415] dark:text-stone-100 border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 dark:border-stone-800">
          <h2 className="text-lg font-bold">تخصيص الأسماء والإعدادات</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-stone-200/70 dark:hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Theme Switch */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white dark:bg-[#241C21] border border-stone-200/80 dark:border-stone-800">
            <div className="flex items-center gap-3">
              {darkMode ? (
                <Moon className="w-5 h-5 text-rose-400" />
              ) : (
                <Sun className="w-5 h-5 text-amber-600" />
              )}
              <div>
                <p className="text-sm font-semibold">مظهر التطبيق</p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {darkMode ? 'الوضع الليلي الدافئ' : 'الوضع النهاري الهادئ'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="px-4 py-2 rounded-xl bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold cursor-pointer"
            >
              تبديل المظهر
            </button>
          </div>

          {/* Names & Nicknames Form */}
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative">
                <img
                  src={avatarPreview}
                  alt={myDisplayName}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-full object-cover border border-stone-200 dark:border-stone-700"
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  aria-label="تغيير صورتي"
                  className="absolute -bottom-1 -left-1 w-8 h-8 rounded-full bg-rose-700 text-white flex items-center justify-center shadow-md cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarSelect}
                  className="hidden"
                />
              </div>
              <div>
                <p className="text-sm font-semibold">صورتك واسمك</p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  تقدر تغير اسمك والاسم اللي بتدلّع بيه شريكك في أي وقت
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700 dark:text-stone-300">
                الاسم اللي بتسمي بيه حبيبك / حبيبتك
              </label>
              <input
                type="text"
                value={partnerNickname}
                onChange={(e) => setPartnerNickname(e.target.value)}
                placeholder="مثلاً: قلبي، نور عيني، أميرتي..."
                maxLength={32}
                required
                className="w-full h-11 px-3.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-stone-700 dark:text-stone-300">
                  اسمك الشخصي
                </label>
                <input
                  type="text"
                  value={myDisplayName}
                  onChange={(e) => setMyDisplayName(e.target.value)}
                  maxLength={32}
                  required
                  className="w-full h-11 px-3.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-stone-700 dark:text-stone-300">
                  عنوان مساحتكم
                </label>
                <input
                  type="text"
                  value={spaceTitle}
                  onChange={(e) => setSpaceTitle(e.target.value)}
                  maxLength={40}
                  required
                  className="w-full h-11 px-3.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-700 dark:text-stone-300">
                حالتك / كلمة لطيفة تحت اسمك
              </label>
              <input
                type="text"
                value={myStatusNote}
                onChange={(e) => setMyStatusNote(e.target.value)}
                maxLength={60}
                placeholder="مثلاً: بفكر فيك..."
                className="w-full h-11 px-3.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            {profileMsg && (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {profileMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full h-11 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {savingProfile ? 'جاري الحفظ...' : 'حفظ الأسماء والتخصيص'}
            </button>
          </form>

          {/* Change Own Access Code */}
          {canChangeOwnCode && (
            <form
              onSubmit={handleChangeCode}
              className="pt-5 border-t border-stone-200 dark:border-stone-800 space-y-3"
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                <KeyRound className="w-4 h-4 text-rose-600" />
                <span>تغيير الكود السري الخاص بي</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="password"
                  value={currentCode}
                  onChange={(e) => setCurrentCode(e.target.value)}
                  placeholder="الكود الحالي"
                  required
                  className="w-full h-11 px-3.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
                <input
                  type="password"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  placeholder="الكود الجديد (4+ حروف)"
                  minLength={4}
                  required
                  className="w-full h-11 px-3.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
              {codeMsg && (
                <p
                  className={`text-xs font-medium ${
                    codeMsg.ok
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {codeMsg.text}
                </p>
              )}
              <button
                type="submit"
                disabled={savingCode}
                className="px-4 h-10 rounded-xl border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-semibold cursor-pointer"
              >
                {savingCode ? 'جاري التحديث...' : 'تحديث الكود السري'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
