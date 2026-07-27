import React from 'react';
import { Button } from '../../../components/ui/button';
import { ChevronLeft, Columns } from 'lucide-react';

interface WorkflowToolbarProps {
  formTitle: string;
  versionNumber: number | null;
  isActive: boolean;
  isPropertiesExpanded: boolean;
  onToggleProperties: () => void;
  onBackClick: () => void;
}

export const WorkflowToolbar: React.FC<WorkflowToolbarProps> = ({
  formTitle,
  versionNumber,
  isActive,
  isPropertiesExpanded,
  onToggleProperties,
  onBackClick,
}) => {
  return (
    <div className="h-14 border-b border-slate-200 bg-white px-4 flex items-center justify-between shrink-0">
      <div className="flex items-center space-x-3 text-left">
        <Button variant="outline" size="sm" onClick={onBackClick}>
          <ChevronLeft className="h-4 w-4 mr-1.5" />
          Back
        </Button>
        <div className="h-4 w-px bg-slate-200" />
        <div>
          <h2 className="text-sm font-bold text-slate-900 leading-none">
            {formTitle} (Workflow)
          </h2>
          {versionNumber !== null && (
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5 block">
              Workflow definition Version {versionNumber}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center space-x-3">
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
          isActive
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-205'
            : 'bg-slate-50 text-slate-600 border border-slate-200'
        }`}>
          {isActive ? 'Active' : 'Inactive'}
        </span>

        <Button
          variant="outline"
          size="sm"
          onClick={onToggleProperties}
          title={isPropertiesExpanded ? 'Collapse properties panel' : 'Expand properties panel'}
        >
          <Columns className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};
export default WorkflowToolbar;
