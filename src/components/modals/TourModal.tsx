import React, { useState, useEffect } from 'react';
import { X, Calendar, MapPin, CheckCircle2, Video, Mail } from 'lucide-react';
import { TourBookingData } from '../../types';
import { useSiteContent } from '../../data/adminStore';

interface TourModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TourModal: React.FC<TourModalProps> = ({ isOpen, onClose }) => {
  const { schoolInfo: SCHOOL_INFO } = useSiteContent();
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tourData, setTourData] = useState<TourBookingData>({
    parentName: '',
    email: '',
    phone: '',
    tourType: 'In-Person',
    preferredDate: '2026-08-18',
    preferredTimeSlot: '10:00 AM – Morning Session',
    gradeOfInterest: 'Secondary School (Grades 6-10)',
    numberOfVisitors: 2,
    specialRequests: ''
  });

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const recipientEmail = SCHOOL_INFO.infoEmail;

  const mailtoSubject = encodeURIComponent(
    `[Life-Prep Campus Visit Inquiry] ${tourData.parentName} - ${tourData.preferredDate}`
  );
  const mailtoBody = encodeURIComponent(
    `Life-Prep Academy Campus Visit Request\n\n` +
    `Parent/Visitor Name: ${tourData.parentName}\n` +
    `Email: ${tourData.email}\n` +
    `Phone: ${tourData.phone}\n` +
    `Visit Type: ${tourData.tourType}\n` +
    `Grade Level of Interest: ${tourData.gradeOfInterest}\n` +
    `Preferred Date: ${tourData.preferredDate}\n` +
    `Time Slot: ${tourData.preferredTimeSlot}\n\n` +
    `Submitted via Life-Prep Academy Website`
  );
  const mailtoUrl = `mailto:${recipientEmail}?subject=${mailtoSubject}&body=${mailtoBody}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'tour', data: tourData })
      });
    } catch {
      // Non-fatal fallback
    } finally {
      setIsSubmitting(false);
      setSubmitted(true);
    }
  };

  const handleReset = () => {
    setSubmitted(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Schedule a Campus Tour"
    >
      <div
        className="bg-white text-slate-900 w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 sm:p-6 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center text-slate-950 shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-bold font-serif text-white truncate">
                Schedule a Campus Tour
              </h3>
              <p className="text-xs text-amber-400 font-medium truncate">
                Life-Prep Academy Lalitpur Campus
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close tour booking modal"
            className="min-h-[44px] min-w-[44px] -mr-2 text-slate-300 hover:text-white rounded-full hover:bg-slate-800 flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto overscroll-contain flex-1">
          {submitted ? (
            <div className="p-6 sm:p-8 text-center space-y-6">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <h4 className="text-2xl font-bold font-serif text-slate-900">
                  Tour Booking Confirmed!
                </h4>
                <p className="text-sm text-slate-600">
                  We look forward to welcoming you to Life-Prep Academy.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left text-sm space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5">
                  <span className="text-slate-500">Directed To</span>
                  <span className="font-bold text-blue-900 break-all">{recipientEmail}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5">
                  <span className="text-slate-500">Tour Type</span>
                  <span className="font-bold text-slate-900">{tourData.tourType}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5">
                  <span className="text-slate-500">Date & Time</span>
                  <span className="font-bold text-slate-900">{tourData.preferredDate} ({tourData.preferredTimeSlot})</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5">
                  <span className="text-slate-500">Confirmation Sent To</span>
                  <span className="font-bold text-slate-900 break-all">{tourData.email}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href={mailtoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-sm rounded-xl shadow transition-colors flex items-center justify-center space-x-2"
                >
                  <Mail className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>Send via Email App</span>
                </a>
                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-slate-900 text-amber-400 font-bold text-sm rounded-xl"
                >
                  Close Window
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 text-sm">
              {/* Tour Type Selector */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTourData({ ...tourData, tourType: 'In-Person' })}
                  className={`p-3.5 min-h-[76px] rounded-2xl border flex flex-col items-center justify-center space-y-1 transition-all ${
                    tourData.tourType === 'In-Person'
                      ? 'bg-slate-900 text-amber-400 border-slate-900 shadow-md'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <MapPin className="w-5 h-5" />
                  <span className="font-bold text-xs sm:text-sm">In-Person Visit</span>
                  <span className="text-[11px] opacity-80">Lalitpur Campus</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTourData({ ...tourData, tourType: 'Virtual 360' })}
                  className={`p-3.5 min-h-[76px] rounded-2xl border flex flex-col items-center justify-center space-y-1 transition-all ${
                    tourData.tourType === 'Virtual 360'
                      ? 'bg-slate-900 text-amber-400 border-slate-900 shadow-md'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <Video className="w-5 h-5" />
                  <span className="font-bold text-xs sm:text-sm">Virtual Tour</span>
                  <span className="text-[11px] opacity-80">Online Walkthrough</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 text-sm">Your Full Name *</label>
                  <input
                    type="text"
                    required
                    value={tourData.parentName}
                    onChange={(e) => setTourData({ ...tourData, parentName: e.target.value })}
                    placeholder="e.g. Suman Gurung"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1 text-sm">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={tourData.email}
                    onChange={(e) => setTourData({ ...tourData, email: e.target.value })}
                    placeholder="parent@example.com"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1 text-sm">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={tourData.phone}
                    onChange={(e) => setTourData({ ...tourData, phone: e.target.value })}
                    placeholder="+977 980 123 4567"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1 text-sm">Grade Level *</label>
                  <select
                    value={tourData.gradeOfInterest}
                    onChange={(e) => setTourData({ ...tourData, gradeOfInterest: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                  >
                    <option>Pre-Primary (Nursery, LKG, UKG)</option>
                    <option>Primary School (Grades 1-5)</option>
                    <option>Secondary School (Grades 6-10)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1 text-sm">Preferred Date *</label>
                  <input
                    type="date"
                    required
                    value={tourData.preferredDate}
                    onChange={(e) => setTourData({ ...tourData, preferredDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1 text-sm">Time Slot *</label>
                  <select
                    value={tourData.preferredTimeSlot}
                    onChange={(e) => setTourData({ ...tourData, preferredTimeSlot: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                  >
                    <option>10:00 AM – Morning Session</option>
                    <option>01:30 PM – Afternoon Session</option>
                    <option>03:30 PM – Post-Class Session</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex flex-col-reverse sm:flex-row items-center justify-between gap-2.5 border-t border-slate-200">
                <p className="text-xs text-slate-500 text-center sm:text-left break-all">
                  Recipient: <strong className="text-slate-700">{recipientEmail}</strong>
                </p>
                <div className="flex flex-col-reverse sm:flex-row gap-2.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-slate-950 font-bold text-sm rounded-xl shadow-md"
                  >
                    {isSubmitting ? 'Confirming...' : 'Confirm Tour Date'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
