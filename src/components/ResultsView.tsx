import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Columns2,
  FileText,
  HelpCircle,
  Highlighter,
  Sparkles,
} from 'lucide-react';
import type { AnalyzedDocument, FindingRisk } from '../types';
import { RiskBadge } from './RiskBadge';

interface ResultsViewProps {
  document: AnalyzedDocument;
  onOpenViewer: (findingId?: string) => void;
  onOpenAssistant: (prompt?: string) => void;
}

export const ResultsView: React.FC<ResultsViewProps> = ({
  document,
  onOpenViewer,
  onOpenAssistant,
}) => {
  const [filter, setFilter] = useState<'all' | FindingRisk>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const first = document.findings[0];
    return first ? { [first.id]: true } : {};
  });

  const highCount = document.counts?.high ?? document.findings.filter((f) => f.risk === 'high').length;
  const medCount = document.counts?.medium ?? document.findings.filter((f) => f.risk === 'medium').length;
  const lowCount = document.counts?.low ?? document.findings.filter((f) => f.risk === 'low').length;
  const totalDisplayed = highCount + medCount + lowCount || 1;

  const highPct = Math.round((highCount / totalDisplayed) * 100);
  const medPct = Math.round((medCount / totalDisplayed) * 100);
  const lowPct = Math.max(0, 100 - highPct - medPct);

  // Circumference for r=48 is 2*pi*48 ≈ 301.6
  const circ = 301.6;
  const dashOffset = circ * (1 - document.overallScore / 100);
  const strokeVar =
    document.riskLevel === 'High'
      ? 'var(--dg-high-risk)'
      : document.riskLevel === 'Medium'
      ? 'var(--dg-medium-risk)'
      : 'var(--dg-low-risk)';

  const filteredFindings =
    filter === 'all' ? document.findings : document.findings.filter((f) => f.risk === filter);

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto flex flex-col gap-6">
      {/* Report Header */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[30px] leading-[38px] tracking-[-0.45px] font-bold text-main-text">
            Document Analysis Report
          </h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-[13px] text-secondary-text">
            <span className="inline-flex items-center gap-1.5 text-main-text font-medium">
              <FileText className="w-4 h-4 text-primary" />
              {document.fileName}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Category: <strong className="text-main-text font-medium">{document.category}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Analysed: {document.analysedAt}</span>
          </div>
        </div>

        <div className="flex sm:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenViewer()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] bg-surface border border-border text-main-text font-label text-[13px] font-medium cursor-pointer"
          >
            <Columns2 className="w-4 h-4 text-primary" />
            <span>Document Viewer</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenAssistant()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] bg-soft-blue text-on-soft-blue font-label text-[13px] font-medium cursor-pointer"
          >
            <span>Ask DocuGuard</span>
          </button>
        </div>
      </section>

      {/* Overall Risk Score & Risk Overview Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Overall Risk Card */}
        <article className="lg:col-span-5 bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col sm:flex-row items-center gap-6">
          <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
            <svg
              className="w-32 h-32 -rotate-90"
              viewBox="0 0 120 120"
              aria-label={`Risk score ${document.overallScore} out of 100`}
            >
              <circle cx="60" cy="60" r="48" fill="none" stroke="var(--dg-border)" strokeWidth="11" />
              <circle
                cx="60"
                cy="60"
                r="48"
                fill="none"
                stroke={strokeVar}
                strokeWidth="11"
                strokeDasharray={circ}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-stat text-[32px] leading-[38px] tracking-[-0.64px] font-bold text-main-text tabular-nums">
                {document.overallScore}
              </span>
              <span className="font-label text-[12px] text-secondary-text">/ 100</span>
            </div>
          </div>

          <div className="flex flex-col gap-2 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <RiskBadge level={document.riskLevel} />
            </div>
            <p className="font-body text-[14px] leading-[21px] text-main-text">{document.summary}</p>
          </div>
        </article>

        {/* Risk Overview & Distribution Chart */}
        <article className="lg:col-span-7 bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">Risk Overview</h2>
            <span className="font-body text-[13px] text-secondary-text tabular-nums">
              {totalDisplayed} total findings
            </span>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="p-3 rounded-[8px] bg-high-risk-bg/60 border border-high-risk/20">
              <p className="font-label text-[12px] font-semibold text-on-high-risk">High-Risk Findings</p>
              <p className="font-stat text-[24px] leading-[30px] font-bold text-main-text tabular-nums mt-1">
                {highCount}
              </p>
            </div>
            <div className="p-3 rounded-[8px] bg-medium-risk-bg/60 border border-medium-risk/20">
              <p className="font-label text-[12px] font-semibold text-on-medium-risk">Medium-Risk Findings</p>
              <p className="font-stat text-[24px] leading-[30px] font-bold text-main-text tabular-nums mt-1">
                {medCount}
              </p>
            </div>
            <div className="p-3 rounded-[8px] bg-low-risk-bg/60 border border-low-risk/20">
              <p className="font-label text-[12px] font-semibold text-on-low-risk">Low-Risk Findings</p>
              <p className="font-stat text-[24px] leading-[30px] font-bold text-main-text tabular-nums mt-1">
                {lowCount}
              </p>
            </div>
          </div>

          {/* Clean Segmented Distribution Bar */}
          <div className="flex flex-col gap-1.5">
            <div className="w-full h-3 rounded-full overflow-hidden flex gap-0.5 bg-background">
              {highPct > 0 && <div className="h-full bg-high-risk" style={{ width: `${highPct}%` }} />}
              {medPct > 0 && <div className="h-full bg-medium-risk" style={{ width: `${medPct}%` }} />}
              {lowPct > 0 && <div className="h-full bg-low-risk" style={{ width: `${lowPct}%` }} />}
            </div>
            <div className="flex items-center justify-between font-body text-[12px] text-secondary-text tabular-nums">
              <span>{highPct}% High</span>
              <span>{medPct}% Medium</span>
              <span>{lowPct}% Low</span>
            </div>
          </div>
        </article>
      </section>

      {/* Findings Section */}
      <section className="flex flex-col gap-4">
        {/* Filter Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-2">
          <div role="tablist" aria-label="Filter findings by risk level" className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'all', label: 'All Findings', count: document.findings.length },
                { id: 'high', label: 'High Risk', count: document.findings.filter((f) => f.risk === 'high').length },
                { id: 'medium', label: 'Medium Risk', count: document.findings.filter((f) => f.risk === 'medium').length },
                { id: 'low', label: 'Low Risk', count: document.findings.filter((f) => f.risk === 'low').length },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`px-3.5 py-2 rounded-[8px] font-label text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface border border-border text-secondary-text hover:text-main-text'
                  }`}
                >
                  {tab.label} <span className="ml-1 tabular-nums">({tab.count})</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onOpenViewer()}
            className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-primary hover:text-primary-dark whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Highlighter className="w-4 h-4" />
            <span>Inspect all in Document Viewer</span>
          </button>
        </div>

        {/* Expandable Finding Cards */}
        <div className="flex flex-col gap-4">
          {filteredFindings.map((finding) => {
            const isExpanded = Boolean(expandedIds[finding.id]);
            const borderHighlight =
              isExpanded && finding.risk === 'high' ? 'border-high-risk/40' : 'border-border';
            const quoteBoxColors =
              finding.risk === 'high'
                ? 'bg-high-risk-bg/40 border-high-risk/20 text-on-high-risk'
                : finding.risk === 'medium'
                ? 'bg-medium-risk-bg/40 border-medium-risk/20 text-on-medium-risk'
                : 'bg-low-risk-bg/40 border-low-risk/20 text-on-low-risk';

            return (
              <article
                key={finding.id}
                className={`bg-surface border ${borderHighlight} rounded-[12px] shadow-sm overflow-hidden`}
              >
                <button
                  type="button"
                  onClick={() => toggleExpanded(finding.id)}
                  aria-expanded={isExpanded}
                  className="w-full p-6 flex items-center justify-between gap-4 text-left hover:bg-background/60 transition-colors duration-150 cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <RiskBadge level={finding.risk} variant="short" />
                    <h3 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">
                      {finding.title}
                    </h3>
                    <span className="font-body text-[13px] text-secondary-text">
                      {finding.sectionRef} · Page {finding.page}
                    </span>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-secondary-text shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-secondary-text shrink-0" />
                  )}
                </button>

                {isExpanded && (
                  <div className="px-6 pb-6 pt-3 border-t border-border flex flex-col gap-4">
                    {finding.originalClause && (
                      <div className={`border rounded-[8px] p-4 ${quoteBoxColors}`}>
                        <p className="font-label text-[12px] font-semibold uppercase mb-1">Original Clause</p>
                        <p className="font-body text-[14px] text-main-text italic">
                          &ldquo;{finding.originalClause}&rdquo;
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1">
                        <p className="font-label text-[13px] font-semibold text-main-text">AI Explanation</p>
                        <p className="font-body text-[14px] leading-[21px] text-secondary-text">
                          {finding.explanation}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1">
                        <p className="font-label text-[13px] font-semibold text-main-text">Why It Matters</p>
                        <p className="font-body text-[14px] leading-[21px] text-secondary-text">
                          {finding.whyItMatters}
                        </p>
                      </div>
                    </div>

                    <div className="bg-soft-blue/60 border border-primary/20 rounded-[8px] p-4 flex flex-col gap-1">
                      <p className="font-label text-[13px] font-semibold text-on-soft-blue inline-flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" />
                        Suggested Action
                      </p>
                      <p className="font-body text-[14px] leading-[21px] text-main-text">{finding.suggestedAction}</p>
                    </div>

                    {finding.questionsToAsk && finding.questionsToAsk.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        <p className="font-label text-[13px] font-semibold text-main-text">Questions to Ask</p>
                        <ul className="flex flex-col gap-1.5 font-body text-[13px] text-secondary-text">
                          {finding.questionsToAsk.map((q, idx) => (
                            <li key={idx} className="flex items-center gap-2">
                              <HelpCircle className="w-4 h-4 text-primary shrink-0" />
                              <span>{q}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenViewer(finding.id)}
                        className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-primary hover:text-primary-dark cursor-pointer"
                      >
                        <Highlighter className="w-3.5 h-3.5" />
                        <span>Locate in Document Viewer</span>
                      </button>
                      <span className="text-border-strong" aria-hidden="true">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenAssistant(`Explain "${finding.title}" (${finding.sectionRef}) and how to negotiate it.`)
                        }
                        className="inline-flex items-center gap-1.5 font-label text-[13px] font-medium text-primary hover:text-primary-dark cursor-pointer"
                      >
                        <span>Ask DocuGuard about this clause</span>
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}

          {filteredFindings.length === 0 && (
            <div className="bg-surface border border-border rounded-[12px] p-8 text-center font-body text-[14px] text-secondary-text">
              No findings match this risk filter.
            </div>
          )}
        </div>
      </section>
    </main>
  );
};
