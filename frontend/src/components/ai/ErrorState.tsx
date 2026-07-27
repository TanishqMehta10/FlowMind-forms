import React from 'react';
import { AlertCircle, RotateCcw, ShieldX } from 'lucide-react';
import { Button } from '../ui/button';

interface ErrorStateProps {
  message: string;
  isSafetyFailure?: boolean;
  onRetry?: () => void;
  onClose: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  message,
  isSafetyFailure = false,
  onRetry,
  onClose
}) => {
  return (
    <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs z-50 flex items-center justify-center p-6 animate-fadeIn">
      <div className="bg-white rounded-3xl p-6 shadow-2xl max-w-sm w-full text-center border border-slate-150 space-y-5">
        
        {/* Error Icon */}
        <div className="mx-auto h-16 w-16 bg-rose-50 rounded-full flex items-center justify-center">
          {isSafetyFailure ? (
            <ShieldX className="h-8 w-8 text-rose-500" />
          ) : (
            <AlertCircle className="h-8 w-8 text-rose-500" />
          )}
        </div>

        {/* Header */}
        <div className="space-y-1">
          <h3 className="text-sm font-black text-slate-900">
            {isSafetyFailure ? 'Safety Validation Denied' : 'Plan Execution Failed'}
          </h3>
          <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
            {isSafetyFailure 
              ? 'The proposed changes violated organization safety, authorization, or injection check policies.'
              : 'An unexpected transaction error occurred while applying patches to the sandbox draft.'}
          </p>
        </div>

        {/* Error message logs container */}
        <div className="bg-rose-50/40 border border-rose-100 rounded-2xl p-4 text-left font-mono text-[9px] text-rose-800 break-words leading-relaxed">
          {message}
        </div>

        {/* Action Panel */}
        <div className="space-y-2">
          {onRetry && (
            <Button
              onClick={onRetry}
              className="w-full bg-slate-950 hover:bg-slate-900 text-white font-extrabold text-xs py-3 rounded-2xl flex items-center justify-center space-x-1.5 shadow-sm"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Retry Analysis</span>
            </Button>
          )}
          <button
            onClick={onClose}
            className="w-full text-[10px] font-bold text-slate-450 hover:text-slate-700 py-2 block text-center"
          >
            Dismiss Report
          </button>
        </div>
      </div>
    </div>
  );
};
export default ErrorState;
