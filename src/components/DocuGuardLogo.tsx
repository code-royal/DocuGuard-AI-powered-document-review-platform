import React from 'react';

interface DocuGuardLogoProps {
  onClick?: () => void;
}

export const DocuGuardLogo: React.FC<DocuGuardLogoProps> = ({ onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded whitespace-nowrap shrink-0 cursor-pointer"
    >
      <svg
        className="w-8 h-8 text-primary shrink-0"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M7 5.5C7 4.11929 8.11929 3 9.5 3H18.5L24 8.5V15.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M18 3V9H24"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M7 14V25.5C7 26.8807 8.11929 28 9.5 28H15"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M11 12H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M11 16H14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M21.5 15L27 17.2V21.8C27 25.3 24.6 28.2 21.5 29.2C18.4 28.2 16 25.3 16 21.8V17.2L21.5 15Z"
          fill="var(--dg-soft-blue)"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M19.5 21.8L21 23.3L23.8 20.2"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-headline text-[18px] leading-[24px] tracking-[-0.18px] font-semibold text-main-text">
        DocuGuard
      </span>
    </button>
  );
};
