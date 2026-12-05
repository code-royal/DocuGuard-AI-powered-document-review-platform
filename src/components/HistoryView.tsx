import React, { useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import type { AnalyzedDocument } from '../types';
import { RiskBadge } from './RiskBadge';

interface HistoryViewProps {
  documents: AnalyzedDocument[];
  onViewReport: (docId: string) => void;
  onDeleteDocument: (docId: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  documents,
  onViewReport,
  onDeleteDocument,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [riskFilter, setRiskFilter] = useState('All Risk Levels');
  const [sortBy, setSortBy] = useState('Newest First');

  const filtered = documents
    .filter((doc) => {
      if (search.trim() && !doc.fileName.toLowerCase().includes(search.trim().toLowerCase())) {
        return false;
      }
      if (categoryFilter !== 'All Categories' && doc.category !== categoryFilter) {
        return false;
      }
      if (riskFilter !== 'All Risk Levels' && `${doc.riskLevel} Risk` !== riskFilter) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'Oldest First') return a.analysedTimestamp - b.analysedTimestamp;
      if (sortBy === 'Highest Risk Score') return b.overallScore - a.overallScore;
      return b.analysedTimestamp - a.analysedTimestamp;
    });

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('All Categories');
    setRiskFilter('All Risk Levels');
    setSortBy('Newest First');
  };

  return (
    <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-[30px] leading-[38px] tracking-[-0.45px] font-bold text-main-text">
          Analysis History
        </h1>
        <p className="font-body text-[14px] leading-[21px] text-secondary-text">
          Search, filter, and revisit your past document risk reports.
        </p>
      </div>

      {/* Search & Filters Bar */}
      <section className="bg-surface border border-border rounded-[12px] p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-secondary-text absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by document name..."
            aria-label="Search by document name"
            className="w-full rounded-[8px] border border-border bg-background pl-9 pr-3 py-2 font-body text-[14px] text-main-text placeholder:text-secondary-text/70 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-[8px] border border-border bg-surface px-3 py-2 font-body text-[13px] text-main-text focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option>All Categories</option>
            <option>Rental Agreement</option>
            <option>Employment Contract</option>
            <option>Loan Agreement</option>
            <option>Business Agreement</option>
            <option>Other</option>
          </select>

          <select
            aria-label="Filter by risk level"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="rounded-[8px] border border-border bg-surface px-3 py-2 font-body text-[13px] text-main-text focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option>All Risk Levels</option>
            <option>High Risk</option>
            <option>Medium Risk</option>
            <option>Low Risk</option>
          </select>

          <select
            aria-label="Sort by date"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-[8px] border border-border bg-surface px-3 py-2 font-body text-[13px] text-main-text focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option>Newest First</option>
            <option>Oldest First</option>
            <option>Highest Risk Score</option>
          </select>
        </div>
      </section>

      {/* History Table */}
      <section className="bg-surface border border-border rounded-[12px] overflow-x-auto shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead className="bg-background border-b border-border">
            <tr>
              <th scope="col" className="px-6 py-3 whitespace-nowrap">
                <span className="font-label text-[12px] tracking-[0.24px] font-semibold text-secondary-text uppercase">
                  Document Name
                </span>
              </th>
              <th scope="col" className="px-6 py-3 whitespace-nowrap">
                <span className="font-label text-[12px] tracking-[0.24px] font-semibold text-secondary-text uppercase">
                  Document Type
                </span>
              </th>
              <th scope="col" className="px-6 py-3 whitespace-nowrap">
                <span className="font-label text-[12px] tracking-[0.24px] font-semibold text-main-text uppercase">
                  Date Analysed
                </span>
              </th>
              <th scope="col" className="px-6 py-3 whitespace-nowrap">
                <span className="font-label text-[12px] tracking-[0.24px] font-semibold text-secondary-text uppercase">
                  Risk Level
                </span>
              </th>
              <th scope="col" className="px-6 py-3 whitespace-nowrap">
                <span className="font-label text-[12px] tracking-[0.24px] font-semibold text-secondary-text uppercase">
                  Risk Score
                </span>
              </th>
              <th scope="col" className="px-6 py-3 text-right whitespace-nowrap">
                <span className="font-label text-[12px] tracking-[0.24px] font-semibold text-secondary-text uppercase">
                  Action
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((doc) => (
              <tr key={doc.id} className="hover:bg-background transition-colors duration-150">
                <td className="px-6 py-4">
                  <span className="font-label text-[13px] font-medium text-main-text">{doc.fileName}</span>
                </td>
                <td className="px-6 py-4">
                  <span className="font-body text-[14px] text-secondary-text">{doc.category}</span>
                </td>
                <td className="px-6 py-4">
                  <span className="font-body text-[14px] text-secondary-text tabular-nums">{doc.analysedAt}</span>
                </td>
                <td className="px-6 py-4">
                  <RiskBadge level={doc.riskLevel} />
                </td>
                <td className="px-6 py-4">
                  <span className="font-label text-[13px] font-medium text-main-text tabular-nums">
                    {doc.overallScore}/100
                  </span>
                </td>
                <td className="px-6 py-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onViewReport(doc.id)}
                      className="font-label text-[13px] font-medium text-primary hover:text-primary-dark cursor-pointer"
                    >
                      View Report
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDocument(doc.id)}
                      aria-label={`Delete ${doc.fileName}`}
                      className="p-1.5 rounded text-secondary-text hover:text-on-high-risk hover:bg-high-risk-bg/60 transition-colors duration-150 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center">
                  {documents.length === 0 ? (
                    <p className="font-body text-[14px] text-secondary-text">
                      No analysed documents yet. Upload and analyse a document to record it in your history.
                    </p>
                  ) : (
                    <>
                      <p className="font-body text-[14px] text-secondary-text mb-3">
                        No documents match your current search or filter settings.
                      </p>
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="px-4 py-2 rounded-[8px] bg-soft-blue text-on-soft-blue font-label text-[13px] font-semibold cursor-pointer"
                      >
                        Clear filters
                      </button>
                    </>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
};
