import React from 'react';

interface BrandLogoProps {
  light?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = () => {
  return (
    <span
      className="brand-wordmark"
      style={{
        display: 'inline-block',
        fontWeight: 700,
        fontSize: '1.22rem',
        letterSpacing: '-0.025em',
        lineHeight: 1.1,
        color: 'var(--ink)',
      }}
    >
      Jatin Kapoor
    </span>
  );
};
