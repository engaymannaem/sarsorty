import React, { useEffect, useRef, useState } from 'react';
import { Mic, Send, Trash2 } from 'lucide-react';
import { formatDuration } from '../utils/format';

interface VoiceRecorderProps {
  onSendVoice: (blob: Blob, durationSec: number) => Promise<void>;
  onCancel: () => void;
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({ onSendVoice, onCancel }) => {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startTimeRef = useRef<number>(Date.now());
  const cancelledRef = useRef(false);

  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let timerId: number | null = null;
    let active = true;

    async function initMic() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;

        const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
        const supported = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));
        const recorder = supported
          ? new MediaRecorder(stream, { mimeType: supported })
          : new MediaRecorder(stream);

        chunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          if (cancelledRef.current) return;
          const elapsed = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
          const blob = new Blob(chunksRef.current, {
            type: recorder.mimeType || 'audio/webm',
          });
          if (blob.size > 0) {
            setSending(true);
            try {
              await onSendVoice(blob, elapsed);
            } finally {
              setSending(false);
              onCancel();
            }
          } else {
            onCancel();
          }
        };

        recorderRef.current = recorder;
        startTimeRef.current = Date.now();
        recorder.start(200);
        timerId = window.setInterval(() => {
          setSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
        }, 250);
      } catch {
        setError('لم يتم السماح بالوصول للميكروفون.');
      }
    }

    initMic();

    return () => {
      active = false;
      if (timerId) window.clearInterval(timerId);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        cancelledRef.current = true;
        recorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  function handleCancel() {
    cancelledRef.current = true;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    onCancel();
  }

  function handleFinishAndSend() {
    if (sending) return;
    cancelledRef.current = false;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  }

  if (error) {
    return (
      <div className="flex items-center justify-between gap-3 w-full px-3 py-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm">
        <span>{error}</span>
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 rounded-xl bg-rose-700 text-white text-xs font-medium cursor-pointer"
        >
          رجوع
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 w-full px-3 py-2 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900">
      <button
        type="button"
        onClick={handleCancel}
        aria-label="إلغاء الفويس"
        className="min-w-[44px] min-h-[44px] rounded-xl hover:bg-rose-200/50 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 flex items-center justify-center cursor-pointer"
      >
        <Trash2 className="w-5 h-5" />
      </button>

      <div className="flex items-center gap-3 flex-1 justify-center">
        <Mic className="w-4 h-4 text-rose-600 shrink-0" />
        <span className="text-sm font-medium text-rose-900 dark:text-rose-200">
          {sending ? 'جاري الإرسال...' : 'بيسجل فويس'}
        </span>
        <span className="text-sm font-mono-num text-rose-700 dark:text-rose-300">
          {formatDuration(seconds)}
        </span>
      </div>

      <button
        type="button"
        disabled={sending}
        onClick={handleFinishAndSend}
        aria-label="إرسال الفويس"
        className="min-w-[44px] min-h-[44px] px-4 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white flex items-center justify-center gap-1.5 text-sm font-medium cursor-pointer"
      >
        <Send className="w-4 h-4" />
        <span>إرسال</span>
      </button>
    </div>
  );
};
