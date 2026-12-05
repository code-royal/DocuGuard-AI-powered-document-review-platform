export type DocumentCategory =
  | 'Rental Agreement'
  | 'Employment Contract'
  | 'Loan Agreement'
  | 'Business Agreement'
  | 'Other';

export type RiskLevel = 'High' | 'Medium' | 'Low';
export type FindingRisk = 'high' | 'medium' | 'low';

export interface DocumentSection {
  id: string;
  heading: string;
  text: string;
  page: number;
}

export interface RiskFinding {
  id: string;
  risk: FindingRisk;
  title: string;
  sectionRef: string;
  page: number;
  originalClause: string;
  explanation: string;
  whyItMatters: string;
  suggestedAction: string;
  questionsToAsk: string[];
}

export interface AnalyzedDocument {
  id: string;
  fileName: string;
  fileSizeLabel: string;
  category: DocumentCategory;
  analysedAt: string;
  analysedTimestamp: number;
  overallScore: number;
  riskLevel: RiskLevel;
  summary: string;
  pageCount: number;
  totalClausesInspected: number;
  documentTitle: string;
  documentSubtitle: string;
  sections: DocumentSection[];
  findings: RiskFinding[];
  counts?: {
    high: number;
    medium: number;
    low: number;
  };
}

export interface ActivityItem {
  id: string;
  icon: 'alert' | 'download' | 'check' | 'upload';
  tone: 'high' | 'blue' | 'low';
  titleText: string;
  documentName?: string;
  timestamp: string;
  documentId?: string;
}

export interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  quoteRef?: string;
  recommendedReply?: string;
  timestamp: string;
}

export interface UserProfile {
  uid?: string;
  fullName: string;
  email: string;
  subtitle: string;
  initials: string;
  photoUrl?: string;
  authProvider?: 'google' | 'email';
}

export interface PrivacySettings {
  twoFactorEnabled: boolean;
  autoDelete24h: boolean;
  redactPii: boolean;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export type AppView =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'upload'
  | 'loading'
  | 'results'
  | 'viewer'
  | 'assistant'
  | 'documents'
  | 'history'
  | 'settings';
