import React from 'react';
import { useToastStore } from '../../store/useToastStore';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isSuccess = toast.type === 'success';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl border bg-white shadow-lg transition-all duration-300 transform translate-y-0 scale-100 text-left ${
              isError
                ? 'border-rose-150 text-rose-800'
                : isSuccess
                ? 'border-emerald-150 text-emerald-800'
                : 'border-slate-200 text-slate-800'
            }`}
            role="alert"
          >
            {/* Icons */}
            <div className="shrink-0 mt-0.5">
              {isSuccess ? (
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
              ) : isError ? (
                <AlertCircle className="h-4.5 w-4.5 text-rose-600" />
              ) : (
                <Info className="h-4.5 w-4.5 text-blue-600" />
              )}
            </div>

            {/* Content */}
            <div className="flex-1 space-y-0.5">
              <h5 className="text-xs font-bold">{toast.title}</h5>
              {toast.description && (
                <p className="text-[11px] text-slate-500 leading-relaxed font-semibold">
                  {toast.description}
                </p>
              )}
            </div>

            {/* Close Button */}
            <button
              onClick={() => removeToast(toast.id)}
              className="shrink-0 p-0.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
export default ToastContainer;
