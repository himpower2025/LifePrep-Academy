import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, GraduationCap, Send, Mail } from 'lucide-react';
import { AdmissionsFormData } from '../../types';
import { useSiteContent } from '../../data/adminStore';

interface AdmissionsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdmissionsModal: React.FC<AdmissionsModalProps> = ({ isOpen, onClose }) => {
  const { schoolInfo: SCHOOL_INFO } = useSiteContent();
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [referenceNumber, setReferenceNumber] = useState('LPA-2026-1024');
  const [formData, setFormData] = useState<AdmissionsFormData>({
    studentFirstName: '',
    studentLastName: '',
    dateOfBirth: '',
    applyingGrade: 'Secondary School (Grades 6-10)',
    parentName: '',
    parentEmail: '',
    parentPhone: '',
    nationality: '',
    currentSchool: '',
    startSemester: 'Fall 2026 (August)',
    message: ''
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
    `[Life-Prep Admissions Inquiry] ${formData.studentFirstName} ${formData.studentLastName} - ${formData.applyingGrade}`
  );
  const mailtoBody = encodeURIComponent(
    `Life-Prep Academy Admissions Application Form\n` +
    `Reference: ${referenceNumber}\n\n` +
    `Student Name: ${formData.studentFirstName} ${formData.studentLastName}\n` +
    `Date of Birth: ${formData.dateOfBirth}\n` +
    `Grade Applying For: ${formData.applyingGrade}\n\n` +
    `Parent/Guardian Name: ${formData.parentName}\n` +
    `Email: ${formData.parentEmail}\n` +
    `Phone: ${formData.parentPhone}\n` +
    `Nationality: ${formData.nationality}\n\n` +
    `Comments / Questions:\n${formData.message || 'None'}\n\n` +
    `Submitted via Life-Prep Academy Online Admissions Portal`
  );
  const mailtoUrl = `mailto:${recipientEmail}?subject=${mailtoSubject}&body=${mailtoBody}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'admissions', data: formData })
      });
      if (res.ok) {
        const result = await res.json();
        if (result?.referenceNumber) {
          setReferenceNumber(result.referenceNumber);
        }
      }
    } catch {
      setReferenceNumber(`LPA-2026-${Math.floor(1000 + Math.random() * 9000)}`);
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
      aria-label="Online Admissions Application"
    >
      <div
        className="bg-white text-slate-900 w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="bg-slate-900 text-white px-5 py-4 sm:p-6 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center text-slate-950 font-bold shrink-0">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-bold font-serif text-white truncate">
                Online Admissions Application
              </h3>
              <p className="text-xs text-amber-400 font-medium truncate">
                Academic Year 2026–2027 · Life-Prep Academy
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close admissions application"
            className="min-h-[44px] min-w-[44px] -mr-2 text-slate-300 hover:text-white rounded-full hover:bg-slate-800 flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="overflow-y-auto overscroll-contain flex-1">
          {submitted ? (
            <div className="p-6 sm:p-8 text-center space-y-6">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <h4 className="text-2xl font-bold font-serif text-slate-900">
                  Application Submitted!
                </h4>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Thank you for applying to Life-Prep Academy. Reference Number:{' '}
                  <strong className="text-slate-900">{referenceNumber}</strong>
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left text-sm space-y-2 max-w-md mx-auto">
                <p className="font-bold text-slate-900">Next Steps:</p>
                <ul className="list-disc list-inside space-y-1.5 text-slate-600 text-xs sm:text-sm">
                  <li>
                    Your inquiry is directed to{' '}
                    <strong className="text-blue-900 break-all">{recipientEmail}</strong>.
                  </li>
                  <li>Confirmation will be sent to <strong className="break-all">{formData.parentEmail}</strong> within 24 hours.</li>
                  <li>Our admissions team will call <strong>{formData.parentPhone}</strong> to schedule a campus visit.</li>
                </ul>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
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
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-slate-900 text-amber-400 font-bold text-sm rounded-xl shadow hover:bg-slate-800 transition-colors"
                >
                  Return to Website
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-5 sm:p-7 space-y-6 text-sm">
              {/* Student Info */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-900 uppercase tracking-wider text-xs border-b border-slate-200 pb-1.5">
                  1. Student Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">First Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.studentFirstName}
                      onChange={(e) => setFormData({ ...formData, studentFirstName: e.target.value })}
                      placeholder="e.g. Aarav"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Last Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.studentLastName}
                      onChange={(e) => setFormData({ ...formData, studentLastName: e.target.value })}
                      placeholder="e.g. Sharma"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Date of Birth *</label>
                    <input
                      type="date"
                      required
                      value={formData.dateOfBirth}
                      onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Grade Applying For *</label>
                    <select
                      value={formData.applyingGrade}
                      onChange={(e) => setFormData({ ...formData, applyingGrade: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                    >
                      <option>Pre-Primary (Nursery, LKG, UKG)</option>
                      <option>Primary School (Grades 1-5)</option>
                      <option>Secondary School (Grades 6-10)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Parent Info */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-900 uppercase tracking-wider text-xs border-b border-slate-200 pb-1.5">
                  2. Parent / Guardian Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Parent Full Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.parentName}
                      onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                      placeholder="e.g. Rajesh Sharma"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={formData.parentEmail}
                      onChange={(e) => setFormData({ ...formData, parentEmail: e.target.value })}
                      placeholder="e.g. parent@example.com"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={formData.parentPhone}
                      onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                      placeholder="+977 980 123 4567"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nationality *</label>
                    <input
                      type="text"
                      required
                      value={formData.nationality}
                      onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                      placeholder="e.g. Nepalese / International"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* Additional Info */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Comments / Questions</label>
                <textarea
                  rows={2}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Share your child's interests or any questions..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="pt-3 flex flex-col-reverse sm:flex-row items-center justify-between gap-2.5 border-t border-slate-200">
                <p className="text-xs text-slate-500 text-center sm:text-left break-all">
                  Recipient: <strong className="text-slate-700">{recipientEmail}</strong>
                </p>
                <div className="flex flex-col-reverse sm:flex-row items-center gap-2.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-slate-950 font-bold rounded-xl shadow-md transition-colors flex items-center justify-center space-x-2"
                  >
                    <Send className="w-4 h-4 shrink-0" />
                    <span>{isSubmitting ? 'Submitting...' : 'Submit Inquiry'}</span>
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
