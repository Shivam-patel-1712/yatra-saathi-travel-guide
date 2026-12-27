import { ContriGroup, TripPlan } from '../types';

export function getBaseUrl(): string {
  if (typeof window === 'undefined') return 'http://localhost:5173';
  return `${window.location.origin}${window.location.pathname}`;
}

export function encodePayload(data: unknown): string {
  try {
    const json = JSON.stringify(data);
    return btoa(unescape(encodeURIComponent(json)));
  } catch {
    return '';
  }
}

export function decodePayload<T>(encoded: string): T | null {
  try {
    const json = decodeURIComponent(escape(atob(encoded)));
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

export function buildUserShareLink(view: 'explore' | 'chat' | 'planner' | 'contri' | 'community' = 'explore'): string {
  return `${getBaseUrl()}?view=${view}`;
}

export function buildAdminAccessLink(): string {
  return `${getBaseUrl()}?mode=admin`;
}

export function buildDestinationShareLink(destinationId: string): string {
  return `${getBaseUrl()}?view=explore&dest=${encodeURIComponent(destinationId)}`;
}

export function buildContriShareLink(group: ContriGroup): string {
  const encoded = encodePayload(group);
  return `${getBaseUrl()}?view=contri#shared-contri=${encoded}`;
}

export function buildTripShareLink(trip: TripPlan): string {
  const encoded = encodePayload(trip);
  return `${getBaseUrl()}?view=planner#shared-trip=${encoded}`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
