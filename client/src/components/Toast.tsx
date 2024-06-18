import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '../lib/utils';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface ToastContainerProps {
  toasts: ToastMessage[];
}

export function ToastContainer({ toasts }: ToastContainerProps) {
  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-[60] flex w-full max-w-sm -translate-x-1/2 flex-col items-center gap-2 px-4">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.94 }}
            transition={{ duration: 0.22 }}
            className={cn(
              'glass-strong flex items-center gap-2.5 rounded-full px-4 py-2.5 text-xs font-medium shadow-2xl',
              toast.tone === 'error' && 'border-red-500/40 text-red-200',
              toast.tone === 'success' && 'border-emerald-500/40 text-emerald-200',
              toast.tone === 'info' && 'border-white/15 text-zinc-200'
            )}
          >
            {toast.tone === 'error' && <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-400" />}
            {toast.tone === 'success' && (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            )}
            {toast.tone === 'info' && <Info className="h-3.5 w-3.5 shrink-0 text-blue-400" />}
            <span>{toast.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
