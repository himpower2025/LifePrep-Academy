import React, { useState, useEffect } from 'react';
import { X, Search, ArrowRight } from 'lucide-react';
import { SEARCH_INDEX } from '../../data/schoolData';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigatePage: (page: string, subTab?: string) => void;
  onOpenTyping?: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onNavigatePage,
  onOpenTyping,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const results = query.trim() === ''
    ? SEARCH_INDEX
    : SEARCH_INDEX.filter(
        (item) =>
          item.title.toLowerCase().includes(query.toLowerCase()) ||
          item.category.toLowerCase().includes(query.toLowerCase()) ||
          item.description.toLowerCase().includes(query.toLowerCase())
      );

  const handleSelectResult = (sectionId: string) => {
    if (sectionId === 'hero') onNavigatePage('home');
    else if (sectionId === 'head-message') onNavigatePage('about', 'principal');
    else if (sectionId === 'pillars') onNavigatePage('about', 'philosophy');
    else if (sectionId === 'academics') onNavigatePage('academics');
    else if (sectionId === 'facilities') onNavigatePage('campus-life', 'facilities');
    else if (sectionId === 'events') onNavigatePage('campus-life', 'news');
    else if (sectionId === 'articles') onNavigatePage('articles', 'all');
    else if (sectionId === 'typing') {
      onClose();
      if (onOpenTyping) onOpenTyping();
      return;
    } else onNavigatePage('home');

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-start justify-center p-3 sm:p-4 pt-10 sm:pt-20"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search school website"
    >
      <div
        className="bg-white text-slate-900 max-w-xl w-full rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Bar Input */}
        <div className="p-3.5 sm:p-4 bg-slate-900 flex items-center gap-3 border-b border-slate-800 shrink-0">
          <Search className="w-5 h-5 text-amber-400 shrink-0" />
          <input
            type="text"
            autoFocus
            placeholder="Search programs, admissions, labs, events..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-white placeholder-slate-400 text-base sm:text-sm focus:outline-none min-w-0"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="min-h-[44px] min-w-[44px] -mr-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Results Feed */}
        <div className="p-4 overflow-y-auto overscroll-contain space-y-2 flex-1">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
            {results.length} Result{results.length !== 1 ? 's' : ''}
          </p>

          {results.length === 0 ? (
            <div className="text-center py-10 text-sm text-slate-500">
              No matching information found. Try "Admissions", "STEM", "Academics", or "Nursery".
            </div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectResult(item.sectionId)}
                className="w-full text-left p-3.5 bg-slate-50 hover:bg-amber-50 rounded-2xl border border-slate-200 hover:border-amber-400 transition-colors flex items-center justify-between group gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <span className="text-xs font-bold text-amber-800">
                    {item.category}
                  </span>
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-amber-900">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {item.description}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 group-hover:translate-x-1 transition-all shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
