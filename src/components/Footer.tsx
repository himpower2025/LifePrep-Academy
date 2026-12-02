import React, { useState, useEffect } from 'react';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  ExternalLink,
  Keyboard,
  X
} from 'lucide-react';
import { useSiteContent } from '../data/adminStore';

interface FooterProps {
  onOpenAdmissions: () => void;
  onOpenTour: () => void;
  onNavigatePage: (page: string, subTab?: string) => void;
  onOpenTyping: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigatePage,
  onOpenTyping,
}) => {
  const { schoolInfo: SCHOOL_INFO } = useSiteContent();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  useEffect(() => {
    if (!showPrivacyModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowPrivacyModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showPrivacyModal]);

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    setNewsletterSubscribed(true);
    setNewsletterEmail('');
    setTimeout(() => {
      setNewsletterSubscribed(false);
    }, 4000);
  };

  const handlePageClick = (page: string, subTab?: string) => {
    onNavigatePage(page, subTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="footer" className="bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-950 text-blue-100 font-sans pt-12 sm:pt-16 pb-8 border-t border-blue-800/80">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
        {/* Top Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10 pb-10 sm:pb-12 border-b border-blue-800/80">
          {/* Column 1: School Identity */}
          <div className="sm:col-span-2 lg:col-span-2 space-y-4">
            <button
              type="button"
              onClick={() => handlePageClick('home')}
              className="flex items-center space-x-3 text-left group"
            >
              <div className="w-11 h-11 bg-white rounded-xl flex items-center justify-center shadow-lg p-1 overflow-hidden border border-blue-800 shrink-0">
                <img
                  src={SCHOOL_INFO.logoUrl}
                  alt="Life-Prep Academy Logo"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <div>
                <span className="text-xl font-bold font-serif text-white tracking-tight block group-hover:text-amber-200 transition-colors">
                  Life-Prep Academy
                </span>
                <p className="text-[11px] text-amber-300 font-bold">
                  Lalitpur, Nepal
                </p>
              </div>
            </button>

            <p className="text-xs sm:text-sm text-blue-50 leading-relaxed max-w-sm font-normal">
              "{SCHOOL_INFO.motto}." Providing progressive, value-based education from ECD to Grade 10 in Lalitpur.
            </p>

            <div className="space-y-1.5 text-xs sm:text-sm text-blue-50 font-medium pt-1">
              <a
                href="https://maps.app.goo.gl/9TE3ZoXT1NNTFqvt8"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start space-x-2.5 py-1 hover:text-amber-300 transition-colors group/map"
              >
                <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-0.5 group-hover/map:scale-110 transition-transform" />
                <span>{SCHOOL_INFO.fullAddress}</span>
              </a>
              <div className="flex items-center space-x-2.5 py-1">
                <Phone className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="flex flex-wrap items-center gap-x-1.5">
                  <a href={`tel:${SCHOOL_INFO.phone.replace(/\s+/g, '')}`} className="hover:text-amber-300 transition-colors">
                    {SCHOOL_INFO.phone}
                  </a>
                  <span>/</span>
                  <a href={`tel:${SCHOOL_INFO.secondaryPhone.replace(/\s+/g, '')}`} className="hover:text-amber-300 transition-colors">
                    {SCHOOL_INFO.secondaryPhone}
                  </a>
                </div>
              </div>
              <a
                href={`mailto:${SCHOOL_INFO.infoEmail}`}
                className="flex items-center space-x-2.5 py-1 hover:text-amber-300 transition-colors"
              >
                <Mail className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="break-all">{SCHOOL_INFO.infoEmail}</span>
              </a>
              <p className="flex items-center space-x-2.5 py-1">
                <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{SCHOOL_INFO.workingHours}</span>
              </p>
            </div>
          </div>

          {/* Column 2: Academics & Divisions */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider font-serif">
              Academic Divisions
            </h4>
            <ul className="space-y-1 text-xs sm:text-sm text-blue-50 font-medium">
              <li>
                <button
                  onClick={() => handlePageClick('academics', 'pre-primary')}
                  className="py-1.5 text-left hover:text-amber-300 transition-colors inline-flex items-center min-h-[36px]"
                >
                  Pre-Primary (Nursery, LKG, UKG)
                </button>
              </li>
              <li>
                <button
                  onClick={() => handlePageClick('academics', 'primary')}
                  className="py-1.5 text-left hover:text-amber-300 transition-colors inline-flex items-center min-h-[36px]"
                >
                  Primary School (Grades 1–5)
                </button>
              </li>
              <li>
                <button
                  onClick={() => handlePageClick('academics', 'secondary')}
                  className="py-1.5 text-left hover:text-amber-300 transition-colors inline-flex items-center min-h-[36px]"
                >
                  Secondary School (Grades 6–10)
                </button>
              </li>
              <li>
                <button
                  onClick={() => handlePageClick('about', 'philosophy')}
                  className="py-1.5 text-left hover:text-amber-300 transition-colors inline-flex items-center min-h-[36px]"
                >
                  Constructivist Pedagogy
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Quick Portals & Visit */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider font-serif">
              Student & Admissions
            </h4>
            <ul className="space-y-1 text-xs sm:text-sm text-blue-50 font-medium">
              <li>
                <button
                  onClick={onOpenTyping}
                  className="py-1.5 text-left text-amber-300 hover:text-amber-200 font-bold inline-flex items-center space-x-1.5 transition-colors group min-h-[36px]"
                >
                  <Keyboard className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform shrink-0" />
                  <span>English Typing Practice (Free)</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => handlePageClick('admissions', 'process')}
                  className="py-1.5 text-left hover:text-amber-300 transition-colors font-semibold inline-flex items-center min-h-[36px]"
                >
                  5-Step Application Process
                </button>
              </li>
              <li>
                <button
                  onClick={() => handlePageClick('admissions', 'tour')}
                  className="py-1.5 text-left hover:text-amber-300 transition-colors inline-flex items-center min-h-[36px]"
                >
                  Schedule Campus Visit
                </button>
              </li>
              <li>
                <button
                  onClick={() => handlePageClick('campus-life', 'news')}
                  className="py-1.5 text-left hover:text-amber-300 transition-colors inline-flex items-center min-h-[36px]"
                >
                  School Calendar & Events
                </button>
              </li>
              <li>
                <button
                  onClick={() => handlePageClick('campus-life', 'facilities')}
                  className="py-1.5 text-left hover:text-amber-300 transition-colors inline-flex items-center min-h-[36px]"
                >
                  Campus Facilities & STEM Hub
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Newsletter & Map Preview */}
          <div className="sm:col-span-2 lg:col-span-1 space-y-4">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider font-serif">
              Stay Connected
            </h4>
            <p className="text-xs sm:text-sm text-blue-50 font-normal">
              Subscribe for monthly academic updates, admissions announcements, and student features.
            </p>

            <form onSubmit={handleNewsletterSubmit} className="space-y-2 max-w-sm">
              <div className="flex items-center gap-2">
                <input
                  type="email"
                  required
                  placeholder="Enter your email address"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  className="w-full bg-blue-900/80 border border-blue-700/80 rounded-xl px-3.5 py-2.5 min-h-[44px] text-base sm:text-xs text-white placeholder-blue-200/50 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  aria-label="Subscribe to newsletter"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center bg-amber-400 text-slate-950 rounded-xl hover:bg-amber-300 transition-colors font-bold shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>

              {newsletterSubscribed && (
                <div className="flex items-center space-x-1.5 text-xs text-emerald-400 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Subscribed successfully!</span>
                </div>
              )}
            </form>

            <a
              href="https://maps.app.goo.gl/9TE3ZoXT1NNTFqvt8"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 text-xs sm:text-sm text-amber-300 hover:underline pt-1 font-medium min-h-[36px]"
            >
              <span>View LPA Campus on Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>
        </div>

        {/* Bottom Legal & Accreditations Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-blue-100 font-medium pt-2 text-center sm:text-left">
          <p>© 2022 Life-Prep Academy (LPA Nepal). All Rights Reserved.</p>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
            <button
              onClick={() => setShowPrivacyModal(true)}
              className="hover:text-amber-300 transition-colors py-1 min-h-[36px]"
            >
              Privacy Policy & Terms
            </button>
            <span className="hidden sm:inline">•</span>
            <button
              onClick={() => handlePageClick('admin')}
              className="text-amber-300 hover:text-amber-200 font-bold underline flex items-center space-x-1 py-1 min-h-[36px]"
            >
              <span>School Admin Portal</span>
            </button>
            <span className="hidden sm:inline">•</span>
            <span className="text-white font-semibold">Govt. Approved School (IEMIS 2081)</span>
          </div>
        </div>
      </div>

      {/* Privacy Policy Bottom Sheet / Modal */}
      {showPrivacyModal && (
        <div
          onClick={() => setShowPrivacyModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-blue-900 text-white max-w-lg w-full rounded-t-3xl sm:rounded-2xl border border-blue-700/80 shadow-2xl max-h-[85dvh] flex flex-col overflow-hidden"
          >
            {/* Mobile Drag Indicator */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/30" />
            </div>

            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto overscroll-contain">
              <div className="flex items-start justify-between gap-3">
                <h3 id="privacy-modal-title" className="text-lg font-bold font-serif text-amber-300">
                  Privacy & Safeguarding Statement
                </h3>
                <button
                  onClick={() => setShowPrivacyModal(false)}
                  aria-label="Close privacy statement"
                  className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 flex items-center justify-center text-blue-100 hover:text-white hover:bg-blue-800 rounded-full transition-colors shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-blue-50 leading-relaxed font-normal">
                Life-Prep Academy is committed to protecting the privacy, safety, and personal data of our students, parents, and website visitors. All information gathered through online inquiry forms is processed securely and used exclusively for academic and admissions communication.
              </p>
              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setShowPrivacyModal(false)}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm rounded-xl shadow-md transition-colors"
                >
                  Close Statement
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
