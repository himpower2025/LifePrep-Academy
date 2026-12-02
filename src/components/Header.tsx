import React, { useState, useEffect } from 'react';
import {
  Phone,
  Mail,
  MapPin,
  Search,
  Menu,
  X,
  ChevronDown,
  GraduationCap,
  Calendar,
  Users,
  Sparkles,
  ArrowRight,
  BookOpen,
  Award,
  Building2,
  FileText,
  ShieldCheck,
  PenTool,
  Keyboard
} from 'lucide-react';
import { useSiteContent } from '../data/adminStore';

interface HeaderProps {
  currentPage: string;
  onNavigatePage: (page: string, subTab?: string) => void;
  onOpenAdmissions: () => void;
  onOpenTour: () => void;
  onOpenSearch: () => void;
  onOpenTyping: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentPage,
  onNavigatePage,
  onOpenAdmissions,
  onOpenTour,
  onOpenSearch,
  onOpenTyping,
}) => {
  const { schoolInfo: SCHOOL_INFO } = useSiteContent();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [mobileAccordion, setMobileAccordion] = useState<string | null>(null);
  const dropdownTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = (name: string) => {
    if (dropdownTimeoutRef.current) {
      clearTimeout(dropdownTimeoutRef.current);
      dropdownTimeoutRef.current = null;
    }
    setActiveDropdown(name);
  };

  const handleMouseLeave = () => {
    if (dropdownTimeoutRef.current) {
      clearTimeout(dropdownTimeoutRef.current);
    }
    dropdownTimeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 150);
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavSelection = (page: string, subTab?: string) => {
    onNavigatePage(page, subTab);
    setActiveDropdown(null);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 w-full font-sans transition-all duration-300">
      {/* Utility Top Bar */}
      <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white font-medium text-xs py-2 px-4 sm:px-6 lg:px-8 border-b border-blue-800/60 hidden md:block">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-4 px-2 sm:px-4">
          <div className="flex items-center space-x-6">
            <a href={`tel:${SCHOOL_INFO.phone}`} className="flex items-center space-x-1.5 hover:text-amber-300 transition-colors">
              <Phone className="w-3.5 h-3.5 text-amber-400" />
              <span>{SCHOOL_INFO.phone}</span>
            </a>
            <a href={`mailto:${SCHOOL_INFO.infoEmail}`} className="flex items-center space-x-1.5 hover:text-amber-300 transition-colors">
              <Mail className="w-3.5 h-3.5 text-amber-400" />
              <span>{SCHOOL_INFO.infoEmail}</span>
            </a>
            <a
              href="https://maps.app.goo.gl/9TE3ZoXT1NNTFqvt8"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1.5 text-blue-50 hover:text-amber-300 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-amber-400" />
              <span>Lalitpur, Kathmandu Valley</span>
            </a>
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={onOpenTyping}
              className="bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 px-2.5 py-0.5 rounded-full font-bold text-[10px] tracking-wide uppercase border border-amber-400/40 flex items-center space-x-1.5 transition-all shadow-2xs"
              title="Free English Typing Practice for Students (No Login Required)"
            >
              <Keyboard className="w-3.5 h-3.5 text-amber-300" />
              <span>English Typing (Free)</span>
            </button>
            <span className="text-blue-800/80">|</span>
            <button
              onClick={() => handleNavSelection('campus-life', 'news')}
              className="text-blue-100 hover:text-amber-300 transition-colors flex items-center space-x-1"
            >
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>Events Calendar</span>
            </button>
            <span className="text-blue-800/80">|</span>
            <button
              onClick={onOpenTour}
              className="text-blue-100 hover:text-amber-300 transition-colors flex items-center space-x-1"
            >
              <Users className="w-3.5 h-3.5 text-amber-400" />
              <span>Book Campus Visit</span>
            </button>
            <span className="text-blue-800/80">|</span>
            <button
              onClick={() => handleNavSelection('admin')}
              className="bg-blue-800/60 hover:bg-blue-700/60 text-blue-200 px-2.5 py-0.5 rounded-full font-bold text-[10px] tracking-wide uppercase border border-blue-700/50 flex items-center space-x-1 transition-all"
              title="School Admin Portal (Popups & Academic Calendar)"
            >
              <ShieldCheck className="w-3 h-3 text-amber-300" />
              <span>Admin Portal</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <nav
        className={`w-full transition-all duration-300 ${
          isScrolled
            ? 'bg-white/95 backdrop-blur-md shadow-lg py-2.5 border-b border-blue-100 text-slate-800'
            : 'bg-white text-slate-900 py-3 border-b border-slate-200'
        }`}
      >
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Logo & School Branding */}
          <div
            onClick={() => handleNavSelection('home')}
            className="flex items-center space-x-2.5 sm:space-x-3 cursor-pointer group min-w-0"
          >
            <div className="relative w-10 h-10 sm:w-11 sm:h-11 bg-white rounded-xl p-1 border border-blue-200 shadow-md shadow-blue-900/10 group-hover:scale-105 transition-transform duration-300 flex items-center justify-center overflow-hidden shrink-0">
              <img
                src={SCHOOL_INFO.logoUrl}
                alt="Life-Prep Academy Logo"
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
            <div className="min-w-0">
              <span className="text-lg sm:text-xl font-bold tracking-tight text-blue-950 font-serif block truncate">
                {SCHOOL_INFO.shortName}
              </span>
              <p className="text-[11px] text-blue-900/70 font-medium hidden sm:block tracking-wide truncate">
                {SCHOOL_INFO.tagline}
              </p>
            </div>
          </div>

          {/* 4 Core Desktop Menus with Hover/Click Dropdowns */}
          <div className="hidden lg:flex items-center space-x-2">
            {/* 1. About LPA Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => handleMouseEnter('about')}
              onMouseLeave={handleMouseLeave}
            >
              <button
                onClick={() => handleNavSelection('about')}
                className={`px-3.5 py-2 text-sm font-bold rounded-xl transition-colors flex items-center space-x-1 ${
                  currentPage === 'about'
                    ? 'text-blue-900 bg-blue-50 border border-blue-200'
                    : 'text-slate-800 hover:text-blue-900 hover:bg-blue-50/60'
                }`}
              >
                <span>About LPA</span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${activeDropdown === 'about' ? 'rotate-180 text-blue-900' : ''}`} />
              </button>

              {activeDropdown === 'about' && (
                <div className="absolute top-full left-0 pt-1 z-50 w-64">
                  <div className="bg-white rounded-2xl shadow-xl border border-slate-200 py-2 animate-in fade-in slide-in-from-top-2 duration-150">
                    <button
                      onClick={() => handleNavSelection('about', 'principal')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center space-x-2"
                    >
                      <Users className="w-4 h-4 text-blue-900" />
                      <span>Principal's Welcome & Message</span>
                    </button>
                    <button
                      onClick={() => handleNavSelection('about', 'philosophy')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center space-x-2"
                    >
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <span>Constructivist Pedagogy</span>
                    </button>
                    <button
                      onClick={() => handleNavSelection('about', 'facts')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center space-x-2"
                    >
                      <Award className="w-4 h-4 text-blue-900" />
                      <span>Accreditations & Fast Facts</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Academics Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => handleMouseEnter('academics')}
              onMouseLeave={handleMouseLeave}
            >
              <button
                onClick={() => handleNavSelection('academics')}
                className={`px-3.5 py-2 text-sm font-bold rounded-xl transition-colors flex items-center space-x-1 ${
                  currentPage === 'academics'
                    ? 'text-blue-900 bg-blue-50 border border-blue-200'
                    : 'text-slate-800 hover:text-blue-900 hover:bg-blue-50/60'
                }`}
              >
                <span>Academics</span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${activeDropdown === 'academics' ? 'rotate-180 text-blue-900' : ''}`} />
              </button>

              {activeDropdown === 'academics' && (
                <div className="absolute top-full left-0 pt-1 z-50 w-72">
                  <div className="bg-white rounded-2xl shadow-xl border border-slate-200 py-2 animate-in fade-in slide-in-from-top-2 duration-150">
                    <button
                      onClick={() => handleNavSelection('academics', 'pre-primary')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center justify-between"
                    >
                      <span>Early Childhood (ECD)</span>
                      <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded">
                        Nursery–UKG
                      </span>
                    </button>
                    <button
                      onClick={() => handleNavSelection('academics', 'primary')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center justify-between"
                    >
                      <span>Primary School Division</span>
                      <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded">
                        Grades 1–5
                      </span>
                    </button>
                    <button
                      onClick={() => handleNavSelection('academics', 'secondary')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center justify-between"
                    >
                      <span>Secondary School & SEE Prep</span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                        Grades 6–10
                      </span>
                    </button>
                    <div className="border-t border-slate-100 mt-1 pt-1">
                      <button
                        onClick={() => {
                          setActiveDropdown(null);
                          onOpenTyping();
                        }}
                        className="w-full text-left px-4 py-2 text-xs font-bold text-blue-950 hover:bg-amber-50 hover:text-amber-900 flex items-center justify-between group"
                      >
                        <div className="flex items-center space-x-2">
                          <Keyboard className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
                          <span>English Typing Practice</span>
                        </div>
                        <span className="text-[9px] bg-amber-200 text-amber-950 font-extrabold px-1.5 py-0.5 rounded uppercase">
                          No Login
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 3. Campus Life Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => handleMouseEnter('campus-life')}
              onMouseLeave={handleMouseLeave}
            >
              <button
                onClick={() => handleNavSelection('campus-life')}
                className={`px-3.5 py-2 text-sm font-bold rounded-xl transition-colors flex items-center space-x-1 ${
                  currentPage === 'campus-life'
                    ? 'text-blue-900 bg-blue-50 border border-blue-200'
                    : 'text-slate-800 hover:text-blue-900 hover:bg-blue-50/60'
                }`}
              >
                <span>Campus Life</span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${activeDropdown === 'campus-life' ? 'rotate-180 text-blue-900' : ''}`} />
              </button>

              {activeDropdown === 'campus-life' && (
                <div className="absolute top-full left-0 pt-1 z-50 w-64">
                  <div className="bg-white rounded-2xl shadow-xl border border-slate-200 py-2 animate-in fade-in slide-in-from-top-2 duration-150">
                    <button
                      onClick={() => handleNavSelection('campus-life', 'facilities')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center space-x-2"
                    >
                      <Building2 className="w-4 h-4 text-blue-900" />
                      <span>Campus Facilities & STEM Hub</span>
                    </button>
                    <button
                      onClick={() => handleNavSelection('campus-life', 'clubs')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center space-x-2"
                    >
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <span>Clubs, Sports & Arts</span>
                    </button>
                    <button
                      onClick={() => handleNavSelection('campus-life', 'news')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center space-x-2"
                    >
                      <Calendar className="w-4 h-4 text-blue-900" />
                      <span>News & Open House Events</span>
                    </button>
                    <div className="border-t border-slate-100 mt-1 pt-1">
                      <button
                        onClick={() => {
                          setActiveDropdown(null);
                          onOpenTyping();
                        }}
                        className="w-full text-left px-4 py-2 text-xs font-bold text-blue-950 hover:bg-amber-50 hover:text-amber-900 flex items-center justify-between group"
                      >
                        <div className="flex items-center space-x-2">
                          <Keyboard className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
                          <span>Student Typing Hub</span>
                        </div>
                        <span className="text-[9px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.5 rounded uppercase">
                          Free
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 4. Admissions Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => handleMouseEnter('admissions')}
              onMouseLeave={handleMouseLeave}
            >
              <button
                onClick={() => handleNavSelection('admissions')}
                className={`px-3.5 py-2 text-sm font-bold rounded-xl transition-colors flex items-center space-x-1 ${
                  currentPage === 'admissions'
                    ? 'text-blue-900 bg-blue-50 border border-blue-200'
                    : 'text-slate-800 hover:text-blue-900 hover:bg-blue-50/60'
                }`}
              >
                <span>Admissions</span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${activeDropdown === 'admissions' ? 'rotate-180 text-blue-900' : ''}`} />
              </button>

              {activeDropdown === 'admissions' && (
                <div className="absolute top-full left-0 pt-1 z-50 w-64">
                  <div className="bg-white rounded-2xl shadow-xl border border-slate-200 py-2 animate-in fade-in slide-in-from-top-2 duration-150">
                    <button
                      onClick={() => handleNavSelection('admissions', 'process')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center space-x-2"
                    >
                      <FileText className="w-4 h-4 text-blue-900" />
                      <span>5-Step Application Process</span>
                    </button>
                    <button
                      onClick={() => handleNavSelection('admissions', 'tour')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center space-x-2"
                    >
                      <Users className="w-4 h-4 text-blue-900" />
                      <span>Schedule Campus Visit</span>
                    </button>
                    <button
                      onClick={() => handleNavSelection('admissions', 'faq')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center space-x-2"
                    >
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <span>Requirements & FAQ</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 5. Articles Dropdown (Faculty Columns) */}
            <div
              className="relative"
              onMouseEnter={() => handleMouseEnter('articles')}
              onMouseLeave={handleMouseLeave}
            >
              <button
                onClick={() => handleNavSelection('articles')}
                className={`px-3.5 py-2 text-sm font-bold rounded-xl transition-colors flex items-center space-x-1 ${
                  currentPage === 'articles'
                    ? 'text-blue-900 bg-blue-50 border border-blue-200'
                    : 'text-slate-800 hover:text-blue-900 hover:bg-blue-50/60'
                }`}
              >
                <span>Articles</span>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${activeDropdown === 'articles' ? 'rotate-180 text-blue-900' : ''}`} />
              </button>

              {activeDropdown === 'articles' && (
                <div className="absolute top-full left-0 pt-1 z-50 w-72">
                  <div className="bg-white rounded-2xl shadow-xl border border-slate-200 py-2 animate-in fade-in slide-in-from-top-2 duration-150">
                    <button
                      onClick={() => handleNavSelection('articles', 'all')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center space-x-2"
                    >
                      <BookOpen className="w-4 h-4 text-blue-900" />
                      <span>All Articles & Columns</span>
                    </button>
                    <button
                      onClick={() => handleNavSelection('articles', 'general')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center space-x-2"
                    >
                      <Sparkles className="w-4 h-4 text-purple-600" />
                      <span>General Pedagogy Columns</span>
                    </button>
                    <button
                      onClick={() => handleNavSelection('articles', 'pre-primary')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center justify-between"
                    >
                      <span>Early Childhood (ECD)</span>
                      <span className="text-[10px] bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded">
                        Nursery–UKG
                      </span>
                    </button>
                    <button
                      onClick={() => handleNavSelection('articles', 'primary')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center justify-between"
                    >
                      <span>Primary School Columns</span>
                      <span className="text-[10px] bg-blue-100 text-blue-900 font-bold px-2 py-0.5 rounded">
                        Grades 1–5
                      </span>
                    </button>
                    <button
                      onClick={() => handleNavSelection('articles', 'secondary')}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-900 flex items-center justify-between"
                    >
                      <span>Secondary School Columns</span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-900 font-bold px-2 py-0.5 rounded">
                        Grades 6–10
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action CTAs & Search */}
          <div className="hidden lg:flex items-center space-x-2.5 xl:space-x-3 shrink-0">
            <button
              onClick={onOpenSearch}
              aria-label="Search website"
              className="p-2.5 text-slate-600 hover:text-blue-900 hover:bg-blue-50 rounded-xl transition-colors whitespace-nowrap"
              title="Search website"
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              onClick={onOpenTour}
              className="px-3.5 py-2 text-xs font-bold text-blue-900 hover:bg-blue-50 border border-blue-300 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Book Tour
            </button>

            <button
              onClick={onOpenAdmissions}
              className="px-4 py-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs font-extrabold rounded-xl shadow transition-all active:scale-95 flex items-center space-x-1.5 whitespace-nowrap shrink-0"
            >
              <span>Apply Now</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-950" />
            </button>
          </div>

          {/* Mobile Buttons (44x44px minimum touch targets) */}
          <div className="flex items-center space-x-1.5 lg:hidden shrink-0">
            <button
              onClick={onOpenSearch}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-700 hover:text-blue-900 hover:bg-slate-100 rounded-xl transition-colors"
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-800 hover:text-blue-900 bg-blue-50 border border-blue-200 rounded-xl transition-colors"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-down Accordion Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 pt-3 pb-6 space-y-3 shadow-xl max-h-[calc(100dvh-70px)] overflow-y-auto overscroll-contain">
            <div className="space-y-1.5">
              {/* Home */}
              <button
                onClick={() => handleNavSelection('home')}
                className="w-full min-h-[44px] text-left px-3.5 py-2.5 text-sm font-bold text-blue-900 hover:bg-blue-50 rounded-xl flex items-center"
              >
                Home Page
              </button>

              {/* 1. About LPA Accordion */}
              <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                <button
                  onClick={() => setMobileAccordion(mobileAccordion === 'about' ? null : 'about')}
                  className="w-full min-h-[46px] text-left px-3.5 py-3 text-sm font-bold text-slate-800 flex items-center justify-between bg-slate-50/80"
                >
                  <span>About LPA</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${mobileAccordion === 'about' ? 'rotate-180' : ''}`} />
                </button>

                {mobileAccordion === 'about' && (
                  <div className="bg-white p-2 space-y-1 border-t border-slate-100 text-sm">
                    <button
                      onClick={() => handleNavSelection('about', 'principal')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      Principal's Welcome & Message
                    </button>
                    <button
                      onClick={() => handleNavSelection('about', 'philosophy')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      Constructivist Pedagogy
                    </button>
                    <button
                      onClick={() => handleNavSelection('about', 'facts')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      Accreditations & Fast Facts
                    </button>
                  </div>
                )}
              </div>

              {/* 2. Academics Accordion */}
              <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                <button
                  onClick={() => setMobileAccordion(mobileAccordion === 'academics' ? null : 'academics')}
                  className="w-full min-h-[46px] text-left px-3.5 py-3 text-sm font-bold text-slate-800 flex items-center justify-between bg-slate-50/80"
                >
                  <span>Academics</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${mobileAccordion === 'academics' ? 'rotate-180' : ''}`} />
                </button>

                {mobileAccordion === 'academics' && (
                  <div className="bg-white p-2 space-y-1 border-t border-slate-100 text-sm">
                    <button
                      onClick={() => handleNavSelection('academics', 'pre-primary')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      Early Childhood (Nursery, LKG, UKG)
                    </button>
                    <button
                      onClick={() => handleNavSelection('academics', 'primary')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      Primary School (Grades 1–5)
                    </button>
                    <button
                      onClick={() => handleNavSelection('academics', 'secondary')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      Secondary School (Grades 6–10 & SEE)
                    </button>
                  </div>
                )}
              </div>

              {/* 3. Campus Life Accordion */}
              <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                <button
                  onClick={() => setMobileAccordion(mobileAccordion === 'campus' ? null : 'campus')}
                  className="w-full min-h-[46px] text-left px-3.5 py-3 text-sm font-bold text-slate-800 flex items-center justify-between bg-slate-50/80"
                >
                  <span>Campus Life</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${mobileAccordion === 'campus' ? 'rotate-180' : ''}`} />
                </button>

                {mobileAccordion === 'campus' && (
                  <div className="bg-white p-2 space-y-1 border-t border-slate-100 text-sm">
                    <button
                      onClick={() => handleNavSelection('campus-life', 'facilities')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      Campus Facilities & STEM Hub
                    </button>
                    <button
                      onClick={() => handleNavSelection('campus-life', 'clubs')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      Clubs, Sports & Arts
                    </button>
                    <button
                      onClick={() => handleNavSelection('campus-life', 'news')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      News & Events Calendar
                    </button>
                  </div>
                )}
              </div>

              {/* 4. Admissions Accordion */}
              <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                <button
                  onClick={() => setMobileAccordion(mobileAccordion === 'admissions' ? null : 'admissions')}
                  className="w-full min-h-[46px] text-left px-3.5 py-3 text-sm font-bold text-slate-800 flex items-center justify-between bg-slate-50/80"
                >
                  <span>Admissions</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${mobileAccordion === 'admissions' ? 'rotate-180' : ''}`} />
                </button>

                {mobileAccordion === 'admissions' && (
                  <div className="bg-white p-2 space-y-1 border-t border-slate-100 text-sm">
                    <button
                      onClick={() => handleNavSelection('admissions', 'process')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      5-Step Application Process
                    </button>
                    <button
                      onClick={() => handleNavSelection('admissions', 'tour')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      Schedule Campus Visit
                    </button>
                    <button
                      onClick={() => handleNavSelection('admissions', 'faq')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      Requirements & FAQ
                    </button>
                  </div>
                )}
              </div>

              {/* 5. Articles Accordion */}
              <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                <button
                  onClick={() => setMobileAccordion(mobileAccordion === 'articles' ? null : 'articles')}
                  className="w-full min-h-[46px] text-left px-3.5 py-3 text-sm font-bold text-slate-800 flex items-center justify-between bg-slate-50/80"
                >
                  <span>Educator Articles</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${mobileAccordion === 'articles' ? 'rotate-180' : ''}`} />
                </button>

                {mobileAccordion === 'articles' && (
                  <div className="bg-white p-2 space-y-1 border-t border-slate-100 text-sm">
                    <button
                      onClick={() => handleNavSelection('articles', 'all')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      All Articles & Columns
                    </button>
                    <button
                      onClick={() => handleNavSelection('articles', 'general')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      General Pedagogy
                    </button>
                    <button
                      onClick={() => handleNavSelection('articles', 'pre-primary')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      Early Childhood (ECD)
                    </button>
                    <button
                      onClick={() => handleNavSelection('articles', 'primary')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      Primary School (Grades 1–5)
                    </button>
                    <button
                      onClick={() => handleNavSelection('articles', 'secondary')}
                      className="w-full min-h-[44px] text-left px-3 py-2 text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg flex items-center"
                    >
                      Secondary School (Grades 6–10)
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex flex-col gap-2.5">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenTyping();
                }}
                className="w-full min-h-[44px] py-2.5 text-sm font-extrabold bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 rounded-xl flex items-center justify-center space-x-2 shadow-sm"
              >
                <Keyboard className="w-4 h-4 text-slate-950" />
                <span>English Typing Practice (Free)</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenTour();
                  }}
                  className="w-full min-h-[44px] py-2.5 text-sm font-bold text-slate-800 border border-slate-300 rounded-xl text-center"
                >
                  Book Tour
                </button>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAdmissions();
                  }}
                  className="w-full min-h-[44px] py-2.5 bg-blue-950 text-amber-300 font-extrabold text-sm rounded-xl shadow text-center"
                >
                  Apply Now
                </button>
              </div>

              {/* Mobile Quick Call, Map & Admin */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <div className="flex items-center gap-3">
                  <a
                    href={`tel:${SCHOOL_INFO.phone}`}
                    className="inline-flex items-center gap-1.5 py-1.5 font-semibold text-blue-900"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Office</span>
                  </a>
                  <a
                    href="https://maps.app.goo.gl/9TE3ZoXT1NNTFqvt8"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 py-1.5 font-semibold text-blue-900"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Campus Map</span>
                  </a>
                </div>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleNavSelection('admin');
                  }}
                  className="inline-flex items-center gap-1 py-1.5 font-bold text-slate-700 hover:text-blue-900"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin Portal</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};
