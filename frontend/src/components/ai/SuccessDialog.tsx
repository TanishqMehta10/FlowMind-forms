import React from 'react';
import { CheckCircle2, Clock, FileCheck2, ArrowRight } from 'lucide-react';
import { Button } from '../ui/button';

interface SuccessDialogProps {
  draftVersionId: number;
  changesCount: number;
  executionTimeMs: number;
  onClose: () => void;
}

export const SuccessDialog: React.FC<SuccessDialogProps> = ({
  draftVersionId,
  changesCount,
  executionTimeMs,
  onClose
}) => {
  return (
    <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs z-50 flex items-center justify-center p-6 animate-fadeIn">
      <div className="bg-white rounded-3xl p-6 shadow-2xl max-w-sm w-full text-center border border-slate-150 space-y-5">
        
        {/* Success Icon */}
        <div className="mx-auto h-16 w-16 bg-emerald-50 rounded-full flex items-center justify-center animate-bounce">
          <CheckCircle2 className="h-8 w-8 text-emerald-500" />
        </div>

        {/* Header */}
        <div className="space-y-1">
          <h3 className="text-sm font-black text-slate-900">AI Fix Plan Applied!</h3>
          <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
            AI changes have been committed to a draft version. The published form remains untouched.
          </p>
        </div>

        {/* Stats card */}
        <div className="grid grid-cols-2 gap-3 bg-slate-50 border border-slate-150 rounded-2xl p-4 text-left">
          <div className="space-y-1">
            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Sandbox Draft</span>
            <div className="flex items-center space-x-1">
              <FileCheck2 className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
              <span className="text-xs font-black text-slate-800">Draft v{draftVersionId}</span>
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Execution Time</span>
            <div className="flex items-center space-x-1">
              <Clock className="h-3.5 w-3.5 text-indigo-650 shrink-0" />
              <span className="text-xs font-black text-slate-800">{Math.round(executionTimeMs)} ms</span>
            </div>
          </div>
        </div>

        {/* Summary text */}
        <p className="text-[10px] text-indigo-700 font-semibold bg-indigo-50/40 border border-indigo-100 rounded-xl py-2 px-3">
          Applied {changesCount} schema and workflow modifications.
        </p>

        {/* Call to action */}
        <Button
          onClick={onClose}
          className="w-full bg-slate-950 hover:bg-slate-900 text-white font-extrabold text-xs py-3 rounded-2xl flex items-center justify-center space-x-1.5 shadow-sm"
        >
          <span>Review Draft Version</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};
export default SuccessDialog;
