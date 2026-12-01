// ====================================================================
// MODAL KONFIRMASI TERPADU (ACTION CONFIRMATION ALERT MODAL)
// Menampilkan dialog konfirmasi ramah sebelum aksi penambahan, 
// perubahan status, dan penghapusan data dijalankan (Anti-Kesalahan)
// ====================================================================

import React, { useEffect } from 'react';
import { AlertTriangle, Trash2, CheckCircle2, HelpCircle, X, Info } from 'lucide-react';

export interface ConfirmModalProps {
  isOpen: boolean;
  onClose?: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  confirmLabel?: string;
  cancelText?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary' | 'info';
  confirmButtonClass?: string;
  onCancel?: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  confirmLabel,
  cancelText,
  cancelLabel,
  variant = 'danger',
  onCancel,
}) => {
  const handleClose = () => {
    if (onCancel) onCancel();
    else if (onClose) onClose();
  };

  const resolvedConfirm = confirmText || confirmLabel || 'Ya, Lanjutkan';
  const resolvedCancel = cancelText || cancelLabel || 'Batal';
  // Tutup dengan ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel, onClose]);

  if (!isOpen) return null;

  const variantStyles = {
    danger: {
      icon: <Trash2 className="h-5 w-5 text-rose-600" />,
      iconBg: 'bg-rose-50 border-rose-200 text-rose-600',
      btn: 'bg-rose-600 hover:bg-rose-700 text-white focus:ring-rose-500',
    },
    warning: {
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" />,
      iconBg: 'bg-amber-50 border-amber-200 text-amber-600',
      btn: 'bg-amber-600 hover:bg-amber-700 text-white focus:ring-amber-500',
    },
    primary: {
      icon: <CheckCircle2 className="h-5 w-5 text-[#1D9B7E]" />,
      iconBg: 'bg-[#EAF7F2] border-emerald-200 text-emerald-800',
      btn: 'bg-[#1D9B7E] hover:bg-[#157D65] text-white focus:ring-[#1D9B7E]',
    },
    info: {
      icon: <Info className="h-5 w-5 text-slate-700" />,
      iconBg: 'bg-[#F2F7F5] border-[#E4ECE8] text-slate-700',
      btn: 'bg-[#12382F] hover:bg-[#0D2B24] text-white focus:ring-[#12382F]',
    },
  }[variant];

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-[#0D2B24]/50"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-[#E4ECE8] shadow-lg overflow-hidden p-5 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div className={`p-2.5 rounded-xl border shrink-0 ${variantStyles.iconBg}`}>
            {variantStyles.icon}
          </div>
          <div className="flex-1 min-w-0 pr-4">
            <h3 className="text-sm font-semibold text-slate-900 leading-snug">{title}</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{message}</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-[#EFF8F4] transition-colors cursor-pointer shrink-0"
            title="Tutup dialog"
            aria-label="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="pt-3 border-t border-[#E4ECE8] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl border border-[#E4ECE8] text-xs font-medium text-slate-700 hover:bg-[#EFF8F4] transition-colors cursor-pointer"
          >
            {resolvedCancel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              handleClose();
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 cursor-pointer ${variantStyles.btn}`}
          >
            {resolvedConfirm}
          </button>
        </div>
      </div>
    </div>
  );
};
