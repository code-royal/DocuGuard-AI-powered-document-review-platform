import React, { useState } from 'react';
import { LogOut, Monitor, Moon, Sun } from 'lucide-react';
import type { PrivacySettings, ThemeMode, UserProfile } from '../types';

interface SettingsViewProps {
  user: UserProfile;
  privacy: PrivacySettings;
  theme: ThemeMode;
  getAuthToken: () => Promise<string | null>;
  onSaveProfile: (fullName: string, email: string) => void;
  onUpdatePrivacy: (next: PrivacySettings) => void;
  onChangeTheme: (mode: ThemeMode) => void;
  onLogout: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  privacy,
  theme,
  getAuthToken,
  onSaveProfile,
  onUpdatePrivacy,
  onChangeTheme,
  onLogout,
}) => {
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);

  const isGoogleUser = user.authProvider === 'google';

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    onSaveProfile(fullName.trim(), isGoogleUser ? user.email : email.trim());
    setProfileNotice('Profile details saved.');
    window.setTimeout(() => setProfileNotice(null), 3000);
  };

  const handlePasswordChange = async () => {
    if (newPassword.trim().length < 8) {
      setPasswordNotice('Please enter a new password of at least 8 characters.');
      return;
    }
    try {
      const token = await getAuthToken();
      if (!token) {
        setPasswordNotice('Please sign in again before changing your password.');
        return;
      }
      const resp = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setPasswordNotice(data.error || 'Unable to update password.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setPasswordNotice('Password updated.');
      window.setTimeout(() => setPasswordNotice(null), 3000);
    } catch {
      setPasswordNotice('Unable to update password right now.');
    }
  };

  return (
    <main className="flex-1 p-4 lg:p-8 max-w-4xl w-full mx-auto flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-[30px] leading-[38px] tracking-[-0.45px] font-bold text-main-text">
          Account &amp; Preferences
        </h1>
        <p className="font-body text-[14px] leading-[21px] text-secondary-text">
          Manage your profile, security, privacy controls, and appearance.
        </p>
      </div>

      {/* Profile Information */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col gap-4"
      >
        <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">
          Profile Information
        </h2>
        <div className="flex items-center gap-4 pb-4 border-b border-border">
          {user.photoUrl ? (
            <img
              src={user.photoUrl}
              alt={user.fullName}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-soft-blue text-on-soft-blue flex items-center justify-center font-headline text-[18px] font-semibold shrink-0">
              {user.initials}
            </div>
          )}
          <div>
            <p className="font-title text-[16px] font-semibold text-main-text">{user.fullName}</p>
            <p className="font-body text-[13px] text-secondary-text">{user.subtitle}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-main-text">Full name</span>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-[8px] border border-border bg-surface px-3 py-2 font-body text-[14px] text-main-text focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-[13px] font-medium text-main-text">Email address</span>
            <input
              type="email"
              value={email}
              disabled={isGoogleUser}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-[8px] border border-border bg-surface px-3 py-2 font-body text-[14px] text-main-text disabled:opacity-70 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </label>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="font-body text-[13px] text-on-low-risk">{profileNotice}</span>
          <button
            type="submit"
            className="px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark font-label text-[13px] font-semibold transition-colors duration-150 cursor-pointer"
          >
            Save Profile
          </button>
        </div>
      </form>

      {/* Account & Password Management */}
      <section className="bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">
            Account &amp; Password Management
          </h2>
          {!isGoogleUser && newPassword.length > 0 && (
            <button
              type="button"
              onClick={() => void handlePasswordChange()}
              className="px-3 py-1.5 rounded-[8px] bg-soft-blue text-on-soft-blue font-label text-[12px] font-semibold cursor-pointer"
            >
              Update Password
            </button>
          )}
        </div>

        {isGoogleUser ? (
          <p className="font-body text-[13px] text-secondary-text">
            You are signed in with your Google account ({user.email}). Password and account recovery are managed through
            Google.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[13px] font-medium text-main-text">Current password</span>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full rounded-[8px] border border-border bg-surface px-3 py-2 font-body text-[14px] text-main-text focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-[13px] font-medium text-main-text">New password</span>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-[8px] border border-border bg-surface px-3 py-2 font-body text-[14px] text-main-text focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
            </div>
            {passwordNotice && <p className="font-body text-[13px] text-primary">{passwordNotice}</p>}
          </>
        )}

        <label className="flex items-center justify-between pt-2 border-t border-border cursor-pointer">
          <div>
            <p className="font-label text-[13px] font-medium text-main-text">Two-factor authentication</p>
            <p className="font-body text-[13px] text-secondary-text">
              Require a verification code when signing in from a new device.
            </p>
          </div>
          <input
            type="checkbox"
            checked={privacy.twoFactorEnabled}
            onChange={(e) => onUpdatePrivacy({ ...privacy, twoFactorEnabled: e.target.checked })}
            aria-label="Enable two-factor authentication"
            className="h-5 w-5 rounded border-border text-primary focus:ring-primary"
          />
        </label>
      </section>

      {/* Privacy Preferences */}
      <section className="bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col gap-4">
        <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">
          Privacy Preferences
        </h2>
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <p className="font-label text-[13px] font-medium text-main-text">
              Auto-delete uploaded files after 24 hours
            </p>
            <p className="font-body text-[13px] text-secondary-text">
              Keep only the risk summary while removing the raw document file.
            </p>
          </div>
          <input
            type="checkbox"
            checked={privacy.autoDelete24h}
            onChange={(e) => onUpdatePrivacy({ ...privacy, autoDelete24h: e.target.checked })}
            className="h-5 w-5 rounded border-border text-primary focus:ring-primary"
          />
        </label>
        <label className="flex items-center justify-between gap-4 pt-2 border-t border-border cursor-pointer">
          <div>
            <p className="font-label text-[13px] font-medium text-main-text">
              Redact personal identifiers before AI scan
            </p>
            <p className="font-body text-[13px] text-secondary-text">
              Automatically mask SSNs, bank numbers, and phone numbers.
            </p>
          </div>
          <input
            type="checkbox"
            checked={privacy.redactPii}
            onChange={(e) => onUpdatePrivacy({ ...privacy, redactPii: e.target.checked })}
            className="h-5 w-5 rounded border-border text-primary focus:ring-primary"
          />
        </label>
      </section>

      {/* Theme Settings */}
      <section className="bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col gap-4">
        <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">Theme Settings</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(
            [
              { id: 'light', label: 'Light (Default)', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
              { id: 'system', label: 'System', icon: Monitor },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTheme(opt.id)}
                className={`p-3 rounded-[8px] text-left flex items-center gap-2 transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'border-2 border-primary bg-soft-blue/40'
                    : 'border border-border bg-surface hover:border-border-strong'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-primary' : 'text-secondary-text'}`} />
                <span className="font-label text-[13px] font-medium text-main-text">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Logout */}
      <section className="bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">Sign Out</h2>
          <p className="font-body text-[13px] text-secondary-text">
            End your current DocuGuard session on this browser.
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-[8px] bg-high-risk-bg text-on-high-risk border border-high-risk/30 hover:bg-high-risk-bg/80 font-label text-[14px] font-semibold transition-colors duration-150 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </button>
      </section>
    </main>
  );
};
