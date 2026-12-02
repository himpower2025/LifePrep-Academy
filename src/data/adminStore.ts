import { useState, useEffect } from 'react';
import { PopupItem, EventItem, NewsArticle, EducatorArticle, SiteContent } from '../types';
import {
  SCHOOL_INFO,
  HEAD_OF_SCHOOL_MESSAGE,
  ACADEMIC_DIVISIONS,
  EDUCATIONAL_PILLARS,
  CAMPUS_FACILITIES,
  UPCOMING_EVENTS,
  LATEST_NEWS
} from './schoolData';
import { getStoredArticles, saveStoredArticles } from './articlesData';

const POPUPS_STORAGE_KEY = 'lpa_school_popups_v3';
const EVENTS_STORAGE_KEY = 'lpa_school_events_v2';
const NEWS_STORAGE_KEY = 'lpa_school_news_v2';
const SITE_CONTENT_STORAGE_KEY = 'lpa_site_content_v1';

export const MAX_EVENT_PHOTOS = 10;
export const MAX_EVENT_VIDEO_BYTES = 15 * 1024 * 1024;

export const DEFAULT_SITE_CONTENT: SiteContent = {
  schoolInfo: SCHOOL_INFO,
  headOfSchool: HEAD_OF_SCHOOL_MESSAGE,
  academicDivisions: ACADEMIC_DIVISIONS,
  educationalPillars: EDUCATIONAL_PILLARS,
  campusFacilities: CAMPUS_FACILITIES
};

export const DEFAULT_POPUPS: PopupItem[] = [
  {
    id: 'popup-template-1',
    title: '2026–2027 Parents Orientation & Campus Tour',
    popupType: 'template',
    isActive: false,
    tagline: 'Admissions & Open House',
    dateTime: 'Tuesday, August 25, 2026 | 10:00 AM ~ 12:00 PM',
    location: 'Main Auditorium & STEM Innovation Center, LPA Campus',
    targetAudience: 'Prospective Nursery to Grade 10 Students & Parents',
    description:
      'Join us to explore Life-Prep Academy’s progressive constructivist curriculum, inquiry-based learning framework, and 2026–2027 admissions procedure.',
    ctaText: 'Apply for Admissions Online',
    ctaAction: 'admissions',
    themeStyle: 'blue-gold',
    createdAt: new Date().toISOString()
  },
  {
    id: 'popup-image-2',
    title: '2026 STEM & Creative Science Expo Announcement',
    popupType: 'image',
    isActive: false,
    badgeText: 'NOTICE',
    imageUrl: 'https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=1000&q=80',
    imageAlt: 'STEM & Science Expo Official Poster',
    clickUrl: 'tour',
    createdAt: new Date().toISOString()
  }
];

export function isSafeMediaUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (trimmed.startsWith('data:image/') && !trimmed.startsWith('data:image/svg+xml')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getEmbedVideoUrl(rawUrl?: string): { kind: 'iframe' | 'video'; src: string } | null {
  if (!isSafeMediaUrl(rawUrl)) return null;
  const trimmed = rawUrl!.trim();

  if (trimmed.startsWith('/uploads/')) {
    return { kind: 'video', src: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();

    if (host.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return { kind: 'iframe', src: `https://www.youtube.com/embed/${v}` };
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed') && parts[1] && /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1])) {
        return { kind: 'iframe', src: `https://www.youtube.com/embed/${parts[1]}` };
      }
    }
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace('/', '').trim();
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return { kind: 'iframe', src: `https://www.youtube.com/embed/${id}` };
      }
    }

    if (host.includes('vimeo.com')) {
      const parts = parsed.pathname.split('/').filter(Boolean);
      const numericId = parts.find((p) => /^\d+$/.test(p));
      if (numericId) {
        return { kind: 'iframe', src: `https://player.vimeo.com/video/${numericId}` };
      }
    }

    return { kind: 'video', src: trimmed };
  } catch {
    return null;
  }
}

function mergeSiteContentWithDefaults(partial: Partial<SiteContent> | null | undefined): SiteContent {
  if (!partial || typeof partial !== 'object') return DEFAULT_SITE_CONTENT;
  return {
    schoolInfo: {
      ...DEFAULT_SITE_CONTENT.schoolInfo,
      ...(partial.schoolInfo || {}),
      secondaryPhone:
        partial.schoolInfo?.secondaryPhone === '+977 9876543210'
          ? ''
          : partial.schoolInfo?.secondaryPhone || '',
      accreditations: Array.isArray(partial.schoolInfo?.accreditations)
        ? partial.schoolInfo.accreditations
        : DEFAULT_SITE_CONTENT.schoolInfo.accreditations,
      quickStats: Array.isArray(partial.schoolInfo?.quickStats)
        ? partial.schoolInfo.quickStats
        : DEFAULT_SITE_CONTENT.schoolInfo.quickStats
    },
    headOfSchool: {
      ...DEFAULT_SITE_CONTENT.headOfSchool,
      ...(partial.headOfSchool || {})
    },
    academicDivisions:
      Array.isArray(partial.academicDivisions) && partial.academicDivisions.length > 0
        ? partial.academicDivisions
        : DEFAULT_SITE_CONTENT.academicDivisions,
    educationalPillars:
      Array.isArray(partial.educationalPillars) && partial.educationalPillars.length > 0
        ? partial.educationalPillars
        : DEFAULT_SITE_CONTENT.educationalPillars,
    campusFacilities:
      Array.isArray(partial.campusFacilities) && partial.campusFacilities.length > 0
        ? partial.campusFacilities
        : DEFAULT_SITE_CONTENT.campusFacilities
  };
}

export function getStoredSiteContent(): SiteContent {
  try {
    const raw = localStorage.getItem(SITE_CONTENT_STORAGE_KEY);
    if (!raw) return DEFAULT_SITE_CONTENT;
    return mergeSiteContentWithDefaults(JSON.parse(raw));
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export function saveStoredSiteContent(content: SiteContent) {
  try {
    localStorage.setItem(SITE_CONTENT_STORAGE_KEY, JSON.stringify(content));
    window.dispatchEvent(new Event('site_content_updated'));
  } catch (e) {
    console.error('Failed to save site content', e);
  }
}

export async function syncSiteContentFromServer(): Promise<SiteContent> {
  try {
    const res = await fetch('/api/site-content');
    if (res.ok) {
      const data = await res.json();
      if (data?.siteContent) {
        const merged = mergeSiteContentWithDefaults(data.siteContent);
        saveStoredSiteContent(merged);
        return merged;
      }
    }
  } catch {
    // Fallback cleanly to stored/default
  }
  return getStoredSiteContent();
}

export async function saveSiteContentToServer(
  content: SiteContent,
  authToken: string | null
): Promise<boolean> {
  saveStoredSiteContent(content);
  if (!authToken) return false;
  try {
    const res = await fetch('/api/admin/site-content', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`
      },
      body: JSON.stringify({ siteContent: content })
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.siteContent) {
        saveStoredSiteContent(mergeSiteContentWithDefaults(data.siteContent));
      }
      return true;
    }
  } catch {
    // Non-fatal fallback
  }
  return false;
}

export function useSiteContent(): SiteContent {
  const [content, setContent] = useState<SiteContent>(() => getStoredSiteContent());

  useEffect(() => {
    const onUpdated = () => setContent(getStoredSiteContent());
    window.addEventListener('site_content_updated', onUpdated);
    return () => window.removeEventListener('site_content_updated', onUpdated);
  }, []);

  return content;
}

// Helper to get popups from localStorage or default
export function getStoredPopups(): PopupItem[] {
  try {
    const raw = localStorage.getItem(POPUPS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(POPUPS_STORAGE_KEY, JSON.stringify(DEFAULT_POPUPS));
      return DEFAULT_POPUPS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to parse stored popups', e);
    return DEFAULT_POPUPS;
  }
}

export function saveStoredPopups(popups: PopupItem[]) {
  try {
    localStorage.setItem(POPUPS_STORAGE_KEY, JSON.stringify(popups));
    window.dispatchEvent(new Event('popups_updated'));
  } catch (e) {
    console.error('Failed to save popups', e);
  }
}

// Helper to get academic events
export function getStoredEvents(): EventItem[] {
  try {
    const raw = localStorage.getItem(EVENTS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(UPCOMING_EVENTS));
      return UPCOMING_EVENTS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : UPCOMING_EVENTS;
  } catch {
    return UPCOMING_EVENTS;
  }
}

export function saveStoredEvents(events: EventItem[]) {
  try {
    localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(events));
    window.dispatchEvent(new Event('events_updated'));
  } catch (e) {
    console.error('Failed to save events', e);
  }
}

export async function syncEventsFromServer(): Promise<EventItem[]> {
  try {
    const res = await fetch('/api/events');
    if (!res.ok) return getStoredEvents();
    const data = await res.json();
    if (Array.isArray(data?.events) && data.events.length > 0) {
      saveStoredEvents(data.events);
      return data.events;
    }
  } catch {
    // Fallback cleanly to local events
  }
  return getStoredEvents();
}

export async function saveEventsToServer(events: EventItem[], authToken: string | null): Promise<boolean> {
  saveStoredEvents(events);
  if (!authToken) return false;
  try {
    const res = await fetch('/api/admin/events', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`
      },
      body: JSON.stringify({ events })
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.events)) {
        saveStoredEvents(data.events);
      }
      return true;
    }
  } catch {
    // Ignore network fallback
  }
  return false;
}

// Helper to get news articles
export function getStoredNews(): NewsArticle[] {
  try {
    const raw = localStorage.getItem(NEWS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(NEWS_STORAGE_KEY, JSON.stringify(LATEST_NEWS));
      return LATEST_NEWS;
    }
    return JSON.parse(raw);
  } catch {
    return LATEST_NEWS;
  }
}

export function saveStoredNews(news: NewsArticle[]) {
  try {
    localStorage.setItem(NEWS_STORAGE_KEY, JSON.stringify(news));
    window.dispatchEvent(new Event('news_updated'));
  } catch (e) {
    console.error('Failed to save news', e);
  }
}

export async function syncUpdatesFromServer() {
  try {
    const res = await fetch('/api/updates');
    if (!res.ok) return;
    const data = await res.json();
    if (Array.isArray(data?.popups)) saveStoredPopups(data.popups);
    if (Array.isArray(data?.news)) saveStoredNews(data.news);
    if (Array.isArray(data?.articles)) saveStoredArticles(data.articles);
  } catch {
    // Non-fatal fallback
  }
}

export async function saveUpdatesToServer(
  payload: { popups?: PopupItem[]; news?: NewsArticle[]; articles?: EducatorArticle[] },
  authToken: string | null
): Promise<boolean> {
  if (payload.popups) saveStoredPopups(payload.popups);
  if (payload.news) saveStoredNews(payload.news);
  if (payload.articles) saveStoredArticles(payload.articles);
  if (!authToken) return false;
  try {
    const res = await fetch('/api/admin/updates', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`
      },
      body: JSON.stringify(payload)
    });
    return res.ok;
  } catch {
    return false;
  }
}

export { getStoredArticles, saveStoredArticles };
