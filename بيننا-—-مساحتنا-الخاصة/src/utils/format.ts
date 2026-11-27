import type { PartnerId, PartnerProfile } from '../types';

export const DEFAULT_AVATARS: Record<PartnerId, string> = {
  partner1: '/src/assets/images/avatar_partner_one_1795794100154.jpg',
  partner2: '/src/assets/images/avatar_partner_two_1795794100560.jpg',
};

export const LOCK_BACKDROP_URL = '/src/assets/images/lock_backdrop_1795794099815.jpg';

export function resolveAvatar(partner: PartnerProfile): string {
  return partner.avatarUrl || DEFAULT_AVATARS[partner.id];
}

export function formatClock(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return 'دلوقتي';
  if (diffMin < 60) return `منذ ${diffMin} د`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `منذ ${diffHours} س`;
  return new Intl.DateTimeFormat('ar-EG', { month: 'short', day: 'numeric' }).format(new Date(iso));
}

export function formatDuration(seconds: number | undefined): string {
  const s = Math.max(0, Math.round(seconds || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
