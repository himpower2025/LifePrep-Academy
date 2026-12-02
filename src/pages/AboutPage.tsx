import React, { useState, useEffect } from 'react';
import {
  Quote,
  Award,
  CheckCircle,
  Sparkles,
  BookOpen,
  MapPin,
  Phone,
  Mail,
  Users,
  Building,
  GraduationCap,
  ArrowRight,
  HeartHandshake
} from 'lucide-react';
import { useSiteContent } from '../data/adminStore';

interface AboutPageProps {
  initialSubTab?: string;
  onOpenAdmissions: () => void;
  onOpenTour: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({
  initialSubTab = 'principal',
  onOpenAdmissions,
  onOpenTour,
}) => {
  const {
    schoolInfo: SCHOOL_INFO,
    headOfSchool: HEAD_OF_SCHOOL_MESSAGE,
    educationalPillars: EDUCATIONAL_PILLARS
  } = useSiteContent();
  const [activeTab, setActiveTab] = useState<string>(initialSubTab);

  useEffect(() => {
    if (initialSubTab) {
      setActiveTab(initialSubTab);
    }
  }, [initialSubTab]);

  return (
    <div className="space-y-12 pb-16">
      {/* Page Header Banner */}
      <section className="bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-950 text-white py-12 sm:py-16 border-b border-blue-900">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="text-xs font-semibold text-blue-100 flex items-center space-x-2">
            <span>Home</span>
            <span>/</span>
            <span className="text-amber-300 font-bold">About Us</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-serif tracking-tight text-white">
            About {SCHOOL_INFO.name}
          </h1>

          <p className="text-sm sm:text-base text-blue-50 max-w-2xl leading-relaxed font-normal">
            Founded in {SCHOOL_INFO.established} in {SCHOOL_INFO.location}, {SCHOOL_INFO.shortName} provides progressive, constructivist K-10 education dedicated to "{SCHOOL_INFO.motto}"
          </p>
        </div>
      </section>

      {/* Navigation Sub-Tabs */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex overflow-x-auto no-scrollbar border-b border-slate-200 gap-5 sm:gap-6 -mx-4 px-4 sm:mx-0 sm:px-0">
          <button
            onClick={() => setActiveTab('principal')}
            className={`whitespace-nowrap shrink-0 min-h-[44px] pb-3 pt-1 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
              activeTab === 'principal'
                ? 'border-blue-900 text-blue-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Principal's Message & Leadership
          </button>

          <button
            onClick={() => setActiveTab('philosophy')}
            className={`whitespace-nowrap shrink-0 min-h-[44px] pb-3 pt-1 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
              activeTab === 'philosophy'
                ? 'border-blue-900 text-blue-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Constructivist Educational Pedagogy
          </button>

          <button
            onClick={() => setActiveTab('facts')}
            className={`whitespace-nowrap shrink-0 min-h-[44px] pb-3 pt-1 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
              activeTab === 'facts'
                ? 'border-blue-900 text-blue-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            School Accreditations & Fast Facts
          </button>
        </div>
      </div>

      {/* Main Tab Content */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        {activeTab === 'principal' && (
          <div className="space-y-10 sm:space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              {/* Left Column: Portrait */}
              <div className="lg:col-span-4 space-y-5 sm:space-y-6">
                <div className="rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl border border-slate-200 bg-white">
                  <img
                    src={HEAD_OF_SCHOOL_MESSAGE.image}
                    alt={HEAD_OF_SCHOOL_MESSAGE.name}
                    className="w-full h-72 sm:h-80 lg:h-[380px] object-cover object-top"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (target.src.endsWith('/principal.png')) {
                        target.src = '/pricipal.png';
                      } else {
                        target.src = HEAD_OF_SCHOOL_MESSAGE.fallbackImage;
                      }
                    }}
                  />
                  <div className="p-5 bg-blue-900 text-white">
                    <h2 className="text-lg font-bold font-serif text-amber-300">
                      {HEAD_OF_SCHOOL_MESSAGE.name}
                    </h2>
                    <p className="text-xs text-blue-100 font-medium">{HEAD_OF_SCHOOL_MESSAGE.title}</p>
                    <p className="text-[11px] text-blue-100 font-normal mt-1">{HEAD_OF_SCHOOL_MESSAGE.degree}</p>
                  </div>
                </div>

                <a
                  href="https://maps.app.goo.gl/9TE3ZoXT1NNTFqvt8"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block bg-blue-50 p-5 rounded-2xl border border-blue-200 space-y-2 hover:bg-blue-100/60 transition-colors group/loc"
                >
                  <p className="text-xs font-bold text-blue-950 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-600 group-hover/loc:scale-110 transition-transform" />
                    Campus Location
                  </p>
                  <p className="text-xs sm:text-sm text-slate-700 underline decoration-blue-300 underline-offset-2">{SCHOOL_INFO.fullAddress}</p>
                  <p className="text-xs sm:text-sm text-blue-900 font-semibold pt-1">📞 {SCHOOL_INFO.phone}</p>
                  <p className="text-xs sm:text-sm text-blue-900 font-semibold break-all">✉️ {SCHOOL_INFO.email}</p>
                </a>
              </div>

              {/* Right Column: Full Statement */}
              <div className="lg:col-span-8 space-y-6">
                <div className="bg-amber-50 border-l-4 border-amber-500 p-5 sm:p-6 rounded-r-2xl space-y-2">
                  <Quote className="w-7 h-7 sm:w-8 sm:h-8 text-amber-600 opacity-60" />
                  <p className="text-base sm:text-lg font-serif italic text-slate-900 leading-relaxed font-semibold">
                    "{HEAD_OF_SCHOOL_MESSAGE.quote}"
                  </p>
                </div>

                <div className="prose prose-slate max-w-none text-slate-700 space-y-4 text-sm sm:text-base leading-relaxed">
                  {HEAD_OF_SCHOOL_MESSAGE.message
                    .split(/\n\s*\n/)
                    .filter((para) => para.trim().length > 0)
                    .map((para, idx) => (
                      <p key={idx}>{para.trim()}</p>
                    ))}
                </div>

                <div className="pt-4 flex flex-col sm:flex-row gap-3 border-t border-slate-200">
                  <button
                    onClick={onOpenTour}
                    className="min-h-[44px] px-6 py-3 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow transition-colors flex items-center justify-center space-x-2"
                  >
                    <span>Schedule Campus Visit</span>
                    <ArrowRight className="w-4 h-4 text-amber-400" />
                  </button>

                  <button
                    onClick={onOpenAdmissions}
                    className="min-h-[44px] px-6 py-3 bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold text-xs sm:text-sm rounded-xl shadow transition-colors flex items-center justify-center"
                  >
                    Request Admission Info
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'philosophy' && (
          <div className="space-y-8 sm:space-y-10">
            <div className="max-w-3xl space-y-3">
              <span className="inline-block text-xs font-bold text-blue-900 uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                Educational Philosophy
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-serif text-slate-900">
                Progressive & Constructivist Learning Model
              </h2>
              <p className="text-slate-600 text-sm leading-relaxed">
                LifePrep Academy embraces progressivism—viewing the student as a whole child who learns best through active experiment, story-based inquiry, and project-based problem solving.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
              {EDUCATIONAL_PILLARS.map((pillar) => (
                <div key={pillar.id} className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                  <div className="w-12 h-12 bg-blue-900 text-amber-300 rounded-xl flex items-center justify-center font-bold">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold font-serif text-slate-900">{pillar.title}</h3>
                    <p className="text-xs font-semibold text-blue-900 mt-0.5">{pillar.subtitle}</p>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {pillar.description}
                  </p>
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    {pillar.highlights.map((h, i) => (
                      <div key={i} className="flex items-start space-x-2 text-xs font-semibold text-slate-700">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'facts' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-6 space-y-6">
                <h2 className="text-2xl font-bold font-serif text-slate-900">
                  School Accreditation & Approvals
                </h2>
                <div className="space-y-3">
                  {SCHOOL_INFO.accreditations.map((acc, idx) => (
                    <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-3">
                      <Award className="w-5 h-5 text-blue-900 shrink-0" />
                      <span className="text-xs sm:text-sm font-bold text-slate-800">{acc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 bg-slate-50 p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4">
                <h3 className="text-lg font-bold font-serif text-slate-900">Key Institutional Profile</h3>
                <div className="space-y-1 text-xs sm:text-sm text-slate-700">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-0.5 sm:gap-4 py-2.5 border-b border-slate-200">
                    <span className="font-semibold text-slate-500">Established Year:</span>
                    <span className="font-bold text-slate-900 sm:text-right">{SCHOOL_INFO.established}</span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-0.5 sm:gap-4 py-2.5 border-b border-slate-200">
                    <span className="font-semibold text-slate-500">Institution Code (IEMIS):</span>
                    <span className="font-bold text-slate-900 sm:text-right">2081 Report Registered</span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-0.5 sm:gap-4 py-2.5 border-b border-slate-200">
                    <span className="font-semibold text-slate-500">Academic Levels Offered:</span>
                    <span className="font-bold text-slate-900 sm:text-right">ECD (Nursery, LKG, UKG) to Grade 10</span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-0.5 sm:gap-4 py-2.5 border-b border-slate-200">
                    <span className="font-semibold text-slate-500">School Type:</span>
                    <span className="font-bold text-slate-900 sm:text-right">Co-Educational Day School</span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-0.5 sm:gap-4 py-2.5 border-b border-slate-200">
                    <span className="font-semibold text-slate-500">Location:</span>
                    <span className="font-bold text-slate-900 sm:text-right">Lalitpur-13, Nepal</span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-0.5 sm:gap-4 py-2.5">
                    <span className="font-semibold text-slate-500">Board Examination:</span>
                    <span className="font-bold text-slate-900 sm:text-right">Grade 10 Secondary Education Examination (SEE)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
