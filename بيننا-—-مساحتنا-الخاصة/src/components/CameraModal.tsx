import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Video,
  X,
} from 'lucide-react';
import { formatDuration } from '../utils/format';

interface CameraModalProps {
  initialDestination?: 'chat' | 'story';
  onClose: () => void;
  onCaptureComplete: (result: {
    blob: Blob;
    kind: 'image' | 'video';
    caption: string;
    destination: 'chat' | 'story';
  }) => Promise<void>;
}

export const CameraModal: React.FC<CameraModalProps> = ({
  initialDestination = 'chat',
  onClose,
  onCaptureComplete,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [captureMode, setCaptureMode] = useState<'photo' | 'video'>('photo');
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [captured, setCaptured] = useState<{
    blob: Blob;
    previewUrl: string;
    kind: 'image' | 'video';
  } | null>(null);
  const [caption, setCaption] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      setCameraError(null);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: captureMode === 'video',
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        setCameraError(
          'تعذر فتح الكاميرا. اتأكد إنك سمحت للمتصفح باستخدام الكاميرا والميكروفون.'
        );
      }
    }

    if (!captured) {
      startCamera();
    }

    return () => {
      cancelled = true;
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [facingMode, captureMode, captured]);

  useEffect(() => {
    return () => {
      if (captured?.previewUrl) {
        URL.revokeObjectURL(captured.previewUrl);
      }
    };
  }, [captured]);

  function takePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const previewUrl = URL.createObjectURL(blob);
        setCaptured({ blob, previewUrl, kind: 'image' });
      },
      'image/jpeg',
      0.9
    );
  }

  function startVideoRecording() {
    if (!streamRef.current || recording) return;
    chunksRef.current = [];
    const mimeCandidates = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
    const supported = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));
    const recorder = supported
      ? new MediaRecorder(streamRef.current, { mimeType: supported })
      : new MediaRecorder(streamRef.current);

    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunksRef.current.push(ev.data);
    };
    recorder.onstop = () => {
      const mime = recorder.mimeType || 'video/webm';
      const blob = new Blob(chunksRef.current, { type: mime });
      const previewUrl = URL.createObjectURL(blob);
      setCaptured({ blob, previewUrl, kind: 'video' });
      setRecording(false);
      if (timerRef.current) window.clearInterval(timerRef.current);
    };

    recorderRef.current = recorder;
    recorder.start(250);
    setRecording(true);
    setRecordSeconds(0);
    timerRef.current = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
  }

  function stopVideoRecording() {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  }

  function retake() {
    if (captured?.previewUrl) URL.revokeObjectURL(captured.previewUrl);
    setCaptured(null);
    setCaption('');
  }

  async function handleSend(destination: 'chat' | 'story') {
    if (!captured || submitting) return;
    setSubmitting(true);
    try {
      await onCaptureComplete({
        blob: captured.blob,
        kind: captured.kind,
        caption,
        destination,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="الكاميرا"
    >
      <div className="relative w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-lg bg-[#141013] text-white sm:rounded-3xl overflow-hidden flex flex-col border border-white/10">
        {/* Top Controls */}
        <div className="flex items-center justify-between px-4 py-3 bg-black/50 z-10">
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الكاميرا"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {!captured && (
            <div className="flex items-center gap-1 p-1 bg-white/10 rounded-xl">
              <button
                type="button"
                onClick={() => !recording && setCaptureMode('photo')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  captureMode === 'photo' ? 'bg-white text-black' : 'text-white/80'
                }`}
              >
                صورة
              </button>
              <button
                type="button"
                onClick={() => !recording && setCaptureMode('video')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  captureMode === 'video' ? 'bg-white text-black' : 'text-white/80'
                }`}
              >
                فيديو
              </button>
            </div>
          )}

          {!captured ? (
            <button
              type="button"
              onClick={() => setFacingMode((f) => (f === 'user' ? 'environment' : 'user'))}
              disabled={recording}
              aria-label="تبديل الكاميرا"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-white/10 disabled:opacity-40 cursor-pointer"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={retake}
              className="px-3 py-2 text-xs font-medium text-white/85 hover:text-white cursor-pointer"
            >
              إعادة التصوير
            </button>
          )}
        </div>

        {/* Viewport */}
        <div className="relative flex-1 bg-black flex items-center justify-center min-h-[360px] overflow-hidden">
          {cameraError ? (
            <div className="p-6 text-center space-y-3">
              <Camera className="w-10 h-10 mx-auto text-rose-400" />
              <p className="text-sm text-stone-300">{cameraError}</p>
            </div>
          ) : captured ? (
            captured.kind === 'image' ? (
              <img
                src={captured.previewUrl}
                alt="معاينة الصورة"
                className="w-full h-full max-h-[62vh] object-contain"
              />
            ) : (
              <video
                src={captured.previewUrl}
                controls
                autoPlay
                playsInline
                className="w-full h-full max-h-[62vh] object-contain"
              />
            )
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className={`w-full h-full max-h-[62vh] object-cover ${
                  facingMode === 'user' ? '-scale-x-100' : ''
                }`}
              />
              {recording && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-mono-num flex items-center gap-2">
                  <span>جاري التسجيل</span>
                  <span>{formatDuration(recordSeconds)}</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom Controls */}
        <div className="p-4 bg-black/70 border-t border-white/10">
          {!captured ? (
            <div className="flex items-center justify-center py-1">
              {captureMode === 'photo' ? (
                <button
                  type="button"
                  onClick={takePhoto}
                  disabled={Boolean(cameraError)}
                  aria-label="التقاط صورة"
                  className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform disabled:opacity-40 cursor-pointer"
                >
                  <span className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-black">
                    <Camera className="w-5 h-5" />
                  </span>
                </button>
              ) : recording ? (
                <button
                  type="button"
                  onClick={stopVideoRecording}
                  aria-label="إيقاف التسجيل"
                  className="w-16 h-16 rounded-full border-4 border-rose-400 flex items-center justify-center cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-md bg-rose-600 flex items-center justify-center">
                    <Square className="w-4 h-4 fill-white" />
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startVideoRecording}
                  disabled={Boolean(cameraError)}
                  aria-label="بدء تسجيل فيديو"
                  className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform disabled:opacity-40 cursor-pointer"
                >
                  <span className="w-12 h-12 rounded-full bg-rose-600 flex items-center justify-center text-white">
                    <Video className="w-5 h-5" />
                  </span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="أضف تعليق أو رسالة لطيفة..."
                maxLength={300}
                className="w-full h-11 px-3.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSend('chat')}
                  className={`h-11 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    initialDestination === 'chat'
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-white/15 hover:bg-white/25 text-white'
                  }`}
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'جاري الإرسال...' : 'إرسال في الشات'}</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSend('story')}
                  className={`h-11 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    initialDestination === 'story'
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-white/15 hover:bg-white/25 text-white'
                  }`}
                >
                  {initialDestination === 'story' ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>نشر في الستوري</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
