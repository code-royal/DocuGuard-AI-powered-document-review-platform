import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  Lock,
  MessageSquare,
  Plus,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  ActivityItem,
  AnalyzedDocument,
  AppView,
  ChatMessage,
  DocumentCategory,
  PrivacySettings,
  ThemeMode,
  UserProfile,
} from './types';
import {
  DEFAULT_PRIVACY_SETTINGS,
  DEFAULT_USER_PROFILE,
  SAMPLE_LEASE_FILENAME,
  SAMPLE_LEASE_TEXT,
} from './data/seedData';
import {
  auth,
  deleteUserDocumentFromFirestore,
  ensureUserProfileInFirestore,
  fetchDocMessagesFromFirestore,
  fetchUserActivitiesFromFirestore,
  fetchUserDocumentsFromFirestore,
  getFirebaseIdToken,
  saveDocMessageToFirestore,
  saveUserActivityToFirestore,
  saveUserDocumentToFirestore,
  signOutFirebase,
  subscribeToFirebaseAuth,
  updateUserProfileInFirestore,
} from './firebase';
import { LandingPage } from './components/LandingPage';
import { AuthPage, type AuthSuccessPayload } from './components/AuthPage';
import { WorkspaceShell } from './components/WorkspaceShell';
import { DashboardView } from './components/DashboardView';
import { UploadView, fileToUploadPayload, type SelectedUploadPayload } from './components/UploadView';
import { LoadingView } from './components/LoadingView';
import { ResultsView } from './components/ResultsView';
import { ViewerView } from './components/ViewerView';
import { AssistantView } from './components/AssistantView';
import { HistoryView } from './components/HistoryView';
import { DocumentsVaultView } from './components/DocumentsVaultView';
import { SettingsView } from './components/SettingsView';

const THEME_STORAGE_KEY = 'docuguard_theme_v2';

function readTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return 'light';
    return JSON.parse(raw) as ThemeMode;
  } catch {
    return 'light';
  }
}

function readUserScopedStorage<T>(uid: string, suffix: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`docuguard_${uid}_${suffix}`);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeUserScopedStorage(uid: string, suffix: string, value: unknown): void {
  try {
    localStorage.setItem(`docuguard_${uid}_${suffix}`, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [view, setView] = useState<AppView>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [pendingViewAfterAuth, setPendingViewAfterAuth] = useState<AppView>('dashboard');
  const [authRedirectNotice, setAuthRedirectNotice] = useState<string | null>(null);

  const [documents, setDocuments] = useState<AnalyzedDocument[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [chatsByDoc, setChatsByDoc] = useState<Record<string, ChatMessage[]>>({});
  const [user, setUser] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [privacy, setPrivacy] = useState<PrivacySettings>(DEFAULT_PRIVACY_SETTINGS);
  const [theme, setTheme] = useState<ThemeMode>(() => readTheme());

  const [activeDocId, setActiveDocId] = useState<string>('');
  const [pendingUploadFile, setPendingUploadFile] = useState<SelectedUploadPayload | null>(null);
  const [analyzingFile, setAnalyzingFile] = useState<{
    payload: SelectedUploadPayload;
    category: DocumentCategory;
  } | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [viewerFindingId, setViewerFindingId] = useState<string | undefined>(undefined);
  const [viewerSearch, setViewerSearch] = useState('');
  const [viewerZoom, setViewerZoom] = useState(100);
  const [viewerPage, setViewerPage] = useState(1);

  const [assistantDraftPrompt, setAssistantDraftPrompt] = useState<string | undefined>(undefined);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const analyzeAbortRef = useRef<AbortController | null>(null);
  const emailSessionTokenRef = useRef<string | null>(null);

  const getAuthToken = useCallback(async (): Promise<string | null> => {
    if (auth.currentUser) {
      return getFirebaseIdToken();
    }
    return emailSessionTokenRef.current;
  }, []);

  const hydrateGoogleUser = useCallback(async (fbUser: NonNullable<typeof auth.currentUser>) => {
    const resolvedEmail = fbUser.email || '';
    const resolvedName =
      fbUser.displayName?.trim() ||
      (resolvedEmail ? resolvedEmail.split('@')[0] : 'DocuGuard User');

    const baseProfile: UserProfile = {
      uid: fbUser.uid,
      fullName: resolvedName,
      email: resolvedEmail,
      subtitle: 'Google Account',
      initials: getInitials(resolvedName),
      photoUrl: fbUser.photoURL ?? undefined,
      authProvider: 'google',
    };

    setUser(baseProfile);
    setIsAuthenticated(true);

    try {
      const synced = await ensureUserProfileInFirestore(fbUser, {
        profile: baseProfile,
        privacy: DEFAULT_PRIVACY_SETTINGS,
      });
      setUser({ ...synced.profile, uid: fbUser.uid, authProvider: 'google' });
      setPrivacy(synced.privacy);

      const [loadedDocs, loadedActivities] = await Promise.all([
        fetchUserDocumentsFromFirestore(fbUser.uid),
        fetchUserActivitiesFromFirestore(fbUser.uid),
      ]);
      setDocuments(loadedDocs);
      setActivities(loadedActivities);
      setActiveDocId((prev) => prev || loadedDocs[0]?.id || '');
    } catch (err) {
      console.error('Failed to sync Google account data:', err);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToFirebaseAuth((fbUser) => {
      if (fbUser) {
        void hydrateGoogleUser(fbUser);
      } else if (!emailSessionTokenRef.current) {
        setIsAuthenticated(false);
        setUser(DEFAULT_USER_PROFILE);
        setDocuments([]);
        setActivities([]);
        setChatsByDoc({});
        setActiveDocId('');
      }
    });
    return unsubscribe;
  }, [hydrateGoogleUser]);

  useEffect(() => {
    if (isAuthenticated && user.authProvider === 'email' && user.uid) {
      writeUserScopedStorage(user.uid, 'docs', documents);
    }
  }, [documents, isAuthenticated, user.authProvider, user.uid]);

  useEffect(() => {
    if (isAuthenticated && user.authProvider === 'email' && user.uid) {
      writeUserScopedStorage(user.uid, 'activities', activities);
    }
  }, [activities, isAuthenticated, user.authProvider, user.uid]);

  useEffect(() => {
    if (isAuthenticated && user.authProvider === 'email' && user.uid) {
      writeUserScopedStorage(user.uid, 'chats', chatsByDoc);
    }
  }, [chatsByDoc, isAuthenticated, user.authProvider, user.uid]);

  useEffect(() => {
    if (isAuthenticated && user.authProvider === 'email' && user.uid) {
      writeUserScopedStorage(user.uid, 'privacy', privacy);
    }
  }, [privacy, isAuthenticated, user.authProvider, user.uid]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(theme));
    } catch {
      // ignore
    }
    const root = document.documentElement;
    const applyTheme = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark = theme === 'dark' || (theme === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
    };
    applyTheme();

    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', applyTheme);
      return () => mq.removeEventListener('change', applyTheme);
    }
  }, [theme]);

  const activeDocument = documents.find((d) => d.id === activeDocId) ?? documents[0] ?? null;

  const openReport = (docId: string) => {
    setActiveDocId(docId);
    setViewerFindingId(undefined);
    setViewerPage(1);
    setViewerSearch('');
    setView('results');
  };

  const openViewer = (docId: string, findingId?: string) => {
    setActiveDocId(docId);
    setViewerFindingId(findingId);
    setViewerPage(1);
    setView('viewer');
  };

  const openAssistant = (docId: string, draftPrompt?: string) => {
    setActiveDocId(docId);
    setAssistantDraftPrompt(draftPrompt);
    setView('assistant');

    if (user.authProvider === 'google' && auth.currentUser && !chatsByDoc[docId]) {
      const uid = auth.currentUser.uid;
      void fetchDocMessagesFromFirestore(uid, docId)
        .then((msgs) => {
          if (msgs.length > 0) {
            setChatsByDoc((prev) => ({ ...prev, [docId]: msgs }));
          }
        })
        .catch((err) => console.error('Unable to load chat messages:', err));
    }
  };

  const runAnalysis = async (payload: SelectedUploadPayload, category: DocumentCategory) => {
    const token = await getAuthToken();
    if (!isAuthenticated || !token) {
      setPendingUploadFile(payload);
      setPendingViewAfterAuth('upload');
      setAuthMode('login');
      setAuthRedirectNotice('Please sign in or create an account to analyse a document.');
      setView('auth');
      return;
    }

    analyzeAbortRef.current?.abort();
    const controller = new AbortController();
    analyzeAbortRef.current = controller;

    setAnalyzingFile({ payload, category });
    setAnalysisError(null);
    setView('loading');

    try {
      const resp = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          fileName: payload.fileName,
          category,
          mimeType: payload.mimeType,
          contentBase64: payload.contentBase64,
          textContent: payload.textContent,
          redactPii: privacy.redactPii,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Document analysis failed.');
      }

      const now = new Date();
      const dateStr = now.toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      });
      const timeStr = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      const docId = `doc-${Date.now()}`;

      const findings = Array.isArray(data.findings) ? data.findings : [];
      const highCount = findings.filter((f: { risk: string }) => f.risk === 'high').length;
      const medCount = findings.filter((f: { risk: string }) => f.risk === 'medium').length;
      const lowCount = findings.filter((f: { risk: string }) => f.risk === 'low').length;

      const newDoc: AnalyzedDocument = {
        id: docId,
        fileName: payload.fileName,
        fileSizeLabel: payload.fileSizeLabel,
        category,
        analysedAt: dateStr,
        analysedTimestamp: now.getTime(),
        overallScore: data.overallScore,
        riskLevel: data.riskLevel,
        summary: data.summary,
        pageCount: data.pageCount,
        totalClausesInspected: data.totalClausesInspected,
        documentTitle: data.documentTitle,
        documentSubtitle: data.documentSubtitle,
        sections: data.sections,
        findings,
        counts: { high: highCount, medium: medCount, low: lowCount },
      };

      const tone: ActivityItem['tone'] =
        newDoc.riskLevel === 'High' ? 'high' : newDoc.riskLevel === 'Low' ? 'low' : 'blue';
      const icon: ActivityItem['icon'] =
        newDoc.riskLevel === 'High' ? 'alert' : newDoc.riskLevel === 'Low' ? 'check' : 'upload';

      const newActivity: ActivityItem = {
        id: `act-${Date.now()}`,
        icon,
        tone,
        titleText: `Analysed (${newDoc.overallScore}/100 ${newDoc.riskLevel} Risk):`,
        documentName: newDoc.fileName,
        timestamp: `${dateStr} · ${timeStr}`,
        documentId: docId,
      };

      const welcomeMsg: ChatMessage = {
        id: `welcome-${docId}`,
        role: 'assistant',
        content: `I've reviewed ${newDoc.fileName} and identified ${findings.length} key clauses. Ask me about any section, financial obligation, or how to phrase a question before signing.`,
        timestamp: timeStr,
      };

      setDocuments((prev) => [newDoc, ...prev]);
      setActivities((prev) => [newActivity, ...prev]);
      setChatsByDoc((prev) => ({
        ...prev,
        [docId]: [welcomeMsg],
      }));

      if (user.authProvider === 'google' && auth.currentUser) {
        const uid = auth.currentUser.uid;
        void saveUserDocumentToFirestore(uid, newDoc)
          .then(() => Promise.all([
            saveUserActivityToFirestore(uid, newActivity),
            saveDocMessageToFirestore(uid, docId, welcomeMsg),
          ]))
          .catch((err) => console.error('Failed to save analysis to Firestore:', err));
      }

      setPendingUploadFile(null);
      setActiveDocId(docId);
      setViewerFindingId(undefined);
      setView('results');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setAnalysisError(err instanceof Error ? err.message : 'Unable to complete document analysis.');
    }
  };

  const handleQuickFileFromDashboard = async (file: File) => {
    try {
      const payload = await fileToUploadPayload(file);
      setPendingUploadFile(payload);
      setView('upload');
    } catch {
      setView('upload');
    }
  };

  const handleDeleteDocument = (docId: string) => {
    setDocuments((prev) => {
      const remaining = prev.filter((d) => d.id !== docId);
      if (activeDocId === docId) {
        setActiveDocId(remaining[0]?.id ?? '');
      }
      return remaining;
    });
    if (user.authProvider === 'google' && auth.currentUser) {
      void deleteUserDocumentFromFirestore(auth.currentUser.uid, docId).catch((err) =>
        console.error('Failed to delete document from Firestore:', err)
      );
    }
  };

  const handleDownloadReport = (doc: AnalyzedDocument) => {
    const htmlContent = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>DocuGuard Report — ${escapeHtml(doc.fileName)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #172033; max-width: 820px; margin: 40px auto; padding: 0 24px; line-height: 1.6; }
  h1 { margin-bottom: 4px; }
  .meta { color: #697386; font-size: 14px; margin-bottom: 24px; }
  .summary { background: #F8F9FC; border: 1px solid #E8EBF2; border-radius: 10px; padding: 16px; margin-bottom: 24px; }
  .finding { border: 1px solid #E8EBF2; border-radius: 10px; padding: 16px; margin-bottom: 16px; }
  .badge { display: inline-block; font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 4px; text-transform: uppercase; }
  .high { background: #FFEDEB; color: #3B000B; }
  .medium { background: #FFEEDD; color: #603C00; }
  .low { background: #E8F7F1; color: #00291D; }
  blockquote { margin: 10px 0; padding: 10px 14px; background: #F8F9FC; border-radius: 6px; font-style: italic; }
</style>
</head>
<body>
  <h1>DocuGuard Analysis Report</h1>
  <div class="meta">${escapeHtml(doc.fileName)} · ${escapeHtml(doc.category)} · Analysed ${escapeHtml(doc.analysedAt)} · Overall Risk Score: ${doc.overallScore}/100 (${escapeHtml(doc.riskLevel)} Risk)</div>
  <div class="summary"><strong>Executive Summary:</strong> ${escapeHtml(doc.summary)}</div>
  <h2>Clause Findings (${doc.findings.length})</h2>
  ${doc.findings
    .map(
      (f) => `<div class="finding">
        <span class="badge ${escapeHtml(f.risk)}">${escapeHtml(f.risk)}</span>
        <strong> ${escapeHtml(f.title)}</strong> (${escapeHtml(f.sectionRef)} · Page ${f.page})
        ${f.originalClause ? `<blockquote>"${escapeHtml(f.originalClause)}"</blockquote>` : ''}
        <p><strong>Explanation:</strong> ${escapeHtml(f.explanation)}</p>
        <p><strong>Why It Matters:</strong> ${escapeHtml(f.whyItMatters)}</p>
        <p><strong>Suggested Action:</strong> ${escapeHtml(f.suggestedAction)}</p>
      </div>`
    )
    .join('')}
  <p style="font-size:12px;color:#697386;margin-top:32px;">Generated by DocuGuard · Informational risk analysis, not formal legal advice.</p>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const cleanBase = doc.fileName.replace(/\.[^.]+$/, '');
    link.href = url;
    link.download = `${cleanBase}_DocuGuard_Report.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    const now = new Date();
    const exportActivity: ActivityItem = {
      id: `act-${Date.now()}`,
      icon: 'download',
      tone: 'blue',
      titleText: 'Exported report for',
      documentName: doc.fileName,
      timestamp: `${now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })} · ${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`,
      documentId: doc.id,
    };
    setActivities((prev) => [exportActivity, ...prev]);

    if (user.authProvider === 'google' && auth.currentUser) {
      void saveUserActivityToFirestore(auth.currentUser.uid, exportActivity).catch((err) =>
        console.error('Failed to save export activity:', err)
      );
    }
  };

  const handleAppendChatMessage = (docId: string, msg: ChatMessage) => {
    setChatsByDoc((prev) => {
      const existing = prev[docId] ?? [
        {
          id: `welcome-${docId}`,
          role: 'assistant',
          content:
            'Ask me about any section, financial obligation, or how to phrase a question before signing this document.',
          timestamp: msg.timestamp,
        },
      ];
      return {
        ...prev,
        [docId]: [...existing, msg],
      };
    });

    if (user.authProvider === 'google' && auth.currentUser) {
      void saveDocMessageToFirestore(auth.currentUser.uid, docId, msg).catch((err) =>
        console.error('Failed to save chat message:', err)
      );
    }
  };

  const handleLogout = async (nextView: AppView = 'auth') => {
    emailSessionTokenRef.current = null;
    if (auth.currentUser) {
      try {
        await signOutFirebase();
      } catch (err) {
        console.error('Sign out error:', err);
      }
    }
    setIsAuthenticated(false);
    setUser(DEFAULT_USER_PROFILE);
    setPrivacy(DEFAULT_PRIVACY_SETTINGS);
    setDocuments([]);
    setActivities([]);
    setChatsByDoc({});
    setActiveDocId('');
    setPendingUploadFile(null);
    setNotificationsOpen(false);
    setPendingViewAfterAuth('dashboard');
    setAuthMode('login');
    setAuthRedirectNotice(
      nextView === 'auth' ? 'You have signed out. Sign in again to access your workspace.' : null
    );
    setView(nextView);
  };

  const navigateProtected = (targetView: AppView, noticeMessage?: string) => {
    if (!isAuthenticated) {
      setPendingViewAfterAuth(targetView);
      setAuthMode('login');
      setAuthRedirectNotice(
        noticeMessage ?? 'Please sign in to access document analysis, history, and workspace tools.'
      );
      setView('auth');
      return;
    }
    setView(targetView);
  };

  const handleAuthSuccess = (payload: AuthSuccessPayload) => {
    setAuthRedirectNotice(null);
    if (payload.provider === 'email') {
      emailSessionTokenRef.current = payload.sessionToken ?? null;
      const emailProfile: UserProfile = {
        uid: payload.uid,
        fullName: payload.fullName,
        email: payload.email,
        subtitle: 'Personal Account',
        initials: getInitials(payload.fullName),
        authProvider: 'email',
      };
      setUser(emailProfile);
      const savedDocs = readUserScopedStorage<AnalyzedDocument[]>(payload.uid, 'docs', []);
      const savedActs = readUserScopedStorage<ActivityItem[]>(payload.uid, 'activities', []);
      const savedChats = readUserScopedStorage<Record<string, ChatMessage[]>>(payload.uid, 'chats', {});
      const savedPrivacy = readUserScopedStorage<PrivacySettings>(
        payload.uid,
        'privacy',
        DEFAULT_PRIVACY_SETTINGS
      );
      setDocuments(savedDocs);
      setActivities(savedActs);
      setChatsByDoc(savedChats);
      setPrivacy(savedPrivacy);
      setActiveDocId(savedDocs[0]?.id ?? '');
      setIsAuthenticated(true);
    } else {
      emailSessionTokenRef.current = null;
      const googleProfile: UserProfile = {
        uid: payload.uid,
        fullName: payload.fullName,
        email: payload.email,
        subtitle: 'Google Account',
        initials: getInitials(payload.fullName),
        photoUrl: payload.photoUrl,
        authProvider: 'google',
      };
      setUser(googleProfile);
      setIsAuthenticated(true);
    }

    setView(pendingViewAfterAuth || 'dashboard');
  };

  if (view === 'landing') {
    return (
      <LandingPage
        isAuthenticated={isAuthenticated}
        user={isAuthenticated ? user : null}
        onLogin={() => {
          setPendingViewAfterAuth('dashboard');
          setAuthRedirectNotice(null);
          setAuthMode('login');
          setView('auth');
        }}
        onGetStarted={() => {
          setPendingViewAfterAuth('dashboard');
          setAuthRedirectNotice(null);
          setAuthMode('register');
          setView('auth');
        }}
        onGoToDashboard={() => navigateProtected('dashboard')}
        onOpenSettings={() => navigateProtected('settings')}
        onLogout={() => void handleLogout('landing')}
        onAnalyseDocument={() => {
          setPendingUploadFile(null);
          navigateProtected('upload', 'Please sign in or create an account to analyse a document.');
        }}
        onTrySample={() => {
          if (!isAuthenticated) {
            setPendingUploadFile({
              fileName: SAMPLE_LEASE_FILENAME,
              fileSizeLabel: '2.4 MB',
              mimeType: 'text/plain',
              textContent: SAMPLE_LEASE_TEXT,
            });
            navigateProtected('upload', 'Please sign in to run AI analysis on the sample lease.');
            return;
          }
          void runAnalysis(
            {
              fileName: SAMPLE_LEASE_FILENAME,
              fileSizeLabel: '2.4 MB',
              mimeType: 'text/plain',
              textContent: SAMPLE_LEASE_TEXT,
            },
            'Rental Agreement'
          );
        }}
        onInspectSamplePreview={() => {
          if (!isAuthenticated) {
            navigateProtected('dashboard', 'Please sign in to open your workspace and analyse documents.');
            return;
          }
          if (documents[0]) {
            openReport(documents[0].id);
          } else {
            setView('dashboard');
          }
        }}
      />
    );
  }

  if (view === 'auth' || !isAuthenticated) {
    return (
      <AuthPage
        initialMode={authMode}
        defaultEmail={isAuthenticated ? user.email : ''}
        redirectNotice={authRedirectNotice}
        onBackToLanding={() => {
          setAuthRedirectNotice(null);
          setView('landing');
        }}
        onSuccess={handleAuthSuccess}
      />
    );
  }

  // Contextual Header Left & Right inside WorkspaceShell
  let headerLeft: React.ReactNode = null;
  let headerRight: React.ReactNode = null;

  if (view === 'dashboard') {
    headerLeft = (
      <div className="flex items-center gap-2">
        <span className="font-label text-[13px] font-medium text-secondary-text">Workspace</span>
        <span className="text-border-strong">/</span>
        <span className="font-label text-[13px] font-medium text-main-text">Overview</span>
      </div>
    );
    headerRight = (
      <div className="relative flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => {
            setPendingUploadFile(null);
            setView('upload');
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark transition-colors duration-150 font-label text-[14px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Analyse Document</span>
        </button>

        <button
          type="button"
          aria-label="Notifications"
          onClick={() => setNotificationsOpen((o) => !o)}
          className="relative inline-flex items-center justify-center w-9 h-9 rounded-[8px] bg-surface text-secondary-text border border-border hover:text-main-text hover:bg-background transition-colors duration-150 shrink-0 cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          {activities.length > 0 && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary" />}
        </button>

        {notificationsOpen && (
          <div className="absolute right-0 top-12 w-[min(20rem,calc(100vw-2rem))] bg-surface border border-border rounded-[12px] p-4 shadow-lg z-30 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-headline text-[14px] font-semibold text-main-text">Recent Alerts</span>
              <button
                type="button"
                onClick={() => setNotificationsOpen(false)}
                className="font-label text-[12px] text-primary hover:underline cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="flex flex-col gap-2">
              {activities.length === 0 ? (
                <p className="font-body text-[12px] text-secondary-text py-2">
                  No alerts yet. Alerts appear once you analyse a document.
                </p>
              ) : (
                activities.slice(0, 3).map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => {
                      setNotificationsOpen(false);
                      if (act.documentId) openReport(act.documentId);
                    }}
                    className="text-left p-2.5 rounded-[8px] bg-background hover:bg-soft-blue/40 border border-border transition-colors cursor-pointer"
                  >
                    <p className="font-body text-[12px] text-main-text">
                      {act.titleText}
                      {act.documentName ? (
                        <>
                          {' '}
                          <strong className="font-semibold">{act.documentName}</strong>
                        </>
                      ) : null}
                    </p>
                    <p className="font-body text-[11px] text-secondary-text mt-0.5">{act.timestamp}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    );
  } else if (view === 'upload') {
    headerLeft = (
      <div className="flex items-center gap-2">
        <span className="font-label text-[13px] font-medium text-secondary-text">Workspace</span>
        <span className="text-border-strong">/</span>
        <span className="font-label text-[13px] font-medium text-main-text">Analyse Document</span>
      </div>
    );
    headerRight = (
      <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-low-risk-bg text-on-low-risk font-label text-[12px] font-semibold whitespace-nowrap">
        <Lock className="w-3.5 h-3.5" />
        Encrypted Upload
      </span>
    );
  } else if (view === 'loading') {
    headerLeft = (
      <div className="flex items-center gap-2 min-w-0">
        <span className="font-label text-[13px] font-medium text-secondary-text truncate">
          {analyzingFile?.payload.fileName ?? 'Document'}
        </span>
        <span className="text-border-strong">·</span>
        <span className="font-label text-[13px] font-medium text-primary">Analysing</span>
      </div>
    );
    headerRight = (
      <button
        type="button"
        onClick={() => {
          analyzeAbortRef.current?.abort();
          setView('upload');
        }}
        className="font-label text-[13px] font-medium text-secondary-text hover:text-main-text cursor-pointer"
      >
        Cancel
      </button>
    );
  } else if (view === 'results' && activeDocument) {
    headerLeft = (
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => setView('history')}
          className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-secondary-text hover:text-main-text whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <span className="text-border-strong">/</span>
        <span className="font-label text-[13px] font-medium text-main-text truncate">
          {activeDocument.fileName}
        </span>
      </div>
    );
    headerRight = (
      <>
        <button
          type="button"
          onClick={() => openViewer(activeDocument.id)}
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] bg-surface border border-border text-main-text hover:bg-background font-label text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Columns2 className="w-4 h-4 text-primary" />
          <span>Document Viewer</span>
        </button>
        <button
          type="button"
          onClick={() => openAssistant(activeDocument.id)}
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] bg-soft-blue text-on-soft-blue hover:opacity-90 font-label text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Ask DocuGuard</span>
        </button>
        <button
          type="button"
          onClick={() => handleDownloadReport(activeDocument)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark transition-colors duration-150 font-label text-[14px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Download Report</span>
        </button>
      </>
    );
  } else if (view === 'viewer' && activeDocument) {
    headerLeft = (
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => setView('results')}
          className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-secondary-text hover:text-main-text whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Report</span>
        </button>
        <span className="text-border-strong">/</span>
        <h1 className="font-headline text-[16px] font-semibold text-main-text truncate">
          {activeDocument.fileName}
        </h1>
        <span
          className={`hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] font-label text-[12px] font-semibold tabular-nums whitespace-nowrap shrink-0 ${
            activeDocument.riskLevel === 'High'
              ? 'bg-high-risk-bg text-on-high-risk'
              : activeDocument.riskLevel === 'Medium'
              ? 'bg-medium-risk-bg text-on-medium-risk'
              : 'bg-low-risk-bg text-on-low-risk'
          }`}
        >
          {activeDocument.overallScore}/100 {activeDocument.riskLevel} Risk
        </span>
      </div>
    );
    headerRight = (
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-secondary-text absolute left-2.5 pointer-events-none" />
          <input
            type="search"
            value={viewerSearch}
            onChange={(e) => setViewerSearch(e.target.value)}
            placeholder="Search document..."
            aria-label="Search document"
            className="w-40 sm:w-52 rounded-[8px] border border-border bg-background pl-8 pr-2.5 py-1.5 font-body text-[13px] text-main-text placeholder:text-secondary-text focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </div>

        <div className="inline-flex items-center border border-border rounded-[8px] bg-surface">
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setViewerZoom((z) => Math.max(75, z - 10))}
            className="p-1.5 text-secondary-text hover:text-main-text border-r border-border cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="px-2.5 font-label text-[12px] font-semibold text-main-text tabular-nums">
            {viewerZoom}%
          </span>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setViewerZoom((z) => Math.min(150, z + 10))}
            className="p-1.5 text-secondary-text hover:text-main-text border-l border-border cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        <div className="inline-flex items-center border border-border rounded-[8px] bg-surface">
          <button
            type="button"
            aria-label="Previous page"
            onClick={() => setViewerPage((p) => Math.max(1, p - 1))}
            className="p-1.5 text-secondary-text hover:text-main-text border-r border-border cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2.5 font-label text-[12px] font-semibold text-main-text tabular-nums whitespace-nowrap">
            Page {viewerPage} of {activeDocument.pageCount}
          </span>
          <button
            type="button"
            aria-label="Next page"
            onClick={() => setViewerPage((p) => Math.min(activeDocument.pageCount, p + 1))}
            className="p-1.5 text-secondary-text hover:text-main-text border-l border-border cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  } else if (view === 'assistant' && activeDocument) {
    headerLeft = (
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => setView('results')}
          className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-secondary-text hover:text-main-text whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Analysis Report</span>
        </button>
        <span className="text-border-strong">/</span>
        <span className="font-label text-[13px] font-medium text-main-text truncate">
          {activeDocument.fileName}
        </span>
      </div>
    );
    headerRight = (
      <button
        type="button"
        onClick={() => openViewer(activeDocument.id)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-surface border border-border text-main-text hover:bg-background font-label text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Columns2 className="w-4 h-4 text-primary" />
        <span>View Document</span>
      </button>
    );
  } else if (view === 'documents') {
    headerLeft = (
      <div className="flex items-center gap-2">
        <span className="font-label text-[13px] font-medium text-secondary-text">Workspace</span>
        <span className="text-border-strong">/</span>
        <span className="font-label text-[13px] font-medium text-main-text">My Documents</span>
      </div>
    );
    headerRight = (
      <button
        type="button"
        onClick={() => {
          setPendingUploadFile(null);
          setView('upload');
        }}
        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark transition-colors duration-150 font-label text-[14px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Analyse Document</span>
      </button>
    );
  } else if (view === 'history') {
    headerLeft = (
      <div className="flex items-center gap-2">
        <span className="font-label text-[13px] font-medium text-secondary-text">Workspace</span>
        <span className="text-border-strong">/</span>
        <span className="font-label text-[13px] font-medium text-main-text">Analysis History</span>
      </div>
    );
    headerRight = (
      <button
        type="button"
        onClick={() => {
          setPendingUploadFile(null);
          setView('upload');
        }}
        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark transition-colors duration-150 font-label text-[14px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Analyse Document</span>
      </button>
    );
  } else if (view === 'settings') {
    headerLeft = (
      <div className="flex items-center gap-2">
        <span className="font-label text-[13px] font-medium text-secondary-text">Workspace</span>
        <span className="text-border-strong">/</span>
        <span className="font-label text-[13px] font-medium text-main-text">Settings</span>
      </div>
    );
  }

  return (
    <WorkspaceShell
      activeView={view}
      user={user}
      onNavigate={(nextView) => {
        setNotificationsOpen(false);
        if (nextView === 'landing') {
          setView('landing');
          return;
        }
        if (nextView === 'upload') {
          setPendingUploadFile(null);
        }
        navigateProtected(nextView);
      }}
      headerLeft={headerLeft}
      headerRight={headerRight}
    >
      {view === 'dashboard' && (
        <DashboardView
          documents={documents}
          activities={activities}
          onOpenReport={openReport}
          onViewAllHistory={() => setView('history')}
          onGoToUpload={() => {
            setPendingUploadFile(null);
            setView('upload');
          }}
          onQuickFileSelected={handleQuickFileFromDashboard}
        />
      )}

      {view === 'upload' && (
        <UploadView
          initialFile={pendingUploadFile}
          onStartAnalysis={(payload, category) => {
            void runAnalysis(payload, category);
          }}
        />
      )}

      {view === 'loading' && (
        <LoadingView
          fileName={analyzingFile?.payload.fileName ?? 'Document'}
          error={analysisError}
          onRetry={() => {
            if (analyzingFile) {
              void runAnalysis(analyzingFile.payload, analyzingFile.category);
            } else {
              setView('upload');
            }
          }}
          onCancel={() => {
            analyzeAbortRef.current?.abort();
            setView('upload');
          }}
        />
      )}

      {view === 'results' && activeDocument && (
        <ResultsView
          document={activeDocument}
          onOpenViewer={(findingId) => openViewer(activeDocument.id, findingId)}
          onOpenAssistant={(prompt) => openAssistant(activeDocument.id, prompt)}
        />
      )}

      {view === 'viewer' && activeDocument && (
        <ViewerView
          document={activeDocument}
          initialFindingId={viewerFindingId}
          searchQuery={viewerSearch}
          zoomPercent={viewerZoom}
          currentPage={viewerPage}
          onPageChange={setViewerPage}
          onAskAboutFinding={(finding) =>
            openAssistant(
              activeDocument.id,
              `Why is "${finding.title}" (${finding.sectionRef}) risky, and what should I ask?`
            )
          }
        />
      )}

      {view === 'assistant' && activeDocument && (
        <AssistantView
          document={activeDocument}
          messages={
            chatsByDoc[activeDocument.id] ?? [
              {
                id: `welcome-${activeDocument.id}`,
                role: 'assistant',
                content: `I've reviewed ${activeDocument.fileName}. Ask me about any section, financial obligation, or how to phrase a question before signing.`,
                timestamp: 'Now',
              },
            ]
          }
          initialDraftPrompt={assistantDraftPrompt}
          redactPii={privacy.redactPii}
          getAuthToken={getAuthToken}
          onAppendMessage={handleAppendChatMessage}
        />
      )}

      {view === 'documents' && (
        <DocumentsVaultView
          documents={documents}
          onOpenReport={openReport}
          onOpenViewer={(id) => openViewer(id)}
          onOpenAssistant={(id) => openAssistant(id)}
          onDownloadReport={handleDownloadReport}
          onDeleteDocument={handleDeleteDocument}
          onUploadNew={() => {
            setPendingUploadFile(null);
            setView('upload');
          }}
        />
      )}

      {view === 'history' && (
        <HistoryView
          documents={documents}
          onViewReport={openReport}
          onDeleteDocument={handleDeleteDocument}
        />
      )}

      {view === 'settings' && (
        <SettingsView
          user={user}
          privacy={privacy}
          theme={theme}
          getAuthToken={getAuthToken}
          onSaveProfile={(fullName, email) => {
            const nextProfile: UserProfile = {
              ...user,
              fullName,
              email,
              initials: getInitials(fullName),
            };
            setUser(nextProfile);
            if (user.authProvider === 'google' && auth.currentUser) {
              void updateUserProfileInFirestore(auth.currentUser.uid, nextProfile, privacy).catch(
                (err) => console.error('Failed to save profile to Firestore:', err)
              );
            }
          }}
          onUpdatePrivacy={(nextPrivacy) => {
            setPrivacy(nextPrivacy);
            if (user.authProvider === 'google' && auth.currentUser) {
              void updateUserProfileInFirestore(auth.currentUser.uid, user, nextPrivacy).catch(
                (err) => console.error('Failed to save privacy settings to Firestore:', err)
              );
            }
          }}
          onChangeTheme={setTheme}
          onLogout={() => void handleLogout('auth')}
        />
      )}

      {(view === 'results' || view === 'viewer' || view === 'assistant') && !activeDocument && (
        <main className="flex-1 p-8 flex flex-col items-center justify-center text-center gap-3">
          <p className="font-body text-[15px] text-secondary-text">
            No document selected. Choose a document from your vault or upload a new one.
          </p>
          <button
            type="button"
            onClick={() => setView('upload')}
            className="px-4 py-2 rounded-[8px] bg-primary text-on-primary font-label text-[14px] font-semibold cursor-pointer"
          >
            Analyse Document
          </button>
        </main>
      )}
    </WorkspaceShell>
  );
}
