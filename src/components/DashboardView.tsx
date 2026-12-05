import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Download,
  Files,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import type { ActivityItem, AnalyzedDocument, DocumentCategory } from '../types';
import { RiskBadge } from './RiskBadge';

interface DashboardViewProps {
  documents: AnalyzedDocument[];
  activities: ActivityItem[];
  onOpenReport: (docId: string) => void;
  onViewAllHistory: () => void;
  onGoToUpload: () => void;
  onQuickFileSelected: (file: File) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  documents,
  activities,
  onOpenReport,
  onViewAllHistory,
  onGoToUpload,
  onQuickFileSelected,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const totalCount = documents.length;
  const highCount = documents.filter((d) => d.riskLevel === 'High').length;
  const mediumCount = documents.filter((d) => d.riskLevel === 'Medium').length;
  const lowCount = documents.filter((d) => d.riskLevel === 'Low').length;

  const pct = (count: number) => (totalCount > 0 ? Math.round((count / totalCount) * 100) : 0);

  // Donut circumference for r=46 is 2 * pi * 46 ≈ 289.026
  const circ = 289;
  const lowLen = totalCount > 0 ? (lowCount / totalCount) * circ : 0;
  const medLen = totalCount > 0 ? (mediumCount / totalCount) * circ : 0;
  const highLen = totalCount > 0 ? (highCount / totalCount) * circ : 0;

  const categories: { label: string; key: DocumentCategory }[] = [
    { label: 'Rental Agreements', key: 'Rental Agreement' },
    { label: 'Employment Contracts', key: 'Employment Contract' },
    { label: 'Business Agreements', key: 'Business Agreement' },
    { label: 'Loan Agreements', key: 'Loan Agreement' },
  ];

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onQuickFileSelected(file);
  };

  const recentDocs = [...documents]
    .sort((a, b) => b.analysedTimestamp - a.analysedTimestamp)
    .slice(0, 4);

  const highRentalCount = documents.filter(
    (d) => d.category === 'Rental Agreement' && d.riskLevel === 'High'
  ).length;

  return (
    <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto flex flex-col gap-6">
      {/* Dashboard Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-headline text-[30px] leading-[38px] tracking-[-0.45px] font-bold text-main-text">
            Good morning, welcome back.
          </h1>
          <p className="font-body text-[14px] leading-[21px] text-secondary-text">
            Here&apos;s an overview of your document security.
          </p>
        </div>
        <span className="font-body text-[13px] text-secondary-text tabular-nums">
          {recentDocs[0] ? `Last updated: ${recentDocs[0].analysedAt}` : 'Last updated: —'}
        </span>
      </div>

      {/* 4 KPI Statistics Cards */}
      <section aria-label="Document statistics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        <article className="bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-[12px] leading-[16px] tracking-[0.24px] font-semibold text-secondary-text whitespace-nowrap">
              Total Documents Analysed
            </h2>
            <span className="w-8 h-8 rounded-[8px] bg-soft-blue text-on-soft-blue inline-flex items-center justify-center shrink-0">
              <Files className="w-4 h-4" />
            </span>
          </header>
          <p className="font-stat text-[32px] leading-[38px] tracking-[-0.64px] font-bold text-main-text tabular-nums">
            {totalCount}
          </p>
          <p className="font-body text-[13px] text-secondary-text">
            {totalCount > 0 ? `+${Math.min(totalCount, 5)} analysed this month` : 'No documents uploaded yet'}
          </p>
        </article>

        <article className="bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-[12px] leading-[16px] tracking-[0.24px] font-semibold text-secondary-text whitespace-nowrap">
              High-Risk Documents
            </h2>
            <span className="w-8 h-8 rounded-[8px] bg-high-risk-bg text-on-high-risk inline-flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </header>
          <p className="font-stat text-[32px] leading-[38px] tracking-[-0.64px] font-bold text-main-text tabular-nums">
            {highCount}
          </p>
          <p className="font-body text-[13px] text-on-high-risk">
            {highCount > 0 ? `${highCount} require immediate review` : '0 requiring review'}
          </p>
        </article>

        <article className="bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-[12px] leading-[16px] tracking-[0.24px] font-semibold text-secondary-text whitespace-nowrap">
              Medium-Risk Documents
            </h2>
            <span className="w-8 h-8 rounded-[8px] bg-medium-risk-bg text-on-medium-risk inline-flex items-center justify-center shrink-0">
              <AlertCircle className="w-4 h-4" />
            </span>
          </header>
          <p className="font-stat text-[32px] leading-[38px] tracking-[-0.64px] font-bold text-main-text tabular-nums">
            {mediumCount}
          </p>
          <p className="font-body text-[13px] text-secondary-text">
            {mediumCount > 0 ? 'Clarification recommended' : '0 flagged for clarification'}
          </p>
        </article>

        <article className="bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-label text-[12px] leading-[16px] tracking-[0.24px] font-semibold text-secondary-text whitespace-nowrap">
              Low-Risk Documents
            </h2>
            <span className="w-8 h-8 rounded-[8px] bg-low-risk-bg text-on-low-risk inline-flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </header>
          <p className="font-stat text-[32px] leading-[38px] tracking-[-0.64px] font-bold text-main-text tabular-nums">
            {lowCount}
          </p>
          <p className="font-body text-[13px] text-on-low-risk">
            {lowCount > 0 ? 'Standard terms verified' : '0 verified yet'}
          </p>
        </article>
      </section>

      {/* Charts & Quick Upload Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Risk Distribution Donut Chart */}
        <article className="lg:col-span-4 bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">
              Risk Distribution
            </h2>
            <p className="font-body text-[13px] text-secondary-text">
              Across all {totalCount} analysed documents
            </p>
          </div>

          <div className="flex items-center justify-center py-2">
            <div className="relative w-40 h-40 flex items-center justify-center">
              <svg className="w-40 h-40 -rotate-90" viewBox="0 0 120 120" aria-label="Risk distribution donut chart">
                <circle cx="60" cy="60" r="46" fill="none" stroke="var(--dg-border)" strokeWidth="14" />
                {lowLen > 0 && (
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="var(--dg-low-risk)"
                    strokeWidth="14"
                    strokeDasharray={`${lowLen} ${circ}`}
                    strokeDashoffset="0"
                  />
                )}
                {medLen > 0 && (
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="var(--dg-medium-risk)"
                    strokeWidth="14"
                    strokeDasharray={`${medLen} ${circ}`}
                    strokeDashoffset={`-${lowLen}`}
                  />
                )}
                {highLen > 0 && (
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="var(--dg-high-risk)"
                    strokeWidth="14"
                    strokeDasharray={`${highLen} ${circ}`}
                    strokeDashoffset={`-${lowLen + medLen}`}
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-stat text-[24px] leading-[30px] font-bold text-main-text tabular-nums">
                  {totalCount}
                </span>
                <span className="font-body text-[12px] text-secondary-text">Total</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1 pt-2 border-t border-border">
            <div className="flex items-center justify-between font-body text-[13px]">
              <span className="inline-flex items-center gap-2 text-main-text">
                <span className="w-2.5 h-2.5 rounded-full bg-high-risk" />
                High Risk
              </span>
              <span className="font-label text-main-text tabular-nums">
                {highCount} ({pct(highCount)}%)
              </span>
            </div>
            <div className="flex items-center justify-between font-body text-[13px]">
              <span className="inline-flex items-center gap-2 text-main-text">
                <span className="w-2.5 h-2.5 rounded-full bg-medium-risk" />
                Medium Risk
              </span>
              <span className="font-label text-main-text tabular-nums">
                {mediumCount} ({pct(mediumCount)}%)
              </span>
            </div>
            <div className="flex items-center justify-between font-body text-[13px]">
              <span className="inline-flex items-center gap-2 text-main-text">
                <span className="w-2.5 h-2.5 rounded-full bg-low-risk" />
                Low Risk
              </span>
              <span className="font-label text-main-text tabular-nums">
                {lowCount} ({pct(lowCount)}%)
              </span>
            </div>
          </div>
        </article>

        {/* Document Type Distribution */}
        <article className="lg:col-span-4 bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">
              Document Types
            </h2>
            <p className="font-body text-[13px] text-secondary-text">Breakdown by agreement category</p>
          </div>

          <div className="flex flex-col gap-4">
            {categories.map((cat) => {
              const count = documents.filter((d) => d.category === cat.key).length;
              const widthPct = pct(count);
              return (
                <div key={cat.key}>
                  <div className="flex items-center justify-between mb-1 font-body text-[13px]">
                    <span className="text-main-text font-medium">{cat.label}</span>
                    <span className="text-secondary-text tabular-nums">
                      {count} ({widthPct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-background overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-200"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="font-body text-[13px] text-secondary-text pt-2 border-t border-border">
            {highRentalCount > 0
              ? `Rental agreements currently account for ${highRentalCount} of your ${highCount} high-risk reports.`
              : 'Upload a lease, job offer, or contract to benchmark terms.'}
          </p>
        </article>

        {/* Quick Upload Card */}
        <article className="lg:col-span-4 bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">Quick Upload</h2>
            <p className="font-body text-[13px] text-secondary-text">Drop a new file to scan in seconds</p>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={onGoToUpload}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onGoToUpload();
              }
            }}
            className={`flex-1 border-2 border-dashed rounded-[12px] p-6 flex flex-col items-center justify-center text-center gap-2 transition-colors duration-150 cursor-pointer ${
              isDragging
                ? 'border-primary bg-soft-blue/50'
                : 'border-border-strong bg-background hover:border-primary/60'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onQuickFileSelected(file);
              }}
            />
            <span className="w-10 h-10 rounded-full bg-soft-blue text-on-soft-blue inline-flex items-center justify-center">
              <UploadCloud className="w-5 h-5" />
            </span>
            <p className="font-label text-[13px] font-medium text-main-text">Drag &amp; drop PDF, DOCX, or TXT</p>
            <p className="font-body text-[13px] text-secondary-text">Maximum file size 10 MB</p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark font-label text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse Files
            </button>
          </div>
        </article>
      </section>

      {/* Recent Analyses Table + Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Document Analyses Table */}
        <div className="lg:col-span-8 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">
              Recent Document Analyses
            </h2>
            <button
              type="button"
              onClick={onViewAllHistory}
              className="font-label text-[13px] font-medium text-primary hover:text-primary-dark cursor-pointer"
            >
              View all
            </button>
          </div>

          <div className="bg-surface border border-border rounded-[12px] overflow-x-auto shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead className="bg-background border-b border-border">
                <tr>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    <span className="font-label text-[12px] tracking-[0.24px] font-semibold text-secondary-text uppercase">
                      Document Name
                    </span>
                  </th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    <span className="font-label text-[12px] tracking-[0.24px] font-semibold text-secondary-text uppercase">
                      Type
                    </span>
                  </th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    <span className="font-label text-[12px] tracking-[0.24px] font-semibold text-secondary-text uppercase">
                      Risk Level
                    </span>
                  </th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">
                    <span className="font-label text-[12px] tracking-[0.24px] font-semibold text-secondary-text uppercase">
                      Score
                    </span>
                  </th>
                  <th scope="col" className="px-4 py-3 text-right whitespace-nowrap">
                    <span className="font-label text-[12px] tracking-[0.24px] font-semibold text-secondary-text uppercase">
                      Action
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recentDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-background transition-colors duration-150">
                    <td className="px-4 py-3.5">
                      <span className="font-label text-[13px] font-medium text-main-text">{doc.fileName}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-body text-[14px] text-secondary-text">{doc.category}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <RiskBadge level={doc.riskLevel} />
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-label text-[13px] font-medium text-main-text tabular-nums">
                        {doc.overallScore}/100
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenReport(doc.id)}
                        className="font-label text-[13px] font-medium text-primary hover:text-primary-dark cursor-pointer"
                      >
                        Open Report
                      </button>
                    </td>
                  </tr>
                ))}
                {recentDocs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center font-body text-[14px] text-secondary-text">
                      No analysed documents yet. Upload your first agreement to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Activity */}
        <article className="lg:col-span-4 bg-surface border border-border rounded-[12px] p-6 shadow-sm flex flex-col gap-4">
          <h2 className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">Recent Activity</h2>
          {activities.length === 0 ? (
            <p className="font-body text-[13px] leading-[19px] text-secondary-text">
              No recent activity yet. Activity will be recorded after you upload and analyse a document.
            </p>
          ) : (
            <ul className="flex flex-col gap-4">
              {activities.slice(0, 5).map((item) => {
                const badgeClass =
                  item.tone === 'high'
                    ? 'bg-high-risk-bg text-on-high-risk'
                    : item.tone === 'blue'
                    ? 'bg-soft-blue text-on-soft-blue'
                    : 'bg-low-risk-bg text-on-low-risk';

                return (
                  <li key={item.id} className="flex items-start gap-2.5">
                    <span
                      className={`w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0 mt-0.5 ${badgeClass}`}
                    >
                      {item.icon === 'alert' && <AlertTriangle className="w-3.5 h-3.5" />}
                      {item.icon === 'download' && <Download className="w-3.5 h-3.5" />}
                      {item.icon === 'check' && <Check className="w-3.5 h-3.5" />}
                      {item.icon === 'upload' && <UploadCloud className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p className="font-body text-[13px] leading-[18px] text-main-text">
                        {item.titleText}
                        {item.documentName ? (
                          <>
                            {' '}
                            <strong className="font-semibold">{item.documentName}</strong>
                          </>
                        ) : null}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="font-body text-[12px] text-secondary-text">{item.timestamp}</p>
                        {item.documentId && documents.some((d) => d.id === item.documentId) && (
                          <button
                            type="button"
                            onClick={() => onOpenReport(item.documentId!)}
                            className="font-label text-[12px] text-primary hover:underline cursor-pointer"
                          >
                            View
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </section>
    </main>
  );
};
