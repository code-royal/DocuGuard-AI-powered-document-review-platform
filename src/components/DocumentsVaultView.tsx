import React from 'react';
import { Columns2, Download, FileText, MessageSquare, Plus, Trash2 } from 'lucide-react';
import type { AnalyzedDocument } from '../types';
import { RiskBadge } from './RiskBadge';

interface DocumentsVaultViewProps {
  documents: AnalyzedDocument[];
  onOpenReport: (docId: string) => void;
  onOpenViewer: (docId: string) => void;
  onOpenAssistant: (docId: string) => void;
  onDownloadReport: (doc: AnalyzedDocument) => void;
  onDeleteDocument: (docId: string) => void;
  onUploadNew: () => void;
}

export const DocumentsVaultView: React.FC<DocumentsVaultViewProps> = ({
  documents,
  onOpenReport,
  onOpenViewer,
  onOpenAssistant,
  onDownloadReport,
  onDeleteDocument,
  onUploadNew,
}) => {
  return (
    <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-[30px] leading-[38px] tracking-[-0.45px] font-bold text-main-text">
            My Documents
          </h1>
          <p className="font-body text-[14px] leading-[21px] text-secondary-text">
            Open any analysed agreement to inspect highlighted clauses, view risk breakdowns, or ask follow-up
            questions.
          </p>
        </div>
        <button
          type="button"
          onClick={onUploadNew}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark font-label text-[14px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Analyse New Document</span>
        </button>
      </div>

      {documents.length === 0 ? (
        <section className="bg-surface border border-border rounded-[12px] p-10 text-center flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-soft-blue text-on-soft-blue flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
          <h2 className="font-headline text-[18px] font-semibold text-main-text">Your document vault is empty</h2>
          <p className="font-body text-[14px] text-secondary-text max-w-md">
            Upload a lease, job offer, loan agreement, or vendor contract to generate a clause-by-clause risk report.
          </p>
          <button
            type="button"
            onClick={onUploadNew}
            className="mt-2 px-5 py-2.5 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark font-label text-[14px] font-semibold cursor-pointer"
          >
            Analyse First Document
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {documents.map((doc) => (
            <article
              key={doc.id}
              className="bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-[8px] bg-soft-blue text-on-soft-blue inline-flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-title text-[16px] font-semibold text-main-text truncate">{doc.fileName}</h2>
                      <p className="font-body text-[12px] text-secondary-text">
                        {doc.category} · {doc.analysedAt} ·{' '}
                        <span className="tabular-nums font-medium text-main-text">{doc.overallScore}/100</span>
                      </p>
                    </div>
                  </div>
                  <RiskBadge level={doc.riskLevel} />
                </div>

                <p className="font-body text-[13px] leading-[19px] text-secondary-text">{doc.summary}</p>
              </div>

              <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenReport(doc.id)}
                    className="px-3 py-1.5 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark font-label text-[12px] font-semibold cursor-pointer"
                  >
                    Open Report
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenViewer(doc.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] bg-surface border border-border text-main-text hover:bg-background font-label text-[12px] font-medium cursor-pointer"
                  >
                    <Columns2 className="w-3.5 h-3.5 text-primary" />
                    <span>Viewer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAssistant(doc.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] bg-soft-blue text-on-soft-blue hover:opacity-90 font-label text-[12px] font-medium cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Ask AI</span>
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onDownloadReport(doc)}
                    aria-label={`Download report for ${doc.fileName}`}
                    className="p-1.5 rounded-[8px] text-secondary-text hover:text-main-text hover:bg-background cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDocument(doc.id)}
                    aria-label={`Delete ${doc.fileName}`}
                    className="p-1.5 rounded-[8px] text-secondary-text hover:text-on-high-risk hover:bg-high-risk-bg/60 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
};
