import React from 'react';
import { Loader2, CheckCircle2 } from 'lucide-react';

interface ExecutionProgressProps {
  currentStepIndex: number;
}

export const ExecutionProgress: React.FC<ExecutionProgressProps> = ({ currentStepIndex }) => {
  const steps = [
    { label: 'Safety Validation Gate', desc: 'Scanning parameters for code injection and authorization checks' },
    { label: 'Drafting Sandbox Version', desc: 'Duplicating form version metadata to a sandbox draft' },
    { label: 'Applying AI Patches', desc: 'Sequentially processing field schema and workflow updates' },
    { label: 'Post-Execution Constraints', desc: 'Validating final sandbox structure against deterministic rules' },
    { label: 'Committing to Storage', desc: 'Recording draft version snapshot and emitting audit events' }
  ];

  return (
    <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex flex-col items-center justify-center text-white p-8">
      <div className="max-w-sm w-full space-y-6 text-center">
        <div className="flex flex-col items-center space-y-1">
          <Loader2 className="h-10 w-10 text-indigo-400 animate-spin mb-2" />
          <h3 className="text-base font-black">Applying AI Updates</h3>
          <p className="text-[10px] text-slate-400 font-medium">
            Applying the recommended improvements safely in a sandbox transaction.
          </p>
        </div>

        <div className="space-y-4 text-left bg-slate-900 border border-slate-800/80 p-5 rounded-3xl shadow-2xl">
          {steps.map((s, idx) => {
            const isCompleted = idx < currentStepIndex;
            const isActive = idx === currentStepIndex;
            
            return (
              <div key={idx} className="flex items-start space-x-3 opacity-90 transition-opacity">
                {isCompleted ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : isActive ? (
                  <Loader2 className="h-5 w-5 text-indigo-400 animate-spin shrink-0 mt-0.5" />
                ) : (
                  <div className="h-5 w-5 rounded-full border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-[9px] font-bold text-slate-500">{idx + 1}</span>
                  </div>
                )}
                <div className="text-left leading-tight">
                  <p className={`text-[11px] font-bold ${isActive ? 'text-indigo-300' : isCompleted ? 'text-slate-350' : 'text-slate-500'}`}>
                    {s.label}
                  </p>
                  <p className="text-[9px] text-slate-450 mt-0.5 leading-snug">{s.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
export default ExecutionProgress;
