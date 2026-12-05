import React from 'react';
import type { FindingRisk, RiskLevel } from '../types';

interface RiskBadgeProps {
  level: RiskLevel | FindingRisk;
  variant?: 'default' | 'short' | 'uppercase-risk';
  showDot?: boolean;
}

export const RiskBadge: React.FC<RiskBadgeProps> = ({
  level,
  variant = 'default',
  showDot = true,
}) => {
  const normalized = level.toLowerCase() as FindingRisk;

  const styles: Record<FindingRisk, { box: string; dot: string; label: string }> = {
    high: {
      box: 'bg-high-risk-bg text-on-high-risk border-high-risk/30',
      dot: 'bg-high-risk',
      label:
        variant === 'short'
          ? 'HIGH'
          : variant === 'uppercase-risk'
          ? 'HIGH RISK'
          : 'High Risk',
    },
    medium: {
      box: 'bg-medium-risk-bg text-on-medium-risk border-medium-risk/30',
      dot: 'bg-medium-risk',
      label:
        variant === 'short'
          ? 'MEDIUM'
          : variant === 'uppercase-risk'
          ? 'MEDIUM RISK'
          : 'Medium Risk',
    },
    low: {
      box: 'bg-low-risk-bg text-on-low-risk border-low-risk/30',
      dot: 'bg-low-risk',
      label:
        variant === 'short'
          ? 'LOW'
          : variant === 'uppercase-risk'
          ? 'LOW RISK'
          : 'Low Risk',
    },
  };

  const current = styles[normalized] ?? styles.medium;

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[6px] border font-label text-[12px] leading-[16px] tracking-[0.24px] font-semibold whitespace-nowrap shrink-0 ${current.box}`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full ${current.dot}`} aria-hidden="true" />}
      <span>{current.label}</span>
    </span>
  );
};
