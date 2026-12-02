import React, { useState, useEffect } from 'react';
import {
  LayoutGrid,
  School,
  GraduationCap,
  Building2,
  Megaphone,
  Calendar,
  Newspaper,
  BookOpen,
  Users,
  Search,
  Plus,
  Pencil,
  Trash2,
  Eye,
  Clock,
  MapPin,
  LogOut,
  ExternalLink,
  AlertCircle,
  Check,
  X,
  Image as ImageIcon,
  Upload,
  Images,
  Video,
  ArrowRight,
  Save,
  RotateCcw,
  UserCheck,
  Sparkles,
  Mail,
  Phone
} from 'lucide-react';
import {
  PopupItem,
  EventItem,
  NewsArticle,
  NewsCategory,
  EducatorArticle,
  ArticleDivision,
  SiteContent,
  AcademicDivision,
  EducationalPillar,
  CampusFacility
} from '../types';
import {
  DEFAULT_SITE_CONTENT,
  getStoredSiteContent,
  syncSiteContentFromServer,
  saveSiteContentToServer,
  getStoredPopups,
  getStoredEvents,
  syncEventsFromServer,
  saveEventsToServer,
  MAX_EVENT_PHOTOS,
  MAX_EVENT_VIDEO_BYTES,
  isSafeMediaUrl,
  getStoredNews,
  getStoredArticles,
  syncUpdatesFromServer,
  saveUpdatesToServer
} from '../data/adminStore';

type AdminTab = 'overview' | 'school' | 'curriculum' | 'campus' | 'updates' | 'admins';
type UpdatesSubTab = 'popups' | 'events' | 'news' | 'articles';

interface DeleteTarget {
  type: 'popup' | 'event' | 'news' | 'article' | 'admin' | 'pillar' | 'facility';
  id: string;
  label: string;
}

interface AdminPageProps {
  onOpenAdmissions: () => void;
  onOpenTour: () => void;
  onNavigateHome: () => void;
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const DIVISION_LABELS: Record<ArticleDivision, string> = {
  general: 'All School',
  'pre-primary': 'Early Years',
  primary: 'Primary (Grades 1–5)',
  secondary: 'Secondary (Grades 6–10)'
};

const FACILITY_CATEGORIES: CampusFacility['category'][] = [
  'STEM',
  'Technology',
  'Academics',
  'Athletics',
  'Arts',
  'Outdoors'
];

export const AdminPage: React.FC<AdminPageProps> = ({
  onOpenAdmissions,
  onOpenTour,
  onNavigateHome
}) => {
  // Authentication state (Bearer token held in memory only)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentAdminEmail, setCurrentAdminEmail] = useState<string>('');
  const [primaryAdminEmail, setPrimaryAdminEmail] = useState<string>('');
  const [isPrimaryAdmin, setIsPrimaryAdmin] = useState<boolean>(false);
  const [requiresSetup, setRequiresSetup] = useState<boolean | null>(null);
  const [isAuthSubmitting, setIsAuthSubmitting] = useState<boolean>(false);
  const [emailInput, setEmailInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');

  // Allowed Staff Access
  const [allowedEmails, setAllowedEmails] = useState<string[]>([]);
  const [newAdminEmailInput, setNewAdminEmailInput] = useState<string>('');
  const [adminEmailError, setAdminEmailError] = useState<string>('');

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [updatesSubTab, setUpdatesSubTab] = useState<UpdatesSubTab>('popups');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [isSavingSiteContent, setIsSavingSiteContent] = useState<boolean>(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState<boolean>(false);
  const [confirmResetSiteContent, setConfirmResetSiteContent] = useState<boolean>(false);

  // Full Website Content (School Info, Principal, Curriculum Divisions, Pillars, Campus Facilities)
  const [siteContent, setSiteContent] = useState<SiteContent>(() => getStoredSiteContent());
  const [activeDivisionIndex, setActiveDivisionIndex] = useState<number>(0);

  // Pillar modal state
  const [editingPillar, setEditingPillar] = useState<Partial<EducationalPillar> | null>(null);
  const [pillarHighlightsText, setPillarHighlightsText] = useState<string>('');
  const [pillarFormError, setPillarFormError] = useState<string>('');

  // Facility modal state
  const [editingFacility, setEditingFacility] = useState<Partial<CampusFacility> | null>(null);
  const [facilityFeaturesText, setFacilityFeaturesText] = useState<string>('');
  const [facilityFormError, setFacilityFormError] = useState<string>('');

  // Popups
  const [popups, setPopups] = useState<PopupItem[]>([]);
  const [isEditingPopup, setIsEditingPopup] = useState<boolean>(false);
  const [popupFormError, setPopupFormError] = useState<string>('');
  const [currentPopupForm, setCurrentPopupForm] = useState<Partial<PopupItem>>({
    popupType: 'template',
    isActive: true,
    title: '',
    tagline: '',
    dateTime: '',
    location: '',
    targetAudience: '',
    description: '',
    ctaText: 'Apply Online',
    ctaAction: 'admissions',
    badgeText: 'Notice',
    imageUrl: '',
    clickUrl: 'admissions'
  });
  const [previewPopup, setPreviewPopup] = useState<PopupItem | null>(null);

  // Events
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isEditingEvent, setIsEditingEvent] = useState<boolean>(false);
  const [eventFormError, setEventFormError] = useState<string>('');
  const [eventMediaError, setEventMediaError] = useState<string>('');
  const [eventPhotoUrlInput, setEventPhotoUrlInput] = useState<string>('');
  const [newEventForm, setNewEventForm] = useState<Partial<EventItem>>({
    title: '',
    date: '',
    month: 'SEP',
    day: '15',
    time: '09:00 AM – 12:00 PM',
    location: 'LPA Campus, Lalitpur',
    category: 'Academics',
    description: '',
    photos: [],
    videoUrl: ''
  });

  // News
  const [newsList, setNewsList] = useState<NewsArticle[]>([]);
  const [isEditingNews, setIsEditingNews] = useState<boolean>(false);
  const [newsFormError, setNewsFormError] = useState<string>('');
  const [newNewsForm, setNewNewsForm] = useState<Partial<NewsArticle>>({
    title: '',
    category: 'Campus Life',
    date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
    readTime: '3 min read',
    excerpt: '',
    content: '',
    image: ''
  });

  // Faculty Columns
  const [articles, setArticles] = useState<EducatorArticle[]>([]);
  const [isEditingArticle, setIsEditingArticle] = useState<boolean>(false);
  const [articleFormError, setArticleFormError] = useState<string>('');
  const [newArticleForm, setNewArticleForm] = useState<Partial<EducatorArticle>>({
    title: '',
    authorName: 'Mr. Raju Moktan',
    authorRole: 'Founder & Principal',
    division: 'general',
    summary: '',
    content: '',
    coverImage: '',
    tags: ['Pedagogy', 'LifePrep']
  });

  useEffect(() => {
    try {
      sessionStorage.removeItem('lpa_admin_auth');
      sessionStorage.removeItem('lpa_admin_email');
      localStorage.removeItem('lpa_allowed_admin_emails_v2');
    } catch {
      // ignore storage errors
    }

    setSiteContent(getStoredSiteContent());
    setPopups(getStoredPopups());
    setEvents(getStoredEvents());
    setNewsList(getStoredNews());
    setArticles(getStoredArticles());

    syncSiteContentFromServer().then(setSiteContent);
    syncEventsFromServer().then(setEvents);
    syncUpdatesFromServer().then(() => {
      setPopups(getStoredPopups());
      setNewsList(getStoredNews());
      setArticles(getStoredArticles());
    });

    let cancelled = false;
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          setRequiresSetup(Boolean(data?.requiresSetup));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRequiresSetup(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3000);
  };

  const loadStaffEmails = async (token: string) => {
    try {
      const res = await fetch('/api/admin/staff', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.emails)) {
          setAllowedEmails(data.emails);
        }
        if (typeof data.primaryEmail === 'string') {
          setPrimaryAdminEmail(data.primaryEmail);
        }
        if (typeof data.isPrimary === 'boolean') {
          setIsPrimaryAdmin(data.isPrimary);
        }
      }
    } catch {
      // keep existing list
    }
  };

  // Auth handlers
  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const cleanEmail = emailInput.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setAuthError('Please enter a valid email address.');
      return;
    }

    if (passwordInput.trim().length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }

    setIsAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password: passwordInput })
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'Could not complete admin setup.');
        if (res.status === 403) {
          setRequiresSetup(false);
        }
        return;
      }

      setAuthToken(data.token);
      setCurrentAdminEmail(data.email || cleanEmail);
      setPrimaryAdminEmail(data.primaryEmail || cleanEmail);
      setIsPrimaryAdmin(Boolean(data.isPrimary));
      setAllowedEmails([data.email || cleanEmail]);
      setRequiresSetup(false);
      setIsAuthenticated(true);
      setEmailInput('');
      setPasswordInput('');
      setConfirmPasswordInput('');
    } catch {
      setAuthError('Unable to reach authentication server.');
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const cleanEmail = emailInput.trim().toLowerCase();
    if (!cleanEmail || !passwordInput) {
      setAuthError('Please enter your email and password.');
      return;
    }

    setIsAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password: passwordInput })
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'Sign-in failed. Please verify your credentials.');
        if (res.status === 409) {
          setRequiresSetup(true);
        }
        return;
      }

      setAuthToken(data.token);
      setCurrentAdminEmail(data.email || cleanEmail);
      setPrimaryAdminEmail(data.primaryEmail || cleanEmail);
      setIsPrimaryAdmin(Boolean(data.isPrimary));
      setIsAuthenticated(true);
      setEmailInput('');
      setPasswordInput('');
      await loadStaffEmails(data.token);
    } catch {
      setAuthError('Unable to reach authentication server.');
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setCurrentAdminEmail('');
    setPrimaryAdminEmail('');
    setIsPrimaryAdmin(false);
    setAllowedEmails([]);
    setEmailInput('');
    setPasswordInput('');
    setConfirmPasswordInput('');
    setAuthError('');
    setIsAuthenticated(false);
  };

  // Compress & upload image helper
  const compressImageBlob = (file: File): Promise<{ blob: Blob; contentType: string }> => {
    if (file.type === 'image/gif') {
      return Promise.resolve({ blob: file, contentType: 'image/gif' });
    }
    return new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const maxSide = 1400;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ blob: file, contentType: file.type || 'image/jpeg' });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve({ blob, contentType: 'image/jpeg' });
            } else {
              resolve({ blob: file, contentType: file.type || 'image/jpeg' });
            }
          },
          'image/jpeg',
          0.82
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve({ blob: file, contentType: file.type || 'image/jpeg' });
      };
      img.src = objectUrl;
    });
  };

  const uploadMediaToServer = async (blob: Blob, contentType: string): Promise<string> => {
    if (!authToken) {
      throw new Error('Authentication required.');
    }
    const res = await fetch('/api/admin/media', {
      method: 'POST',
      headers: {
        'Content-Type': contentType,
        Authorization: `Bearer ${authToken}`
      },
      body: blob
    });
    if (res.status === 401) {
      handleLogout();
      throw new Error('Session expired.');
    }
    const data = await res.json();
    if (!res.ok || typeof data?.url !== 'string') {
      throw new Error(data?.error || 'Upload failed.');
    }
    return data.url;
  };

  const handleUploadSingleImage = async (
    file: File | undefined,
    onUrl: (url: string) => void
  ) => {
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      showToast('Please select a JPG, PNG, WebP, or GIF image.');
      return;
    }
    setIsUploadingMedia(true);
    try {
      const { blob, contentType } = await compressImageBlob(file);
      const url = await uploadMediaToServer(blob, contentType);
      onUrl(url);
      showToast('Photo uploaded.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not upload photo.');
    } finally {
      setIsUploadingMedia(false);
    }
  };

  // Site Content save helpers
  const persistSiteContent = async (next: SiteContent, successMsg: string) => {
    setIsSavingSiteContent(true);
    setSiteContent(next);
    const savedOnServer = await saveSiteContentToServer(next, authToken);
    setIsSavingSiteContent(false);
    showToast(savedOnServer ? successMsg : `${successMsg} (Saved locally)`);
  };

  const handleSaveSchoolAndPrincipal = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = siteContent.schoolInfo.email.trim() || DEFAULT_SITE_CONTENT.schoolInfo.email;
    const next: SiteContent = {
      ...siteContent,
      schoolInfo: {
        ...siteContent.schoolInfo,
        email: cleanedEmail,
        infoEmail: cleanedEmail,
        accreditations: siteContent.schoolInfo.accreditations
          .map((item) => item.trim())
          .filter(Boolean)
      }
    };
    await persistSiteContent(next, 'School & Principal details updated.');
  };

  const handleSaveCurriculumDivisions = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistSiteContent(siteContent, 'Curriculum updates published to website.');
  };

  const handleResetSiteContentDefaults = async () => {
    setConfirmResetSiteContent(false);
    await persistSiteContent(DEFAULT_SITE_CONTENT, 'Website details restored to default.');
  };

  // Educational Pillar handlers
  const openEditPillar = (pillar?: EducationalPillar) => {
    setPillarFormError('');
    if (pillar) {
      setEditingPillar({ ...pillar });
      setPillarHighlightsText((pillar.highlights || []).join('\n'));
    } else {
      setEditingPillar({
        title: '',
        subtitle: '',
        description: '',
        icon: 'Compass'
      });
      setPillarHighlightsText('');
    }
  };

  const handleSavePillar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPillar?.title?.trim()) {
      setPillarFormError('Please enter a pillar title.');
      return;
    }
    const highlights = pillarHighlightsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const existing = siteContent.educationalPillars;
    let updatedPillars: EducationalPillar[];
    if (editingPillar.id) {
      updatedPillars = existing.map((p) =>
        p.id === editingPillar.id
          ? ({
              ...p,
              title: editingPillar.title!.trim(),
              subtitle: editingPillar.subtitle?.trim() || '',
              description: editingPillar.description?.trim() || '',
              highlights
            } as EducationalPillar)
          : p
      );
    } else {
      const created: EducationalPillar = {
        id: `pillar-${Date.now()}`,
        title: editingPillar.title.trim(),
        subtitle: editingPillar.subtitle?.trim() || '',
        description: editingPillar.description?.trim() || '',
        icon: editingPillar.icon || 'Compass',
        highlights
      };
      updatedPillars = [...existing, created];
    }

    const next: SiteContent = { ...siteContent, educationalPillars: updatedPillars };
    setEditingPillar(null);
    await persistSiteContent(next, 'Educational pillar saved.');
  };

  // Campus Facility handlers
  const openEditFacility = (facility?: CampusFacility) => {
    setFacilityFormError('');
    if (facility) {
      setEditingFacility({ ...facility });
      setFacilityFeaturesText((facility.features || []).join('\n'));
    } else {
      setEditingFacility({
        name: '',
        category: 'Academics',
        shortDesc: '',
        fullDesc: '',
        image: '/campus-main.jpg'
      });
      setFacilityFeaturesText('');
    }
  };

  const handleSaveFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFacility?.name?.trim()) {
      setFacilityFormError('Please enter a facility name.');
      return;
    }
    const features = facilityFeaturesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const existing = siteContent.campusFacilities;
    let updatedFacilities: CampusFacility[];
    if (editingFacility.id) {
      updatedFacilities = existing.map((f) =>
        f.id === editingFacility.id
          ? ({
              ...f,
              name: editingFacility.name!.trim(),
              category: editingFacility.category || 'Academics',
              shortDesc: editingFacility.shortDesc?.trim() || '',
              fullDesc: editingFacility.fullDesc?.trim() || '',
              image: editingFacility.image?.trim() || '/campus-main.jpg',
              features
            } as CampusFacility)
          : f
      );
    } else {
      const created: CampusFacility = {
        id: `facility-${Date.now()}`,
        name: editingFacility.name.trim(),
        category: editingFacility.category || 'Academics',
        shortDesc: editingFacility.shortDesc?.trim() || '',
        fullDesc: editingFacility.fullDesc?.trim() || '',
        image: editingFacility.image?.trim() || '/campus-main.jpg',
        features
      };
      updatedFacilities = [...existing, created];
    }

    const next: SiteContent = { ...siteContent, campusFacilities: updatedFacilities };
    setEditingFacility(null);
    await persistSiteContent(next, 'Campus facility saved.');
  };

  // Event photo/video handlers
  const handleUploadEventPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setEventMediaError('');

    const currentPhotos = newEventForm.photos || [];
    const remainingSlots = MAX_EVENT_PHOTOS - currentPhotos.length;
    if (remainingSlots <= 0) {
      setEventMediaError(`You can upload up to ${MAX_EVENT_PHOTOS} photos per event.`);
      return;
    }

    const selectedFiles = Array.from(files).slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      setEventMediaError(`Only ${remainingSlots} more photo(s) allowed (max ${MAX_EVENT_PHOTOS}).`);
    }

    setIsUploadingMedia(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of selectedFiles) {
        if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
          setEventMediaError('Only JPG, PNG, WebP, or GIF photos are supported.');
          continue;
        }
        const { blob, contentType } = await compressImageBlob(file);
        const url = await uploadMediaToServer(blob, contentType);
        uploadedUrls.push(url);
      }

      if (uploadedUrls.length > 0) {
        setNewEventForm((prev) => ({
          ...prev,
          photos: [...(prev.photos || []), ...uploadedUrls].slice(0, MAX_EVENT_PHOTOS)
        }));
      }
    } catch (err) {
      setEventMediaError(err instanceof Error ? err.message : 'Could not upload photos.');
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleAddEventPhotoUrl = () => {
    setEventMediaError('');
    const url = eventPhotoUrlInput.trim();
    if (!url) return;
    if (!isSafeMediaUrl(url)) {
      setEventMediaError('Please enter a valid https:// or http:// photo link.');
      return;
    }
    const currentPhotos = newEventForm.photos || [];
    if (currentPhotos.length >= MAX_EVENT_PHOTOS) {
      setEventMediaError(`Maximum ${MAX_EVENT_PHOTOS} photos per event.`);
      return;
    }
    setNewEventForm((prev) => ({
      ...prev,
      photos: [...(prev.photos || []), url]
    }));
    setEventPhotoUrlInput('');
  };

  const handleUploadEventVideo = async (file: File | undefined) => {
    if (!file) return;
    setEventMediaError('');

    if (!['video/mp4', 'video/webm'].includes(file.type)) {
      setEventMediaError('Please upload an MP4 or WebM video, or paste a YouTube link.');
      return;
    }

    if (file.size > MAX_EVENT_VIDEO_BYTES) {
      setEventMediaError('Video file must be 15 MB or smaller to keep the website fast. Please trim it or paste a YouTube link.');
      return;
    }

    setIsUploadingMedia(true);
    try {
      const url = await uploadMediaToServer(file, file.type);
      setNewEventForm((prev) => ({ ...prev, videoUrl: url }));
    } catch (err) {
      setEventMediaError(err instanceof Error ? err.message : 'Could not upload video.');
    } finally {
      setIsUploadingMedia(false);
    }
  };

  // Staff Access handlers
  const handleAddAdminEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminEmailError('');
    const target = newAdminEmailInput.trim().toLowerCase();

    if (!target || !target.includes('@') || !target.includes('.')) {
      setAdminEmailError('Please enter a valid email address.');
      return;
    }

    if (allowedEmails.some((em) => em.toLowerCase() === target)) {
      setAdminEmailError('This email already has access.');
      return;
    }

    if (!authToken) {
      handleLogout();
      return;
    }

    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ email: target })
      });
      const data = await res.json();
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (!res.ok) {
        setAdminEmailError(data?.error || 'Could not add staff email.');
        return;
      }
      if (Array.isArray(data.emails)) {
        setAllowedEmails(data.emails);
      }
      setNewAdminEmailInput('');
      showToast('Staff access added.');
    } catch {
      setAdminEmailError('Unable to update staff access right now.');
    }
  };

  // Popup handlers
  const resetPopupForm = () => {
    setPopupFormError('');
    setCurrentPopupForm({
      popupType: 'template',
      isActive: true,
      title: '',
      tagline: '',
      dateTime: '',
      location: 'Life-Prep Academy Campus',
      targetAudience: '',
      description: '',
      ctaText: 'Apply Online',
      ctaAction: 'admissions',
      ctaUrl: '',
      badgeText: 'Notice',
      imageUrl: '',
      clickUrl: 'admissions'
    });
  };

  const handleTogglePopupStatus = async (id: string) => {
    const target = popups.find((p) => p.id === id);
    const updated = popups.map((p) => (p.id === id ? { ...p, isActive: !p.isActive } : p));
    setPopups(updated);
    await saveUpdatesToServer({ popups: updated }, authToken);
    const nowVisible = target ? !target.isActive : false;
    showToast(nowVisible ? 'Popup is now visible on the website.' : 'Popup hidden from the website.');
  };

  const handleSavePopupForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setPopupFormError('');

    if (!currentPopupForm.title?.trim()) {
      setPopupFormError('Please enter a title for this notice.');
      return;
    }

    if (currentPopupForm.popupType === 'image' && !currentPopupForm.imageUrl?.trim()) {
      setPopupFormError('Please upload a poster image or paste an image link.');
      return;
    }

    let updatedList: PopupItem[];
    if (currentPopupForm.id) {
      updatedList = popups.map((p) =>
        p.id === currentPopupForm.id ? ({ ...p, ...currentPopupForm, title: currentPopupForm.title!.trim() } as PopupItem) : p
      );
    } else {
      const newItem: PopupItem = {
        id: `popup-${Date.now()}`,
        title: currentPopupForm.title.trim(),
        popupType: currentPopupForm.popupType || 'template',
        isActive: currentPopupForm.isActive ?? true,
        tagline: currentPopupForm.tagline?.trim() || '',
        dateTime: currentPopupForm.dateTime?.trim() || '',
        location: currentPopupForm.location?.trim() || '',
        targetAudience: currentPopupForm.targetAudience?.trim() || '',
        description: currentPopupForm.description?.trim() || '',
        ctaText: currentPopupForm.ctaText?.trim() || 'Apply Online',
        ctaAction: currentPopupForm.ctaAction || 'admissions',
        ctaUrl: currentPopupForm.ctaUrl?.trim() || '',
        themeStyle: currentPopupForm.themeStyle || 'blue-gold',
        imageUrl: currentPopupForm.imageUrl?.trim() || '',
        imageAlt: currentPopupForm.title.trim(),
        clickUrl: currentPopupForm.clickUrl || 'admissions',
        badgeText: currentPopupForm.badgeText?.trim() || 'Notice',
        createdAt: new Date().toISOString()
      };
      updatedList = [newItem, ...popups];
    }

    setPopups(updatedList);
    await saveUpdatesToServer({ popups: updatedList }, authToken);
    setIsEditingPopup(false);
    resetPopupForm();
    showToast('Popup saved.');
  };

  // Event handlers
  const resetEventForm = () => {
    setEventFormError('');
    setEventMediaError('');
    setEventPhotoUrlInput('');
    setNewEventForm({
      title: '',
      date: '2026.09.15',
      month: 'SEP',
      day: '15',
      time: '09:00 AM – 12:00 PM',
      location: 'LPA Campus, Lalitpur',
      category: 'Academics',
      description: '',
      photos: [],
      videoUrl: ''
    });
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setEventFormError('');

    if (!newEventForm.title?.trim()) {
      setEventFormError('Please enter an event title.');
      return;
    }

    const cleanPhotos = (newEventForm.photos || []).filter(isSafeMediaUrl).slice(0, MAX_EVENT_PHOTOS);
    const cleanVideo = isSafeMediaUrl(newEventForm.videoUrl) ? newEventForm.videoUrl!.trim() : '';

    let updated: EventItem[];
    if (newEventForm.id) {
      updated = events.map((ev) =>
        ev.id === newEventForm.id
          ? ({
              ...ev,
              ...newEventForm,
              title: newEventForm.title!.trim(),
              photos: cleanPhotos,
              videoUrl: cleanVideo
            } as EventItem)
          : ev
      );
    } else {
      const newItem: EventItem = {
        id: `evt-${Date.now()}`,
        title: newEventForm.title.trim(),
        date: newEventForm.date?.trim() || `${newEventForm.month || 'SEP'} ${newEventForm.day || '15'}`,
        month: (newEventForm.month || 'SEP').toUpperCase(),
        day: newEventForm.day?.trim() || '15',
        time: newEventForm.time?.trim() || '10:00 AM',
        location: newEventForm.location?.trim() || 'LPA Campus',
        category: newEventForm.category || 'Academics',
        description: newEventForm.description?.trim() || '',
        photos: cleanPhotos,
        videoUrl: cleanVideo
      };
      updated = [newItem, ...events];
    }

    setEvents(updated);
    await saveEventsToServer(updated, authToken);
    setIsEditingEvent(false);
    resetEventForm();
    showToast('Event saved.');
  };

  // News handlers
  const resetNewsForm = () => {
    setNewsFormError('');
    setNewNewsForm({
      title: '',
      category: 'Campus Life',
      date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
      readTime: '3 min read',
      excerpt: '',
      content: '',
      image: ''
    });
  };

  const handleSaveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsFormError('');

    if (!newNewsForm.title?.trim()) {
      setNewsFormError('Please enter a story headline.');
      return;
    }

    const contentText = newNewsForm.content?.trim() || '';
    const words = contentText ? contentText.split(/\s+/).length : 0;
    const computedReadTime = `${Math.max(1, Math.ceil(words / 180))} min read`;

    let updated: NewsArticle[];
    if (newNewsForm.id) {
      updated = newsList.map((n) =>
        n.id === newNewsForm.id ? ({ ...n, ...newNewsForm, title: newNewsForm.title!.trim() } as NewsArticle) : n
      );
    } else {
      const newItem: NewsArticle = {
        id: `news-${Date.now()}`,
        title: newNewsForm.title.trim(),
        category: (newNewsForm.category || 'Campus Life') as NewsCategory,
        date: newNewsForm.date?.trim() || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
        readTime: newNewsForm.readTime?.trim() || computedReadTime,
        excerpt: newNewsForm.excerpt?.trim() || (contentText ? `${contentText.slice(0, 140)}...` : ''),
        content: contentText,
        image: newNewsForm.image?.trim() || '/campus-main.jpg'
      };
      updated = [newItem, ...newsList];
    }

    setNewsList(updated);
    await saveUpdatesToServer({ news: updated }, authToken);
    setIsEditingNews(false);
    resetNewsForm();
    showToast('News story saved.');
  };

  // Article handlers
  const resetArticleForm = () => {
    setArticleFormError('');
    setNewArticleForm({
      title: '',
      authorName: siteContent.headOfSchool.name || 'Mr. Raju Moktan',
      authorRole: siteContent.headOfSchool.title || 'Founder & Principal',
      division: 'general',
      summary: '',
      content: '',
      coverImage: '',
      tags: ['Pedagogy', 'LifePrep']
    });
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    setArticleFormError('');

    if (!newArticleForm.title?.trim() || !newArticleForm.authorName?.trim()) {
      setArticleFormError('Please enter both a title and an author name.');
      return;
    }

    const contentText = newArticleForm.content?.trim() || '';
    const words = contentText ? contentText.split(/\s+/).length : 0;

    let updated: EducatorArticle[];
    if (newArticleForm.id) {
      updated = articles.map((a) =>
        a.id === newArticleForm.id ? ({ ...a, ...newArticleForm, title: newArticleForm.title!.trim() } as EducatorArticle) : a
      );
    } else {
      const newItem: EducatorArticle = {
        id: `art-${Date.now()}`,
        title: newArticleForm.title.trim(),
        authorName: newArticleForm.authorName.trim(),
        authorRole: newArticleForm.authorRole?.trim() || 'Faculty Educator',
        authorAvatar: newArticleForm.authorAvatar || siteContent.headOfSchool.image || '/principal.png',
        division: newArticleForm.division || 'general',
        date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
        readTime: `${Math.max(2, Math.ceil(words / 180))} min read`,
        summary: newArticleForm.summary?.trim() || (contentText ? `${contentText.slice(0, 140)}...` : ''),
        content: contentText,
        coverImage: newArticleForm.coverImage?.trim() || '/campus-main.jpg',
        tags: newArticleForm.tags || ['Pedagogy', 'LifePrep'],
        createdAt: new Date().toISOString()
      };
      updated = [newItem, ...articles];
    }

    setArticles(updated);
    await saveUpdatesToServer({ articles: updated }, authToken);
    setIsEditingArticle(false);
    resetArticleForm();
    showToast('Column saved.');
  };

  // Unified Delete confirmation handler
  const confirmDelete = async () => {
    if (!deleteTarget) return;

    if (deleteTarget.type === 'popup') {
      const updated = popups.filter((p) => p.id !== deleteTarget.id);
      setPopups(updated);
      await saveUpdatesToServer({ popups: updated }, authToken);
      showToast('Popup deleted.');
    } else if (deleteTarget.type === 'event') {
      const updated = events.filter((e) => e.id !== deleteTarget.id);
      setEvents(updated);
      await saveEventsToServer(updated, authToken);
      showToast('Event deleted.');
    } else if (deleteTarget.type === 'news') {
      const updated = newsList.filter((n) => n.id !== deleteTarget.id);
      setNewsList(updated);
      await saveUpdatesToServer({ news: updated }, authToken);
      showToast('Story deleted.');
    } else if (deleteTarget.type === 'article') {
      const updated = articles.filter((a) => a.id !== deleteTarget.id);
      setArticles(updated);
      await saveUpdatesToServer({ articles: updated }, authToken);
      showToast('Column deleted.');
    } else if (deleteTarget.type === 'pillar') {
      const updatedPillars = siteContent.educationalPillars.filter((p) => p.id !== deleteTarget.id);
      const next = { ...siteContent, educationalPillars: updatedPillars };
      await persistSiteContent(next, 'Educational pillar removed.');
    } else if (deleteTarget.type === 'facility') {
      const updatedFacilities = siteContent.campusFacilities.filter((f) => f.id !== deleteTarget.id);
      const next = { ...siteContent, campusFacilities: updatedFacilities };
      await persistSiteContent(next, 'Facility removed.');
    } else if (deleteTarget.type === 'admin') {
      if (!authToken) {
        handleLogout();
        setDeleteTarget(null);
        return;
      }
      try {
        const res = await fetch('/api/admin/staff', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify({ email: deleteTarget.id })
        });
        if (res.status === 401) {
          handleLogout();
        } else if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.emails)) {
            setAllowedEmails(data.emails);
          }
          showToast('Staff access removed.');
        }
      } catch {
        showToast('Could not remove staff access.');
      }
    }

    setDeleteTarget(null);
  };

  // Filtered lists for News & Events sub-tabs
  const q = searchQuery.trim().toLowerCase();
  const filteredPopups = popups.filter((p) =>
    !q || p.title.toLowerCase().includes(q) || (p.tagline && p.tagline.toLowerCase().includes(q)) || (p.location && p.location.toLowerCase().includes(q))
  );
  const filteredEvents = events.filter((e) =>
    !q || e.title.toLowerCase().includes(q) || e.category.toLowerCase().includes(q) || e.location.toLowerCase().includes(q)
  );
  const filteredNews = newsList.filter((n) =>
    !q || n.title.toLowerCase().includes(q) || n.category.toLowerCase().includes(q)
  );
  const filteredArticles = articles.filter((a) =>
    !q || a.title.toLowerCase().includes(q) || a.authorName.toLowerCase().includes(q) || a.division.toLowerCase().includes(q)
  );

  // =========================================================
  // 1. SIGN-IN / INITIAL SETUP SCREEN
  // =========================================================
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-sm space-y-7">
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-blue-900">Life-Prep Academy</p>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight font-sans">
              {requiresSetup ? 'Initial Admin Setup' : 'Principal & Staff Sign In'}
            </h1>
            <p className="text-sm text-slate-500">
              {requiresSetup
                ? 'Set the primary admin email and password to lock access to this portal.'
                : 'Sign in to manage school details, curriculum, campus facilities, and notices.'}
            </p>
          </div>

          {requiresSetup === null ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Checking portal status...
            </div>
          ) : requiresSetup ? (
            <form onSubmit={handleSetup} autoComplete="off" className="space-y-5">
              <div>
                <label htmlFor="setup-admin-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Admin Email
                </label>
                <input
                  id="setup-admin-email"
                  name="setup-admin-email"
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  autoComplete="off"
                  autoFocus
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-[15px] text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                />
              </div>

              <div>
                <label htmlFor="setup-admin-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Password
                </label>
                <input
                  id="setup-admin-password"
                  name="setup-admin-password"
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  autoComplete="new-password"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-[15px] text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                />
              </div>

              <div>
                <label htmlFor="setup-admin-confirm" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Confirm Password
                </label>
                <input
                  id="setup-admin-confirm"
                  name="setup-admin-confirm"
                  type="password"
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  autoComplete="new-password"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-[15px] text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                />
              </div>

              {authError && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isAuthSubmitting}
                className="w-full min-h-[44px] py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold text-[15px] rounded-xl transition-colors"
              >
                {isAuthSubmitting ? 'Saving...' : 'Save & Enter Portal'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} autoComplete="off" className="space-y-5">
              <div>
                <label htmlFor="admin-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Staff Email
                </label>
                <input
                  id="admin-email"
                  name="staff-email"
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  autoComplete="off"
                  autoFocus
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-[15px] text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Password
                </label>
                <input
                  id="admin-password"
                  name="staff-password"
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  autoComplete="current-password"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-[15px] text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                />
              </div>

              {authError && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isAuthSubmitting}
                className="w-full min-h-[44px] py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold text-[15px] rounded-xl transition-colors"
              >
                {isAuthSubmitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={onNavigateHome}
              className="min-h-[36px] text-slate-600 hover:text-slate-900 font-medium transition-colors"
            >
              Back to website
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // 2. LOGGED-IN ADMIN WORKSPACE
  // =========================================================

  const totalUpdatesCount = popups.length + events.length + newsList.length + articles.length;
  const activePopupCount = popups.filter((p) => p.isActive).length;

  const navItems: {
    id: AdminTab;
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number | string;
  }[] = [
    {
      id: 'overview',
      label: 'Website Overview',
      subtitle: 'Your entire school website at a glance. Choose any section to update.',
      icon: LayoutGrid
    },
    {
      id: 'school',
      label: 'School & Principal',
      subtitle: 'Edit school identity, contact info, accreditations, and your Principal message.',
      icon: School
    },
    {
      id: 'curriculum',
      label: 'Curriculum',
      subtitle: 'Update academic divisions (Early Years to Grade 10) and core pillars.',
      icon: GraduationCap,
      badge: siteContent.academicDivisions.length
    },
    {
      id: 'campus',
      label: 'Campus',
      subtitle: 'Manage campus facilities, descriptions, and photos.',
      icon: Building2,
      badge: siteContent.campusFacilities.length
    },
    {
      id: 'updates',
      label: 'News & Events',
      subtitle: 'Manage homepage popups, calendar events, school news, and columns.',
      icon: Calendar,
      badge: totalUpdatesCount
    },
    {
      id: 'admins',
      label: 'Staff Access',
      subtitle: 'Manage which staff emails can sign in and edit the website.',
      icon: Users,
      badge: allowedEmails.length
    }
  ];

  const activeNav = navItems.find((item) => item.id === activeTab)!;

  const currentDivision: AcademicDivision =
    siteContent.academicDivisions[activeDivisionIndex] || siteContent.academicDivisions[0];

  const updateCurrentDivision = (patch: Partial<AcademicDivision>) => {
    setSiteContent((prev) => ({
      ...prev,
      academicDivisions: prev.academicDivisions.map((d, idx) =>
        idx === activeDivisionIndex ? { ...d, ...patch } : d
      )
    }));
  };

  const openUpdatesSubTab = (sub: UpdatesSubTab) => {
    setUpdatesSubTab(sub);
    setActiveTab('updates');
    setSearchQuery('');
  };

  const renderUpdatesAddButton = () => {
    const config: Record<UpdatesSubTab, { label: string; onClick: () => void }> = {
      popups: {
        label: 'New Popup',
        onClick: () => {
          resetPopupForm();
          setIsEditingPopup(true);
        }
      },
      events: {
        label: 'New Event',
        onClick: () => {
          resetEventForm();
          setIsEditingEvent(true);
        }
      },
      news: {
        label: 'New Story',
        onClick: () => {
          resetNewsForm();
          setIsEditingNews(true);
        }
      },
      articles: {
        label: 'New Column',
        onClick: () => {
          resetArticleForm();
          setIsEditingArticle(true);
        }
      }
    };
    const item = config[updatesSubTab];
    return (
      <button
        type="button"
        onClick={item.onClick}
        className="min-h-[44px] px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
      >
        <Plus className="w-4 h-4 shrink-0" />
        <span>{item.label}</span>
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row font-sans">
      {/* Subtle Save Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-sm font-medium"
        >
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="px-6 py-6 border-b border-slate-100">
          <p className="text-base font-bold text-slate-900 tracking-tight truncate">
            {siteContent.schoolInfo.shortName}
          </p>
          <p className="text-[13px] text-slate-500 mt-0.5">Principal Admin Portal</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Admin sections">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSearchQuery('');
                }}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-[15px] flex items-center justify-between transition-colors ${
                  isSelected
                    ? 'bg-slate-900 text-white font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[13px] tabular-nums ${
                      isSelected ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-2">
          <div className="px-2 pb-1">
            <p className="text-[13px] text-slate-500 truncate" title={currentAdminEmail}>
              {currentAdminEmail}
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateHome}
            className="w-full min-h-[40px] px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg flex items-center gap-2.5 transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
            <span>View Website</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[40px] px-3 py-2 text-sm font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg flex items-center gap-2.5 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header & Navigation */}
      <header className="lg:hidden bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="px-4 h-14 flex items-center justify-between gap-4">
          <span className="text-base font-bold text-slate-900 whitespace-nowrap shrink-0">
            Admin Portal
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onNavigateHome}
              className="px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg whitespace-nowrap"
            >
              View Site
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-red-700 rounded-lg whitespace-nowrap"
            >
              Sign Out
            </button>
          </div>
        </div>

        <nav className="px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar" aria-label="Mobile sections">
          {navItems.map((item) => {
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSearchQuery('');
                }}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isSelected
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-6">
          {/* Clean Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight font-sans">
                {activeNav.label}
              </h1>
              <p className="text-[15px] text-slate-500 mt-1">
                {activeNav.subtitle}
              </p>
            </div>

            {activeTab === 'campus' && (
              <button
                type="button"
                onClick={() => openEditFacility()}
                className="min-h-[44px] px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Add Facility</span>
              </button>
            )}

            {activeTab === 'updates' && renderUpdatesAddButton()}
          </div>

          {/* =========================================================
              TAB 0: WEBSITE OVERVIEW (AT A GLANCE)
          ========================================================= */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Row 1: School Identity + Principal's Message */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* School Info Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center shrink-0">
                          <School className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="text-base font-bold text-slate-900">
                            {siteContent.schoolInfo.name}
                          </h2>
                          <p className="text-xs text-slate-500">
                            Motto: “{siteContent.schoolInfo.motto}”
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm text-slate-600 bg-slate-50 rounded-xl p-4">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="truncate">{siteContent.schoolInfo.email}</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>{siteContent.schoolInfo.phone}</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="truncate">{siteContent.schoolInfo.fullAddress}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2 pt-1">
                      {siteContent.schoolInfo.quickStats.map((st, idx) => (
                        <div key={idx} className="bg-slate-50 rounded-lg p-2.5 text-center">
                          <p className="text-sm font-bold text-slate-900 truncate">{st.value}</p>
                          <p className="text-[11px] text-slate-500 truncate">{st.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('school')}
                    className="w-full min-h-[42px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <span>Edit School Details</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Principal's Message Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <img
                        src={siteContent.headOfSchool.image}
                        alt={siteContent.headOfSchool.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.src = siteContent.headOfSchool.fallbackImage || '/principal.png';
                        }}
                        className="w-16 h-16 rounded-2xl object-cover object-top border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-blue-900 uppercase tracking-wider">
                          Principal&apos;s Message
                        </p>
                        <h2 className="text-base font-bold text-slate-900 truncate">
                          {siteContent.headOfSchool.name}
                        </h2>
                        <p className="text-xs text-slate-500 truncate">
                          {siteContent.headOfSchool.title}
                        </p>
                      </div>
                    </div>

                    <div className="bg-amber-50/70 border border-amber-100 rounded-xl p-3.5">
                      <p className="text-sm font-medium text-slate-800 italic line-clamp-2">
                        “{siteContent.headOfSchool.quote}”
                      </p>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {siteContent.headOfSchool.message}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('school')}
                    className="w-full min-h-[42px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <span>Update Message &amp; Photo</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Row 2: Curriculum & Campus Facilities */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Curriculum Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                          <GraduationCap className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="text-base font-bold text-slate-900">
                            Curriculum &amp; Academic Divisions
                          </h2>
                          <p className="text-xs text-slate-500">
                            {siteContent.academicDivisions.length} Divisions · {siteContent.educationalPillars.length} Core Pillars
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                      {siteContent.academicDivisions.map((div, idx) => (
                        <button
                          key={div.id}
                          type="button"
                          onClick={() => {
                            setActiveDivisionIndex(idx);
                            setActiveTab('curriculum');
                          }}
                          className="w-full px-4 py-3 bg-white hover:bg-slate-50 flex items-center justify-between gap-3 text-left transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">{div.title}</p>
                            <p className="text-xs text-slate-500 truncate">{div.grades} · {div.ageRange}</p>
                          </div>
                          <Pencil className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('curriculum')}
                    className="w-full min-h-[42px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <span>Edit Curriculum &amp; Pillars</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Campus Facilities Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-slate-900">Campus Facilities</h2>
                        <p className="text-xs text-slate-500">
                          {siteContent.campusFacilities.length} spaces featured on website
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {siteContent.campusFacilities.slice(0, 6).map((facility) => (
                        <button
                          key={facility.id}
                          type="button"
                          onClick={() => {
                            setActiveTab('campus');
                            openEditFacility(facility);
                          }}
                          className="group text-left bg-slate-50 hover:bg-slate-100 rounded-xl p-2 border border-slate-200/80 transition-colors"
                        >
                          <div className="h-16 rounded-lg overflow-hidden bg-slate-200 mb-1.5">
                            <img
                              src={facility.image}
                              alt={facility.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          </div>
                          <p className="text-xs font-semibold text-slate-800 truncate">
                            {facility.name}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('campus')}
                    className="w-full min-h-[42px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <span>Manage Campus Facilities</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Row 3: Live Updates & Notices Strip */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Homepage Notices, Events &amp; Stories
                    </h2>
                    <p className="text-xs text-slate-500">
                      Click any box to add, edit, or hide items right away.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <button
                    type="button"
                    onClick={() => openUpdatesSubTab('popups')}
                    className="p-4 rounded-xl border border-slate-200 hover:border-slate-900 bg-slate-50/70 hover:bg-white text-left transition-all space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <Megaphone className="w-4 h-4 text-slate-500" />
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${activePopupCount > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                        {activePopupCount} live
                      </span>
                    </div>
                    <p className="text-xl font-bold text-slate-900 tabular-nums">{popups.length}</p>
                    <p className="text-xs font-medium text-slate-600">Homepage Popups</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => openUpdatesSubTab('events')}
                    className="p-4 rounded-xl border border-slate-200 hover:border-slate-900 bg-slate-50/70 hover:bg-white text-left transition-all space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <Calendar className="w-4 h-4 text-slate-500" />
                      <span className="text-[11px] font-medium text-slate-500">Photos &amp; Video</span>
                    </div>
                    <p className="text-xl font-bold text-slate-900 tabular-nums">{events.length}</p>
                    <p className="text-xs font-medium text-slate-600">School Events</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => openUpdatesSubTab('news')}
                    className="p-4 rounded-xl border border-slate-200 hover:border-slate-900 bg-slate-50/70 hover:bg-white text-left transition-all space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <Newspaper className="w-4 h-4 text-slate-500" />
                    </div>
                    <p className="text-xl font-bold text-slate-900 tabular-nums">{newsList.length}</p>
                    <p className="text-xs font-medium text-slate-600">News Stories</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => openUpdatesSubTab('articles')}
                    className="p-4 rounded-xl border border-slate-200 hover:border-slate-900 bg-slate-50/70 hover:bg-white text-left transition-all space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <BookOpen className="w-4 h-4 text-slate-500" />
                    </div>
                    <p className="text-xl font-bold text-slate-900 tabular-nums">{articles.length}</p>
                    <p className="text-xs font-medium text-slate-600">Faculty Columns</p>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              TAB 1: SCHOOL & PRINCIPAL
          ========================================================= */}
          {activeTab === 'school' && (
            <form onSubmit={handleSaveSchoolAndPrincipal} className="space-y-6">
              {/* Card A: Principal Profile & Welcome Message */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center shrink-0">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Principal&apos;s Profile &amp; Message</h2>
                    <p className="text-xs text-slate-500">Shown on the homepage and About Us page.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  {/* Photo uploader */}
                  <div className="md:col-span-4 space-y-3">
                    <div className="aspect-[4/4.5] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                      <img
                        src={siteContent.headOfSchool.image}
                        alt={siteContent.headOfSchool.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.src = siteContent.headOfSchool.fallbackImage || '/principal.png';
                        }}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <label
                      className={`w-full min-h-[42px] px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-xl cursor-pointer text-sm font-medium text-slate-700 flex items-center justify-center gap-2 transition-colors ${
                        isUploadingMedia ? 'opacity-50 pointer-events-none' : ''
                      }`}
                    >
                      <Upload className="w-4 h-4 text-slate-500" />
                      <span>{isUploadingMedia ? 'Uploading...' : 'Change Portrait Photo'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          handleUploadSingleImage(file, (url) =>
                            setSiteContent((prev) => ({
                              ...prev,
                              headOfSchool: { ...prev.headOfSchool, image: url }
                            }))
                          );
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  {/* Principal text fields */}
                  <div className="md:col-span-8 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="principal-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                          Principal Name
                        </label>
                        <input
                          id="principal-name"
                          type="text"
                          value={siteContent.headOfSchool.name}
                          onChange={(e) =>
                            setSiteContent((prev) => ({
                              ...prev,
                              headOfSchool: { ...prev.headOfSchool, name: e.target.value }
                            }))
                          }
                          className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>

                      <div>
                        <label htmlFor="principal-title" className="block text-sm font-medium text-slate-700 mb-1.5">
                          Role / Title
                        </label>
                        <input
                          id="principal-title"
                          type="text"
                          value={siteContent.headOfSchool.title}
                          onChange={(e) =>
                            setSiteContent((prev) => ({
                              ...prev,
                              headOfSchool: { ...prev.headOfSchool, title: e.target.value }
                            }))
                          }
                          className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="principal-degree" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Academic Credentials
                      </label>
                      <input
                        id="principal-degree"
                        type="text"
                        value={siteContent.headOfSchool.degree}
                        onChange={(e) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            headOfSchool: { ...prev.headOfSchool, degree: e.target.value }
                          }))
                        }
                        className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>

                    <div>
                      <label htmlFor="principal-quote" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Featured Quote
                      </label>
                      <input
                        id="principal-quote"
                        type="text"
                        value={siteContent.headOfSchool.quote}
                        onChange={(e) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            headOfSchool: { ...prev.headOfSchool, quote: e.target.value }
                          }))
                        }
                        className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>

                    <div>
                      <label htmlFor="principal-message" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Full Welcome Message
                      </label>
                      <textarea
                        id="principal-message"
                        rows={7}
                        value={siteContent.headOfSchool.message}
                        onChange={(e) =>
                          setSiteContent((prev) => ({
                            ...prev,
                            headOfSchool: { ...prev.headOfSchool, message: e.target.value }
                          }))
                        }
                        className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 leading-relaxed"
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        Leave a blank line between paragraphs for clean spacing on the About page.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card B: School Identity & Contact Details */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                    <School className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">School Information &amp; Contact</h2>
                    <p className="text-xs text-slate-500">Updates the header, footer, admissions forms, and contact details.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="school-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Official School Name
                    </label>
                    <input
                      id="school-name"
                      type="text"
                      value={siteContent.schoolInfo.name}
                      onChange={(e) =>
                        setSiteContent((prev) => ({
                          ...prev,
                          schoolInfo: { ...prev.schoolInfo, name: e.target.value }
                        }))
                      }
                      className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label htmlFor="school-short" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Short Name (Header &amp; Footer)
                    </label>
                    <input
                      id="school-short"
                      type="text"
                      value={siteContent.schoolInfo.shortName}
                      onChange={(e) =>
                        setSiteContent((prev) => ({
                          ...prev,
                          schoolInfo: { ...prev.schoolInfo, shortName: e.target.value }
                        }))
                      }
                      className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label htmlFor="school-motto" className="block text-sm font-medium text-slate-700 mb-1.5">
                      School Motto
                    </label>
                    <input
                      id="school-motto"
                      type="text"
                      value={siteContent.schoolInfo.motto}
                      onChange={(e) =>
                        setSiteContent((prev) => ({
                          ...prev,
                          schoolInfo: { ...prev.schoolInfo, motto: e.target.value }
                        }))
                      }
                      className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label htmlFor="school-tagline" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Tagline
                    </label>
                    <input
                      id="school-tagline"
                      type="text"
                      value={siteContent.schoolInfo.tagline}
                      onChange={(e) =>
                        setSiteContent((prev) => ({
                          ...prev,
                          schoolInfo: { ...prev.schoolInfo, tagline: e.target.value }
                        }))
                      }
                      className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label htmlFor="school-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Official School Email (Admissions &amp; Inquiries)
                    </label>
                    <input
                      id="school-email"
                      type="email"
                      value={siteContent.schoolInfo.email}
                      onChange={(e) =>
                        setSiteContent((prev) => ({
                          ...prev,
                          schoolInfo: {
                            ...prev.schoolInfo,
                            email: e.target.value,
                            infoEmail: e.target.value
                          }
                        }))
                      }
                      className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label htmlFor="school-hours" className="block text-sm font-medium text-slate-700 mb-1.5">
                      School Hours
                    </label>
                    <input
                      id="school-hours"
                      type="text"
                      value={siteContent.schoolInfo.workingHours}
                      onChange={(e) =>
                        setSiteContent((prev) => ({
                          ...prev,
                          schoolInfo: { ...prev.schoolInfo, workingHours: e.target.value }
                        }))
                      }
                      className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label htmlFor="school-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Primary Phone
                    </label>
                    <input
                      id="school-phone"
                      type="text"
                      value={siteContent.schoolInfo.phone}
                      onChange={(e) =>
                        setSiteContent((prev) => ({
                          ...prev,
                          schoolInfo: { ...prev.schoolInfo, phone: e.target.value }
                        }))
                      }
                      className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label htmlFor="school-phone-2" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Secondary Phone / Mobile
                    </label>
                    <input
                      id="school-phone-2"
                      type="text"
                      value={siteContent.schoolInfo.secondaryPhone}
                      onChange={(e) =>
                        setSiteContent((prev) => ({
                          ...prev,
                          schoolInfo: { ...prev.schoolInfo, secondaryPhone: e.target.value }
                        }))
                      }
                      className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label htmlFor="school-location" className="block text-sm font-medium text-slate-700 mb-1.5">
                      City / Area (Header)
                    </label>
                    <input
                      id="school-location"
                      type="text"
                      value={siteContent.schoolInfo.location}
                      onChange={(e) =>
                        setSiteContent((prev) => ({
                          ...prev,
                          schoolInfo: { ...prev.schoolInfo, location: e.target.value }
                        }))
                      }
                      className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label htmlFor="school-address" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Full Campus Address
                    </label>
                    <input
                      id="school-address"
                      type="text"
                      value={siteContent.schoolInfo.fullAddress}
                      onChange={(e) =>
                        setSiteContent((prev) => ({
                          ...prev,
                          schoolInfo: { ...prev.schoolInfo, fullAddress: e.target.value }
                        }))
                      }
                      className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>

                {/* Homepage Quick Stats */}
                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <p className="text-sm font-medium text-slate-700">Homepage Key Numbers (4 Highlight Boxes)</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {siteContent.schoolInfo.quickStats.map((stat, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                        <input
                          type="text"
                          value={stat.value}
                          aria-label={`Stat ${idx + 1} value`}
                          placeholder="Value"
                          onChange={(e) => {
                            const updatedStats = siteContent.schoolInfo.quickStats.map((s, sIdx) =>
                              sIdx === idx ? { ...s, value: e.target.value } : s
                            );
                            setSiteContent((prev) => ({
                              ...prev,
                              schoolInfo: { ...prev.schoolInfo, quickStats: updatedStats }
                            }));
                          }}
                          className="w-full px-2.5 py-1.5 text-sm font-bold text-slate-900 bg-white border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          value={stat.label}
                          aria-label={`Stat ${idx + 1} label`}
                          placeholder="Label"
                          onChange={(e) => {
                            const updatedStats = siteContent.schoolInfo.quickStats.map((s, sIdx) =>
                              sIdx === idx ? { ...s, label: e.target.value } : s
                            );
                            setSiteContent((prev) => ({
                              ...prev,
                              schoolInfo: { ...prev.schoolInfo, quickStats: updatedStats }
                            }));
                          }}
                          className="w-full px-2.5 py-1.5 text-xs text-slate-800 bg-white border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          value={stat.subtext}
                          aria-label={`Stat ${idx + 1} note`}
                          placeholder="Subtext"
                          onChange={(e) => {
                            const updatedStats = siteContent.schoolInfo.quickStats.map((s, sIdx) =>
                              sIdx === idx ? { ...s, subtext: e.target.value } : s
                            );
                            setSiteContent((prev) => ({
                              ...prev,
                              schoolInfo: { ...prev.schoolInfo, quickStats: updatedStats }
                            }));
                          }}
                          className="w-full px-2.5 py-1.5 text-xs text-slate-500 bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Accreditations */}
                <div className="pt-3 border-t border-slate-100">
                  <label htmlFor="school-accreditations" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Accreditations &amp; Approvals (one per line)
                  </label>
                  <textarea
                    id="school-accreditations"
                    rows={4}
                    value={siteContent.schoolInfo.accreditations.join('\n')}
                    onChange={(e) =>
                      setSiteContent((prev) => ({
                        ...prev,
                        schoolInfo: {
                          ...prev.schoolInfo,
                          accreditations: e.target.value.split('\n')
                        }
                      }))
                    }
                    className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 leading-relaxed"
                  />
                </div>
              </div>

              {/* Action bar */}
              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
                {!confirmResetSiteContent ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetSiteContent(true)}
                    className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Restore Default School Info</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-red-700">Reset all sections to default?</span>
                    <button
                      type="button"
                      onClick={handleResetSiteContentDefaults}
                      className="px-3 py-1.5 bg-red-600 text-white text-xs font-semibold rounded-lg"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetSiteContent(false)}
                      className="px-3 py-1.5 bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSavingSiteContent || isUploadingMedia}
                  className="min-h-[46px] px-6 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingSiteContent ? 'Saving...' : 'Save School & Principal Updates'}</span>
                </button>
              </div>
            </form>
          )}

          {/* =========================================================
              TAB 2: CURRICULUM & EDUCATIONAL PILLARS
          ========================================================= */}
          {activeTab === 'curriculum' && (
            <div className="space-y-8">
              {/* Academic Divisions Editor */}
              <form onSubmit={handleSaveCurriculumDivisions} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Academic Divisions</h2>
                    <p className="text-xs text-slate-500">Select a division below to edit its description, highlights, and photo.</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl">
                    {siteContent.academicDivisions.map((div, idx) => (
                      <button
                        key={div.id}
                        type="button"
                        onClick={() => setActiveDivisionIndex(idx)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          activeDivisionIndex === idx
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {div.grades}
                      </button>
                    ))}
                  </div>
                </div>

                {currentDivision && (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                    {/* Division Photo */}
                    <div className="md:col-span-4 space-y-3">
                      <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                        <img
                          src={currentDivision.image}
                          alt={currentDivision.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <label
                        className={`w-full min-h-[40px] px-3.5 py-2 border border-slate-300 hover:bg-slate-50 rounded-xl cursor-pointer text-xs font-semibold text-slate-700 flex items-center justify-center gap-2 ${
                          isUploadingMedia ? 'opacity-50 pointer-events-none' : ''
                        }`}
                      >
                        <Upload className="w-4 h-4 text-slate-500" />
                        <span>{isUploadingMedia ? 'Uploading...' : 'Upload Division Photo'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            handleUploadSingleImage(file, (url) => updateCurrentDivision({ image: url }));
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <input
                        type="text"
                        value={currentDivision.image}
                        onChange={(e) => updateCurrentDivision({ image: e.target.value })}
                        placeholder="Or paste photo URL"
                        className="w-full px-3 py-2 text-xs text-slate-700 border border-slate-300 rounded-xl"
                      />
                    </div>

                    {/* Division Fields */}
                    <div className="md:col-span-8 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        <div className="sm:col-span-1">
                          <label className="block text-sm font-medium text-slate-700 mb-1">Grades</label>
                          <input
                            type="text"
                            value={currentDivision.grades}
                            onChange={(e) => updateCurrentDivision({ grades: e.target.value })}
                            className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-sm font-medium text-slate-700 mb-1">Age Range</label>
                          <input
                            type="text"
                            value={currentDivision.ageRange}
                            onChange={(e) => updateCurrentDivision({ ageRange: e.target.value })}
                            className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Division Title</label>
                        <input
                          type="text"
                          value={currentDivision.title}
                          onChange={(e) => updateCurrentDivision({ title: e.target.value })}
                          className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Tagline</label>
                        <input
                          type="text"
                          value={currentDivision.tagline}
                          onChange={(e) => updateCurrentDivision({ tagline: e.target.value })}
                          className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Overview Description</label>
                        <textarea
                          rows={3}
                          value={currentDivision.description}
                          onChange={(e) => updateCurrentDivision({ description: e.target.value })}
                          className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl leading-relaxed"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Curriculum Architecture &amp; Pedagogy
                        </label>
                        <textarea
                          rows={3}
                          value={currentDivision.curriculumOverview}
                          onChange={(e) => updateCurrentDivision({ curriculumOverview: e.target.value })}
                          className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl leading-relaxed"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Key Program Highlights (one per line)
                        </label>
                        <textarea
                          rows={4}
                          value={currentDivision.keyHighlights.join('\n')}
                          onChange={(e) =>
                            updateCurrentDivision({
                              keyHighlights: e.target.value.split('\n')
                            })
                          }
                          className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl leading-relaxed"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSavingSiteContent || isUploadingMedia}
                    className="min-h-[44px] px-6 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isSavingSiteContent ? 'Saving...' : 'Save Division Changes'}</span>
                  </button>
                </div>
              </form>

              {/* Educational Pillars List */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Core Educational Pillars</h2>
                    <p className="text-xs text-slate-500">Shown on the homepage and Philosophy page.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditPillar()}
                    className="min-h-[40px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Pillar</span>
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {siteContent.educationalPillars.map((pillar) => (
                    <div
                      key={pillar.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                          <p className="text-[15px] font-semibold text-slate-900">{pillar.title}</p>
                        </div>
                        <p className="text-xs font-medium text-blue-900">{pillar.subtitle}</p>
                        <p className="text-sm text-slate-600 line-clamp-2">{pillar.description}</p>
                      </div>

                      <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditPillar(pillar)}
                          className="min-h-[40px] px-3 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg inline-flex items-center gap-1.5"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ type: 'pillar', id: pillar.id, label: pillar.title })}
                          aria-label={`Delete ${pillar.title}`}
                          className="min-h-[40px] min-w-[40px] text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg inline-flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              TAB 3: CAMPUS FACILITIES
          ========================================================= */}
          {activeTab === 'campus' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              {siteContent.campusFacilities.length === 0 ? (
                <div className="py-16 px-6 text-center space-y-3">
                  <p className="text-base font-semibold text-slate-900">No facilities listed yet</p>
                  <button
                    type="button"
                    onClick={() => openEditFacility()}
                    className="min-h-[42px] px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-xl"
                  >
                    Add Facility
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {siteContent.campusFacilities.map((facility) => (
                    <div
                      key={facility.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-16 h-16 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                          <img
                            src={facility.image}
                            alt={facility.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[15px] font-semibold text-slate-900">{facility.name}</p>
                            <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                              {facility.category}
                            </span>
                          </div>
                          <p className="text-sm text-slate-600 line-clamp-2">{facility.shortDesc}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditFacility(facility)}
                          className="min-h-[40px] px-3 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg inline-flex items-center gap-1.5"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ type: 'facility', id: facility.id, label: facility.name })}
                          aria-label={`Delete ${facility.name}`}
                          className="min-h-[40px] min-w-[40px] text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg inline-flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              TAB 4: NEWS & EVENTS (POPUPS, EVENTS, NEWS, COLUMNS)
          ========================================================= */}
          {activeTab === 'updates' && (
            <div className="space-y-5">
              {/* Sub-tabs + Search row */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {(
                    [
                      { id: 'popups', label: 'Popups', count: popups.length },
                      { id: 'events', label: 'Events', count: events.length },
                      { id: 'news', label: 'News', count: newsList.length },
                      { id: 'articles', label: 'Columns', count: articles.length }
                    ] as { id: UpdatesSubTab; label: string; count: number }[]
                  ).map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        setUpdatesSubTab(sub.id);
                        setSearchQuery('');
                      }}
                      className={`px-3.5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        updatesSubTab === sub.id
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {sub.label}{' '}
                      <span className={`ml-1 tabular-nums text-xs ${updatesSubTab === sub.id ? 'text-slate-300' : 'text-slate-400'}`}>
                        {sub.count}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="relative w-full md:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter list..."
                    className="w-full pl-10 pr-8 py-2 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear filter"
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* SUB-TAB 1: POPUPS */}
              {updatesSubTab === 'popups' && (
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  {filteredPopups.length === 0 ? (
                    <div className="py-16 px-6 text-center space-y-3">
                      <p className="text-base font-semibold text-slate-900">
                        {searchQuery ? 'No matching popups' : 'No popups yet'}
                      </p>
                      <p className="text-sm text-slate-500 max-w-sm mx-auto">
                        {searchQuery
                          ? 'Try a different keyword or clear the search box.'
                          : 'Create a popup when you want to share an important notice with visitors.'}
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {filteredPopups.map((popup) => (
                        <div
                          key={popup.id}
                          className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="min-w-0 space-y-1">
                            <p className="text-[15px] font-semibold text-slate-900 truncate">
                              {popup.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-slate-500">
                              <span>{popup.popupType === 'template' ? 'Text Notice' : 'Image Poster'}</span>
                              {popup.dateTime && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{popup.dateTime}</span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={popup.isActive}
                              onClick={() => handleTogglePopupStatus(popup.id)}
                              className="inline-flex items-center gap-2.5 min-h-[40px] px-2 rounded-lg hover:bg-slate-100 transition-colors"
                            >
                              <span
                                className={`w-10 h-6 rounded-full relative transition-colors ${
                                  popup.isActive ? 'bg-emerald-600' : 'bg-slate-300'
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                                    popup.isActive ? 'left-5' : 'left-1'
                                  }`}
                                />
                              </span>
                              <span
                                className={`text-sm font-medium w-14 text-left ${
                                  popup.isActive ? 'text-emerald-700' : 'text-slate-500'
                                }`}
                              >
                                {popup.isActive ? 'Showing' : 'Hidden'}
                              </span>
                            </button>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setPreviewPopup(popup)}
                                aria-label={`Preview ${popup.title}`}
                                title="Preview"
                                className="min-h-[40px] min-w-[40px] px-2.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg inline-flex items-center justify-center"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPopupFormError('');
                                  setCurrentPopupForm(popup);
                                  setIsEditingPopup(true);
                                }}
                                className="min-h-[40px] px-3 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg inline-flex items-center gap-1.5"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget({ type: 'popup', id: popup.id, label: popup.title })}
                                aria-label={`Delete ${popup.title}`}
                                className="min-h-[40px] min-w-[40px] text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg inline-flex items-center justify-center"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SUB-TAB 2: EVENTS */}
              {updatesSubTab === 'events' && (
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  {filteredEvents.length === 0 ? (
                    <div className="py-16 px-6 text-center space-y-2">
                      <p className="text-base font-semibold text-slate-900">
                        {searchQuery ? 'No matching events' : 'No events scheduled'}
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {filteredEvents.map((evt) => (
                        <div
                          key={evt.id}
                          className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="flex items-start gap-4 min-w-0">
                            <div className="w-12 py-1.5 bg-slate-100 rounded-xl text-center shrink-0">
                              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                                {evt.month}
                              </div>
                              <div className="text-lg font-bold text-slate-900 tabular-nums leading-tight">
                                {evt.day}
                              </div>
                            </div>

                            <div className="min-w-0 space-y-1">
                              <p className="text-[15px] font-semibold text-slate-900">{evt.title}</p>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-slate-500">
                                <span>{evt.category}</span>
                                <span aria-hidden="true">·</span>
                                <span>{evt.time}</span>
                                <span aria-hidden="true">·</span>
                                <span>{evt.location}</span>
                                {evt.photos && evt.photos.length > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                                      <Images className="w-3.5 h-3.5" />
                                      {evt.photos.length} {evt.photos.length === 1 ? 'photo' : 'photos'}
                                    </span>
                                  </>
                                )}
                                {evt.videoUrl && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                                      <Video className="w-3.5 h-3.5" />
                                      Video
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEventFormError('');
                                setEventMediaError('');
                                setEventPhotoUrlInput('');
                                setNewEventForm({ ...evt, photos: evt.photos || [], videoUrl: evt.videoUrl || '' });
                                setIsEditingEvent(true);
                              }}
                              className="min-h-[40px] px-3 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg inline-flex items-center gap-1.5"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget({ type: 'event', id: evt.id, label: evt.title })}
                              aria-label={`Delete ${evt.title}`}
                              className="min-h-[40px] min-w-[40px] text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg inline-flex items-center justify-center"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SUB-TAB 3: NEWS */}
              {updatesSubTab === 'news' && (
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  {filteredNews.length === 0 ? (
                    <div className="py-16 px-6 text-center space-y-2">
                      <p className="text-base font-semibold text-slate-900">
                        {searchQuery ? 'No matching stories' : 'No news stories yet'}
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {filteredNews.map((news) => (
                        <div
                          key={news.id}
                          className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="flex items-start gap-4 min-w-0">
                            <div className="w-14 h-14 rounded-xl bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center border border-slate-200">
                              {news.image ? (
                                <img
                                  src={news.image}
                                  alt={news.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                                  }}
                                />
                              ) : (
                                <Newspaper className="w-5 h-5 text-slate-400" />
                              )}
                            </div>

                            <div className="min-w-0 space-y-1">
                              <p className="text-[15px] font-semibold text-slate-900">{news.title}</p>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-slate-500">
                                <span>{news.category}</span>
                                <span aria-hidden="true">·</span>
                                <span>{news.date}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setNewsFormError('');
                                setNewNewsForm(news);
                                setIsEditingNews(true);
                              }}
                              className="min-h-[40px] px-3 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg inline-flex items-center gap-1.5"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget({ type: 'news', id: news.id, label: news.title })}
                              aria-label={`Delete ${news.title}`}
                              className="min-h-[40px] min-w-[40px] text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg inline-flex items-center justify-center"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SUB-TAB 4: FACULTY COLUMNS */}
              {updatesSubTab === 'articles' && (
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  {filteredArticles.length === 0 ? (
                    <div className="py-16 px-6 text-center space-y-2">
                      <p className="text-base font-semibold text-slate-900">
                        {searchQuery ? 'No matching columns' : 'No faculty columns yet'}
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {filteredArticles.map((art) => (
                        <div
                          key={art.id}
                          className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="min-w-0 space-y-1">
                            <p className="text-[15px] font-semibold text-slate-900">{art.title}</p>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-slate-500">
                              <span>{art.authorName}</span>
                              <span aria-hidden="true">·</span>
                              <span>{DIVISION_LABELS[art.division] || art.division}</span>
                              <span aria-hidden="true">·</span>
                              <span>{art.date}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setArticleFormError('');
                                setNewArticleForm(art);
                                setIsEditingArticle(true);
                              }}
                              className="min-h-[40px] px-3 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg inline-flex items-center gap-1.5"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget({ type: 'article', id: art.id, label: art.title })}
                              aria-label={`Delete ${art.title}`}
                              className="min-h-[40px] min-w-[40px] text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg inline-flex items-center justify-center"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              TAB 5: STAFF ACCESS
          ========================================================= */}
          {activeTab === 'admins' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
              {isPrimaryAdmin ? (
                <form onSubmit={handleAddAdminEmail} autoComplete="off" className="space-y-3 max-w-lg">
                  <label htmlFor="new-staff-email" className="block text-sm font-medium text-slate-700">
                    Add a staff admin by email
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      id="new-staff-email"
                      type="email"
                      value={newAdminEmailInput}
                      onChange={(e) => {
                        setNewAdminEmailInput(e.target.value);
                        setAdminEmailError('');
                      }}
                      autoComplete="off"
                      className="flex-1 min-h-[44px] px-3.5 py-2.5 text-base sm:text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
                    >
                      Add Admin
                    </button>
                  </div>
                  {adminEmailError && <p className="text-sm text-red-600">{adminEmailError}</p>}
                  <p className="text-[13px] text-slate-500">
                    Added staff can sign in using their email and the admin password.
                  </p>
                </form>
              ) : (
                <p className="text-sm text-slate-500">
                  Only the primary administrator can add or remove admin access.
                </p>
              )}

              <div className="border-t border-slate-100 divide-y divide-slate-100">
                {allowedEmails.map((adminEmail) => {
                  const isPrimary =
                    Boolean(primaryAdminEmail) &&
                    adminEmail.toLowerCase() === primaryAdminEmail.toLowerCase();
                  return (
                    <div key={adminEmail} className="py-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[15px] font-medium text-slate-900 truncate">{adminEmail}</p>
                        <p className="text-[13px] text-slate-500">
                          {isPrimary ? 'Primary Admin (Principal)' : 'Admin Member'}
                        </p>
                      </div>

                      {isPrimaryAdmin && !isPrimary && (
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({ type: 'admin', id: adminEmail, label: adminEmail })
                          }
                          className="min-h-[40px] px-3 text-sm font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* =========================================================
          MODAL A: EDIT / ADD EDUCATIONAL PILLAR
      ========================================================= */}
      {editingPillar && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-lg font-bold text-slate-900">
                {editingPillar.id ? 'Edit Educational Pillar' : 'Add Educational Pillar'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingPillar(null)}
                aria-label="Close modal"
                className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePillar} className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  value={editingPillar.title || ''}
                  onChange={(e) => setEditingPillar({ ...editingPillar, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Subtitle</label>
                <input
                  type="text"
                  value={editingPillar.subtitle || ''}
                  onChange={(e) => setEditingPillar({ ...editingPillar, subtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editingPillar.description || ''}
                  onChange={(e) => setEditingPillar({ ...editingPillar, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Highlights (one per line)</label>
                <textarea
                  rows={4}
                  value={pillarHighlightsText}
                  onChange={(e) => setPillarHighlightsText(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl"
                />
              </div>

              {pillarFormError && <p className="text-sm text-red-600">{pillarFormError}</p>}

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingPillar(null)}
                  className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl"
                >
                  Save Pillar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL B: EDIT / ADD CAMPUS FACILITY
      ========================================================= */}
      {editingFacility && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-lg font-bold text-slate-900">
                {editingFacility.id ? 'Edit Facility' : 'Add Facility'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingFacility(null)}
                aria-label="Close modal"
                className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFacility} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Facility Name</label>
                  <input
                    type="text"
                    value={editingFacility.name || ''}
                    onChange={(e) => setEditingFacility({ ...editingFacility, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={editingFacility.category || 'Academics'}
                    onChange={(e) =>
                      setEditingFacility({
                        ...editingFacility,
                        category: e.target.value as CampusFacility['category']
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl"
                  >
                    {FACILITY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Photo</label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <label
                    className={`min-h-[42px] px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-xl cursor-pointer text-sm font-medium text-slate-700 inline-flex items-center justify-center gap-2 shrink-0 ${
                      isUploadingMedia ? 'opacity-50 pointer-events-none' : ''
                    }`}
                  >
                    <Upload className="w-4 h-4 text-slate-500" />
                    <span>{isUploadingMedia ? 'Uploading...' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        handleUploadSingleImage(file, (url) =>
                          setEditingFacility((prev) => (prev ? { ...prev, image: url } : prev))
                        );
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={editingFacility.image || ''}
                    onChange={(e) => setEditingFacility({ ...editingFacility, image: e.target.value })}
                    placeholder="Or paste image URL"
                    className="flex-1 px-3.5 py-2 text-sm text-slate-900 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Short Summary</label>
                <input
                  type="text"
                  value={editingFacility.shortDesc || ''}
                  onChange={(e) => setEditingFacility({ ...editingFacility, shortDesc: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Description</label>
                <textarea
                  rows={3}
                  value={editingFacility.fullDesc || ''}
                  onChange={(e) => setEditingFacility({ ...editingFacility, fullDesc: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Key Features (one per line)</label>
                <textarea
                  rows={3}
                  value={facilityFeaturesText}
                  onChange={(e) => setFacilityFeaturesText(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-xl"
                />
              </div>

              {facilityFormError && <p className="text-sm text-red-600">{facilityFormError}</p>}

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingFacility(null)}
                  className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploadingMedia}
                  className="min-h-[42px] px-5 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl"
                >
                  Save Facility
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 1: EDIT / CREATE POPUP
      ========================================================= */}
      {isEditingPopup && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-lg font-bold text-slate-900">
                {currentPopupForm.id ? 'Edit Popup' : 'New Popup'}
              </h2>
              <button
                type="button"
                onClick={() => setIsEditingPopup(false)}
                aria-label="Close modal"
                className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
              <form onSubmit={handleSavePopupForm} className="lg:col-span-7 p-6 space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Format</label>
                  <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setCurrentPopupForm({ ...currentPopupForm, popupType: 'template' })}
                      className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                        currentPopupForm.popupType === 'template'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Text Notice
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrentPopupForm({ ...currentPopupForm, popupType: 'image' })}
                      className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                        currentPopupForm.popupType === 'image'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Image Poster
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between py-2 border-y border-slate-100">
                  <div>
                    <p className="text-sm font-medium text-slate-900">Show on homepage</p>
                    <p className="text-[13px] text-slate-500">Turn off to keep as a hidden draft.</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(currentPopupForm.isActive)}
                    onClick={() => setCurrentPopupForm({ ...currentPopupForm, isActive: !currentPopupForm.isActive })}
                    className={`w-11 h-6 rounded-full relative transition-colors ${
                      currentPopupForm.isActive ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                        currentPopupForm.isActive ? 'left-6' : 'left-1'
                      }`}
                    />
                  </button>
                </div>

                <div>
                  <label htmlFor="popup-title" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Title
                  </label>
                  <input
                    id="popup-title"
                    type="text"
                    value={currentPopupForm.title || ''}
                    onChange={(e) => setCurrentPopupForm({ ...currentPopupForm, title: e.target.value })}
                    placeholder="e.g. 2026–2027 Parents Orientation"
                    className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                {currentPopupForm.popupType === 'template' ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="popup-date" className="block text-sm font-medium text-slate-700 mb-1.5">
                          Date &amp; Time
                        </label>
                        <input
                          id="popup-date"
                          type="text"
                          value={currentPopupForm.dateTime || ''}
                          onChange={(e) => setCurrentPopupForm({ ...currentPopupForm, dateTime: e.target.value })}
                          placeholder="Tue, Aug 25 · 10:00 AM"
                          className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                      <div>
                        <label htmlFor="popup-location" className="block text-sm font-medium text-slate-700 mb-1.5">
                          Location
                        </label>
                        <input
                          id="popup-location"
                          type="text"
                          value={currentPopupForm.location || ''}
                          onChange={(e) => setCurrentPopupForm({ ...currentPopupForm, location: e.target.value })}
                          placeholder="Main Auditorium"
                          className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="popup-message" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Message
                      </label>
                      <textarea
                        id="popup-message"
                        rows={3}
                        value={currentPopupForm.description || ''}
                        onChange={(e) => setCurrentPopupForm({ ...currentPopupForm, description: e.target.value })}
                        placeholder="Short details for parents and students..."
                        className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 leading-relaxed"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="popup-btn-label" className="block text-sm font-medium text-slate-700 mb-1.5">
                          Button Label
                        </label>
                        <input
                          id="popup-btn-label"
                          type="text"
                          value={currentPopupForm.ctaText || ''}
                          onChange={(e) => setCurrentPopupForm({ ...currentPopupForm, ctaText: e.target.value })}
                          placeholder="Apply Online"
                          className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                      <div>
                        <label htmlFor="popup-btn-action" className="block text-sm font-medium text-slate-700 mb-1.5">
                          Button Opens
                        </label>
                        <select
                          id="popup-btn-action"
                          value={currentPopupForm.ctaAction || 'admissions'}
                          onChange={(e) =>
                            setCurrentPopupForm({
                              ...currentPopupForm,
                              ctaAction: e.target.value as 'admissions' | 'tour' | 'url'
                            })
                          }
                          className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                        >
                          <option value="admissions">Admissions Form</option>
                          <option value="tour">Campus Tour Booking</option>
                          <option value="url">External Website Link</option>
                        </select>
                      </div>
                    </div>

                    {currentPopupForm.ctaAction === 'url' && (
                      <div>
                        <label htmlFor="popup-cta-url" className="block text-sm font-medium text-slate-700 mb-1.5">
                          Link URL
                        </label>
                        <input
                          id="popup-cta-url"
                          type="url"
                          value={currentPopupForm.ctaUrl || ''}
                          onChange={(e) => setCurrentPopupForm({ ...currentPopupForm, ctaUrl: e.target.value })}
                          placeholder="https://..."
                          className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Poster Image
                      </label>
                      <label className="flex items-center justify-center gap-2.5 w-full py-3 px-4 border border-dashed border-slate-300 hover:border-slate-400 rounded-xl cursor-pointer bg-slate-50 hover:bg-slate-100 text-sm font-medium text-slate-700 transition-colors">
                        <Upload className="w-4 h-4 text-slate-500" />
                        <span>{isUploadingMedia ? 'Uploading...' : 'Upload image from computer'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            handleUploadSingleImage(file, (url) =>
                              setCurrentPopupForm((prev) => ({ ...prev, imageUrl: url }))
                            );
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>

                    <div>
                      <label htmlFor="popup-image-url" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Or paste image link
                      </label>
                      <input
                        id="popup-image-url"
                        type="text"
                        value={currentPopupForm.imageUrl || ''}
                        onChange={(e) => setCurrentPopupForm({ ...currentPopupForm, imageUrl: e.target.value })}
                        placeholder="https://..."
                        className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>
                  </div>
                )}

                {popupFormError && <p className="text-sm text-red-600">{popupFormError}</p>}

                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsEditingPopup(false)}
                    className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUploadingMedia}
                    className="min-h-[42px] px-5 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl"
                  >
                    Save
                  </button>
                </div>
              </form>

              {/* Clean Live Preview */}
              <div className="lg:col-span-5 bg-slate-50 p-6 flex flex-col justify-center">
                <p className="text-[13px] font-medium text-slate-500 mb-3">Preview</p>
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                  <h3 className="text-lg font-bold text-slate-900 leading-snug">
                    {currentPopupForm.title || 'Popup Title'}
                  </h3>

                  {currentPopupForm.popupType === 'template' ? (
                    <div className="space-y-3 text-sm text-slate-600">
                      {(currentPopupForm.dateTime || currentPopupForm.location) && (
                        <div className="space-y-1.5 text-[13px] text-slate-600 bg-slate-50 p-3 rounded-xl">
                          {currentPopupForm.dateTime && (
                            <div className="flex items-center gap-2">
                              <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                              <span>{currentPopupForm.dateTime}</span>
                            </div>
                          )}
                          {currentPopupForm.location && (
                            <div className="flex items-center gap-2">
                              <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                              <span>{currentPopupForm.location}</span>
                            </div>
                          )}
                        </div>
                      )}
                      {currentPopupForm.description && (
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {currentPopupForm.description}
                        </p>
                      )}
                      <div className="pt-1">
                        <span className="block w-full text-center py-2.5 px-4 bg-slate-900 text-white text-sm font-semibold rounded-xl">
                          {currentPopupForm.ctaText || 'Apply Online'}
                        </span>
                      </div>
                    </div>
                  ) : currentPopupForm.imageUrl ? (
                    <img
                      src={currentPopupForm.imageUrl}
                      alt="Popup preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-52 object-cover rounded-xl bg-slate-100"
                    />
                  ) : (
                    <div className="w-full h-52 bg-slate-100 rounded-xl flex flex-col items-center justify-center text-slate-400 gap-2">
                      <ImageIcon className="w-7 h-7" />
                      <span className="text-sm">Image preview</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 2: EDIT / CREATE EVENT (10 PHOTOS + 15 MB VIDEO)
      ========================================================= */}
      {isEditingEvent && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-lg font-bold text-slate-900">
                {newEventForm.id ? 'Edit Event' : 'New Event'}
              </h2>
              <button
                type="button"
                onClick={() => setIsEditingEvent(false)}
                aria-label="Close modal"
                className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="p-6 space-y-5 overflow-y-auto">
              <div>
                <label htmlFor="event-title" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Title
                </label>
                <input
                  id="event-title"
                  type="text"
                  value={newEventForm.title || ''}
                  onChange={(e) => setNewEventForm({ ...newEventForm, title: e.target.value })}
                  placeholder="e.g. First Term Examinations"
                  className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="event-month" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Month
                  </label>
                  <select
                    id="event-month"
                    value={newEventForm.month || 'SEP'}
                    onChange={(e) => setNewEventForm({ ...newEventForm, month: e.target.value })}
                    className="w-full px-3 py-2.5 text-[15px] text-slate-900 bg-white border border-slate-300 rounded-xl"
                  >
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="event-day" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Day
                  </label>
                  <input
                    id="event-day"
                    type="text"
                    maxLength={2}
                    value={newEventForm.day || '15'}
                    onChange={(e) => setNewEventForm({ ...newEventForm, day: e.target.value })}
                    placeholder="15"
                    className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="event-category" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Category
                  </label>
                  <select
                    id="event-category"
                    value={newEventForm.category || 'Academics'}
                    onChange={(e) => setNewEventForm({ ...newEventForm, category: e.target.value })}
                    className="w-full px-3 py-2.5 text-[15px] text-slate-900 bg-white border border-slate-300 rounded-xl"
                  >
                    <option value="Academics">Academics</option>
                    <option value="Admissions">Admissions</option>
                    <option value="Sports">Sports</option>
                    <option value="Arts & Music">Arts &amp; Music</option>
                    <option value="Holiday">Holiday</option>
                    <option value="Community">Community</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="event-time" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Time
                  </label>
                  <input
                    id="event-time"
                    type="text"
                    value={newEventForm.time || ''}
                    onChange={(e) => setNewEventForm({ ...newEventForm, time: e.target.value })}
                    placeholder="09:00 AM – 12:00 PM"
                    className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="event-location" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Location
                  </label>
                  <input
                    id="event-location"
                    type="text"
                    value={newEventForm.location || ''}
                    onChange={(e) => setNewEventForm({ ...newEventForm, location: e.target.value })}
                    placeholder="Main Hall"
                    className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="event-desc" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Notes (optional)
                </label>
                <textarea
                  id="event-desc"
                  rows={3}
                  value={newEventForm.description || ''}
                  onChange={(e) => setNewEventForm({ ...newEventForm, description: e.target.value })}
                  placeholder="Short note for students and parents..."
                  className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl"
                />
              </div>

              {/* Event Photos (Up to 10) */}
              <div className="pt-2 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-slate-700">
                    Event Photos (up to {MAX_EVENT_PHOTOS})
                  </label>
                  <span className="text-[13px] font-medium text-slate-500 tabular-nums">
                    {(newEventForm.photos || []).length} / {MAX_EVENT_PHOTOS}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <label
                    className={`min-h-[42px] px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-xl cursor-pointer text-sm font-medium text-slate-700 inline-flex items-center justify-center gap-2 shrink-0 ${
                      isUploadingMedia || (newEventForm.photos || []).length >= MAX_EVENT_PHOTOS
                        ? 'opacity-50 pointer-events-none'
                        : ''
                    }`}
                  >
                    <Upload className="w-4 h-4 text-slate-500" />
                    <span>{isUploadingMedia ? 'Uploading...' : 'Upload Photos'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      multiple
                      disabled={isUploadingMedia || (newEventForm.photos || []).length >= MAX_EVENT_PHOTOS}
                      className="hidden"
                      onChange={(e) => {
                        handleUploadEventPhotos(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>

                  <div className="flex flex-1 gap-2">
                    <input
                      type="text"
                      value={eventPhotoUrlInput}
                      onChange={(e) => setEventPhotoUrlInput(e.target.value)}
                      placeholder="Or paste photo URL"
                      className="flex-1 px-3.5 py-2 text-[15px] text-slate-900 border border-slate-300 rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={handleAddEventPhotoUrl}
                      disabled={(newEventForm.photos || []).length >= MAX_EVENT_PHOTOS}
                      className="min-h-[42px] px-3.5 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 text-sm font-medium rounded-xl shrink-0"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {(newEventForm.photos || []).length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
                    {(newEventForm.photos || []).map((photoUrl, idx) => (
                      <div
                        key={`${photoUrl}-${idx}`}
                        className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group"
                      >
                        <img
                          src={photoUrl}
                          alt={`Event photo ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        {idx === 0 && (
                          <span className="absolute bottom-1 left-1 bg-slate-900/80 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded">
                            Cover
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setNewEventForm((prev) => ({
                              ...prev,
                              photos: (prev.photos || []).filter((_, i) => i !== idx)
                            }))
                          }
                          aria-label={`Remove photo ${idx + 1}`}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-slate-950/75 hover:bg-red-600 text-white flex items-center justify-center transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Event Video (Optional, Max 15 MB) */}
              <div className="pt-2 border-t border-slate-100 space-y-2.5">
                <label htmlFor="event-video-url" className="block text-sm font-medium text-slate-700">
                  Event Video (optional · max 15 MB)
                </label>
                <p className="text-[13px] text-slate-500">
                  Upload a short clip (MP4/WebM, up to 15 MB) so pages stay fast, or paste a YouTube link for longer videos.
                </p>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <label
                    className={`min-h-[42px] px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-xl cursor-pointer text-sm font-medium text-slate-700 inline-flex items-center justify-center gap-2 shrink-0 ${
                      isUploadingMedia ? 'opacity-50 pointer-events-none' : ''
                    }`}
                  >
                    <Video className="w-4 h-4 text-slate-500" />
                    <span>{isUploadingMedia ? 'Uploading...' : 'Upload Video'}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      disabled={isUploadingMedia}
                      className="hidden"
                      onChange={(e) => {
                        handleUploadEventVideo(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <input
                    id="event-video-url"
                    type="text"
                    value={newEventForm.videoUrl || ''}
                    onChange={(e) => setNewEventForm({ ...newEventForm, videoUrl: e.target.value })}
                    placeholder="Or paste YouTube / MP4 link"
                    className="flex-1 px-3.5 py-2 text-[15px] text-slate-900 border border-slate-300 rounded-xl"
                  />
                  {newEventForm.videoUrl && (
                    <button
                      type="button"
                      onClick={() => setNewEventForm({ ...newEventForm, videoUrl: '' })}
                      className="min-h-[42px] px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-xl shrink-0"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {newEventForm.videoUrl && newEventForm.videoUrl.startsWith('/uploads/') && (
                  <video
                    src={newEventForm.videoUrl}
                    controls
                    preload="metadata"
                    className="w-full max-h-48 rounded-xl bg-slate-950 border border-slate-200"
                  />
                )}
              </div>

              {eventMediaError && <p className="text-sm text-red-600">{eventMediaError}</p>}
              {eventFormError && <p className="text-sm text-red-600">{eventFormError}</p>}

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditingEvent(false)}
                  className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploadingMedia}
                  className="min-h-[42px] px-5 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl"
                >
                  {isUploadingMedia ? 'Uploading...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 3: EDIT / CREATE NEWS
      ========================================================= */}
      {isEditingNews && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-lg font-bold text-slate-900">
                {newNewsForm.id ? 'Edit News Story' : 'New News Story'}
              </h2>
              <button
                type="button"
                onClick={() => setIsEditingNews(false)}
                aria-label="Close modal"
                className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNews} className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label htmlFor="news-title" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Headline
                </label>
                <input
                  id="news-title"
                  type="text"
                  value={newNewsForm.title || ''}
                  onChange={(e) => setNewNewsForm({ ...newNewsForm, title: e.target.value })}
                  placeholder="e.g. Students Win Regional Robotics Competition"
                  className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="news-category" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Category
                  </label>
                  <select
                    id="news-category"
                    value={newNewsForm.category || 'Campus Life'}
                    onChange={(e) => setNewNewsForm({ ...newNewsForm, category: e.target.value as NewsCategory })}
                    className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 bg-white border border-slate-300 rounded-xl"
                  >
                    <option value="Campus Life">Campus Life</option>
                    <option value="Academics">Academics</option>
                    <option value="Sports & Arts">Sports &amp; Arts</option>
                    <option value="Admissions">Admissions</option>
                    <option value="Community">Community</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="news-date" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Date
                  </label>
                  <input
                    id="news-date"
                    type="text"
                    value={newNewsForm.date || ''}
                    onChange={(e) => setNewNewsForm({ ...newNewsForm, date: e.target.value })}
                    placeholder="August 15, 2026"
                    className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Photo (optional)</label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <label className="min-h-[42px] px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-xl cursor-pointer text-sm font-medium text-slate-700 inline-flex items-center justify-center gap-2 shrink-0">
                    <Upload className="w-4 h-4 text-slate-500" />
                    <span>{isUploadingMedia ? 'Uploading...' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        handleUploadSingleImage(file, (url) =>
                          setNewNewsForm((prev) => ({ ...prev, image: url }))
                        );
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={newNewsForm.image || ''}
                    onChange={(e) => setNewNewsForm({ ...newNewsForm, image: e.target.value })}
                    placeholder="Or paste photo URL"
                    className="flex-1 px-3.5 py-2 text-[15px] text-slate-900 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="news-excerpt" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Short Summary
                </label>
                <input
                  id="news-excerpt"
                  type="text"
                  value={newNewsForm.excerpt || ''}
                  onChange={(e) => setNewNewsForm({ ...newNewsForm, excerpt: e.target.value })}
                  placeholder="One sentence summary shown in the news list"
                  className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label htmlFor="news-content" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Story
                </label>
                <textarea
                  id="news-content"
                  rows={5}
                  value={newNewsForm.content || ''}
                  onChange={(e) => setNewNewsForm({ ...newNewsForm, content: e.target.value })}
                  placeholder="Write the news story here..."
                  className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl leading-relaxed"
                />
              </div>

              {newsFormError && <p className="text-sm text-red-600">{newsFormError}</p>}

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditingNews(false)}
                  className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploadingMedia}
                  className="min-h-[42px] px-5 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 4: EDIT / CREATE FACULTY COLUMN
      ========================================================= */}
      {isEditingArticle && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-lg font-bold text-slate-900">
                {newArticleForm.id ? 'Edit Column' : 'New Column'}
              </h2>
              <button
                type="button"
                onClick={() => setIsEditingArticle(false)}
                aria-label="Close modal"
                className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveArticle} className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label htmlFor="article-title" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Title
                </label>
                <input
                  id="article-title"
                  type="text"
                  value={newArticleForm.title || ''}
                  onChange={(e) => setNewArticleForm({ ...newArticleForm, title: e.target.value })}
                  placeholder="e.g. Learning Through Hands-On Curiosity"
                  className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="article-author" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Author
                  </label>
                  <input
                    id="article-author"
                    type="text"
                    value={newArticleForm.authorName || ''}
                    onChange={(e) => setNewArticleForm({ ...newArticleForm, authorName: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label htmlFor="article-role" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Role
                  </label>
                  <input
                    id="article-role"
                    type="text"
                    value={newArticleForm.authorRole || ''}
                    onChange={(e) => setNewArticleForm({ ...newArticleForm, authorRole: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="article-division" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Division
                </label>
                <select
                  id="article-division"
                  value={newArticleForm.division || 'general'}
                  onChange={(e) =>
                    setNewArticleForm({ ...newArticleForm, division: e.target.value as ArticleDivision })
                  }
                  className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 bg-white border border-slate-300 rounded-xl"
                >
                  <option value="general">All School</option>
                  <option value="pre-primary">Early Years (Pre-Primary)</option>
                  <option value="primary">Primary (Grades 1–5)</option>
                  <option value="secondary">Secondary (Grades 6–10)</option>
                </select>
              </div>

              <div>
                <label htmlFor="article-summary" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Summary
                </label>
                <textarea
                  id="article-summary"
                  rows={2}
                  value={newArticleForm.summary || ''}
                  onChange={(e) => setNewArticleForm({ ...newArticleForm, summary: e.target.value })}
                  placeholder="Short introduction to the column..."
                  className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label htmlFor="article-content" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Content
                </label>
                <textarea
                  id="article-content"
                  rows={6}
                  value={newArticleForm.content || ''}
                  onChange={(e) => setNewArticleForm({ ...newArticleForm, content: e.target.value })}
                  placeholder="Write the full article here..."
                  className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 border border-slate-300 rounded-xl leading-relaxed"
                />
              </div>

              {articleFormError && <p className="text-sm text-red-600">{articleFormError}</p>}

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditingArticle(false)}
                  className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          POPUP VISITOR PREVIEW MODAL
      ========================================================= */}
      {previewPopup && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 relative">
            <button
              type="button"
              onClick={() => setPreviewPopup(null)}
              aria-label="Close preview"
              className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>

            {previewPopup.popupType === 'template' ? (
              <div className="p-7 space-y-4">
                <h3 className="text-xl font-bold text-slate-900 pr-8 leading-snug">
                  {previewPopup.title}
                </h3>

                {(previewPopup.dateTime || previewPopup.location) && (
                  <div className="space-y-2 text-sm text-slate-600 bg-slate-50 p-3.5 rounded-xl">
                    {previewPopup.dateTime && (
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>{previewPopup.dateTime}</span>
                      </div>
                    )}
                    {previewPopup.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>{previewPopup.location}</span>
                      </div>
                    )}
                  </div>
                )}

                {previewPopup.description && (
                  <p className="text-sm text-slate-600 leading-relaxed">{previewPopup.description}</p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setPreviewPopup(null);
                    if (previewPopup.ctaAction === 'admissions') onOpenAdmissions();
                    else if (previewPopup.ctaAction === 'tour') onOpenTour();
                  }}
                  className="w-full min-h-[44px] py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl"
                >
                  {previewPopup.ctaText || 'Apply Online'}
                </button>
              </div>
            ) : (
              <div>
                {previewPopup.imageUrl ? (
                  <img
                    src={previewPopup.imageUrl}
                    alt={previewPopup.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-auto max-h-[70vh] object-cover"
                  />
                ) : (
                  <div className="p-12 text-center text-sm text-slate-500">No image uploaded</div>
                )}
                <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-800 truncate">{previewPopup.title}</span>
                  <button
                    type="button"
                    onClick={() => setPreviewPopup(null)}
                    className="text-sm font-semibold text-slate-700 hover:text-slate-900 ml-4"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================
          CLEAN DELETE CONFIRMATION MODAL
      ========================================================= */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 border border-slate-200 space-y-5">
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-slate-900">
                {deleteTarget.type === 'admin' ? 'Remove staff access?' : 'Delete this item?'}
              </h2>
              <p className="text-sm text-slate-600 break-words">
                “{deleteTarget.label}” will be removed permanently.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="min-h-[40px] px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl"
              >
                {deleteTarget.type === 'admin' ? 'Remove' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
