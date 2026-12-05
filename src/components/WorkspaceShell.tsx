import React, { useState } from 'react';
import {
  FilePlus2,
  FolderOpen,
  HelpCircle,
  History,
  LayoutDashboard,
  Menu,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AppView, UserProfile } from '../types';
import { DocuGuardLogo } from './DocuGuardLogo';

interface WorkspaceShellProps {
  activeView: AppView;
  user: UserProfile;
  onNavigate: (view: AppView) => void;
  headerLeft: React.ReactNode;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  activeView,
  user,
  onNavigate,
  headerLeft,
  headerRight,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const navItems: {
    id: AppView;
    label: string;
    icon: React.ReactNode;
    matches: AppView[];
  }[] = [
    {
      id: 'dashboard',
      label: 'Overview',
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
      matches: ['dashboard'],
    },
    {
      id: 'upload',
      label: 'Analyse Document',
      icon: <FilePlus2 className="w-4 h-4 shrink-0" />,
      matches: ['upload', 'loading'],
    },
    {
      id: 'documents',
      label: 'My Documents',
      icon: <FolderOpen className="w-4 h-4 shrink-0" />,
      matches: ['documents', 'results', 'viewer', 'assistant'],
    },
    {
      id: 'history',
      label: 'Analysis History',
      icon: <History className="w-4 h-4 shrink-0" />,
      matches: ['history'],
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <Settings className="w-4 h-4 shrink-0" />,
      matches: ['settings'],
    },
  ];

  const handleSelectNav = (view: AppView) => {
    setSidebarOpen(false);
    onNavigate(view);
  };

  return (
    <div className="min-h-screen flex bg-background text-main-text font-body antialiased">
      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-main-text/30 z-30 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Fixed Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 w-64 h-screen bg-surface border-r border-border flex flex-col justify-between p-4 transition-transform duration-200 shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between px-2 pt-1">
            <DocuGuardLogo onClick={() => handleSelectNav('landing')} />
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation"
              className="lg:hidden p-1.5 rounded text-secondary-text hover:text-main-text cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav aria-label="Sidebar" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = item.matches.includes(activeView);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[8px] transition-colors duration-150 text-left whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-soft-blue text-on-soft-blue font-label text-[14px] font-semibold'
                      : 'text-secondary-text hover:bg-background hover:text-main-text font-label text-[13px] font-medium'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-border flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              setHelpOpen(true);
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-[8px] text-secondary-text hover:bg-background hover:text-main-text font-label text-[13px] font-medium transition-colors duration-150 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>Help &amp; Support</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectNav('settings')}
            className="w-full flex items-center gap-2.5 px-2 py-2 rounded-[8px] bg-background border border-border hover:border-border-strong transition-colors duration-150 text-left cursor-pointer"
          >
            {user.photoUrl ? (
              <img
                src={user.photoUrl}
                alt={user.fullName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-soft-blue text-on-soft-blue flex items-center justify-center font-label text-[12px] font-semibold shrink-0">
                {user.initials}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-label text-[13px] font-medium text-main-text truncate">{user.fullName}</p>
              <p className="font-body text-[12px] text-secondary-text truncate">{user.email}</p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 min-h-16 bg-surface border-b border-border px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-[8px] border border-border text-main-text hover:bg-background cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            {headerLeft}
          </div>

          {headerRight && (
            <div className="flex items-center justify-end gap-2 ml-auto flex-1 sm:flex-initial max-w-full">
              {headerRight}
            </div>
          )}
        </header>

        {children}
      </div>

      {/* Help & Support Modal */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 bg-main-text/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="help-modal-title"
        >
          <div className="w-full max-w-lg bg-surface border border-border rounded-[16px] p-6 shadow-lg flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-[8px] bg-soft-blue text-on-soft-blue inline-flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <div>
                  <h2 id="help-modal-title" className="font-headline text-[18px] font-semibold text-main-text">
                    DocuGuard Help &amp; Support
                  </h2>
                  <p className="font-body text-[13px] text-secondary-text">
                    Quick answers on uploading, risk scoring, and privacy.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Close help dialog"
                className="p-1.5 rounded-[8px] text-secondary-text hover:text-main-text hover:bg-background cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3 border-t border-b border-border py-4 text-[14px]">
              <div>
                <p className="font-label font-semibold text-main-text">How is the 0–100 Risk Score calculated?</p>
                <p className="text-secondary-text text-[13px]">
                  Higher scores indicate more high-impact obligations, unilateral modification clauses, or uncapped
                  liabilities. Scores 65+ are High Risk, 35–64 Medium Risk, and under 35 Low Risk.
                </p>
              </div>
              <div>
                <p className="font-label font-semibold text-main-text">Which file types can I upload?</p>
                <p className="text-secondary-text text-[13px]">
                  PDF, DOCX, and TXT files up to 10 MB are supported. You can also test DocuGuard anytime using the
                  built-in sample rental agreement.
                </p>
              </div>
              <div>
                <p className="font-label font-semibold text-main-text">Is this formal legal advice?</p>
                <p className="text-secondary-text text-[13px]">
                  DocuGuard provides informational AI risk analysis to help you ask sharper questions before signing,
                  not formal legal representation.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark font-label text-[14px] font-semibold cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
