import { motion } from 'framer-motion';
import { X } from 'lucide-react';

export default function FeedbackEditor({ label, placeholder, feedback, setFeedback, isLoading, submitLabel = '提交', onSubmit, onCancel }: {
  label: string;
  placeholder: string;
  feedback: string;
  setFeedback: (v: string) => void;
  isLoading: boolean;
  submitLabel?: string;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="bg-white rounded-lg border border-blue-200 p-3 space-y-2"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-blue-700">{label}</span>
        <button onClick={onCancel} className="p-0.5 rounded hover:bg-slate-100 text-slate-400">
          <X size={14} />
        </button>
      </div>
      <textarea
        value={feedback}
        onChange={(e) => setFeedback(e.target.value)}
        placeholder={placeholder}
        autoFocus
        className="w-full h-16 px-2.5 py-2 text-sm border border-slate-200 rounded-lg resize-none outline-none focus:border-blue-400 transition-colors"
      />
      <button
        onClick={onSubmit}
        disabled={isLoading || !feedback.trim()}
        className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
      >
        {isLoading ? '修改中...' : submitLabel}
      </button>
    </motion.div>
  );
}
