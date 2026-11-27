import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Phone, PhoneOff } from 'lucide-react';
import type { PartnerProfile } from '../types';
import { formatDuration, resolveAvatar } from '../utils/format';

interface VoiceCallModalProps {
  partner: PartnerProfile;
  direction: 'outgoing' | 'incoming' | 'connected';
  muted: boolean;
  remoteStream: MediaStream | null;
  onAccept: () => void;
  onReject: () => void;
  onHangup: () => void;
  onToggleMute: () => void;
}

export const VoiceCallModal: React.FC<VoiceCallModalProps> = ({
  partner,
  direction,
  muted,
  remoteStream,
  onAccept,
  onReject,
  onHangup,
  onToggleMute,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (audioRef.current && remoteStream) {
      audioRef.current.srcObject = remoteStream;
      audioRef.current.play().catch(() => {});
    }
  }, [remoteStream]);

  useEffect(() => {
    if (direction !== 'connected') {
      setSeconds(0);
      return;
    }
    const id = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [direction]);

  const partnerName = partner.nicknameFromPartner || partner.displayName;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="مكالمة صوتية"
    >
      <audio ref={audioRef} autoPlay playsInline />
      <div className="w-full max-w-sm rounded-3xl bg-[#1D1419] text-white border border-white/15 p-8 text-center space-y-6 shadow-2xl">
        <div className="space-y-3">
          <img
            src={resolveAvatar(partner)}
            alt={partnerName}
            referrerPolicy="no-referrer"
            className="w-24 h-24 rounded-full object-cover mx-auto border-2 border-rose-400"
          />
          <h3 className="text-xl font-bold">{partnerName}</h3>
          <p className="text-sm text-rose-200 font-mono-num">
            {direction === 'outgoing'
              ? 'بيرن دلوقتي...'
              : direction === 'incoming'
                ? 'بيكلمك دلوقتي'
                : formatDuration(seconds)}
          </p>
        </div>

        <div className="flex items-center justify-center gap-4 pt-2">
          {direction === 'incoming' ? (
            <>
              <button
                type="button"
                onClick={onAccept}
                aria-label="رد على المكالمة"
                className="w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-700 flex items-center justify-center cursor-pointer"
              >
                <Phone className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={onReject}
                aria-label="رفض المكالمة"
                className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center cursor-pointer"
              >
                <PhoneOff className="w-6 h-6" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'فتح الميكروفون' : 'كتم الميكروفون'}
                className={`w-12 h-12 rounded-full flex items-center justify-center cursor-pointer ${
                  muted ? 'bg-white text-black' : 'bg-white/15 hover:bg-white/25 text-white'
                }`}
              >
                {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              <button
                type="button"
                onClick={onHangup}
                aria-label="إنهاء المكالمة"
                className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center cursor-pointer"
              >
                <PhoneOff className="w-6 h-6" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
