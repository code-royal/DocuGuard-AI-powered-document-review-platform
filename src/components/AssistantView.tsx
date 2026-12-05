import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Send, ShieldCheck, Sparkles } from 'lucide-react';
import type { AnalyzedDocument, ChatMessage } from '../types';
import { RiskBadge } from './RiskBadge';

interface AssistantViewProps {
  document: AnalyzedDocument;
  messages: ChatMessage[];
  initialDraftPrompt?: string;
  redactPii: boolean;
  getAuthToken: () => Promise<string | null>;
  onAppendMessage: (docId: string, msg: ChatMessage) => void;
}

export const AssistantView: React.FC<AssistantViewProps> = ({
  document,
  messages,
  initialDraftPrompt,
  redactPii,
  getAuthToken,
  onAppendMessage,
}) => {
  const [input, setInput] = useState(initialDraftPrompt ?? '');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialDraftPrompt) {
      setInput(initialDraftPrompt);
      inputRef.current?.focus();
    }
  }, [initialDraftPrompt]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  const insertPrompt = (text: string) => {
    setInput(text);
    inputRef.current?.focus();
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;

    setError(null);
    const nowTime = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: nowTime,
    };

    onAppendMessage(document.id, userMsg);
    setInput('');
    setIsSending(true);

    try {
      const documentText = document.sections.map((s) => `${s.heading}\n${s.text}`).join('\n\n');
      const findingsSummary = document.findings
        .map(
          (f) =>
            `[${f.risk.toUpperCase()}] ${f.title} (${f.sectionRef}): "${f.originalClause}" -> ${f.explanation} Suggested: ${f.suggestedAction}`
        )
        .join('\n');

      const token = await getAuthToken();
      if (!token) {
        throw new Error('Please sign in to use the AI Document Assistant.');
      }

      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          documentName: document.fileName,
          category: document.category,
          documentText,
          findingsSummary,
          messages: messages.map((m) => ({ role: m.role, content: m.content })),
          userMessage: trimmed,
          redactPii,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not generate AI response.');
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        quoteRef: data.quoteRef || undefined,
        content: data.explanation,
        recommendedReply: data.recommendedReply || undefined,
        timestamp: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      };

      onAppendMessage(document.id, aiMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI assistant.');
    } finally {
      setIsSending(false);
    }
  };

  const counterpartyLabel =
    document.category === 'Rental Agreement'
      ? 'landlord'
      : document.category === 'Employment Contract'
      ? 'employer'
      : document.category === 'Loan Agreement'
      ? 'lender'
      : 'other party';

  const suggestedPrompts = [
    'Why is this clause risky?',
    'Explain this in simple language.',
    `What should I ask my ${counterpartyLabel}?`,
    'Summarise my financial obligations.',
  ];

  return (
    <main className="flex-1 p-4 lg:p-6 max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Context Card */}
      <aside className="lg:col-span-4 bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-[12px] tracking-[0.24px] font-semibold text-secondary-text uppercase">
            Active Document
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] font-label text-[12px] font-semibold tabular-nums ${
              document.riskLevel === 'High'
                ? 'bg-high-risk-bg text-on-high-risk'
                : document.riskLevel === 'Medium'
                ? 'bg-medium-risk-bg text-on-medium-risk'
                : 'bg-low-risk-bg text-on-low-risk'
            }`}
          >
            {document.overallScore}/100 {document.riskLevel} Risk
          </span>
        </div>

        <div>
          <h2 className="font-title text-[16px] font-semibold text-main-text break-words">{document.fileName}</h2>
          <p className="font-body text-[13px] text-secondary-text">
            {document.category} · {document.pageCount} pages · {document.totalClausesInspected} clauses
          </p>
        </div>

        <div className="pt-2 border-t border-border flex flex-col gap-1.5">
          <p className="font-label text-[12px] tracking-[0.24px] font-semibold text-secondary-text uppercase">
            Flagged Topics
          </p>
          {document.findings.slice(0, 4).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() =>
                insertPrompt(`Why is "${f.title}" in ${f.sectionRef} flagged as ${f.risk} risk, and what should I request?`)
              }
              className="text-left px-3 py-2 rounded-[8px] bg-background hover:bg-soft-blue/50 border border-border font-body text-[13px] text-main-text transition-colors duration-150 flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="truncate">
                {f.sectionRef} — {f.title}
              </span>
              <RiskBadge level={f.risk} variant="short" showDot={false} />
            </button>
          ))}
        </div>
      </aside>

      {/* Right Chat Interface */}
      <section className="lg:col-span-8 bg-surface border border-border rounded-[12px] shadow-sm flex flex-col">
        {/* Chat Header */}
        <div className="p-6 border-b border-border flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[8px] bg-soft-blue text-on-soft-blue flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">Ask DocuGuard</h1>
              <p className="font-body text-[13px] text-secondary-text">
                Have questions about your agreement? Let&apos;s break it down.
              </p>
            </div>
          </div>
          <span className="font-body text-[12px] text-secondary-text hidden sm:inline">
            Grounded in your document
          </span>
        </div>

        {/* Messages Feed */}
        <div className="p-6 flex flex-col gap-4 min-h-[380px] max-h-[540px] overflow-y-auto">
          {messages.map((msg) =>
            msg.role === 'user' ? (
              <div key={msg.id} className="flex items-start justify-end gap-2">
                <div className="bg-primary text-on-primary rounded-[12px] p-4 max-w-xl">
                  <p className="font-body text-[14px] leading-[21px]">{msg.content}</p>
                </div>
              </div>
            ) : (
              <div key={msg.id} className="flex items-start gap-2.5 max-w-2xl">
                <div className="w-7 h-7 rounded-[8px] bg-soft-blue text-on-soft-blue flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div className="bg-background border border-border rounded-[12px] p-4 flex flex-col gap-2">
                  {msg.quoteRef && (
                    <p className="font-body text-[14px] leading-[21px] text-main-text">
                      <strong>Reference:</strong> <em>{msg.quoteRef}</em>
                    </p>
                  )}
                  <p className="font-body text-[14px] leading-[21px] text-main-text whitespace-pre-line">
                    {msg.content}
                  </p>
                  {msg.recommendedReply && (
                    <div className="pt-2 border-t border-border font-body text-[13px] leading-[19px] text-main-text">
                      <strong className="text-primary font-medium">Recommended reply to {counterpartyLabel}: </strong>
                      {msg.recommendedReply}
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {isSending && (
            <div className="flex items-start gap-2.5 max-w-2xl">
              <div className="w-7 h-7 rounded-[8px] bg-soft-blue text-on-soft-blue flex items-center justify-center shrink-0 mt-0.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              </div>
              <div className="bg-background border border-border rounded-[12px] px-4 py-3 font-body text-[13px] text-secondary-text">
                Reviewing clauses and drafting a plain-English response...
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="px-4 py-3 rounded-[8px] bg-high-risk-bg border border-high-risk/30 text-on-high-risk font-body text-[13px]"
            >
              {error}
            </div>
          )}

          <div ref={feedEndRef} />
        </div>

        {/* Suggested Questions + Input */}
        <div className="p-6 border-t border-border bg-background/50 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-label text-[12px] font-semibold text-secondary-text mr-1">Suggested:</span>
            {suggestedPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => insertPrompt(prompt)}
                className="px-2.5 py-1 rounded-[8px] bg-surface border border-border hover:border-primary font-body text-[13px] text-main-text transition-colors duration-150 cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handleSend} className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question about this document..."
              aria-label="Ask a question about this document"
              className="flex-1 rounded-[8px] border border-border bg-surface px-3.5 py-2.5 font-body text-[14px] text-main-text placeholder:text-secondary-text/70 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark disabled:opacity-60 transition-colors duration-150 shrink-0 font-label text-[14px] font-semibold cursor-pointer"
            >
              <span>Send</span>
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </section>
    </main>
  );
};
