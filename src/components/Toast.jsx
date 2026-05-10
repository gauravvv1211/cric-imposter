import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

export default function Toast({ toast, onClose }) {
  const Icon = icons[toast?.type] ?? Info;

  return (
    <AnimatePresence>
      {toast ? (
        <motion.div
          initial={{ opacity: 0, y: -18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -18, scale: 0.98 }}
          className="fixed left-4 right-4 top-4 z-50 mx-auto flex max-w-md items-start gap-3 rounded-lg border border-emerald-300/20 bg-pitch-surface/95 p-4 text-pitch-text shadow-neon backdrop-blur"
          role="status"
        >
          <Icon className={`mt-0.5 h-5 w-5 ${toast.type === 'error' ? 'text-pitch-red' : 'text-pitch-green'}`} />
          <div className="min-w-0 flex-1">
            <p className="break-words text-sm font-semibold">{toast.message}</p>
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-emerald-100/70 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
