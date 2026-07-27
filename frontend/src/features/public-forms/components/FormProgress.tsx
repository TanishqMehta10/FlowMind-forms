import React from 'react';

interface FormProgressProps {
  currentStep: number;
  totalSteps: number;
}

export const FormProgress: React.FC<FormProgressProps> = ({ currentStep, totalSteps }) => {
  if (totalSteps <= 1) return null;

  const percentage = Math.round((currentStep / totalSteps) * 100);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-slate-500 font-semibold uppercase tracking-wider">
        <span>Step {currentStep} of {totalSteps}</span>
        <span>{percentage}% Completed</span>
      </div>

      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
        <div
          className="h-full bg-slate-900 rounded-full transition-all duration-350 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
export default FormProgress;
