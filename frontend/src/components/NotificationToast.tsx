import React from 'react';
import { useApp } from '../context/AppContext';
import { CheckCircle2, AlertTriangle, AlertCircle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const NotificationToast: React.FC = () => {
  const { notifications, removeToast } = useApp();

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      <AnimatePresence>
        {notifications.map((toast) => {
          let Icon = CheckCircle2;
          let iconColor = 'text-emerald-600';
          let borderAccent = 'border-[#E5E7EB]';

          if (toast.type === 'error') {
            Icon = AlertCircle;
            iconColor = 'text-red-600';
            borderAccent = 'border-red-200';
          } else if (toast.type === 'info') {
            Icon = AlertTriangle;
            iconColor = 'text-amber-600';
            borderAccent = 'border-amber-200';
          }

          return (
            <motion.div
              key={toast.id}
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
              transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
              className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl shadow-silver-lg border bg-white ${borderAccent}`}
            >
              <Icon className={`w-4 h-4 flex-shrink-0 mt-0.5 ${iconColor}`} />
              <div className="flex-1 text-xs font-medium text-[#1F2937] leading-relaxed">
                {toast.message}
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="text-[#9CA3AF] hover:text-[#1F2937] transition-colors p-1 rounded-md"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
