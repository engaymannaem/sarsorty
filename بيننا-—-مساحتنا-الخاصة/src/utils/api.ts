import type {
  ChatMessage,
  CoupleStatePayload,
  CoupleStory,
  CustomSticker,
  PartnerId,
  PartnerProfile,
} from '../types';

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const finalHeaders: Record<string, string> = {
    ...(headers as Record<string, string> | undefined),
  };
  if (token) {
    finalHeaders['Authorization'] = `Bearer ${token}`;
  }
  if (rest.body && !(rest.body instanceof FormData) && !finalHeaders['Content-Type']) {
    finalHeaders['Content-Type'] = 'application/json';
  }
  const res = await fetch(path, { ...rest, headers: finalHeaders });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || 'حدث خطأ غير متوقع.');
  }
  return data as T;
}

export async function uploadMediaFile(
  file: Blob | File,
  filename: string,
  token: string
): Promise<{ mediaId: string; mediaUrl: string; mimeType: string; size: number }> {
  const form = new FormData();
  form.append('file', file, filename);
  return apiFetch('/api/upload', {
    method: 'POST',
    body: form,
    token,
  });
}

export function getAuthStatus() {
  return apiFetch<{ configured: boolean; envManaged: boolean }>('/api/auth/status');
}

export function setupCodes(payload: {
  code1: string;
  code2: string;
  name1?: string;
  name2?: string;
  spaceTitle?: string;
}) {
  return apiFetch<{ token: string; state: CoupleStatePayload }>('/api/auth/setup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function unlockWithCode(code: string) {
  return apiFetch<{ token: string; state: CoupleStatePayload }>('/api/auth/unlock', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export function changeOwnCode(token: string, currentCode: string, newCode: string) {
  return apiFetch<{ ok: boolean }>('/api/auth/change-code', {
    method: 'POST',
    token,
    body: JSON.stringify({ currentCode, newCode }),
  });
}

export function sendMessage(
  token: string,
  payload: {
    type: ChatMessage['type'];
    text?: string;
    mediaId?: string;
    mediaMime?: string;
    durationSec?: number;
    stickerId?: string;
    replyToId?: string;
    storyId?: string;
  }
) {
  return apiFetch<ChatMessage>('/api/messages', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function toggleFavorite(token: string, messageId: string) {
  return apiFetch<ChatMessage>(`/api/messages/${encodeURIComponent(messageId)}/favorite`, {
    method: 'POST',
    token,
  });
}

export function reactToMessage(token: string, messageId: string, emoji: string) {
  return apiFetch<ChatMessage>(`/api/messages/${encodeURIComponent(messageId)}/react`, {
    method: 'POST',
    token,
    body: JSON.stringify({ emoji }),
  });
}

export function markAllRead(token: string) {
  return apiFetch<{ updatedIds: string[] }>('/api/messages/read', {
    method: 'POST',
    token,
  });
}

export function removeMessage(token: string, messageId: string) {
  return apiFetch<{ ok: boolean }>(`/api/messages/${encodeURIComponent(messageId)}`, {
    method: 'DELETE',
    token,
  });
}

export function createStory(
  token: string,
  payload: {
    type: CoupleStory['type'];
    mediaId?: string;
    mediaMime?: string;
    text?: string;
    caption?: string;
    bgStyle?: CoupleStory['bgStyle'];
  }
) {
  return apiFetch<CoupleStory>('/api/stories', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function markStorySeen(token: string, storyId: string) {
  return apiFetch<CoupleStory>(`/api/stories/${encodeURIComponent(storyId)}/view`, {
    method: 'POST',
    token,
  });
}

export function reactStory(token: string, storyId: string, emoji: string) {
  return apiFetch<CoupleStory>(`/api/stories/${encodeURIComponent(storyId)}/react`, {
    method: 'POST',
    token,
    body: JSON.stringify({ emoji }),
  });
}

export function removeStory(token: string, storyId: string) {
  return apiFetch<{ ok: boolean }>(`/api/stories/${encodeURIComponent(storyId)}`, {
    method: 'DELETE',
    token,
  });
}

export function updateProfile(
  token: string,
  payload: {
    myDisplayName?: string;
    myStatusNote?: string;
    myAvatarMediaId?: string | null;
    partnerNickname?: string;
    spaceTitle?: string;
  }
) {
  return apiFetch<{ spaceTitle: string; partners: Record<PartnerId, PartnerProfile> }>(
    '/api/profile',
    {
      method: 'PATCH',
      token,
      body: JSON.stringify(payload),
    }
  );
}

export function createCustomSticker(token: string, mediaId: string, label: string) {
  return apiFetch<CustomSticker>('/api/stickers', {
    method: 'POST',
    token,
    body: JSON.stringify({ mediaId, label }),
  });
}

export function getWebSocketUrl(token: string): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;
}
