import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Loader2, Shield } from 'lucide-react';

interface LoadingViewProps {
  fileName: string;
  error: string | null;
  onRetry: () => void;
  onCancel: () => void;
}

export const LoadingView: React.FC<LoadingViewProps> = ({
  fileName,
  error,
  onRetry,
  onCancel,
}) => {
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    if (error) return;
    setProgress(18);
    const t1 = window.setTimeout(() => setProgress(44), 600);
    const t2 = window.setTimeout(() => setProgress(72), 1600);
    const t3 = window.setTimeout(() => setProgress(89), 3400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [error, fileName]);

  const stage1Done = progress >= 35;
  const stage2Done = progress >= 65;
  const stage3Active = progress >= 65 && progress < 95;
  const stage3Done = progress >= 95;

  const statusText =
    progress < 35
      ? 'Reading your document...'
      : progress < 65
      ? 'Extracting important clauses...'
      : progress < 92
      ? 'Identifying potential risks...'
      : 'Preparing your report...';

  return (
    <main className="flex-1 p-4 lg:p-8 flex items-center justify-center">
      <div className="w-full max-w-xl bg-surface border border-border rounded-[16px] p-6 sm:p-8 shadow-sm flex flex-col items-center text-center gap-6">
        {/* Animated Document Processing Illustration */}
        <div className="relative w-28 h-32 bg-background border border-border rounded-[12px] p-4 flex flex-col gap-2 overflow-hidden">
          <div className="w-12 h-2 rounded bg-border-strong" />
          <div className="w-full h-1.5 rounded bg-border" />
          <div className="w-5/6 h-1.5 rounded bg-border" />
          <div className="w-full h-1.5 rounded bg-border" />
          <div className="w-4/6 h-1.5 rounded bg-border" />
          <div className="w-full h-1.5 rounded bg-border" />
          {!error && <div className="animate-scan absolute left-0 right-0 top-4 h-0.5 bg-primary shadow-sm" />}
        </div>

        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[30px] leading-[38px] tracking-[-0.45px] font-bold text-main-text">
            {error ? 'Analysis could not be completed' : 'Your document is being analysed.'}
          </h1>
          <p className="font-body text-[14px] leading-[21px] text-secondary-text">
            {error ? (
              <span className="text-on-high-risk">{error}</span>
            ) : (
              <>
                We&apos;re reviewing every clause in <strong>{fileName}</strong> for hidden obligations and unusual
                terms.
              </>
            )}
          </p>
        </div>

        {error ? (
          <div className="flex items-center justify-center gap-3 w-full pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-2.5 rounded-[8px] bg-surface border border-border text-main-text hover:bg-surface-subtle font-label text-[14px] font-semibold cursor-pointer"
            >
              Back to Upload
            </button>
            <button
              type="button"
              onClick={onRetry}
              className="px-5 py-2.5 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark font-label text-[14px] font-semibold cursor-pointer"
            >
              Try Again
            </button>
          </div>
        ) : (
          <>
            {/* Progress Indicator */}
            <div className="w-full flex flex-col gap-1">
              <div className="flex items-center justify-between font-label text-[12px] font-semibold">
                <span className="text-primary">{statusText}</span>
                <span className="text-main-text tabular-nums">{progress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-background border border-border overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* 4 Processing Stages */}
            <ol className="w-full text-left flex flex-col gap-2 pt-2 border-t border-border">
              <li
                className={`flex items-center justify-between gap-2 p-2.5 rounded-[8px] border ${
                  stage1Done
                    ? 'bg-low-risk-bg/60 border-low-risk/20'
                    : 'bg-soft-blue border-primary/30'
                }`}
              >
                <div className="flex items-center gap-2">
                  {stage1Done ? (
                    <CheckCircle2 className="w-4 h-4 text-low-risk shrink-0" />
                  ) : (
                    <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" />
                  )}
                  <span className="font-label text-[13px] font-medium text-main-text">Reading your document</span>
                </div>
                <span className={`font-body text-[12px] ${stage1Done ? 'text-on-low-risk' : 'text-on-soft-blue'}`}>
                  {stage1Done ? 'Complete' : 'In progress'}
                </span>
              </li>

              <li
                className={`flex items-center justify-between gap-2 p-2.5 rounded-[8px] border ${
                  stage2Done
                    ? 'bg-low-risk-bg/60 border-low-risk/20'
                    : stage1Done
                    ? 'bg-soft-blue border-primary/30'
                    : 'bg-background border-border'
                }`}
              >
                <div className="flex items-center gap-2">
                  {stage2Done ? (
                    <CheckCircle2 className="w-4 h-4 text-low-risk shrink-0" />
                  ) : stage1Done ? (
                    <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-secondary-text shrink-0" />
                  )}
                  <span
                    className={`font-label text-[13px] font-medium ${
                      stage1Done ? 'text-main-text' : 'text-secondary-text'
                    }`}
                  >
                    Extracting important clauses
                  </span>
                </div>
                <span
                  className={`font-body text-[12px] tabular-nums ${
                    stage2Done ? 'text-on-low-risk' : stage1Done ? 'text-on-soft-blue' : 'text-secondary-text'
                  }`}
                >
                  {stage2Done ? 'Clauses indexed' : stage1Done ? 'In progress' : 'Pending'}
                </span>
              </li>

              <li
                className={`flex items-center justify-between gap-2 p-2.5 rounded-[8px] border ${
                  stage3Done
                    ? 'bg-low-risk-bg/60 border-low-risk/20'
                    : stage3Active
                    ? 'bg-soft-blue border-primary/30'
                    : 'bg-background border-border'
                }`}
              >
                <div className="flex items-center gap-2">
                  {stage3Done ? (
                    <CheckCircle2 className="w-4 h-4 text-low-risk shrink-0" />
                  ) : stage3Active ? (
                    <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-secondary-text shrink-0" />
                  )}
                  <span
                    className={`font-label text-[13px] font-medium ${
                      stage3Active || stage3Done ? 'text-main-text' : 'text-secondary-text'
                    }`}
                  >
                    Identifying potential risks
                  </span>
                </div>
                <span
                  className={`font-label text-[12px] ${
                    stage3Done ? 'text-on-low-risk' : stage3Active ? 'text-on-soft-blue' : 'text-secondary-text'
                  }`}
                >
                  {stage3Done ? 'Complete' : stage3Active ? 'In progress' : 'Pending'}
                </span>
              </li>

              <li className="flex items-center justify-between gap-2 p-2.5 rounded-[8px] bg-background border border-border">
                <div className="flex items-center gap-2">
                  <Circle className="w-4 h-4 text-secondary-text shrink-0" />
                  <span className="font-label text-[13px] font-medium text-secondary-text">Preparing your report</span>
                </div>
                <span className="font-body text-[12px] text-secondary-text">Pending</span>
              </li>
            </ol>

            <p className="font-body text-[13px] text-secondary-text flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-low-risk shrink-0" />
              Your document stays private in an encrypted session. Usually takes under 15 seconds.
            </p>
          </>
        )}
      </div>
    </main>
  );
};
