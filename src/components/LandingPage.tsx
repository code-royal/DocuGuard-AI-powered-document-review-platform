import React, { useState } from 'react';
import {
  Bot,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  FileSearch,
  FileSignature,
  FileText,
  Gauge,
  HelpCircle,
  Highlighter,
  Home,
  Landmark,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageSquare,
  PlayCircle,
  ScanSearch,
  Settings,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import type { UserProfile } from '../types';
import { DocuGuardLogo } from './DocuGuardLogo';

interface LandingPageProps {
  isAuthenticated: boolean;
  user: UserProfile | null;
  onLogin: () => void;
  onGetStarted: () => void;
  onGoToDashboard: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
  onAnalyseDocument: () => void;
  onTrySample: () => void;
  onInspectSamplePreview: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  isAuthenticated,
  user,
  onLogin,
  onGetStarted,
  onGoToDashboard,
  onOpenSettings,
  onLogout,
  onAnalyseDocument,
  onTrySample,
  onInspectSamplePreview,
}) => {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  return (
    <div className="bg-background text-main-text font-body min-h-screen antialiased">
      {/* Top Marketing Navbar */}
      <header className="sticky top-0 z-30 bg-surface border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <DocuGuardLogo onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />

          <nav aria-label="Primary" className="hidden md:flex items-center gap-6">
            <a
              href="#features"
              className="font-label text-[13px] font-medium text-secondary-text hover:text-main-text transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="font-label text-[13px] font-medium text-secondary-text hover:text-main-text transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#supported"
              className="font-label text-[13px] font-medium text-secondary-text hover:text-main-text transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              Supported Documents
            </a>
            <a
              href="#security"
              className="font-label text-[13px] font-medium text-secondary-text hover:text-main-text transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              About
            </a>
          </nav>

          {isAuthenticated && user ? (
            <div className="relative flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onGoToDashboard}
                className="hidden sm:inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-soft-blue text-on-soft-blue hover:opacity-90 transition-colors duration-150 font-label text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                <span>Dashboard</span>
              </button>

              <button
                type="button"
                onClick={() => setProfileMenuOpen((open) => !open)}
                aria-expanded={profileMenuOpen}
                aria-label="Open user profile menu"
                className="inline-flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-[10px] bg-background border border-border hover:border-border-strong transition-colors duration-150 cursor-pointer"
              >
                {user.photoUrl ? (
                  <img
                    src={user.photoUrl}
                    alt={user.fullName}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-soft-blue text-on-soft-blue inline-flex items-center justify-center font-label text-[11px] font-semibold shrink-0">
                    {user.initials}
                  </span>
                )}
                <span className="hidden sm:flex flex-col text-left max-w-[140px]">
                  <span className="font-label text-[13px] font-semibold text-main-text truncate leading-tight">
                    {user.fullName}
                  </span>
                  <span className="font-body text-[11px] text-secondary-text truncate leading-tight">
                    {user.email}
                  </span>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-secondary-text shrink-0" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 top-12 w-60 bg-surface border border-border rounded-[12px] p-2 shadow-lg z-40 flex flex-col gap-1">
                  <div className="px-3 py-2 border-b border-border mb-1">
                    <p className="font-label text-[13px] font-semibold text-main-text truncate">{user.fullName}</p>
                    <p className="font-body text-[12px] text-secondary-text truncate">{user.email}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onGoToDashboard();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-left font-label text-[13px] text-main-text hover:bg-background cursor-pointer"
                  >
                    <LayoutDashboard className="w-4 h-4 text-primary" />
                    <span>Overview Dashboard</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onAnalyseDocument();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-left font-label text-[13px] text-main-text hover:bg-background cursor-pointer"
                  >
                    <FileSearch className="w-4 h-4 text-primary" />
                    <span>Analyse Document</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onOpenSettings();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-left font-label text-[13px] text-main-text hover:bg-background cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-secondary-text" />
                    <span>Account &amp; Settings</span>
                  </button>

                  <div className="border-t border-border mt-1 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-left font-label text-[13px] text-on-high-risk hover:bg-high-risk-bg/60 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onLogin}
                className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-[8px] font-label text-[14px] font-semibold text-main-text hover:bg-surface-subtle transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Login
              </button>
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark transition-colors duration-150 font-label text-[14px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Get Started
              </button>
            </div>
          )}
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="py-12 lg:py-20 bg-surface border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-[6px] bg-soft-blue text-on-soft-blue border border-primary/20">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="font-label text-[12px] font-semibold tracking-[0.24px]">
                  Understand Before You Sign.
                </span>
              </div>

              <h1 className="font-display text-[32px] leading-[38px] tracking-[-0.48px] lg:text-[48px] lg:leading-[56px] lg:tracking-[-0.96px] font-bold text-main-text text-balance">
                Don&apos;t Sign What You Don&apos;t Understand.
              </h1>

              <p className="font-body text-[16px] leading-[24px] text-secondary-text max-w-prose">
                Analyse your documents with AI. Detect suspicious clauses, uncover hidden risks, and understand what
                you&apos;re agreeing to before you sign.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onAnalyseDocument}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark transition-colors duration-150 font-label text-[14px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileSearch className="w-4 h-4" aria-hidden="true" />
                  <span>Analyse Your Document</span>
                </button>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[8px] bg-surface text-main-text border border-border hover:bg-surface-subtle hover:border-border-strong transition-colors duration-150 font-label text-[14px] font-semibold whitespace-nowrap shrink-0"
                >
                  <PlayCircle className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>See How It Works</span>
                </a>
              </div>

              {/* Trust Indicators */}
              <div className="pt-4 border-t border-border grid grid-cols-3 gap-4">
                <div>
                  <p className="font-stat text-[16px] leading-[22px] font-semibold text-main-text tabular-nums">
                    12,400+
                  </p>
                  <p className="font-body text-[13px] leading-[18px] text-secondary-text">Agreements reviewed</p>
                </div>
                <div>
                  <p className="font-stat text-[16px] leading-[22px] font-semibold text-main-text tabular-nums">
                    &lt; 15 sec
                  </p>
                  <p className="font-body text-[13px] leading-[18px] text-secondary-text">Average scan time</p>
                </div>
                <div>
                  <p className="font-stat text-[16px] leading-[22px] font-semibold text-main-text">AES-256</p>
                  <p className="font-body text-[13px] leading-[18px] text-secondary-text">Encrypted &amp; private</p>
                </div>
              </div>
            </div>

            {/* Right Visual Mockup of DocuGuard Analysis Dashboard */}
            <div className="lg:col-span-7">
              <div
                onClick={onInspectSamplePreview}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onInspectSamplePreview();
                  }
                }}
                aria-label="Open interactive sample report for Oakwood Apartments Lease"
                className="bg-background border border-border hover:border-primary/50 rounded-[16px] p-4 sm:p-6 shadow-sm transition-colors duration-150 cursor-pointer"
              >
                {/* Mockup Window Header */}
                <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-border">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-[8px] bg-soft-blue text-on-soft-blue inline-flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-label text-[13px] font-medium text-main-text truncate">
                        Oakwood_Apartments_Lease_2026.pdf
                      </p>
                      <p className="font-body text-[13px] text-secondary-text">
                        Rental Agreement · 15 clauses inspected
                      </p>
                    </div>
                  </div>
                  <span
                    role="status"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-high-risk-bg text-on-high-risk border border-high-risk/30 shrink-0 whitespace-nowrap"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-high-risk" aria-hidden="true" />
                    <span className="font-label text-[12px] font-semibold">High Risk</span>
                  </span>
                </div>

                {/* Mockup Split Preview */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  {/* Score Card */}
                  <div className="sm:col-span-5 bg-surface border border-border rounded-[12px] p-4 flex flex-col items-center justify-center text-center gap-2">
                    <div className="relative w-28 h-28 flex items-center justify-center">
                      <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                        <circle
                          cx="50"
                          cy="50"
                          r="40"
                          fill="none"
                          stroke="var(--dg-border)"
                          strokeWidth="10"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="40"
                          fill="none"
                          stroke="var(--dg-high-risk)"
                          strokeWidth="10"
                          strokeDasharray="251.2"
                          strokeDashoffset="55.3"
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-stat text-[24px] leading-[30px] font-bold text-main-text tabular-nums">
                          78
                        </span>
                        <span className="font-label text-[12px] text-secondary-text">/ 100</span>
                      </div>
                    </div>
                    <p className="font-title text-[16px] font-semibold text-main-text">Overall Risk Score</p>
                    <div className="w-full grid grid-cols-3 gap-1 pt-1 border-t border-border">
                      <div>
                        <p className="font-stat text-[14px] font-semibold text-on-high-risk tabular-nums">3</p>
                        <p className="font-body text-[12px] text-secondary-text">High</p>
                      </div>
                      <div>
                        <p className="font-stat text-[14px] font-semibold text-on-medium-risk tabular-nums">4</p>
                        <p className="font-body text-[12px] text-secondary-text">Medium</p>
                      </div>
                      <div>
                        <p className="font-stat text-[14px] font-semibold text-on-low-risk tabular-nums">8</p>
                        <p className="font-body text-[12px] text-secondary-text">Low</p>
                      </div>
                    </div>
                  </div>

                  {/* Highlighted Findings Preview */}
                  <div className="sm:col-span-7 flex flex-col gap-2">
                    <div className="bg-surface border border-high-risk/40 rounded-[12px] p-4">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-title text-[16px] font-semibold text-main-text">
                          Unrestricted Rent Increase
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-high-risk-bg text-on-high-risk font-label text-[12px] font-semibold">
                          HIGH
                        </span>
                      </div>
                      <p className="font-body text-[13px] text-secondary-text mb-2">
                        &ldquo;The landlord may increase rent at any time without prior notice.&rdquo;
                      </p>
                      <p className="font-label text-[12px] font-semibold text-primary inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        Suggested: Request 60-day notice &amp; annual cap
                      </p>
                    </div>

                    <div className="bg-surface border border-border rounded-[12px] p-4">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-title text-[16px] font-semibold text-main-text">
                          Non-Refundable Deposit
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-high-risk-bg text-on-high-risk font-label text-[12px] font-semibold">
                          HIGH
                        </span>
                      </div>
                      <p className="font-body text-[13px] text-secondary-text">
                        Security deposit forfeiture lacks itemised damage criteria.
                      </p>
                    </div>

                    <div className="bg-surface border border-border rounded-[12px] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-title text-[16px] font-semibold text-main-text">
                          Unclear Termination Terms
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-medium-risk-bg text-on-medium-risk font-label text-[12px] font-semibold">
                          MEDIUM
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-12 bg-background border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-8">
              <h2 className="font-headline text-[30px] leading-[38px] tracking-[-0.45px] font-bold text-main-text mb-2">
                How DocuGuard Works
              </h2>
              <p className="font-body text-[16px] leading-[24px] text-secondary-text">
                Three straightforward steps from raw contract PDF to plain-English clarity.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              <article className="bg-surface border border-border rounded-[12px] p-6 flex flex-col gap-4">
                <div className="w-10 h-10 rounded-[8px] bg-soft-blue text-on-soft-blue inline-flex items-center justify-center">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <h3 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">
                  1. Upload your agreement
                </h3>
                <p className="font-body text-[14px] leading-[21px] text-secondary-text">
                  Drop any PDF, DOCX, or TXT contract up to 10 MB. Your document is encrypted in transit and never used
                  to train public models.
                </p>
              </article>

              <article className="bg-surface border border-border rounded-[12px] p-6 flex flex-col gap-4">
                <div className="w-10 h-10 rounded-[8px] bg-soft-blue text-on-soft-blue inline-flex items-center justify-center">
                  <ScanSearch className="w-5 h-5" />
                </div>
                <h3 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">
                  2. AI clause-by-clause analysis
                </h3>
                <p className="font-body text-[14px] leading-[21px] text-secondary-text">
                  DocuGuard extracts obligations, fees, renewal traps, and one-sided liabilities, scoring each clause by
                  risk severity.
                </p>
              </article>

              <article className="bg-surface border border-border rounded-[12px] p-6 flex flex-col gap-4">
                <div className="w-10 h-10 rounded-[8px] bg-soft-blue text-on-soft-blue inline-flex items-center justify-center">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <h3 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">
                  3. Understand &amp; negotiate
                </h3>
                <p className="font-body text-[14px] leading-[21px] text-secondary-text">
                  Inspect highlighted text side-by-side, read plain-language explanations, and get exact questions to ask
                  before you sign.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-12 bg-surface border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-8">
              <h2 className="font-headline text-[30px] leading-[38px] tracking-[-0.45px] font-bold text-main-text mb-2">
                Built for confident decisions
              </h2>
              <p className="font-body text-[16px] leading-[24px] text-secondary-text">
                Every feature focuses on helping non-lawyers spot what actually matters.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
              <article className="bg-background border border-border rounded-[12px] p-6 flex flex-col gap-2">
                <Gauge className="w-5 h-5 text-primary" />
                <h3 className="font-title text-[16px] font-semibold text-main-text">Risk Score &amp; Breakdown</h3>
                <p className="font-body text-[14px] leading-[21px] text-secondary-text">
                  Instant 0–100 risk index with High, Medium, and Low finding counts.
                </p>
              </article>

              <article className="bg-background border border-border rounded-[12px] p-6 flex flex-col gap-2">
                <Highlighter className="w-5 h-5 text-primary" />
                <h3 className="font-title text-[16px] font-semibold text-main-text">Side-by-Side Highlighter</h3>
                <p className="font-body text-[14px] leading-[21px] text-secondary-text">
                  Click any finding to jump directly to its highlighted clause in the original document.
                </p>
              </article>

              <article className="bg-background border border-border rounded-[12px] p-6 flex flex-col gap-2">
                <HelpCircle className="w-5 h-5 text-primary" />
                <h3 className="font-title text-[16px] font-semibold text-main-text">Actionable Questions</h3>
                <p className="font-body text-[14px] leading-[21px] text-secondary-text">
                  Tailored questions you can send directly to your landlord, employer, or lender.
                </p>
              </article>

              <article className="bg-background border border-border rounded-[12px] p-6 flex flex-col gap-2">
                <Bot className="w-5 h-5 text-primary" />
                <h3 className="font-title text-[16px] font-semibold text-main-text">Contextual AI Assistant</h3>
                <p className="font-body text-[14px] leading-[21px] text-secondary-text">
                  Ask follow-up questions about any clause and get answers grounded in your document.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Supported Document Types & Privacy */}
        <section id="supported" className="py-12 bg-background border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7">
              <h2 className="font-headline text-[30px] leading-[38px] tracking-[-0.45px] font-bold text-main-text mb-2">
                Supported Document Types
              </h2>
              <p className="font-body text-[14px] leading-[21px] text-secondary-text mb-6">
                Purpose-built risk models tuned for the agreements people sign most often.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-surface border border-border rounded-[12px] p-4 flex items-start gap-2.5">
                  <span className="w-9 h-9 rounded-[8px] bg-soft-blue text-on-soft-blue inline-flex items-center justify-center shrink-0">
                    <Home className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-title text-[16px] font-semibold text-main-text">Rental Agreements</h3>
                    <p className="font-body text-[13px] leading-[18px] text-secondary-text">
                      Leases, subleases, deposit terms, and repair duties.
                    </p>
                  </div>
                </div>

                <div className="bg-surface border border-border rounded-[12px] p-4 flex items-start gap-2.5">
                  <span className="w-9 h-9 rounded-[8px] bg-soft-blue text-on-soft-blue inline-flex items-center justify-center shrink-0">
                    <Briefcase className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-title text-[16px] font-semibold text-main-text">Employment Contracts</h3>
                    <p className="font-body text-[13px] leading-[18px] text-secondary-text">
                      Offer letters, non-competes, IP, and severance terms.
                    </p>
                  </div>
                </div>

                <div className="bg-surface border border-border rounded-[12px] p-4 flex items-start gap-2.5">
                  <span className="w-9 h-9 rounded-[8px] bg-soft-blue text-on-soft-blue inline-flex items-center justify-center shrink-0">
                    <Landmark className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-title text-[16px] font-semibold text-main-text">Loan Agreements</h3>
                    <p className="font-body text-[13px] leading-[18px] text-secondary-text">
                      APR triggers, prepayment penalties, and default clauses.
                    </p>
                  </div>
                </div>

                <div className="bg-surface border border-border rounded-[12px] p-4 flex items-start gap-2.5">
                  <span className="w-9 h-9 rounded-[8px] bg-soft-blue text-on-soft-blue inline-flex items-center justify-center shrink-0">
                    <FileSignature className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-title text-[16px] font-semibold text-main-text">Business &amp; Freelance</h3>
                    <p className="font-body text-[13px] leading-[18px] text-secondary-text">
                      NDAs, MSAs, payment terms, and liability caps.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div
              id="security"
              className="lg:col-span-5 bg-surface border border-border rounded-[16px] p-6 flex flex-col justify-between gap-6"
            >
              <div className="flex flex-col gap-2">
                <div className="w-10 h-10 rounded-[8px] bg-low-risk-bg text-on-low-risk inline-flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <h2 className="font-headline text-[22px] leading-[28px] font-bold text-main-text">
                  Privacy &amp; Security First
                </h2>
                <p className="font-body text-[14px] leading-[21px] text-secondary-text">
                  Your agreements stay yours. DocuGuard processes files in isolated memory, strips personal identifiers
                  before analysis, and lets you delete documents permanently with one click.
                </p>
              </div>
              <ul className="flex flex-col gap-2 font-body text-[13px] leading-[18px] text-main-text">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-low-risk shrink-0" />
                  Zero third-party model training on uploaded files
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-low-risk shrink-0" />
                  TLS 1.3 in transit and AES-256 encryption at rest
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-low-risk shrink-0" />
                  Auto-purge option after report download
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="py-12 bg-surface">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center flex flex-col items-center gap-4">
            <h2 className="font-headline text-[30px] leading-[38px] tracking-[-0.45px] font-bold text-main-text text-balance">
              Ready to review your next agreement?
            </h2>
            <p className="font-body text-[16px] leading-[24px] text-secondary-text max-w-xl">
              Upload a contract or try our interactive sample rental agreement in seconds.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
              <button
                type="button"
                onClick={onAnalyseDocument}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark transition-colors duration-150 font-label text-[14px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Analyse Your Document
              </button>
              <button
                type="button"
                onClick={onTrySample}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[8px] bg-surface text-main-text border border-border hover:bg-surface-subtle transition-colors duration-150 font-label text-[14px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Try Sample Lease
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-background border-t border-border py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-headline text-[16px] font-semibold text-main-text">DocuGuard</span>
            <span className="font-body text-[13px] text-secondary-text">— Understand Before You Sign.</span>
          </div>
          <p className="font-body text-[13px] text-secondary-text">
            © 2026 DocuGuard Inc. Informational risk analysis, not formal legal advice.
          </p>
        </div>
      </footer>
    </div>
  );
};
