import React, { useState, useEffect } from 'react';
import { NewsCategory, NewsArticle, EventItem } from '../types';
import { getStoredEvents, getStoredNews, syncEventsFromServer } from '../data/adminStore';
import { EventDetailModal } from './modals/EventDetailModal';
import {
  Calendar,
  Clock,
  MapPin,
  Newspaper,
  ArrowRight,
  CheckCircle,
  X,
  Images,
  Video
} from 'lucide-react';

interface NewsAndEventsProps {
  onOpenAdmissions: () => void;
  onOpenTour: () => void;
}

export const NewsAndEvents: React.FC<NewsAndEventsProps> = ({ onOpenTour }) => {
  const [selectedTab, setSelectedTab] = useState<'news' | 'events'>('news');
  const [newsCategory, setNewsCategory] = useState<NewsCategory>('All');
  const [registeredEventId, setRegisteredEventId] = useState<string | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [events, setEvents] = useState<EventItem[]>(() => getStoredEvents());
  const [newsList, setNewsList] = useState<NewsArticle[]>(() => getStoredNews());

  useEffect(() => {
    syncEventsFromServer().then(setEvents);
    const onEventsUpdated = () => setEvents(getStoredEvents());
    const onNewsUpdated = () => setNewsList(getStoredNews());
    window.addEventListener('events_updated', onEventsUpdated);
    window.addEventListener('news_updated', onNewsUpdated);
    return () => {
      window.removeEventListener('events_updated', onEventsUpdated);
      window.removeEventListener('news_updated', onNewsUpdated);
    };
  }, []);

  useEffect(() => {
    if (!selectedArticle) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedArticle(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedArticle]);

  const categories: NewsCategory[] = ['All', 'Academics', 'Campus Life', 'Sports & Arts', 'Admissions'];

  const filteredNews = newsCategory === 'All'
    ? newsList
    : newsList.filter((n) => n.category === newsCategory);

  const handleRegisterEvent = (eventId: string) => {
    setRegisteredEventId(eventId);
    setTimeout(() => {
      setRegisteredEventId(null);
    }, 4000);
  };

  return (
    <section id="events" className="py-12 sm:py-24 bg-slate-50 text-slate-900 font-sans">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-slate-200">
          <div className="space-y-2">
            <span className="inline-block text-xs font-bold text-blue-900 tracking-widest uppercase bg-blue-100/80 px-3.5 py-1 rounded-full border border-blue-200">
              Community & Happenings
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold font-serif text-slate-900 tracking-tight">
              News, Events & Announcements
            </h2>
            <p className="text-sm text-slate-600 max-w-xl">
              Stay connected with Life-Prep Academy's academic achievements, campus events, and admissions updates.
            </p>
          </div>

          {/* Toggle Tab Switcher */}
          <div className="grid grid-cols-2 md:inline-flex bg-slate-200/80 p-1.5 rounded-2xl border border-slate-300/80 shrink-0 w-full md:w-auto">
            <button
              onClick={() => setSelectedTab('news')}
              className={`min-h-[44px] flex items-center justify-center space-x-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                selectedTab === 'news'
                  ? 'bg-blue-900 text-amber-300 shadow-md'
                  : 'text-slate-700 hover:text-blue-950'
              }`}
            >
              <Newspaper className="w-4 h-4 shrink-0" />
              <span>Latest News</span>
            </button>
            <button
              onClick={() => setSelectedTab('events')}
              className={`min-h-[44px] flex items-center justify-center space-x-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                selectedTab === 'events'
                  ? 'bg-blue-900 text-amber-300 shadow-md'
                  : 'text-slate-700 hover:text-blue-950'
              }`}
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span className="truncate">Calendar & Events</span>
            </button>
          </div>
        </div>

        {/* NEWS TAB CONTENT */}
        {selectedTab === 'news' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* News Categories */}
            <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setNewsCategory(cat)}
                  className={`whitespace-nowrap shrink-0 min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                    newsCategory === cat
                      ? 'bg-blue-900 text-amber-300 font-extrabold shadow-sm'
                      : 'bg-white hover:bg-blue-50 text-slate-700 border border-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* News Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
              {filteredNews.map((article) => (
                <article
                  key={article.id}
                  className="bg-white rounded-2xl overflow-hidden border border-slate-200 hover:border-blue-500/80 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-52 sm:h-56 bg-slate-900 overflow-hidden">
                      <img
                        src={article.image}
                        alt={article.title}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-3 left-3 bg-blue-900/90 backdrop-blur-md text-amber-300 text-[10px] font-extrabold px-2.5 py-1 rounded-md uppercase tracking-wider">
                        {article.category}
                      </div>
                    </div>

                    <div className="p-5 sm:p-6 space-y-3">
                      <div className="flex items-center space-x-3 text-xs text-slate-500">
                        <span>{article.date}</span>
                        <span>•</span>
                        <span>{article.readTime}</span>
                      </div>

                      <h3
                        className="text-lg sm:text-xl font-bold font-serif text-slate-900 leading-snug hover:text-blue-900 cursor-pointer"
                        onClick={() => setSelectedArticle(article)}
                      >
                        {article.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {article.excerpt}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 sm:px-6 pb-5 sm:pb-6">
                    <button
                      onClick={() => setSelectedArticle(article)}
                      className="min-h-[40px] text-xs sm:text-sm font-bold text-blue-800 hover:text-blue-950 flex items-center space-x-1"
                    >
                      <span>Read Article</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* EVENTS TAB CONTENT */}
        {selectedTab === 'events' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {events.map((event) => {
                const photoCount = event.photos?.length || 0;
                const hasMedia = photoCount > 0 || Boolean(event.videoUrl);
                return (
                  <div
                    key={event.id}
                    className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 hover:border-blue-500/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-5"
                  >
                    <div className="flex items-start space-x-4">
                      {/* Date Badge */}
                      <div className="w-16 h-16 bg-blue-900 text-white rounded-2xl flex flex-col items-center justify-center shrink-0 border border-blue-800 shadow-md">
                        <span className="text-[10px] font-extrabold text-amber-300 uppercase tracking-wider">
                          {event.month}
                        </span>
                        <span className="text-xl font-extrabold font-serif leading-none mt-0.5">
                          {event.day}
                        </span>
                      </div>

                      {/* Details */}
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-block bg-blue-50 text-blue-900 text-[10px] font-extrabold px-2.5 py-0.5 rounded-md uppercase border border-blue-200">
                            {event.category}
                          </span>
                          {photoCount > 0 && (
                            <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-md border border-amber-200">
                              <Images className="w-3 h-3" />
                              <span>{photoCount} {photoCount === 1 ? 'Photo' : 'Photos'}</span>
                            </span>
                          )}
                          {event.videoUrl && (
                            <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-md border border-slate-200">
                              <Video className="w-3 h-3" />
                              <span>Video</span>
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-bold font-serif text-slate-900">
                          {event.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span className="flex items-center space-x-1">
                            <Clock className="w-3.5 h-3.5 text-blue-700" />
                            <span>{event.time}</span>
                          </span>
                          <span className="flex items-center space-x-1">
                            <MapPin className="w-3.5 h-3.5 text-blue-700" />
                            <span>{event.location}</span>
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 pt-1 leading-relaxed">
                          {event.description}
                        </p>
                      </div>
                    </div>

                    {/* Preview Thumbnails Strip (if photos exist) */}
                    {photoCount > 0 && (
                      <div className="grid grid-cols-5 gap-2">
                        {event.photos!.slice(0, 5).map((url, idx) => (
                          <button
                            key={`${url}-${idx}`}
                            type="button"
                            onClick={() => setSelectedEvent(event)}
                            className="aspect-square rounded-lg overflow-hidden bg-slate-100 border border-slate-200 hover:opacity-90 transition-opacity relative"
                          >
                            <img
                              src={url}
                              alt={`${event.title} photo ${idx + 1}`}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            {idx === 4 && photoCount > 5 && (
                              <span className="absolute inset-0 bg-slate-950/60 text-white text-xs font-bold flex items-center justify-center">
                                +{photoCount - 5}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                      {hasMedia && (
                        <button
                          type="button"
                          onClick={() => setSelectedEvent(event)}
                          className="min-h-[44px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-bold rounded-xl transition-colors"
                        >
                          View Photos & Video
                        </button>
                      )}
                      {registeredEventId === event.id ? (
                        <div className="min-h-[44px] px-4 py-2.5 bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5">
                          <CheckCircle className="w-4 h-4 text-emerald-600" />
                          <span>Registered!</span>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleRegisterEvent(event.id)}
                          className="min-h-[44px] px-5 py-2.5 bg-blue-900 hover:bg-blue-800 text-white text-xs sm:text-sm font-bold rounded-xl shadow transition-colors flex items-center justify-center space-x-1"
                        >
                          <span>RSVP / Register</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Article Reader Bottom Sheet / Modal */}
        {selectedArticle && (
          <div
            onClick={() => setSelectedArticle(null)}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white max-w-2xl w-full rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl border border-slate-200 max-h-[92dvh] sm:max-h-[90dvh] flex flex-col"
            >
              {/* Mobile Drag Handle */}
              <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-slate-900 shrink-0">
                <div className="w-10 h-1 rounded-full bg-white/30" />
              </div>

              <div className="relative h-48 sm:h-64 bg-slate-900 shrink-0">
                <img
                  src={selectedArticle.image}
                  alt={selectedArticle.title}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <button
                  onClick={() => setSelectedArticle(null)}
                  aria-label="Close article"
                  className="absolute top-3 right-3 sm:top-4 sm:right-4 bg-slate-950/80 text-white min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center hover:bg-slate-900 transition-colors shadow-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 sm:p-8 space-y-4 overflow-y-auto overscroll-contain flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-amber-700 font-bold uppercase">
                  <span>{selectedArticle.category}</span>
                  <span>•</span>
                  <span>{selectedArticle.date}</span>
                </div>

                <h3 className="text-xl sm:text-2xl font-bold font-serif text-slate-900">
                  {selectedArticle.title}
                </h3>

                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                  {selectedArticle.content}
                </p>

                <div className="pt-4 border-t border-slate-200 flex justify-end">
                  <button
                    onClick={() => setSelectedArticle(null)}
                    className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold rounded-xl transition-colors"
                  >
                    Close Article
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <EventDetailModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onOpenTour={onOpenTour}
        />
      </div>
    </section>
  );
};
