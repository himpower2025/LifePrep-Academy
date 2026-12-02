import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Images,
  Video
} from 'lucide-react';
import { EventItem } from '../../types';
import { getEmbedVideoUrl, isSafeMediaUrl } from '../../data/adminStore';

interface EventDetailModalProps {
  event: EventItem | null;
  onClose: () => void;
  onOpenTour: () => void;
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  event,
  onClose,
  onOpenTour
}) => {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  useEffect(() => {
    setActivePhotoIndex(0);
  }, [event?.id]);

  useEffect(() => {
    if (!event) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [event, onClose]);

  if (!event) return null;

  const photos = (event.photos || []).filter(isSafeMediaUrl).slice(0, 10);
  const videoEmbed = getEmbedVideoUrl(event.videoUrl);
  const safeIndex = photos.length > 0 ? Math.min(activePhotoIndex, photos.length - 1) : 0;

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={event.title}
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white text-slate-900 max-w-3xl w-full rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl border border-slate-200 max-h-[92dvh] flex flex-col"
      >
        {/* Mobile Drag Indicator */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-slate-900 shrink-0">
          <div className="w-10 h-1 rounded-full bg-white/30" />
        </div>

        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 sm:px-6 sm:py-5 flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="bg-amber-400 text-slate-950 font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                {event.category}
              </span>
              <span className="text-blue-200 font-medium">{event.date}</span>
            </div>
            <h3 className="text-lg sm:text-2xl font-bold font-serif text-white leading-snug">
              {event.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 text-slate-300 hover:text-white rounded-full hover:bg-slate-800 flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto overscroll-contain flex-1 p-5 sm:p-6 space-y-6">
          {/* Meta Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs sm:text-sm text-slate-700">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-900 shrink-0" />
              <span className="font-semibold">{event.date}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-900 shrink-0" />
              <span>{event.time}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-900 shrink-0" />
              <span>{event.location}</span>
            </div>
          </div>

          {/* Description */}
          {event.description && (
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              {event.description}
            </p>
          )}

          {/* Photo Gallery (up to 10 photos) */}
          {photos.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Images className="w-4 h-4 text-blue-900" />
                  <span>Event Photo Gallery ({photos.length})</span>
                </h4>
                {photos.length > 1 && (
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {safeIndex + 1} / {photos.length}
                  </span>
                )}
              </div>

              <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-video border border-slate-200">
                <img
                  src={photos[safeIndex]}
                  alt={`${event.title} photo ${safeIndex + 1}`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain bg-slate-950"
                />

                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActivePhotoIndex((prev) => (prev - 1 + photos.length) % photos.length)
                      }
                      aria-label="Previous photo"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-950/70 hover:bg-slate-950 text-white flex items-center justify-center transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePhotoIndex((prev) => (prev + 1) % photos.length)}
                      aria-label="Next photo"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-950/70 hover:bg-slate-950 text-white flex items-center justify-center transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {photos.length > 1 && (
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                  {photos.map((photoUrl, idx) => (
                    <button
                      key={`${photoUrl}-${idx}`}
                      type="button"
                      onClick={() => setActivePhotoIndex(idx)}
                      aria-label={`View photo ${idx + 1}`}
                      className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                        idx === safeIndex
                          ? 'border-blue-900 ring-2 ring-blue-900/20'
                          : 'border-slate-200 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={photoUrl}
                        alt={`Thumbnail ${idx + 1}`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Event Video Highlight (Streams only when opened) */}
          {videoEmbed && (
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Video className="w-4 h-4 text-blue-900" />
                <span>Event Video</span>
              </h4>
              <div className="rounded-2xl overflow-hidden bg-slate-950 aspect-video border border-slate-200">
                {videoEmbed.kind === 'iframe' ? (
                  <iframe
                    src={videoEmbed.src}
                    title={`${event.title} video`}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={videoEmbed.src}
                    controls
                    preload="metadata"
                    playsInline
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 sm:px-6 bg-slate-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 text-slate-700 hover:bg-slate-200/70 rounded-xl font-semibold text-sm transition-colors"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenTour();
            }}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-sm rounded-xl shadow-xs transition-colors"
          >
            RSVP / Book Campus Visit
          </button>
        </div>
      </div>
    </div>
  );
};
