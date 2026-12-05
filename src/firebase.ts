import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  ActivityItem,
  AnalyzedDocument,
  ChatMessage,
  PrivacySettings,
  UserProfile,
} from './types';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.addScope('email');
  provider.addScope('profile');
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function subscribeToFirebaseAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function getFirebaseIdToken(): Promise<string | null> {
  if (!auth.currentUser) return null;
  return auth.currentUser.getIdToken();
}

export async function ensureUserProfileInFirestore(
  user: User,
  defaults: {
    profile: UserProfile;
    privacy: PrivacySettings;
  }
): Promise<{ profile: UserProfile; privacy: PrivacySettings }> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        profile: {
          uid: user.uid,
          fullName: String(data.fullName || defaults.profile.fullName),
          email: String(data.email || defaults.profile.email),
          subtitle: String(data.subtitle || defaults.profile.subtitle),
          initials: String(data.initials || defaults.profile.initials),
          photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : defaults.profile.photoUrl,
          authProvider: 'google',
        },
        privacy: {
          twoFactorEnabled: Boolean(data.twoFactorEnabled),
          autoDelete24h: Boolean(data.autoDelete24h),
          redactPii: Boolean(data.redactPii),
        },
      };
    }

    const payload: Record<string, unknown> = {
      ownerId: user.uid,
      fullName: defaults.profile.fullName.slice(0, 120),
      email: defaults.profile.email.slice(0, 254),
      subtitle: defaults.profile.subtitle.slice(0, 120),
      initials: defaults.profile.initials.slice(0, 4),
      twoFactorEnabled: defaults.privacy.twoFactorEnabled,
      autoDelete24h: defaults.privacy.autoDelete24h,
      redactPii: defaults.privacy.redactPii,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (defaults.profile.photoUrl) {
      payload.photoUrl = defaults.profile.photoUrl.slice(0, 1000);
    }
    await setDoc(ref, payload);
    return defaults;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileInFirestore(
  uid: string,
  profile: UserProfile,
  privacy: PrivacySettings
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const updates: Record<string, unknown> = {
      fullName: profile.fullName.slice(0, 120),
      email: profile.email.slice(0, 254),
      subtitle: profile.subtitle.slice(0, 120),
      initials: profile.initials.slice(0, 4),
      twoFactorEnabled: privacy.twoFactorEnabled,
      autoDelete24h: privacy.autoDelete24h,
      redactPii: privacy.redactPii,
      updatedAt: serverTimestamp(),
    };
    if (profile.photoUrl) {
      updates.photoUrl = profile.photoUrl.slice(0, 1000);
    }
    await updateDoc(ref, updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserDocumentsFromFirestore(uid: string): Promise<AnalyzedDocument[]> {
  const path = `users/${uid}/documents`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snapshot = await getDocs(q);
    const docs: AnalyzedDocument[] = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        fileName: String(data.fileName || ''),
        fileSizeLabel: String(data.fileSizeLabel || ''),
        category: data.category,
        analysedAt: String(data.analysedAt || ''),
        analysedTimestamp: Number(data.analysedTimestamp || 0),
        overallScore: Number(data.overallScore || 0),
        riskLevel: data.riskLevel,
        summary: String(data.summary || ''),
        pageCount: Number(data.pageCount || 1),
        totalClausesInspected: Number(data.totalClausesInspected || 0),
        documentTitle: String(data.documentTitle || ''),
        documentSubtitle: String(data.documentSubtitle || ''),
        sections: Array.isArray(data.sections) ? data.sections : [],
        findings: Array.isArray(data.findings) ? data.findings : [],
        counts: data.counts,
      };
    });
    return docs.sort((a, b) => b.analysedTimestamp - a.analysedTimestamp);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserDocumentToFirestore(
  uid: string,
  documentData: AnalyzedDocument
): Promise<void> {
  const path = `users/${uid}/documents/${documentData.id}`;
  try {
    await setDoc(doc(db, path), {
      id: documentData.id,
      ownerId: uid,
      fileName: documentData.fileName.slice(0, 260),
      fileSizeLabel: documentData.fileSizeLabel.slice(0, 40),
      category: documentData.category,
      analysedAt: documentData.analysedAt.slice(0, 40),
      analysedTimestamp: documentData.analysedTimestamp,
      overallScore: documentData.overallScore,
      riskLevel: documentData.riskLevel,
      summary: documentData.summary.slice(0, 4000),
      pageCount: documentData.pageCount,
      totalClausesInspected: documentData.totalClausesInspected,
      documentTitle: documentData.documentTitle.slice(0, 300),
      documentSubtitle: documentData.documentSubtitle.slice(0, 300),
      sections: documentData.sections.slice(0, 100),
      findings: documentData.findings.slice(0, 50),
      counts: documentData.counts ?? { high: 0, medium: 0, low: 0 },
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserDocumentFromFirestore(uid: string, docId: string): Promise<void> {
  const path = `users/${uid}/documents/${docId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserActivitiesFromFirestore(uid: string): Promise<ActivityItem[]> {
  const path = `users/${uid}/activities`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        icon: data.icon,
        tone: data.tone,
        titleText: String(data.titleText || ''),
        documentName: typeof data.documentName === 'string' ? data.documentName : undefined,
        timestamp: String(data.timestamp || ''),
        documentId: typeof data.documentId === 'string' ? data.documentId : undefined,
      } as ActivityItem;
    });
    return items.sort((a, b) => b.id.localeCompare(a.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserActivityToFirestore(
  uid: string,
  item: ActivityItem
): Promise<void> {
  const path = `users/${uid}/activities/${item.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: item.id,
      ownerId: uid,
      icon: item.icon,
      tone: item.tone,
      titleText: item.titleText.slice(0, 400),
      timestamp: item.timestamp.slice(0, 80),
      createdAt: serverTimestamp(),
    };
    if (item.documentName) {
      payload.documentName = item.documentName.slice(0, 260);
    }
    if (item.documentId) {
      payload.documentId = item.documentId.slice(0, 128);
    }
    await setDoc(doc(db, path), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchDocMessagesFromFirestore(
  uid: string,
  docId: string
): Promise<ChatMessage[]> {
  const path = `users/${uid}/documents/${docId}/messages`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snapshot = await getDocs(q);
    const msgs = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        role: data.role,
        content: String(data.content || ''),
        quoteRef: typeof data.quoteRef === 'string' ? data.quoteRef : undefined,
        recommendedReply:
          typeof data.recommendedReply === 'string' ? data.recommendedReply : undefined,
        timestamp: String(data.timestamp || ''),
      } as ChatMessage;
    });
    return msgs.sort((a, b) => a.id.localeCompare(b.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveDocMessageToFirestore(
  uid: string,
  docId: string,
  msg: ChatMessage
): Promise<void> {
  const path = `users/${uid}/documents/${docId}/messages/${msg.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: msg.id,
      ownerId: uid,
      documentId: docId,
      role: msg.role,
      content: msg.content.slice(0, 8000),
      timestamp: msg.timestamp.slice(0, 40),
      createdAt: serverTimestamp(),
    };
    if (msg.quoteRef) {
      payload.quoteRef = msg.quoteRef.slice(0, 2000);
    }
    if (msg.recommendedReply) {
      payload.recommendedReply = msg.recommendedReply.slice(0, 2000);
    }
    await setDoc(doc(db, path), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
