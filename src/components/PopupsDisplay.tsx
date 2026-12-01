import React, { useState, useEffect } from 'react';
import {
  X,
  MapPin,
  Users,
  Clock,
  ArrowRight,
  ExternalLink,
  Image as ImageIcon
} from 'lucide-react';
import { PopupItem } from '../types';
import { getStoredPopups } from '../data/adminStore';

interface PopupsDisplayProps {
  onOpenAdmissions: () => void;
  onOpenTour: () => void;
}

export const PopupsDisplay: React.FC<PopupsDisplayProps> = ({
  onOpenAdmissions,
  onOpenTour,
}) => {
  const [activePopups, setActivePopups] = useState<PopupItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [dontShowToday, setDontShowToday] = useState<boolean>(false);

  const loadPopups = () => {
    const allPopups = getStoredPopups();
    const now = new Date().getTime();

    const valid = allPopups.filter((popup) => {
      if (!popup.isActive) return false;
      const hideUntil = localStorage.getItem(`hide_popup_${popup.id}`);
      if (hideUntil && parseInt(hideUntil, 10) > now) {
        return false;
      }
      return true;
    });

    setActivePopups(valid);
    if (valid.length > 0) {
      setIsOpen(true);
      setCurrentIndex(0);
    } else {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    loadPopups();

    const handleUpdate = () => loadPopups();
    window.addEventListener('popups_updated', handleUpdate);
    return () => window.removeEventListener('popups_updated', handleUpdate);
  }, []);

  // Close popup on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseAll();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, dontShowToday, currentIndex, activePopups]);

  if (!isOpen || activePopups.length === 0) return null;

  const currentPopup = activePopups[currentIndex];
  if (!currentPopup) return null;

  const persistHideIfChecked = (popup: PopupItem) => {
    if (dontShowToday) {
      const expireTime = new Date().getTime() + 24 * 60 * 60 * 1000;
      localStorage.setItem(`hide_popup_${popup.id}`, expireTime.toString());
    }
  };

  const handleCloseCurrent = () => {
    persistHideIfChecked(currentPopup);

    const remaining = activePopups.filter((_, idx) => idx !== currentIndex);
    if (remaining.length > 0) {
      setActivePopups(remaining);
      setCurrentIndex(Math.min(currentIndex, remaining.length - 1));
      setDontShowToday(false);
    } else {
      setIsOpen(false);
    }
  };

  const handleCloseAll = () => {
    if (dontShowToday) {
      const expireTime = new Date().getTime() + 24 * 60 * 60 * 1000;
      activePopups.forEach((p) => {
        localStorage.setItem(`hide_popup_${p.id}`, expireTime.toString());
      });
    }
    setIsOpen(false);
  };

  const handleCtaClick = () => {
    if (currentPopup.ctaAction === 'admissions') {
      onOpenAdmissions();
      handleCloseCurrent();
    } else if (currentPopup.ctaAction === 'tour') {
      onOpenTour();
      handleCloseCurrent();
    }
  };

  const handlePosterAction = () => {
    if (currentPopup.clickUrl === 'admissions') {
      onOpenAdmissions();
      handleCloseCurrent();
    } else if (currentPopup.clickUrl === 'tour') {
      onOpenTour();
      handleCloseCurrent();
    }
  };

  const isExternalCtaUrl =
    currentPopup.ctaAction === 'url' &&
    Boolean(currentPopup.ctaUrl && currentPopup.ctaUrl.startsWith('http'));

  const isExternalPosterUrl =
    Boolean(currentPopup.clickUrl && currentPopup.clickUrl.startsWith('http'));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/75 backdrop-blur-xs"
      onClick={handleCloseAll}
      role="dialog"
      aria-modal="true"
      aria-labelledby="school-popup-title"
    >
      <div
        className="relative w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[88dvh] sm:max-h-[90dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle indicator */}
        <div className="sm:hidden pt-2.5 pb-1 bg-slate-900 flex justify-center shrink-0">
          <div className="w-10 h-1 bg-slate-600 rounded-full" />
        </div>

        {/* Top bar with clear touch-friendly close */}
        <div className="bg-slate-900 text-white px-4 sm:px-5 py-3 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider truncate">
              {currentPopup.badgeText || 'School Notice'}
            </span>
            {activePopups.length > 1 && (
              <span className="text-slate-300 text-xs font-medium tabular-nums shrink-0">
                · {currentIndex + 1} of {activePopups.length}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleCloseCurrent}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full text-slate-200 hover:text-white hover:bg-slate-800 active:bg-slate-700 transition-colors shrink-0"
            aria-label="Close notice"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Multi-popup horizontal switcher when > 1 */}
        {activePopups.length > 1 && (
          <div className="bg-slate-100 px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-slate-200 shrink-0">
            {activePopups.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setCurrentIndex(idx);
                  setDontShowToday(false);
                }}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  idx === currentIndex
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'bg-white text-slate-700 hover:bg-slate-200'
                }`}
              >
                {p.popupType === 'template' ? 'Notice' : 'Poster'} #{idx + 1}
              </button>
            ))}
          </div>
        )}

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto overscroll-contain flex-1 space-y-4">
          {currentPopup.popupType === 'template' && (
            <div className="space-y-4">
              {currentPopup.tagline && (
                <p className="text-xs font-bold uppercase tracking-wider text-blue-800">
                  {currentPopup.tagline}
                </p>
              )}

              <h3
                id="school-popup-title"
                className="text-lg sm:text-xl font-bold font-serif text-slate-900 leading-snug"
              >
                {currentPopup.title}
              </h3>

              {(currentPopup.dateTime || currentPopup.location || currentPopup.targetAudience) && (
                <div className="space-y-2.5 bg-slate-50 p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 text-sm">
                  {currentPopup.dateTime && (
                    <div className="flex items-start gap-3 text-slate-800">
                      <Clock className="w-4 h-4 text-blue-900 shrink-0 mt-1" />
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 block text-xs uppercase tracking-wide">
                          Date & Time
                        </span>
                        <span className="text-slate-700 text-sm">{currentPopup.dateTime}</span>
                      </div>
                    </div>
                  )}

                  {currentPopup.location && (
                    <div className="flex items-start gap-3 text-slate-800 pt-2 border-t border-slate-200/70">
                      <MapPin className="w-4 h-4 text-amber-600 shrink-0 mt-1" />
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 block text-xs uppercase tracking-wide">
                          Location
                        </span>
                        <span className="text-slate-700 text-sm">{currentPopup.location}</span>
                      </div>
                    </div>
                  )}

                  {currentPopup.targetAudience && (
                    <div className="flex items-start gap-3 text-slate-800 pt-2 border-t border-slate-200/70">
                      <Users className="w-4 h-4 text-emerald-700 shrink-0 mt-1" />
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 block text-xs uppercase tracking-wide">
                          Who Can Attend
                        </span>
                        <span className="text-slate-700 text-sm">{currentPopup.targetAudience}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {currentPopup.description && (
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {currentPopup.description}
                </p>
              )}

              {currentPopup.ctaText && (
                isExternalCtaUrl ? (
                  <a
                    href={currentPopup.ctaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleCloseCurrent}
                    className="w-full min-h-[46px] py-3 px-5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-sm rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
                  >
                    <span>{currentPopup.ctaText}</span>
                    <ExternalLink className="w-4 h-4 text-amber-300 shrink-0" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handleCtaClick}
                    className="w-full min-h-[46px] py-3 px-5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-sm rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
                  >
                    <span>{currentPopup.ctaText}</span>
                    <ArrowRight className="w-4 h-4 text-amber-300 shrink-0" />
                  </button>
                )
              )}
            </div>
          )}

          {currentPopup.popupType === 'image' && (
            <div className="space-y-4">
              <h3
                id="school-popup-title"
                className="text-lg font-bold font-serif text-slate-900 leading-snug"
              >
                {currentPopup.title}
              </h3>

              {currentPopup.imageUrl ? (
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900">
                  <img
                    src={currentPopup.imageUrl}
                    alt={currentPopup.imageAlt || currentPopup.title}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-[42dvh] sm:max-h-[380px] object-contain"
                  />
                </div>
              ) : (
                <div className="w-full h-44 bg-slate-100 rounded-2xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-500 text-sm gap-2">
                  <ImageIcon className="w-8 h-8 text-slate-400" />
                  <span>No poster image added yet.</span>
                </div>
              )}

              {currentPopup.clickUrl && (
                isExternalPosterUrl ? (
                  <a
                    href={currentPopup.clickUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleCloseCurrent}
                    className="w-full min-h-[46px] py-2.5 px-4 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm rounded-xl shadow transition-colors flex items-center justify-center gap-2"
                  >
                    <span>Learn More</span>
                    <ExternalLink className="w-4 h-4 shrink-0" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handlePosterAction}
                    className="w-full min-h-[46px] py-2.5 px-4 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm rounded-xl shadow transition-colors flex items-center justify-center gap-2"
                  >
                    <span>Learn More</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                )
              )}
            </div>
          )}
        </div>

        {/* Mobile Thumb-Friendly Footer: Big easy Close button + Don't Show Today */}
        <div className="bg-slate-50 px-4 sm:px-5 py-3.5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <label className="flex items-center gap-2.5 cursor-pointer select-none min-h-[36px]">
            <input
              type="checkbox"
              checked={dontShowToday}
              onChange={(e) => setDontShowToday(e.target.checked)}
              className="w-5 h-5 text-blue-900 rounded border-slate-300 focus:ring-blue-500"
            />
            <span className="text-sm font-medium text-slate-700">Hide for today</span>
          </label>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {activePopups.length > 1 && (
              <button
                type="button"
                onClick={handleCloseAll}
                className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap"
              >
                Dismiss All
              </button>
            )}
            <button
              type="button"
              onClick={handleCloseCurrent}
              className="flex-1 sm:flex-none min-h-[44px] px-6 py-2 bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
