// ====================================================================
// PAGE TRANSITION HALUS (CSS GPU-COMPOSITED, TANPA OVERHEAD RUNTIME)
// Menghormati preferensi prefers-reduced-motion
// ====================================================================

import React from 'react';
import { useApp } from '../../context/AppContext';

interface PageTransitionProps {
  children: React.ReactNode;
  className?: string;
}

export const PageTransition: React.FC<PageTransitionProps> = ({ children, className = '' }) => {
  const { reducedMotion } = useApp();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return <div className={`animate-page-enter ${className}`}>{children}</div>;
};
