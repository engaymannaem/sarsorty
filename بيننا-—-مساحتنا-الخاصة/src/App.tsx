import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ImagePlus,
  Lock,
  MessageCircle,
  Mic,
  Phone,
  Send,
  Settings,
  Smile,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { CameraModal } from './components/CameraModal';
import { FavoritesPanel } from './components/FavoritesPanel';
import { LockScreen } from './components/LockScreen';
import { MediaLightbox } from './components/MediaLightbox';
import { MessageBubble } from './components/MessageBubble';
import { SettingsModal } from './components/SettingsModal';
import { StickerPicker } from './components/StickerPicker';
import { StoriesBar } from './components/StoriesBar';
import { StoryCreatorModal } from './components/StoryCreatorModal';
import { StoryViewer } from './components/StoryViewer';
import { VoiceCallModal } from './components/VoiceCallModal';
import { VoiceRecorder } from './components/VoiceRecorder';
import type {
  ChatMessage,
  CoupleStatePayload,
  CoupleStory,
  CustomSticker,
  PartnerId,
  PartnerProfile,
  StoryBgStyle,
} from './types';
import {
  createCustomSticker,
  createStory,
  getAuthStatus,
  getWebSocketUrl,
  markAllRead,
  markStorySeen,
  reactStory,
  reactToMessage,
  removeMessage,
  removeStory,
  sendMessage,
  toggleFavorite,
  uploadMediaFile,
} from './utils/api';
import { formatRelativeTime, resolveAvatar } from './utils/format';

type MobileTab = 'chat' | 'stories' | 'favorites';

export default function App() {
  const [bootLoading, setBootLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<CoupleStatePayload | null>(null);

  const [darkMode, setDarkMode] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>('chat');

  // Chat composer states
  const [draftText, setDraftText] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [pendingAttachment, setPendingAttachment] = useState<{
    file: File;
    previewUrl: string;
    kind: 'image' | 'video';
  } | null>(null);
  const [sending, setSending] = useState(false);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);

  // Modals
  const [cameraModal, setCameraModal] = useState<{ open: boolean; dest: 'chat' | 'story' }>({
    open: false,
    dest: 'chat',
  });
  const [showStoryCreator, setShowStoryCreator] = useState(false);
  const [viewingStoriesOf, setViewingStoriesOf] = useState<PartnerId | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [lightbox, setLightbox] = useState<{ url: string; caption?: string } | null>(null);

  // WebRTC Voice Call State
  const [callState, setCallState] = useState<{
    active: boolean;
    direction: 'outgoing' | 'incoming' | 'connected';
    muted: boolean;
    remoteStream: MediaStream | null;
    incomingOffer?: RTCSessionDescriptionInit;
  }>({
    active: false,
    direction: 'outgoing',
    muted: false,
    remoteStream: null,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localAudioStreamRef = useRef<MediaStream | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const filePickerRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    getAuthStatus()
      .then((res) => {
        setNeedsSetup(!res.configured);
      })
      .catch(() => {})
      .finally(() => setBootLoading(false));
  }, []);

  // Connect WebSocket once unlocked
  useEffect(() => {
    if (!token || !state) return;

    const ws = new WebSocket(getWebSocketUrl(token));
    wsRef.current = ws;

    ws.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data) as { event: string; payload: any };
        handleSocketEvent(parsed.event, parsed.payload);
      } catch {
        // Ignore malformed frame
      }
    };

    markAllRead(token).catch(() => {});

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [token]);

  // Auto-scroll chat to latest message
  useEffect(() => {
    if (state?.messages.length) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [state?.messages.length]);

  function showNotice(text: string) {
    setNoticeBanner(text);
    window.setTimeout(() => setNoticeBanner(null), 3200);
  }

  function handleSocketEvent(event: string, payload: any) {
    if (event === 'presence:update') {
      setState((prev) => {
        if (!prev) return prev;
        const nextPartners = { ...prev.partners };
        if (payload.lastSeenUpdate) {
          const { partnerId, lastSeenAt } = payload.lastSeenUpdate as {
            partnerId: PartnerId;
            lastSeenAt: string;
          };
          nextPartners[partnerId] = { ...nextPartners[partnerId], lastSeenAt };
        }
        return {
          ...prev,
          presence: { partner1: Boolean(payload.partner1), partner2: Boolean(payload.partner2) },
          partners: nextPartners,
        };
      });
    } else if (event === 'typing:update') {
      setPartnerTyping(Boolean(payload.isTyping));
    } else if (event === 'message:created') {
      const msg = payload as ChatMessage;
      setState((prev) => {
        if (!prev) return prev;
        if (prev.messages.some((m) => m.id === msg.id)) return prev;
        return { ...prev, messages: [...prev.messages, msg] };
      });
      if (token && msg.senderId !== state?.me) {
        markAllRead(token).catch(() => {});
      }
    } else if (event === 'message:updated') {
      const updated = payload as ChatMessage;
      setState((prev) =>
        prev
          ? {
              ...prev,
              messages: prev.messages.map((m) => (m.id === updated.id ? updated : m)),
            }
          : prev
      );
    } else if (event === 'message:deleted') {
      const { id } = payload as { id: string };
      setState((prev) =>
        prev
          ? { ...prev, messages: prev.messages.filter((m) => m.id !== id) }
          : prev
      );
    } else if (event === 'messages:read') {
      const { messageIds } = payload as { messageIds: string[] };
      const setIds = new Set(messageIds);
      setState((prev) =>
        prev
          ? {
              ...prev,
              messages: prev.messages.map((m) =>
                setIds.has(m.id) ? { ...m, readByPartner: true } : m
              ),
            }
          : prev
      );
    } else if (event === 'story:created') {
      const story = payload as CoupleStory;
      setState((prev) => {
        if (!prev) return prev;
        if (prev.stories.some((s) => s.id === story.id)) return prev;
        return { ...prev, stories: [...prev.stories, story] };
      });
    } else if (event === 'story:updated') {
      const story = payload as CoupleStory;
      setState((prev) =>
        prev
          ? {
              ...prev,
              stories: prev.stories.map((s) => (s.id === story.id ? story : s)),
            }
          : prev
      );
    } else if (event === 'story:deleted') {
      const { id } = payload as { id: string };
      setState((prev) =>
        prev ? { ...prev, stories: prev.stories.filter((s) => s.id !== id) } : prev
      );
    } else if (event === 'profile:updated') {
      const { spaceTitle, partners } = payload as {
        spaceTitle: string;
        partners: Record<PartnerId, PartnerProfile>;
      };
      setState((prev) => (prev ? { ...prev, spaceTitle, partners } : prev));
    } else if (event === 'sticker:created') {
      const st = payload as CustomSticker;
      setState((prev) => {
        if (!prev) return prev;
        if (prev.customStickers.some((item) => item.id === st.id)) return prev;
        return { ...prev, customStickers: [...prev.customStickers, st] };
      });
    } else if (event === 'call:offer') {
      setCallState({
        active: true,
        direction: 'incoming',
        muted: false,
        remoteStream: null,
        incomingOffer: payload.sdp,
      });
    } else if (event === 'call:answer') {
      if (pcRef.current && payload.sdp) {
        pcRef.current.setRemoteDescription(new RTCSessionDescription(payload.sdp)).catch(() => {});
        setCallState((prev) => ({ ...prev, direction: 'connected' }));
      }
    } else if (event === 'call:ice') {
      if (pcRef.current && payload.candidate) {
        pcRef.current.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {});
      }
    } else if (event === 'call:hangup' || event === 'call:reject') {
      cleanupCall();
      if (event === 'call:reject') showNotice('تم رفض المكالمة');
    }
  }

  // --- WebRTC Call Handlers ---
  function cleanupCall() {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localAudioStreamRef.current) {
      localAudioStreamRef.current.getTracks().forEach((t) => t.stop());
      localAudioStreamRef.current = null;
    }
    setCallState({
      active: false,
      direction: 'outgoing',
      muted: false,
      remoteStream: null,
    });
  }

  async function createPeerConnection(): Promise<RTCPeerConnection> {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    localAudioStreamRef.current = stream;
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.ontrack = (ev) => {
      const [remoteStream] = ev.streams;
      if (remoteStream) {
        setCallState((prev) => ({ ...prev, remoteStream, direction: 'connected' }));
      }
    };
    pc.onicecandidate = (ev) => {
      if (ev.candidate && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ event: 'call:ice', payload: { candidate: ev.candidate } })
        );
      }
    };
    pcRef.current = pc;
    return pc;
  }

  async function startVoiceCall() {
    if (!state) return;
    if (!state.presence[state.partnerId]) {
      showNotice('شريكك غير متصل حالياً بالموقع — ابعتله رسالة أو فويس وهيرد عليك.');
      return;
    }
    try {
      const pc = await createPeerConnection();
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      setCallState({
        active: true,
        direction: 'outgoing',
        muted: false,
        remoteStream: null,
      });
      wsRef.current?.send(JSON.stringify({ event: 'call:offer', payload: { sdp: offer } }));
    } catch {
      cleanupCall();
      showNotice('تعذر فتح الميكروفون للمكالمة.');
    }
  }

  async function acceptIncomingCall() {
    if (!callState.incomingOffer) return;
    try {
      const pc = await createPeerConnection();
      await pc.setRemoteDescription(new RTCSessionDescription(callState.incomingOffer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      wsRef.current?.send(JSON.stringify({ event: 'call:answer', payload: { sdp: answer } }));
      setCallState((prev) => ({ ...prev, direction: 'connected' }));
    } catch {
      cleanupCall();
      showNotice('تعذر الرد على المكالمة.');
    }
  }

  function rejectIncomingCall() {
    wsRef.current?.send(JSON.stringify({ event: 'call:reject', payload: {} }));
    cleanupCall();
  }

  function hangupCall() {
    wsRef.current?.send(JSON.stringify({ event: 'call:hangup', payload: {} }));
    cleanupCall();
  }

  function toggleCallMute() {
    if (!localAudioStreamRef.current) return;
    const nextMuted = !callState.muted;
    localAudioStreamRef.current.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
    setCallState((prev) => ({ ...prev, muted: nextMuted }));
  }

  // --- Chat & Media Handlers ---

  function handleTypingChange(val: string) {
    setDraftText(val);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ event: 'typing', payload: { isTyping: true } }));
      if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = window.setTimeout(() => {
        wsRef.current?.send(JSON.stringify({ event: 'typing', payload: { isTyping: false } }));
      }, 1500);
    }
  }

  async function handleSendComposer(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !state || sending) return;
    if (!draftText.trim() && !pendingAttachment) return;

    setSending(true);
    try {
      if (pendingAttachment) {
        const uploaded = await uploadMediaFile(
          pendingAttachment.file,
          pendingAttachment.file.name,
          token
        );
        const msg = await sendMessage(token, {
          type: pendingAttachment.kind,
          text: draftText.trim() || undefined,
          mediaId: uploaded.mediaId,
          mediaMime: uploaded.mimeType,
          replyToId: replyTo?.id,
        });
        setState((prev) =>
          prev && !prev.messages.some((m) => m.id === msg.id)
            ? { ...prev, messages: [...prev.messages, msg] }
            : prev
        );
        URL.revokeObjectURL(pendingAttachment.previewUrl);
        setPendingAttachment(null);
      } else {
        const msg = await sendMessage(token, {
          type: 'text',
          text: draftText.trim(),
          replyToId: replyTo?.id,
        });
        setState((prev) =>
          prev && !prev.messages.some((m) => m.id === msg.id)
            ? { ...prev, messages: [...prev.messages, msg] }
            : prev
        );
      }
      setDraftText('');
      setReplyTo(null);
      wsRef.current?.send(JSON.stringify({ event: 'typing', payload: { isTyping: false } }));
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'فشل الإرسال');
    } finally {
      setSending(false);
    }
  }

  async function handleSendVoice(blob: Blob, durationSec: number) {
    if (!token) return;
    const ext = blob.type.includes('mp4') ? 'm4a' : 'webm';
    const uploaded = await uploadMediaFile(blob, `voice_${Date.now()}.${ext}`, token);
    const msg = await sendMessage(token, {
      type: 'voice',
      mediaId: uploaded.mediaId,
      mediaMime: uploaded.mimeType,
      durationSec,
    });
    setState((prev) =>
      prev && !prev.messages.some((m) => m.id === msg.id)
        ? { ...prev, messages: [...prev.messages, msg] }
        : prev
    );
  }

  async function handleSendSticker(stickerId: string) {
    if (!token) return;
    const msg = await sendMessage(token, {
      type: 'sticker',
      stickerId,
      replyToId: replyTo?.id,
    });
    setReplyTo(null);
    setState((prev) =>
      prev && !prev.messages.some((m) => m.id === msg.id)
        ? { ...prev, messages: [...prev.messages, msg] }
        : prev
    );
  }

  async function handleUploadCustomSticker(file: File, label: string) {
    if (!token) return;
    const uploaded = await uploadMediaFile(file, file.name, token);
    const created = await createCustomSticker(token, uploaded.mediaId, label);
    setState((prev) =>
      prev && !prev.customStickers.some((s) => s.id === created.id)
        ? { ...prev, customStickers: [...prev.customStickers, created] }
        : prev
    );
  }

  async function handleCameraComplete(result: {
    blob: Blob;
    kind: 'image' | 'video';
    caption: string;
    destination: 'chat' | 'story';
  }) {
    if (!token) return;
    const ext = result.kind === 'image' ? 'jpg' : 'webm';
    const uploaded = await uploadMediaFile(result.blob, `cam_${Date.now()}.${ext}`, token);

    if (result.destination === 'chat') {
      const msg = await sendMessage(token, {
        type: result.kind,
        text: result.caption || undefined,
        mediaId: uploaded.mediaId,
        mediaMime: uploaded.mimeType,
      });
      setState((prev) =>
        prev && !prev.messages.some((m) => m.id === msg.id)
          ? { ...prev, messages: [...prev.messages, msg] }
          : prev
      );
    } else {
      const story = await createStory(token, {
        type: result.kind,
        mediaId: uploaded.mediaId,
        mediaMime: uploaded.mimeType,
        caption: result.caption || undefined,
      });
      setState((prev) =>
        prev && !prev.stories.some((s) => s.id === story.id)
          ? { ...prev, stories: [...prev.stories, story] }
          : prev
      );
      showNotice('تم نشر الستوري');
    }
  }

  async function handlePublishTextStory(text: string, bgStyle: StoryBgStyle) {
    if (!token) return;
    const story = await createStory(token, { type: 'text', text, bgStyle });
    setState((prev) =>
      prev && !prev.stories.some((s) => s.id === story.id)
        ? { ...prev, stories: [...prev.stories, story] }
        : prev
    );
    showNotice('تم نشر الستوري');
  }

  async function handlePublishMediaStory(file: File, caption: string) {
    if (!token) return;
    const uploaded = await uploadMediaFile(file, file.name, token);
    const kind = file.type.startsWith('video/') ? 'video' : 'image';
    const story = await createStory(token, {
      type: kind,
      mediaId: uploaded.mediaId,
      mediaMime: uploaded.mimeType,
      caption: caption || undefined,
    });
    setState((prev) =>
      prev && !prev.stories.some((s) => s.id === story.id)
        ? { ...prev, stories: [...prev.stories, story] }
        : prev
    );
    showNotice('تم نشر الستوري');
  }

  function handlePickGalleryFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const kind = file.type.startsWith('video/') ? 'video' : 'image';
    if (pendingAttachment) URL.revokeObjectURL(pendingAttachment.previewUrl);
    setPendingAttachment({
      file,
      previewUrl: URL.createObjectURL(file),
      kind,
    });
    e.target.value = '';
  }

  function jumpToMessage(messageId: string) {
    setMobileTab('chat');
    window.setTimeout(() => {
      const el = document.getElementById(`msg-${messageId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 80);
  }

  function handleLockNow() {
    cleanupCall();
    wsRef.current?.close();
    setToken(null);
    setState(null);
    setNeedsSetup(false);
  }

  const messageMap = useMemo(() => {
    const map = new Map<string, ChatMessage>();
    if (state) {
      for (const m of state.messages) map.set(m.id, m);
    }
    return map;
  }, [state?.messages]);

  if (bootLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F6] dark:bg-[#110D10]">
        <p className="text-sm text-stone-500">جاري التحميل...</p>
      </div>
    );
  }

  if (!token || !state) {
    return (
      <LockScreen
        needsSetup={needsSetup}
        onUnlocked={(newToken, initialState) => {
          setToken(newToken);
          setState(initialState);
          setNeedsSetup(false);
        }}
      />
    );
  }

  const meProfile = state.partners[state.me];
  const partnerProfile = state.partners[state.partnerId];
  const partnerNickname = partnerProfile.nicknameFromPartner || partnerProfile.displayName;
  const partnerOnline = state.presence[state.partnerId];
  const viewerStories = viewingStoriesOf
    ? state.stories.filter((s) => s.authorId === viewingStoriesOf)
    : [];

  return (
    <div className="h-screen w-full overflow-hidden flex flex-col lg:flex-row bg-[#FAF8F6] dark:bg-[#110D10] text-[#181415] dark:text-stone-100">
      {/* Desktop Right Sidebar (RTL: Stories + Partner Info + Favorites) */}
      <aside className="hidden lg:flex lg:w-[380px] xl:w-[410px] shrink-0 flex-col border-l border-stone-200 dark:border-stone-800 bg-[#F5F1EE] dark:bg-[#161115]">
        {/* Brand & Space Header */}
        <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold truncate">{state.spaceTitle}</h1>
            <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
              {meProfile.displayName} · {partnerNickname}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              aria-label="تخصيص الأسماء والإعدادات"
              title="تخصيص الأسماء والإعدادات"
              className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-stone-200/70 dark:hover:bg-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-300 cursor-pointer"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleLockNow}
              aria-label="قفل الموقع"
              title="قفل فوري"
              className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-rose-100 dark:hover:bg-rose-950/60 flex items-center justify-center text-rose-700 dark:text-rose-400 cursor-pointer"
            >
              <Lock className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stories Strip */}
        <div className="px-5 py-3.5 border-b border-stone-200 dark:border-stone-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-600 dark:text-stone-400">
              الستوريز اليومية
            </span>
            <button
              type="button"
              onClick={() => setShowStoryCreator(true)}
              className="text-xs font-medium text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
            >
              + إضافة ستوري
            </button>
          </div>
          <StoriesBar
            me={state.me}
            partnerId={state.partnerId}
            partners={state.partners}
            stories={state.stories}
            onOpenStoryCreator={() => setShowStoryCreator(true)}
            onViewPartnerStories={(pid) => setViewingStoriesOf(pid)}
          />
        </div>

        {/* Favorites Panel */}
        <div className="flex-1 min-h-0">
          <FavoritesPanel
            messages={state.messages}
            me={state.me}
            partnerId={state.partnerId}
            partners={state.partners}
            customStickers={state.customStickers}
            onToggleFavorite={(id) => toggleFavorite(token, id)}
            onJumpToMessage={jumpToMessage}
          />
        </div>
      </aside>

      {/* Main Column */}
      <main className="flex-1 min-w-0 flex flex-col h-full">
        {/* Top Bar (Chat Header) */}
        <header className="shrink-0 h-14 sm:h-16 px-4 sm:px-6 border-b border-stone-200 dark:border-stone-800 bg-white/85 dark:bg-[#191317]/90 backdrop-blur-md flex items-center justify-between gap-4 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={resolveAvatar(partnerProfile)}
              alt={partnerNickname}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border border-stone-200 dark:border-stone-700 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold truncate">{partnerNickname}</h2>
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                {partnerTyping
                  ? 'بيكتب دلوقتي...'
                  : partnerOnline
                    ? 'متصل الآن'
                    : `آخر ظهور ${formatRelativeTime(partnerProfile.lastSeenAt)}`}
                {partnerProfile.statusNote ? ` · ${partnerProfile.statusNote}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={startVoiceCall}
              aria-label="مكالمة صوتية"
              title="اتصال صوتي مباشر"
              className="min-w-[44px] min-h-[44px] rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-center text-stone-700 dark:text-stone-200 cursor-pointer"
            >
              <Phone className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              aria-label="تخصيص الأسماء والإعدادات"
              className="lg:hidden min-w-[44px] min-h-[44px] rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-center text-stone-700 dark:text-stone-200 cursor-pointer"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleLockNow}
              aria-label="قفل الموقع"
              title="قفل فوري"
              className="lg:hidden min-w-[44px] min-h-[44px] rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/60 flex items-center justify-center text-rose-700 dark:text-rose-400 cursor-pointer"
            >
              <Lock className="w-5 h-5" />
            </button>
          </div>
        </header>

        {noticeBanner && (
          <div className="px-4 py-2 bg-rose-700 text-white text-xs text-center font-medium">
            {noticeBanner}
          </div>
        )}

        {/* Mobile Stories View */}
        {mobileTab === 'stories' && (
          <div className="lg:hidden flex-1 overflow-y-auto p-4 pb-20 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">الستوريز اليومية</h2>
              <button
                type="button"
                onClick={() => setShowStoryCreator(true)}
                className="px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                + نشر ستوري
              </button>
            </div>
            <StoriesBar
              me={state.me}
              partnerId={state.partnerId}
              partners={state.partners}
              stories={state.stories}
              onOpenStoryCreator={() => setShowStoryCreator(true)}
              onViewPartnerStories={(pid) => setViewingStoriesOf(pid)}
            />
            {state.stories.length === 0 ? (
              <div className="p-8 rounded-2xl bg-white dark:bg-[#1B1519] border border-stone-200 dark:border-stone-800 text-center space-y-2">
                <Sparkles className="w-8 h-8 mx-auto text-rose-500" />
                <p className="text-sm font-medium">مفيش ستوريز حالياً</p>
                <p className="text-xs text-stone-500">
                  ابعتوا لبعض صور أو فيديوهات أو كلام يومي يظهر ٢٤ ساعة.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {state.stories.map((st) => {
                  const isMine = st.authorId === state.me;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setViewingStoriesOf(st.authorId)}
                      className="rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1B1519] text-right cursor-pointer"
                    >
                      <div className="h-44 bg-stone-900 flex items-center justify-center overflow-hidden">
                        {st.type === 'text' ? (
                          <p className="p-3 text-white text-sm font-bold text-center line-clamp-4">
                            {st.text}
                          </p>
                        ) : st.type === 'image' ? (
                          <img
                            src={st.mediaUrl}
                            alt={st.caption || 'ستوري'}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <video src={st.mediaUrl} className="w-full h-full object-cover" />
                        )}
                      </div>
                      <div className="p-2.5 flex items-center justify-between text-xs">
                        <span className="font-semibold">
                          {isMine ? 'ستوريتي' : partnerNickname}
                        </span>
                        <span className="text-stone-500">
                          {formatRelativeTime(st.createdAt)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Mobile Favorites View */}
        {mobileTab === 'favorites' && (
          <div className="lg:hidden flex-1 min-h-0 pb-16">
            <FavoritesPanel
              messages={state.messages}
              me={state.me}
              partnerId={state.partnerId}
              partners={state.partners}
              customStickers={state.customStickers}
              onToggleFavorite={(id) => toggleFavorite(token, id)}
              onJumpToMessage={jumpToMessage}
            />
          </div>
        )}

        {/* Chat Stream & Composer (Always shown on Desktop, and on Mobile when tab === 'chat') */}
        <div
          className={`flex-1 min-h-0 flex-col ${
            mobileTab === 'chat' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Mobile Mini Stories Strip inside Chat */}
          <div className="lg:hidden px-4 py-2 border-b border-stone-200 dark:border-stone-800 bg-[#F5F1EE]/70 dark:bg-[#161115]/70">
            <StoriesBar
              me={state.me}
              partnerId={state.partnerId}
              partners={state.partners}
              stories={state.stories}
              onOpenStoryCreator={() => setShowStoryCreator(true)}
              onViewPartnerStories={(pid) => setViewingStoriesOf(pid)}
            />
          </div>

          {/* Messages List */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-3">
            {state.messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto space-y-2 py-12">
                <p className="text-lg font-bold">مساحتكم جاهزة يا {meProfile.displayName}</p>
                <p className="text-sm text-stone-500 dark:text-stone-400 leading-relaxed">
                  ابدأوا الكلام هنا — تقدروا تبعتوا لبعض رسائل، فويسات، صور وفيديوهات من الكاميرا أو المعرض، واستيكرات، وتحطوا أي ذكرى في المفضلة.
                </p>
              </div>
            ) : (
              state.messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  me={state.me}
                  partnerId={state.partnerId}
                  partners={state.partners}
                  replyTarget={msg.replyToId ? messageMap.get(msg.replyToId) : undefined}
                  customStickers={state.customStickers}
                  onToggleFavorite={(id) => toggleFavorite(token, id)}
                  onReact={(id, emoji) => reactToMessage(token, id, emoji)}
                  onReply={(m) => setReplyTo(m)}
                  onDelete={(id) => removeMessage(token, id)}
                  onOpenImage={(url, caption) => setLightbox({ url, caption })}
                  onJumpToMessage={jumpToMessage}
                />
              ))
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Composer Area */}
          <div className="relative shrink-0 px-3 sm:px-6 py-3 pb-20 lg:pb-3 border-t border-stone-200 dark:border-stone-800 bg-white/90 dark:bg-[#191317]/95 backdrop-blur-md space-y-2">
            {/* Sticker Picker Popover */}
            {showStickers && (
              <div className="absolute bottom-full right-3 sm:right-6 mb-2 z-30 w-[calc(100vw-24px)] sm:w-auto">
                <StickerPicker
                  customStickers={state.customStickers}
                  onSelectBuiltin={handleSendSticker}
                  onSelectCustom={(st) => handleSendSticker(st.id)}
                  onUploadCustomSticker={handleUploadCustomSticker}
                  onClose={() => setShowStickers(false)}
                />
              </div>
            )}

            {/* Reply Preview */}
            {replyTo && (
              <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-stone-100 dark:bg-stone-800/80 text-xs">
                <div className="min-w-0">
                  <span className="font-semibold text-rose-700 dark:text-rose-400 block">
                    رد على{' '}
                    {replyTo.senderId === state.me ? meProfile.displayName : partnerNickname}
                  </span>
                  <span className="truncate block text-stone-600 dark:text-stone-300">
                    {replyTo.text || 'وسائط / استيكر'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyTo(null)}
                  aria-label="إلغاء الرد"
                  className="p-1.5 rounded-lg hover:bg-stone-200 dark:hover:bg-stone-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Pending Media Attachment Preview */}
            {pendingAttachment && (
              <div className="flex items-center justify-between gap-3 p-2 rounded-2xl bg-stone-100 dark:bg-stone-800/80">
                <div className="flex items-center gap-3 min-w-0">
                  {pendingAttachment.kind === 'image' ? (
                    <img
                      src={pendingAttachment.previewUrl}
                      alt="معاينة"
                      className="w-14 h-14 rounded-xl object-cover shrink-0"
                    />
                  ) : (
                    <video
                      src={pendingAttachment.previewUrl}
                      className="w-14 h-14 rounded-xl object-cover bg-black shrink-0"
                    />
                  )}
                  <span className="text-xs font-medium truncate">
                    {pendingAttachment.file.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(pendingAttachment.previewUrl);
                    setPendingAttachment(null);
                  }}
                  aria-label="إزالة المرفق"
                  className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-stone-200 dark:hover:bg-stone-700 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {recordingVoice ? (
              <VoiceRecorder
                onSendVoice={handleSendVoice}
                onCancel={() => setRecordingVoice(false)}
              />
            ) : (
              <form onSubmit={handleSendComposer} className="flex items-center gap-1.5 sm:gap-2">
                <input
                  ref={filePickerRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={handlePickGalleryFile}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => setCameraModal({ open: true, dest: 'chat' })}
                  aria-label="فتح الكاميرا"
                  title="التقاط صورة أو فيديو بالكاميرا"
                  className="min-w-[42px] min-h-[42px] rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-300 shrink-0 cursor-pointer"
                >
                  <Camera className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => filePickerRef.current?.click()}
                  aria-label="إرفاق صورة أو فيديو"
                  title="إرسال صورة أو فيديو"
                  className="min-w-[42px] min-h-[42px] rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-300 shrink-0 cursor-pointer"
                >
                  <ImagePlus className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowStickers((v) => !v)}
                  aria-label="استيكرات"
                  title="استيكرات"
                  className={`min-w-[42px] min-h-[42px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer ${
                    showStickers
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                      : 'hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  <Smile className="w-5 h-5" />
                </button>

                <input
                  type="text"
                  value={draftText}
                  onChange={(e) => handleTypingChange(e.target.value)}
                  placeholder={`اكتب رسالة لـ ${partnerNickname}...`}
                  className="flex-1 min-w-0 h-11 px-4 rounded-xl bg-stone-100 dark:bg-[#241C21] border border-transparent focus:border-rose-400 focus:bg-white dark:focus:bg-[#2A2026] text-sm focus:outline-none"
                />

                {draftText.trim() || pendingAttachment ? (
                  <button
                    type="submit"
                    disabled={sending}
                    aria-label="إرسال"
                    className="min-w-[44px] h-11 px-4 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setRecordingVoice(true)}
                    aria-label="تسجيل فويس"
                    title="تسجيل رسالة صوتية"
                    className="min-w-[44px] h-11 px-3.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Mic className="w-5 h-5" />
                  </button>
                )}
              </form>
            )}
          </div>
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation (≤ 15% viewport height) */}
      <nav
        aria-label="التنقل الرئيسي"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 dark:bg-[#191317]/95 backdrop-blur-md border-t border-stone-200 dark:border-stone-800 grid grid-cols-3 items-center"
      >
        <button
          type="button"
          onClick={() => setMobileTab('chat')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            mobileTab === 'chat'
              ? 'text-rose-700 dark:text-rose-400 font-semibold'
              : 'text-stone-500 dark:text-stone-400'
          }`}
        >
          <MessageCircle className="w-5 h-5" />
          <span className="text-[11px]">الشات</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('stories')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            mobileTab === 'stories'
              ? 'text-rose-700 dark:text-rose-400 font-semibold'
              : 'text-stone-500 dark:text-stone-400'
          }`}
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-[11px]">الستوريز</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('favorites')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            mobileTab === 'favorites'
              ? 'text-rose-700 dark:text-rose-400 font-semibold'
              : 'text-stone-500 dark:text-stone-400'
          }`}
        >
          <Star className="w-5 h-5" />
          <span className="text-[11px]">المفضلة</span>
        </button>
      </nav>

      {/* Modals */}
      {cameraModal.open && (
        <CameraModal
          initialDestination={cameraModal.dest}
          onClose={() => setCameraModal({ open: false, dest: 'chat' })}
          onCaptureComplete={handleCameraComplete}
        />
      )}

      {showStoryCreator && (
        <StoryCreatorModal
          onClose={() => setShowStoryCreator(false)}
          onOpenCameraForStory={() => setCameraModal({ open: true, dest: 'story' })}
          onPublishTextStory={handlePublishTextStory}
          onPublishMediaStory={handlePublishMediaStory}
        />
      )}

      {viewingStoriesOf && viewerStories.length > 0 && (
        <StoryViewer
          me={state.me}
          partnerId={state.partnerId}
          partners={state.partners}
          stories={viewerStories}
          onClose={() => setViewingStoriesOf(null)}
          onMarkViewed={(storyId) => markStorySeen(token, storyId).catch(() => {})}
          onReact={(storyId, emoji) => reactStory(token, storyId, emoji).catch(() => {})}
          onReplyToStory={async (story, text) => {
            const msg = await sendMessage(token, {
              type: 'story_reply',
              text,
              storyId: story.id,
            });
            setState((prev) =>
              prev && !prev.messages.some((m) => m.id === msg.id)
                ? { ...prev, messages: [...prev.messages, msg] }
                : prev
            );
          }}
          onDeleteStory={async (storyId) => {
            await removeStory(token, storyId);
            setState((prev) =>
              prev
                ? { ...prev, stories: prev.stories.filter((s) => s.id !== storyId) }
                : prev
            );
          }}
        />
      )}

      {showSettings && (
        <SettingsModal
          token={token}
          me={state.me}
          partnerId={state.partnerId}
          partners={state.partners}
          spaceTitle={state.spaceTitle}
          canChangeOwnCode={state.canChangeOwnCode}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onProfileUpdated={(spaceTitle, partners) =>
            setState((prev) => (prev ? { ...prev, spaceTitle, partners } : prev))
          }
          onClose={() => setShowSettings(false)}
        />
      )}

      {lightbox && (
        <MediaLightbox
          url={lightbox.url}
          caption={lightbox.caption}
          onClose={() => setLightbox(null)}
        />
      )}

      {callState.active && (
        <VoiceCallModal
          partner={partnerProfile}
          direction={callState.direction}
          muted={callState.muted}
          remoteStream={callState.remoteStream}
          onAccept={acceptIncomingCall}
          onReject={rejectIncomingCall}
          onHangup={hangupCall}
          onToggleMute={toggleCallMute}
        />
      )}
    </div>
  );
}
