import React, { useRef, useState } from 'react';
import {
  Briefcase,
  File,
  FileText,
  FolderUp,
  Home,
  Landmark,
  Building2,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import type { DocumentCategory } from '../types';
import { SAMPLE_LEASE_FILENAME, SAMPLE_LEASE_TEXT } from '../data/seedData';

export interface SelectedUploadPayload {
  fileName: string;
  fileSizeLabel: string;
  mimeType: string;
  contentBase64?: string;
  textContent?: string;
}

interface UploadViewProps {
  initialFile?: SelectedUploadPayload | null;
  onStartAnalysis: (payload: SelectedUploadPayload, category: DocumentCategory) => void;
}

const CATEGORIES: { value: DocumentCategory; icon: React.ReactNode }[] = [
  { value: 'Rental Agreement', icon: <Home className="w-4 h-4 shrink-0" /> },
  { value: 'Employment Contract', icon: <Briefcase className="w-4 h-4 shrink-0" /> },
  { value: 'Loan Agreement', icon: <Landmark className="w-4 h-4 shrink-0" /> },
  { value: 'Business Agreement', icon: <Building2 className="w-4 h-4 shrink-0" /> },
  { value: 'Other', icon: <File className="w-4 h-4 shrink-0" /> },
];

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function fileToUploadPayload(file: File): Promise<SelectedUploadPayload> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve({
        fileName: file.name,
        fileSizeLabel: formatBytes(file.size),
        mimeType: file.type || 'application/octet-stream',
        contentBase64: base64,
      });
    };
    reader.readAsDataURL(file);
  });
}

export const UploadView: React.FC<UploadViewProps> = ({ initialFile, onStartAnalysis }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<SelectedUploadPayload | null>(
    initialFile ?? null
  );
  const [category, setCategory] = useState<DocumentCategory>('Rental Agreement');
  const [isDragging, setIsDragging] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setError(null);
    if (file.size > 10 * 1024 * 1024) {
      setError('File exceeds the 10 MB maximum limit.');
      return;
    }
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx') && !lower.endsWith('.txt') && !lower.endsWith('.md')) {
      setError('Unsupported format. Please upload a PDF, DOCX, or TXT file.');
      return;
    }
    try {
      const payload = await fileToUploadPayload(file);
      setSelectedFile(payload);
      setShowPasteBox(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read file.');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const handleUseSample = () => {
    setError(null);
    setShowPasteBox(false);
    setCategory('Rental Agreement');
    setSelectedFile({
      fileName: SAMPLE_LEASE_FILENAME,
      fileSizeLabel: '2.4 MB',
      mimeType: 'text/plain',
      textContent: SAMPLE_LEASE_TEXT,
    });
  };

  const handleAnalyse = () => {
    setError(null);
    if (showPasteBox) {
      if (!pastedText.trim()) {
        setError('Please paste your agreement text or upload a file to analyse.');
        return;
      }
      onStartAnalysis(
        {
          fileName: `${category.replace(/\s+/g, '_')}_Excerpt.txt`,
          fileSizeLabel: `${Math.max(1, Math.round(pastedText.length / 1024))} KB`,
          mimeType: 'text/plain',
          textContent: pastedText.trim(),
        },
        category
      );
      return;
    }

    if (!selectedFile) {
      setError('Please select a file or try our sample rental agreement first.');
      return;
    }

    onStartAnalysis(selectedFile, category);
  };

  return (
    <main className="flex-1 p-4 lg:p-8 max-w-4xl w-full mx-auto flex flex-col gap-6">
      {/* Heading */}
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-[30px] leading-[38px] tracking-[-0.45px] font-bold text-main-text">
          Let&apos;s understand your document.
        </h1>
        <p className="font-body text-[16px] leading-[24px] text-secondary-text">
          Upload an agreement and let DocuGuard identify clauses that deserve your attention.
        </p>
      </div>

      {/* Main Upload Card */}
      <section className="bg-surface border border-border rounded-[16px] p-6 shadow-sm flex flex-col gap-6">
        {/* Drag and Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-[12px] p-8 flex flex-col items-center justify-center text-center gap-4 transition-colors duration-150 ${
            isDragging ? 'border-primary bg-soft-blue/60' : 'border-primary/40 bg-soft-blue/30'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt,.md"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
          <div className="w-14 h-14 rounded-full bg-soft-blue text-primary flex items-center justify-center">
            <UploadCloud className="w-7 h-7" />
          </div>
          <div className="flex flex-col gap-1">
            <p className="font-headline text-[18px] leading-[24px] font-semibold text-main-text">
              Drag and drop your document here
            </p>
            <p className="font-body text-[13px] text-secondary-text">
              Supported formats: PDF, DOCX, TXT · Maximum file size: 10 MB
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-[8px] bg-surface text-main-text border border-border hover:bg-surface-subtle hover:border-border-strong transition-colors duration-150 font-label text-[14px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderUp className="w-4 h-4 text-primary" />
              <span>Browse Files</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowPasteBox((prev) => !prev);
                setError(null);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] text-secondary-text hover:text-main-text hover:bg-surface font-label text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showPasteBox ? 'Use File Upload' : 'Or Paste Text'}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="px-4 py-3 rounded-[8px] bg-high-risk-bg border border-high-risk/30 text-on-high-risk font-body text-[13px]"
          >
            {error}
          </div>
        )}

        {showPasteBox ? (
          <div className="flex flex-col gap-2">
            <label className="font-label text-[14px] font-semibold text-main-text">
              Paste contract or agreement text
            </label>
            <textarea
              rows={7}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="Paste the clauses or full agreement text here..."
              className="w-full rounded-[10px] border border-border bg-background p-3.5 font-body text-[14px] text-main-text placeholder:text-secondary-text/70 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>
        ) : (
          selectedFile && (
            <div className="bg-background border border-border rounded-[12px] p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-[8px] bg-soft-blue text-on-soft-blue flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-label text-[14px] font-semibold text-main-text truncate">
                    {selectedFile.fileName}
                  </p>
                  <p className="font-body text-[13px] text-secondary-text tabular-nums">
                    {selectedFile.fileSizeLabel} · Ready for analysis
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFile(null)}
                aria-label="Remove selected file"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-border bg-surface text-secondary-text hover:text-on-high-risk hover:border-high-risk/40 font-label text-[12px] font-semibold transition-colors duration-150 shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          )
        )}

        {/* Document Category Selector */}
        <div className="flex flex-col gap-2">
          <label className="font-label text-[14px] font-semibold text-main-text">Select document category</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2" role="radiogroup" aria-label="Document category">
            {CATEGORIES.map((cat) => {
              const checked = category === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  onClick={() => setCategory(cat.value)}
                  className={`flex items-center gap-2.5 p-3 rounded-[8px] text-left transition-colors duration-150 cursor-pointer ${
                    checked
                      ? 'border-2 border-primary bg-soft-blue/50 text-main-text'
                      : 'border border-border bg-surface hover:border-border-strong text-main-text'
                  }`}
                >
                  <span className={checked ? 'text-primary' : 'text-secondary-text'}>{cat.icon}</span>
                  <span className="font-label text-[13px] font-medium whitespace-nowrap">{cat.value}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* CTA Footer */}
        <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-body text-[13px] text-secondary-text">
            <Sparkles className="w-4 h-4 text-primary shrink-0" />
            <span>
              Don&apos;t have a document?{' '}
              <button
                type="button"
                onClick={handleUseSample}
                className="font-label text-[13px] font-medium text-primary hover:text-primary-dark underline cursor-pointer"
              >
                Try our sample rental agreement.
              </button>
            </span>
          </div>
          <button
            type="button"
            onClick={handleAnalyse}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark transition-colors duration-150 font-label text-[14px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Analyse Document</span>
          </button>
        </div>
      </section>
    </main>
  );
};
