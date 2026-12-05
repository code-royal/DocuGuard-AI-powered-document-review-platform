import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import type { AnalyzedDocument, RiskFinding } from '../types';
import { RiskBadge } from './RiskBadge';

interface ViewerViewProps {
  document: AnalyzedDocument;
  initialFindingId?: string;
  searchQuery: string;
  zoomPercent: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  onAskAboutFinding: (finding: RiskFinding) => void;
}

function renderSectionWithHighlights(
  text: string,
  findings: RiskFinding[],
  selectedFindingId: string | null,
  searchQuery: string,
  markRefs: React.MutableRefObject<Record<string, HTMLElement | null>>,
  onSelectFinding: (finding: RiskFinding) => void
): React.ReactNode {
  // Find first matching finding clauses in this section text
  interface MatchSpan {
    start: number;
    end: number;
    finding: RiskFinding;
  }

  const spans: MatchSpan[] = [];
  for (const f of findings) {
    const clause = f.originalClause?.trim();
    if (!clause) continue;
    const idx = text.toLowerCase().indexOf(clause.toLowerCase());
    if (idx !== -1) {
      const overlaps = spans.some((s) => idx < s.end && idx + clause.length > s.start);
      if (!overlaps) {
        spans.push({ start: idx, end: idx + clause.length, finding: f });
      }
    }
  }
  spans.sort((a, b) => a.start - b.start);

  const highlightSearch = (chunk: string, keyPrefix: string): React.ReactNode => {
    const q = searchQuery.trim();
    if (!q) return chunk;
    const lowerChunk = chunk.toLowerCase();
    const lowerQ = q.toLowerCase();
    const parts: React.ReactNode[] = [];
    let cursor = 0;
    let foundIdx = lowerChunk.indexOf(lowerQ, cursor);
    let count = 0;
    while (foundIdx !== -1) {
      if (foundIdx > cursor) {
        parts.push(chunk.slice(cursor, foundIdx));
      }
      parts.push(
        <mark
          key={`${keyPrefix}-s-${count++}`}
          className="bg-primary/20 text-main-text px-0.5 rounded-[3px] ring-1 ring-primary/40"
        >
          {chunk.slice(foundIdx, foundIdx + q.length)}
        </mark>
      );
      cursor = foundIdx + q.length;
      foundIdx = lowerChunk.indexOf(lowerQ, cursor);
    }
    if (cursor < chunk.length) parts.push(chunk.slice(cursor));
    return parts;
  };

  if (spans.length === 0) {
    return highlightSearch(text, 'plain');
  }

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  spans.forEach((span, idx) => {
    if (span.start > cursor) {
      nodes.push(
        <React.Fragment key={`pre-${idx}`}>
          {highlightSearch(text.slice(cursor, span.start), `pre-${idx}`)}
        </React.Fragment>
      );
    }

    const isSelected = span.finding.id === selectedFindingId;
    const markStyle =
      span.finding.risk === 'high'
        ? 'bg-high-risk-bg text-on-high-risk border-b-2 border-high-risk'
        : span.finding.risk === 'medium'
        ? 'bg-medium-risk-bg text-on-medium-risk border-b-2 border-medium-risk'
        : 'bg-low-risk-bg text-on-low-risk border-b-2 border-low-risk';

    nodes.push(
      <mark
        key={`mark-${span.finding.id}`}
        ref={(el) => {
          markRefs.current[span.finding.id] = el;
        }}
        onClick={() => onSelectFinding(span.finding)}
        title={`${span.finding.title} (${span.finding.risk.toUpperCase()} RISK)`}
        className={`px-1 py-0.5 rounded-[4px] cursor-pointer transition-shadow duration-150 ${markStyle} ${
          isSelected ? 'ring-2 ring-primary' : ''
        }`}
      >
        {highlightSearch(text.slice(span.start, span.end), `m-${idx}`)}
      </mark>
    );

    cursor = span.end;
  });

  if (cursor < text.length) {
    nodes.push(
      <React.Fragment key="tail">{highlightSearch(text.slice(cursor), 'tail')}</React.Fragment>
    );
  }

  return nodes;
}

export const ViewerView: React.FC<ViewerViewProps> = ({
  document,
  initialFindingId,
  searchQuery,
  zoomPercent,
  currentPage,
  onPageChange,
  onAskAboutFinding,
}) => {
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(
    initialFindingId ?? document.findings[0]?.id ?? null
  );
  const [showAllPages, setShowAllPages] = useState(true);
  const markRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (initialFindingId) {
      setSelectedFindingId(initialFindingId);
      const found = document.findings.find((f) => f.id === initialFindingId);
      if (found) {
        onPageChange(found.page);
      }
      window.setTimeout(() => {
        const el = markRefs.current[initialFindingId];
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 120);
    }
  }, [initialFindingId, document.id]);

  const handleSelectFinding = (finding: RiskFinding) => {
    setSelectedFindingId(finding.id);
    onPageChange(finding.page);
    window.setTimeout(() => {
      const el = markRefs.current[finding.id];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

  const visibleSections = showAllPages
    ? document.sections
    : document.sections.filter((s) => s.page === currentPage);

  return (
    <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Panel: Original Document Preview */}
      <section
        aria-label="Original document preview"
        className="lg:col-span-7 bg-surface border border-border rounded-[12px] p-6 lg:p-8 shadow-sm flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
          <div className="flex items-center gap-3">
            <span className="font-label text-[12px] tracking-[0.24px] font-semibold text-secondary-text uppercase">
              Original Document Preview
            </span>
            <button
              type="button"
              onClick={() => setShowAllPages((p) => !p)}
              className="font-label text-[12px] font-medium text-primary hover:underline cursor-pointer"
            >
              {showAllPages ? `Viewing all (${document.pageCount}p)` : `Showing Page ${currentPage} · Show all`}
            </button>
          </div>
          <div className="flex items-center gap-3 font-body text-[12px] text-secondary-text">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-high-risk" />
              High
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-medium-risk" />
              Medium
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-low-risk" />
              Low
            </span>
          </div>
        </div>

        <div
          className="font-body text-main-text leading-relaxed flex flex-col gap-4 transition-all duration-150"
          style={{ fontSize: `${Math.round((14 * zoomPercent) / 100)}px` }}
        >
          <div className="text-center pb-3 border-b border-border">
            <h2 className="font-headline text-[18px] font-semibold text-main-text">{document.documentTitle}</h2>
            <p className="font-body text-[13px] text-secondary-text">{document.documentSubtitle}</p>
          </div>

          {visibleSections.map((sec) => (
            <p key={sec.id} className="leading-[1.7]">
              <strong className="font-semibold text-main-text">{sec.heading}. </strong>
              {renderSectionWithHighlights(
                sec.text,
                document.findings,
                selectedFindingId,
                searchQuery,
                markRefs,
                handleSelectFinding
              )}
            </p>
          ))}

          {visibleSections.length === 0 && (
            <p className="font-body text-[14px] text-secondary-text py-6 text-center">
              No extracted text sections on page {currentPage}. Switch to &ldquo;Show all&rdquo; to view the full
              document.
            </p>
          )}
        </div>
      </section>

      {/* Right Panel: AI Findings */}
      <aside aria-label="AI findings panel" className="lg:col-span-5 flex flex-col gap-4 lg:sticky lg:top-24">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text whitespace-nowrap">
            AI Findings ({document.findings.length})
          </h2>
          <span className="font-body text-[13px] text-secondary-text">Click a card to locate clause</span>
        </div>

        <div className="flex flex-col gap-3">
          {document.findings.map((finding) => {
            const isSelected = finding.id === selectedFindingId;
            return (
              <article
                key={finding.id}
                onClick={() => handleSelectFinding(finding)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectFinding(finding);
                  }
                }}
                className={`cursor-pointer bg-surface rounded-[12px] p-4 shadow-sm flex flex-col gap-2 transition-colors duration-150 ${
                  isSelected
                    ? 'border-2 border-primary'
                    : 'border border-border hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-title text-[16px] font-semibold text-main-text">{finding.title}</h3>
                  <RiskBadge level={finding.risk} variant="uppercase-risk" showDot={false} />
                </div>
                <p className="font-body text-[13px] leading-[18px] text-secondary-text">{finding.explanation}</p>
                {finding.suggestedAction && (
                  <div className="pt-2 border-t border-border font-body text-[13px] text-main-text flex flex-col gap-2">
                    <div>
                      <strong className="text-primary font-medium">Suggested action: </strong>
                      {finding.suggestedAction}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-body text-[12px] text-secondary-text">
                        {finding.sectionRef} · Page {finding.page}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAskAboutFinding(finding);
                        }}
                        className="inline-flex items-center gap-1 font-label text-[12px] font-semibold text-primary hover:text-primary-dark cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Ask AI</span>
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </aside>
    </main>
  );
};
