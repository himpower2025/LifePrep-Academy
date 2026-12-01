import React, { useEffect } from 'react';
import {
  Keyboard,
  X,
  ExternalLink,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import { TYPING_RESOURCES, TYPING_QUICK_TIPS, TypingResource } from '../../data/typingData';

interface TypingPracticeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TypingPracticeModal: React.FC<TypingPracticeModalProps> = ({
  isOpen,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="English Typing Practice"
    >
      <div
        className="bg-white text-slate-900 w-full sm:max-w-3xl rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white px-5 py-4 sm:px-6 sm:py-5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="p-2 bg-amber-400/20 text-amber-300 rounded-xl border border-amber-400/30 shrink-0">
              <Keyboard className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <h2 className="text-base sm:text-xl font-bold font-serif text-white truncate">
                  English Typing Practice
                </h2>
                <span className="hidden sm:inline-flex items-center space-x-1 text-[10px] font-extrabold uppercase bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-400/30 shrink-0">
                  <ShieldCheck className="w-3 h-3" />
                  <span>No Login Needed</span>
                </span>
              </div>
              <p className="text-xs text-blue-200 mt-0.5 truncate">
                Select a free platform to start practicing instantly.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -mr-2 text-blue-100 hover:text-white hover:bg-white/15 rounded-full flex items-center justify-center transition-colors shrink-0"
            aria-label="Close typing practice modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Resource Cards Grid */}
        <div className="p-4 sm:p-5 overflow-y-auto overscroll-contain flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {TYPING_RESOURCES.map((resource: TypingResource) => (
              <div
                key={resource.id}
                className="bg-slate-50 hover:bg-white rounded-xl border border-slate-200 hover:border-blue-400 p-4 flex flex-col justify-between space-y-3 transition-all shadow-2xs hover:shadow-sm group"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className="text-blue-900">{resource.targetLevel}</span>
                    <span className="text-amber-800">{resource.badge}</span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-900 transition-colors">
                    {resource.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-600 leading-snug">
                    {resource.shortDesc}
                  </p>
                </div>

                <a
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] py-2 px-3 bg-blue-900 hover:bg-blue-800 text-amber-300 font-bold text-sm rounded-xl transition-colors flex items-center justify-center space-x-1.5 shadow-2xs"
                >
                  <span>Start Practice</span>
                  <ExternalLink className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                </a>
              </div>
            ))}
          </div>
        </div>

        {/* Sticky Footer with Quick Tips & Easy Close */}
        <div className="bg-slate-100 px-4 sm:px-5 py-3.5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 shrink-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="font-bold text-slate-900 flex items-center space-x-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Tips:</span>
            </span>
            {TYPING_QUICK_TIPS.map((tip, idx) => (
              <span key={idx} className="text-slate-600 font-medium">
                · {tip}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm rounded-xl transition-colors shrink-0"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
