import React from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { Button } from '../../../components/ui/button';

interface SuccessScreenProps {
  formTitle: string;
  onReset?: () => void;
}

export const SuccessScreen: React.FC<SuccessScreenProps> = ({ formTitle, onReset }) => {
  return (
    <div className="max-w-xl w-full bg-white border border-slate-200 rounded-3xl p-8 shadow-sm text-center space-y-6">
      <div className="flex flex-col items-center justify-center space-y-4">
        <div className="h-16 w-16 bg-emerald-50 border border-emerald-100 rounded-full flex items-center justify-center text-emerald-600 animate-bounce">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-900">Submission Confirmed</h2>
          <p className="text-sm text-slate-500 font-medium">Thank you for submitting your response to:</p>
          <p className="text-base font-bold text-slate-800">{formTitle}</p>
        </div>
      </div>

      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
        Your response has been securely recorded and synced to the database. The workflow execution engine will now process any approval actions defined for this form template.
      </div>

      {onReset && (
        <div className="pt-2 flex justify-center">
          <Button variant="outline" size="sm" onClick={onReset}>
            <RotateCcw className="h-4 w-4 mr-1.5 shrink-0" />
            Submit Another Response
          </Button>
        </div>
      )}
    </div>
  );
};
export default SuccessScreen;
