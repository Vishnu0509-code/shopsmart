import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  isDestructive = true,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs transition-opacity"
          onClick={onCancel}
        />
        <div className="flex min-h-full items-center justify-center p-4">
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
            className="relative transform overflow-hidden rounded-2xl bg-white p-6 text-left shadow-silver-lg border border-[#E5E7EB] sm:w-full sm:max-w-md"
          >
            <div className="flex items-start gap-4">
              <div
                className={`flex-shrink-0 flex items-center justify-center h-11 w-11 rounded-xl border ${
                  isDestructive
                    ? 'bg-red-50/80 border-red-200 text-red-600'
                    : 'bg-[#F1F2F3] border-[#E5E7EB] text-[#374151]'
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-[#1F2937] tracking-tight">{title}</h3>
                <p className="mt-1.5 text-xs text-[#6B7280] leading-relaxed">{message}</p>
              </div>
              <button
                onClick={onCancel}
                className="text-[#9CA3AF] hover:text-[#1F2937] rounded-lg p-1.5 hover:bg-[#F3F4F6] transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex justify-center items-center px-4 py-2 text-xs font-semibold text-[#4B5563] bg-white border border-[#E5E7EB] rounded-xl hover:bg-[#F3F4F6] transition-all"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`inline-flex justify-center items-center px-4 py-2 text-xs font-semibold text-white rounded-xl shadow-xs transition-all ${
                  isDestructive
                    ? 'bg-red-600 hover:bg-red-700 border border-red-700/50'
                    : 'bg-gradient-to-b from-[#374151] to-[#1F2937] hover:from-[#2D3748] hover:to-[#111827] border border-neutral-700/40'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
};
