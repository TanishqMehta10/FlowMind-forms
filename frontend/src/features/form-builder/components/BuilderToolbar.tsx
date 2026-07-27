import React from 'react';
import { Button } from '../../../components/ui/button';
import { ChevronLeft, Columns, Sparkles, Settings, CheckCircle2, Save } from 'lucide-react';

interface BuilderToolbarProps {
  formTitle: string;
  versionNumber: number | null;
  isPublished: boolean;
  isPropertiesExpanded: boolean;
  onToggleProperties: () => void;
  hasUnsavedChanges: boolean;
  onBackClick: () => void;
  activeTab: 'properties' | 'rules';
  onTabChange: (tab: 'properties' | 'rules') => void;
  onSettingsClick?: () => void;
  onAnalyzeClick?: () => void;
  onSaveClick?: () => void;
  isSaving?: boolean;
  activeBuilderStep: 'form' | 'workflow' | 'publish';
  onBuilderStepChange: (step: 'form' | 'workflow' | 'publish') => void;
}

export const BuilderToolbar: React.FC<BuilderToolbarProps> = ({
  formTitle,
  versionNumber,
  isPublished,
  isPropertiesExpanded,
  onToggleProperties,
  hasUnsavedChanges,
  onBackClick,
  activeTab,
  onTabChange,
  onSettingsClick,
  onAnalyzeClick,
  onSaveClick,
  isSaving,
  activeBuilderStep,
  onBuilderStepChange,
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
          <div className="flex items-center space-x-2">
            <h2 className="text-sm font-bold text-slate-900 leading-none">
              {formTitle}
            </h2>
            {onSettingsClick && (
              <button
                onClick={onSettingsClick}
                className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors"
                title="Form Settings"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            )}
            {hasUnsavedChanges ? (
              <span className="inline-flex items-center text-[11px] font-bold text-amber-600 ml-2 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                <span className="mr-1.5 animate-pulse">●</span> Unsaved Changes
              </span>
            ) : (
              <span className="inline-flex items-center text-[11px] font-bold text-emerald-600 ml-2 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> {activeBuilderStep === 'workflow' ? 'Workflow Saved' : 'Saved'}
              </span>
            )}
          </div>
          {versionNumber !== null && (
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
              Editing Version {versionNumber}
            </span>
          )}
        </div>
      </div>

      {/* Center Navigation Tabs */}
      <div className="absolute left-1/2 -translate-x-1/2 flex items-center bg-slate-100/80 p-1 rounded-xl border border-slate-200/60 shadow-inner">
        <button
          onClick={() => onBuilderStepChange('form')}
          className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeBuilderStep === 'form'
              ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/50'
              : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
          }`}
        >
          1. Form Schema
        </button>
        <button
          onClick={() => onBuilderStepChange('workflow')}
          className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeBuilderStep === 'workflow'
              ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/50'
              : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
          }`}
        >
          2. Workflow
        </button>
        <button
          onClick={() => onBuilderStepChange('publish')}
          className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeBuilderStep === 'publish'
              ? 'bg-emerald-500 text-white shadow-sm border border-emerald-600'
              : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
          }`}
        >
          3. Publish Preview
        </button>
      </div>

      <div className="flex items-center space-x-3">
        {onAnalyzeClick && (
          <Button
            size="sm"
            onClick={onAnalyzeClick}
            className="bg-indigo-600 text-white hover:bg-indigo-700 border-none font-bold text-xs shadow-sm"
          >
            <Sparkles className="h-3.5 w-3.5 mr-1.5 text-amber-300 fill-amber-300 animate-pulse" />
            Analyze Form
          </Button>
        )}

        {onSaveClick && (
          <Button
            size="sm"
            onClick={onSaveClick}
            disabled={!hasUnsavedChanges || isSaving}
            className="bg-slate-900 text-white hover:bg-slate-800 border-none font-bold text-xs shadow-sm transition-all"
          >
            <Save className="h-3.5 w-3.5 mr-1.5" />
            {isSaving ? 'Saving...' : activeBuilderStep === 'workflow' ? 'Save Workflow' : 'Save Changes'}
          </Button>
        )}

        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
          isPublished
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-250'
            : 'bg-slate-50 text-slate-600 border border-slate-200'
        }`}>
          {isPublished ? 'Published' : 'Draft'}
        </span>

        {activeBuilderStep === 'form' && isPropertiesExpanded && (
          <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs shrink-0">
            <button
              onClick={() => onTabChange('properties')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                activeTab === 'properties'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Properties
            </button>
            <button
              onClick={() => onTabChange('rules')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                activeTab === 'rules'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Rules
            </button>
          </div>
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={onToggleProperties}
          title={isPropertiesExpanded ? 'Collapse panel' : 'Expand panel'}
        >
          <Columns className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};
export default BuilderToolbar;
