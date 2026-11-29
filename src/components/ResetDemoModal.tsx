import React from "react";
import { RotateCcw, X } from "lucide-react";

interface ResetDemoModalProps {
  open: boolean;
  feedbackCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ResetDemoModal: React.FC<ResetDemoModalProps> = ({
  open,
  feedbackCount,
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <h2
            id="reset-modal-title"
            className="font-display text-lg font-bold text-slate-900"
          >
            Reset demo orders?
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          This restores all 12 fictional orders (including{" "}
          <span className="font-mono font-medium text-slate-800">DEMO-001</span>
          ,{" "}
          <span className="font-mono font-medium text-slate-800">DEMO-002</span>
          , and{" "}
          <span className="font-mono font-medium text-slate-800">DEMO-003</span>
          ) back to their starting states with delivery dates relative to today.
        </p>

        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-700">
          Test feedback entries are preserved ({feedbackCount}{" "}
          {feedbackCount === 1 ? "entry" : "entries"} saved).
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-orange-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-orange-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Yes, reset demo orders</span>
          </button>
        </div>
      </div>
    </div>
  );
};
