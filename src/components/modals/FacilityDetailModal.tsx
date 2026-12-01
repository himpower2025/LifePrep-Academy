import React, { useEffect } from 'react';
import { X, CheckCircle2, ArrowRight } from 'lucide-react';
import { CampusFacility } from '../../types';

interface FacilityDetailModalProps {
  facility: CampusFacility | null;
  onClose: () => void;
  onOpenTour: () => void;
}

export const FacilityDetailModal: React.FC<FacilityDetailModalProps> = ({
  facility,
  onClose,
  onOpenTour,
}) => {
  useEffect(() => {
    if (!facility) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [facility, onClose]);

  if (!facility) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={facility.name}
    >
      <div
        className="bg-white text-slate-900 w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Facility Image Header */}
        <div className="relative h-52 sm:h-64 bg-slate-900 shrink-0">
          <img
            src={facility.image}
            alt={facility.name}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close facility details"
            className="absolute top-3 right-3 min-h-[44px] min-w-[44px] bg-slate-950/80 hover:bg-slate-900 text-white rounded-full flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-4 left-5 right-5 text-white space-y-1">
            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider block">
              {facility.category}
            </span>
            <h3 className="text-xl sm:text-2xl font-bold font-serif text-white">
              {facility.name}
            </h3>
          </div>
        </div>

        {/* Scrollable Content Details */}
        <div className="p-5 sm:p-7 overflow-y-auto overscroll-contain flex-1 space-y-5 text-sm">
          <p className="text-slate-700 leading-relaxed">
            {facility.fullDesc}
          </p>

          <div className="space-y-2.5">
            <h4 className="font-bold text-slate-900 uppercase tracking-wider text-xs border-b border-slate-200 pb-1.5">
              Key Equipment & Features
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {facility.features.map((feat, idx) => (
                <div key={idx} className="flex items-center gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-medium text-slate-800 text-sm">{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky Footer Actions */}
        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-slate-700 hover:bg-slate-200 font-semibold text-sm rounded-xl transition-colors"
          >
            Close
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenTour();
            }}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold text-sm rounded-xl shadow flex items-center justify-center gap-2 transition-colors"
          >
            <span>Book Visit to This Facility</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};
