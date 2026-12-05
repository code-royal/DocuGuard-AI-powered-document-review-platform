import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mammoth from 'mammoth';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth, type Auth as AdminAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface StoredAccount {
  uid: string;
  fullName: string;
  email: string;
  salt: string;
  passwordHash: string;
}

interface AuthenticatedUser {
  uid: string;
  email: string;
  fullName: string;
  provider: 'google' | 'email';
}

interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUser;
}

const emailAccounts = new Map<string, StoredAccount>();

function getFirebaseAdminAuth(): AdminAuth | null {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = fs.readFileSync(configPath, 'utf-8');
    const config = JSON.parse(raw) as { projectId?: string };
    const projectId = config.projectId;
    if (!projectId || projectId === 'remixed-project-id') return null;

    const app = getApps().length ? getApp() : initializeApp({ projectId });
    return getAdminAuth(app);
  } catch (err) {
    console.warn('Firebase Admin initialization skipped:', err);
    return null;
  }
}

const firebaseAdminAuth = getFirebaseAdminAuth();

function scryptAsync(password: string, salt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey.toString('hex'));
    });
  });
}

function createSessionToken(user: AuthenticatedUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid: user.uid,
      email: user.email,
      fullName: user.fullName,
      provider: user.provider,
      exp: Date.now() + SESSION_TTL_MS,
    })
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifySessionToken(token: string): AuthenticatedUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      uid?: string;
      email?: string;
      fullName?: string;
      provider?: 'google' | 'email';
      exp?: number;
    };
    if (!decoded.uid || !decoded.email || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return {
      uid: decoded.uid,
      email: decoded.email,
      fullName: decoded.fullName || decoded.email.split('@')[0],
      provider: decoded.provider || 'email',
    };
  } catch {
    return null;
  }
}

async function resolveAuthUser(req: Request): Promise<AuthenticatedUser | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;

  if (firebaseAdminAuth) {
    try {
      const decoded = await firebaseAdminAuth.verifyIdToken(token);
      return {
        uid: decoded.uid,
        email: decoded.email || '',
        fullName:
          typeof decoded.name === 'string' && decoded.name.trim()
            ? decoded.name
            : (decoded.email || 'User').split('@')[0],
        provider: 'google',
      };
    } catch {
      // Not a Firebase ID token; fall through to verify custom session token.
    }
  }

  return verifySessionToken(token);
}

async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const user = await resolveAuthUser(req);
  if (!user) {
    res.status(401).json({
      error: 'Authentication required. Please sign in to analyse documents.',
    });
    return;
  }
  req.authUser = user;
  next();
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function redactSensitiveText(input: string): string {
  return input
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[REDACTED_SSN]')
    .replace(/\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g, '[REDACTED_PHONE]')
    .replace(/\b(?:\d{4}[-\s]?){3}\d{4}\b/g, '[REDACTED_CARD]')
    .replace(/\b(?:account|acct|routing)\s*(?:no\.?|number|#|:)?\s*\d{5,14}\b/gi, '[REDACTED_ACCOUNT]');
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    overallScore: {
      type: Type.INTEGER,
      description: 'Overall risk score from 0 (safest) to 100 (highest risk).',
    },
    riskLevel: {
      type: Type.STRING,
      description: 'Must be exactly one of: High, Medium, Low.',
    },
    summary: {
      type: Type.STRING,
      description: 'Concise 2-sentence plain-English executive summary highlighting the primary risks and recommended next step.',
    },
    pageCount: {
      type: Type.INTEGER,
      description: 'Estimated or actual number of pages in the document (minimum 1).',
    },
    totalClausesInspected: {
      type: Type.INTEGER,
      description: 'Total number of clauses inspected in the agreement.',
    },
    documentTitle: {
      type: Type.STRING,
      description: 'Formal document header title (e.g. RESIDENTIAL LEASE AGREEMENT).',
    },
    documentSubtitle: {
      type: Type.STRING,
      description: 'Short subtitle identifying the parties or property/role (e.g. Oakwood Properties LLC · Unit 4B).',
    },
    sections: {
      type: Type.ARRAY,
      description: 'Ordered list of readable document sections/paragraphs extracted from the uploaded agreement so the user can read and highlight clauses.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: 'Unique section identifier like sec-1, sec-2' },
          heading: { type: Type.STRING, description: 'Section heading like 1. Parties and Premises' },
          text: { type: Type.STRING, description: 'Full text of this section verbatim from the document.' },
          page: { type: Type.INTEGER, description: 'Page number (1-indexed).' },
        },
        required: ['id', 'heading', 'text', 'page'],
      },
    },
    findings: {
      type: Type.ARRAY,
      description: 'List of 4 to 10 key clause findings categorized as high, medium, or low risk.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: 'Unique finding id like finding-1' },
          risk: { type: Type.STRING, description: 'Must be exactly one of: high, medium, low.' },
          title: { type: Type.STRING, description: 'Short descriptive finding title (e.g. Unrestricted Rent Increase).' },
          sectionRef: { type: Type.STRING, description: 'Section reference (e.g. Section 4.2).' },
          page: { type: Type.INTEGER, description: 'Page number where this clause appears (1-indexed).' },
          originalClause: { type: Type.STRING, description: 'Exact verbatim quote from the document text so it can be highlighted directly inside the document viewer.' },
          explanation: { type: Type.STRING, description: 'Plain-English explanation of what this clause does.' },
          whyItMatters: { type: Type.STRING, description: 'Concrete real-world financial or legal impact on the signer.' },
          suggestedAction: { type: Type.STRING, description: 'Specific practical revision or negotiation request.' },
          questionsToAsk: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '1 to 3 direct questions the signer can ask before signing.',
          },
        },
        required: [
          'id',
          'risk',
          'title',
          'sectionRef',
          'page',
          'originalClause',
          'explanation',
          'whyItMatters',
          'suggestedAction',
          'questionsToAsk',
        ],
      },
    },
  },
  required: [
    'overallScore',
    'riskLevel',
    'summary',
    'pageCount',
    'totalClausesInspected',
    'documentTitle',
    'documentSubtitle',
    'sections',
    'findings',
  ],
};

const chatResponseSchema = {
  type: Type.OBJECT,
  properties: {
    quoteRef: {
      type: Type.STRING,
      description: 'Optional relevant section reference and short quote from the document (empty string if general).',
    },
    explanation: {
      type: Type.STRING,
      description: 'Clear, plain-English answer grounded strictly in the provided agreement text and risk findings.',
    },
    recommendedReply: {
      type: Type.STRING,
      description: 'Optional practical negotiation question or reply the user can send to the other party (empty string if not applicable).',
    },
  },
  required: ['quoteRef', 'explanation', 'recommendedReply'],
};

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/auth/register', async (req, res) => {
    try {
      const fullName = String(req.body?.fullName ?? '').trim();
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');

      if (!fullName || fullName.length > 120) {
        res.status(400).json({ error: 'Please enter a valid full name.' });
        return;
      }
      if (!email || !email.includes('@') || email.length > 254) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }
      if (emailAccounts.has(email)) {
        res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
        return;
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = await scryptAsync(password, salt);
      const uid = `usr_${crypto.createHash('sha256').update(email).digest('hex').slice(0, 20)}`;

      const account: StoredAccount = {
        uid,
        fullName,
        email,
        salt,
        passwordHash,
      };
      emailAccounts.set(email, account);

      const authUser: AuthenticatedUser = {
        uid,
        email,
        fullName,
        provider: 'email',
      };
      const token = createSessionToken(authUser);
      res.status(201).json({ token, user: authUser });
    } catch (err) {
      console.error('Register error:', err);
      res.status(500).json({ error: 'Unable to create account.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');

      if (!email || !email.includes('@')) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: 'Please enter your password (minimum 6 characters).' });
        return;
      }

      const account = emailAccounts.get(email);
      if (!account) {
        res.status(401).json({ error: 'No account found for that email. Please create an account or continue with Google.' });
        return;
      }

      const candidateHash = await scryptAsync(password, account.salt);
      const storedBuf = Buffer.from(account.passwordHash, 'hex');
      const candidateBuf = Buffer.from(candidateHash, 'hex');
      if (storedBuf.length !== candidateBuf.length || !crypto.timingSafeEqual(storedBuf, candidateBuf)) {
        res.status(401).json({ error: 'Incorrect email or password.' });
        return;
      }

      const authUser: AuthenticatedUser = {
        uid: account.uid,
        email: account.email,
        fullName: account.fullName,
        provider: 'email',
      };
      const token = createSessionToken(authUser);
      res.json({ token, user: authUser });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Unable to sign in.' });
    }
  });

  app.post('/api/auth/change-password', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = req.authUser;
      if (!user || user.provider !== 'email') {
        res.status(400).json({ error: 'Password changes are managed through your Google account.' });
        return;
      }
      const currentPassword = String(req.body?.currentPassword ?? '');
      const newPassword = String(req.body?.newPassword ?? '');
      if (newPassword.length < 8) {
        res.status(400).json({ error: 'Please enter a new password of at least 8 characters.' });
        return;
      }

      const account = emailAccounts.get(user.email.toLowerCase());
      if (!account) {
        res.status(404).json({ error: 'Account record not found.' });
        return;
      }

      const candidateHash = await scryptAsync(currentPassword, account.salt);
      const storedBuf = Buffer.from(account.passwordHash, 'hex');
      const candidateBuf = Buffer.from(candidateHash, 'hex');
      if (storedBuf.length !== candidateBuf.length || !crypto.timingSafeEqual(storedBuf, candidateBuf)) {
        res.status(401).json({ error: 'Current password is incorrect.' });
        return;
      }

      const newSalt = crypto.randomBytes(16).toString('hex');
      account.salt = newSalt;
      account.passwordHash = await scryptAsync(newPassword, newSalt);
      res.json({ ok: true });
    } catch (err) {
      console.error('Password change error:', err);
      res.status(500).json({ error: 'Unable to update password.' });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.authUser });
  });

  app.post('/api/analyze', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const {
        fileName = 'Document.txt',
        category = 'Rental Agreement',
        mimeType = 'text/plain',
        contentBase64,
        textContent,
        redactPii = true,
      } = req.body ?? {};

      const ai = getAiClient();
      let extractedText = typeof textContent === 'string' ? textContent.trim() : '';
      let pdfBase64: string | null = null;

      if (!extractedText && typeof contentBase64 === 'string' && contentBase64.length > 0) {
        const lowerName = String(fileName).toLowerCase();
        const buffer = Buffer.from(contentBase64, 'base64');

        if (mimeType === 'application/pdf' || lowerName.endsWith('.pdf')) {
          pdfBase64 = contentBase64;
        } else if (
          mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
          lowerName.endsWith('.docx')
        ) {
          const result = await mammoth.extractRawText({ buffer });
          extractedText = result.value.trim();
        } else {
          extractedText = buffer.toString('utf-8').trim();
        }
      }

      if (!extractedText && !pdfBase64) {
        res.status(400).json({ error: 'No readable document content was provided.' });
        return;
      }

      if (extractedText && redactPii) {
        extractedText = redactSensitiveText(extractedText);
      }

      const systemInstruction =
        'You are DocuGuard, an expert consumer and business contract risk analyst. ' +
        'Your job is to protect everyday people and small businesses from hidden obligations, one-sided liabilities, surprise fees, and unfair clauses before they sign. ' +
        'Analyze the agreement thoroughly in plain English. Ensure every `originalClause` in `findings` is an exact verbatim substring of the corresponding `sections[].text` so the UI can highlight it automatically. ' +
        'Include High, Medium, and Low risk findings so the signer sees both risks and fair standard terms. Provide informational risk analysis, not formal legal advice.';

      const userPrompt = `Analyze this ${category} document named "${fileName}". ` +
        (redactPii ? 'Personal identifiers should be kept masked if present. ' : '') +
        'Return structured JSON matching the schema, with at least 4 and up to 10 findings across High, Medium, and Low risk levels, plus clean document sections.';

      const contents = pdfBase64
        ? {
            parts: [
              {
                inlineData: {
                  mimeType: 'application/pdf',
                  data: pdfBase64,
                },
              },
              {
                text: userPrompt,
              },
            ],
          }
        : `${userPrompt}\n\n--- DOCUMENT TEXT START ---\n${extractedText.slice(0, 80000)}\n--- DOCUMENT TEXT END ---`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: analysisResponseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson);

      const findings = Array.isArray(parsed.findings)
        ? parsed.findings.map((f: Record<string, unknown>, idx: number) => {
            const rawRisk = String(f.risk ?? 'medium').toLowerCase();
            const risk = rawRisk === 'high' || rawRisk === 'medium' || rawRisk === 'low' ? rawRisk : 'medium';
            return {
              id: String(f.id || `finding-${idx + 1}`),
              risk,
              title: String(f.title || 'Clause Review'),
              sectionRef: String(f.sectionRef || `Section ${idx + 1}`),
              page: Number(f.page) > 0 ? Number(f.page) : 1,
              originalClause: String(f.originalClause || ''),
              explanation: String(f.explanation || ''),
              whyItMatters: String(f.whyItMatters || ''),
              suggestedAction: String(f.suggestedAction || ''),
              questionsToAsk: Array.isArray(f.questionsToAsk)
                ? f.questionsToAsk.map((q) => String(q))
                : [],
            };
          })
        : [];

      const sections = Array.isArray(parsed.sections) && parsed.sections.length > 0
        ? parsed.sections.map((s: Record<string, unknown>, idx: number) => ({
            id: String(s.id || `sec-${idx + 1}`),
            heading: String(s.heading || `Section ${idx + 1}`),
            text: String(s.text || ''),
            page: Number(s.page) > 0 ? Number(s.page) : 1,
          }))
        : [
            {
              id: 'sec-1',
              heading: 'Full Agreement Text',
              text: extractedText || 'Document content extracted.',
              page: 1,
            },
          ];

      const overallScore = Math.max(0, Math.min(100, Math.round(Number(parsed.overallScore) || 50)));
      const normalizedLevel =
        overallScore >= 65 ? 'High' : overallScore >= 35 ? 'Medium' : 'Low';

      res.json({
        overallScore,
        riskLevel: normalizedLevel,
        summary: String(parsed.summary || 'Document analysis completed.'),
        pageCount: Math.max(1, Number(parsed.pageCount) || 1),
        totalClausesInspected: Math.max(findings.length, Number(parsed.totalClausesInspected) || findings.length),
        documentTitle: String(parsed.documentTitle || fileName),
        documentSubtitle: String(parsed.documentSubtitle || category),
        sections,
        findings,
      });
    } catch (error) {
      console.error('Analyze error:', error);
      const message = error instanceof Error ? error.message : 'Failed to analyse document.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/chat', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const {
        documentName = 'Agreement',
        category = 'Contract',
        documentText = '',
        findingsSummary = '',
        messages = [],
        userMessage = '',
        redactPii = true,
      } = req.body ?? {};

      if (!String(userMessage).trim()) {
        res.status(400).json({ error: 'Please enter a question.' });
        return;
      }

      const ai = getAiClient();
      const safeDocText = redactPii ? redactSensitiveText(String(documentText)) : String(documentText);

      const historyText = Array.isArray(messages)
        ? messages
            .slice(-8)
            .map((m: { role?: string; content?: string }) => `${m.role === 'user' ? 'User' : 'DocuGuard'}: ${m.content ?? ''}`)
            .join('\n')
        : '';

      const systemInstruction =
        'You are DocuGuard AI Document Assistant. Answer questions concisely and clearly in plain English, strictly grounded in the provided document text and risk findings. ' +
        'When quoting a clause, put the section and verbatim quote in `quoteRef`. Put your clear explanation in `explanation`. ' +
        'When helpful, put a polite, actionable question or counter-proposal the user can send to the other party in `recommendedReply`. Never fabricate terms that are not in the document.';

      const prompt = `Document: ${documentName} (${category})\n\n` +
        `--- KEY RISK FINDINGS ---\n${String(findingsSummary).slice(0, 8000)}\n\n` +
        `--- DOCUMENT TEXT ---\n${safeDocText.slice(0, 40000)}\n\n` +
        (historyText ? `--- RECENT CONVERSATION ---\n${historyText}\n\n` : '') +
        `User Question: ${String(userMessage).trim()}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: chatResponseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        quoteRef: String(parsed.quoteRef ?? ''),
        explanation: String(parsed.explanation ?? 'I could not find specific details for that question in the document.'),
        recommendedReply: String(parsed.recommendedReply ?? ''),
      });
    } catch (error) {
      console.error('Chat error:', error);
      const message = error instanceof Error ? error.message : 'Failed to generate response.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DocuGuard server running at http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});
