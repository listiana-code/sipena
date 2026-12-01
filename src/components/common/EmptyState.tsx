import React from 'react';
import { LucideIcon, Inbox } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  actionText?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon: Icon = Inbox,
  actionText,
  onAction,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center py-12 px-4 text-center ${className}`}>
      <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] text-emerald-700">
        <Icon className="h-5 w-5 stroke-[1.75]" />
      </div>

      <h3 className="text-sm font-semibold text-slate-900 mb-1">
        {title}
      </h3>

      {description && (
        <p className="max-w-sm text-xs text-slate-500 mb-4 leading-relaxed">
          {description}
        </p>
      )}

      {actionText && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
        >
          {actionText}
        </button>
      )}
    </div>
  );
};
