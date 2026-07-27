import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { flowmindService } from '../../services/flowmind.service';
import type { AIRecommendation } from '../../services/flowmind.service';
import { Button } from '../ui/button';
import { X, Sparkles, Loader2, Sparkle } from 'lucide-react';
import { useToastStore } from '../../store/useToastStore';

// Import child components
import { ReadinessDashboard } from './ReadinessDashboard';
import { RecommendationList } from './RecommendationList';
import { DiffViewer } from './DiffViewer';
import { ExecutionProgress } from './ExecutionProgress';
import { SuccessDialog } from './SuccessDialog';
import { ErrorState } from './ErrorState';

interface AICopilotPanelProps {
  formId: number;
  activeVersionId: number;
  isOpen: boolean;
  onClose: () => void;
}

export const AICopilotPanel: React.FC<AICopilotPanelProps> = ({
  formId,
  activeVersionId,
  isOpen,
  onClose
}) => {
  const queryClient = useQueryClient();
  const { addToast } = useToastStore();

  // Internal states
  const [dismissedProblems, setDismissedProblems] = useState<string[]>([]);
  const [applyingProblem, setApplyingProblem] = useState<string | null>(null);
  
  // Execution Lifecycle states
  const [executionStep, setExecutionStep] = useState<number | null>(null);
  const [successReport, setSuccessReport] = useState<{ draftVersionId: number; changesCount: number; executionTimeMs: number } | null>(null);
  const [errorReport, setErrorReport] = useState<{ message: string; isSafety?: boolean } | null>(null);
  
  // Preview states
  const [previewDiff, setPreviewDiff] = useState<any | null>(null);

  // 1. Fetch form analysis report
  const { data: analysis, isLoading, isError, refetch } = useQuery({
    queryKey: ['form-analysis', formId],
    queryFn: () => flowmindService.analyzeForm(formId),
    enabled: isOpen && !isNaN(formId)
  });

  const handleDismiss = (problem: string) => {
    setDismissedProblems((prev) => [...prev, problem]);
    addToast({ type: 'info', title: 'Ignored Finding', description: 'This recommendation has been dismissed.' });
  };

  // 2. Diff Preview logic
  const handlePreviewDiff = (rec: AIRecommendation) => {
    // Generate a simulated preview diff based on action payload
    const action = rec.action_data;
    if (!action) return;

    if (action.fix_type === "add_field") {
      setPreviewDiff({
        added_fields: [action.action_data],
        updated_fields: [],
        deleted_fields: [],
        workflow_changes: [],
        validation_changes: []
      });
    } else if (action.fix_type === "add_workflow") {
      setPreviewDiff({
        added_fields: [],
        updated_fields: [],
        deleted_fields: [],
        workflow_changes: action.steps.map((s: any) => ({ step_name: s.name, change_type: 'added_step' })),
        validation_changes: []
      });
    } else {
      setPreviewDiff({
        added_fields: [],
        updated_fields: [],
        deleted_fields: [],
        workflow_changes: [],
        validation_changes: [{ message: rec.suggested_fix }]
      });
    }
  };

  // 3. Execution Pipeline runner
  const handleApplyFix = async (rec: AIRecommendation) => {
    const action = rec.action_data;
    if (!action) return;

    setApplyingProblem(rec.problem);
    setExecutionStep(0); // 0. Safety Validation

    // Step sequence simulator to mirror transactional phases
    const timer = (ms: number) => new Promise((res) => setTimeout(res, ms));

    try {
      await timer(500);
      setExecutionStep(1); // 1. Sandbox Drafting
      
      await timer(500);
      setExecutionStep(2); // 2. AI Patching
      
      const payload = action.fix_type === "add_field" ? action.action_data : action;
      
      // Perform the backend API invocation
      const result = await flowmindService.applyFix(formId, action.fix_type, payload);
      
      await timer(500);
      setExecutionStep(3); // 3. Post-execution rules check
      
      await timer(500);
      setExecutionStep(4); // 4. Committing to DB

      await timer(300);
      setSuccessReport({
        draftVersionId: result.draft_version_id || activeVersionId + 1,
        changesCount: 1,
        executionTimeMs: result.execution_time_ms || 240
      });

      addToast({
        type: 'success',
        title: 'Fix Applied',
        description: `Successfully applied: ${rec.problem}`
      });

      // Refresh forms and version canvases
      queryClient.invalidateQueries({ queryKey: ['fields', activeVersionId] });
      queryClient.invalidateQueries({ queryKey: ['form-analysis', formId] });
      queryClient.invalidateQueries({ queryKey: ['conditional-rules', activeVersionId] });

    } catch (err: any) {
      console.error(err);
      const isSafety = err.response?.status === 403 || err.message?.toLowerCase().includes("safety");
      setErrorReport({
        message: err.response?.data?.message || err.message || 'Validation gate blocked execution.',
        isSafety
      });
      addToast({
        type: 'error',
        title: 'Apply Fix Failed',
        description: 'Safety block or database transaction rolled back changes.'
      });
    } finally {
      setApplyingProblem(null);
      setExecutionStep(null);
    }
  };

  if (!isOpen) return null;

  const scores = analysis?.scores || {
    overall: 0,
    validation: 0,
    security: 0,
    accessibility: 0,
    ux: 0,
    performance: 0,
    compliance: 0,
    business_completeness: 0,
    workflow_quality: 0,
    ux_quality: 0
  };

  const allRecommendations = analysis?.recommendations || [];
  const recommendations = allRecommendations.filter((r) => !dismissedProblems.includes(r.problem));

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[500px] bg-slate-50 border-l border-slate-200 shadow-2xl z-40 flex flex-col text-slate-900 transition-all duration-300">
      
      {/* Header */}
      <div className="h-16 px-6 bg-white border-b border-slate-200 flex items-center justify-between text-left shrink-0">
        <div className="flex items-center space-x-2">
          <Sparkles className="h-5 w-5 text-indigo-650 animate-pulse" />
          <span className="text-sm font-bold tracking-tight">FlowMind AI Copilot</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {isLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
          <Loader2 className="h-8 w-8 text-indigo-600 animate-spin mb-4" />
          <span className="text-xs font-semibold">FlowMind AI analyzing workspace models...</span>
        </div>
      ) : isError ? (
        <div className="flex-1 p-6 text-center flex flex-col items-center justify-center space-y-3">
          <p className="text-rose-600 text-sm font-semibold">Failed to load analysis report.</p>
          <Button onClick={() => refetch()} className="bg-slate-950 text-white font-extrabold text-xs">
            Retry Analysis
          </Button>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-5 space-y-5 pb-24">
          {/* Readiness Dashboard */}
          <ReadinessDashboard scores={scores} />

          {/* Actionable recommendations count banner */}
          {recommendations.length > 0 && (
            <div className="bg-indigo-50 border border-indigo-150 rounded-2xl p-4 text-left flex items-center space-x-3">
              <Sparkle className="h-5 w-5 text-indigo-650 shrink-0 fill-indigo-100" />
              <div className="text-[10px] text-indigo-900 leading-normal">
                <p className="font-extrabold">Copilot identified {recommendations.length} optimization plans.</p>
                <p className="font-medium text-indigo-750">Review the recommended fixes below to sand-draft improvements.</p>
              </div>
            </div>
          )}

          {/* Recommendations list grouped by categories */}
          <RecommendationList
            recommendations={recommendations}
            isApplying={applyingProblem !== null}
            applyingProblem={applyingProblem}
            onPreview={handlePreviewDiff}
            onApply={handleApplyFix}
            onDismiss={handleDismiss}
          />
        </div>
      )}

      {/* OVERLAY DIALOG PANELS */}
      {previewDiff && (
        <DiffViewer diff={previewDiff} onClose={() => setPreviewDiff(null)} />
      )}

      {executionStep !== null && (
        <ExecutionProgress currentStepIndex={executionStep} />
      )}

      {successReport && (
        <SuccessDialog
          draftVersionId={successReport.draftVersionId}
          changesCount={successReport.changesCount}
          executionTimeMs={successReport.executionTimeMs}
          onClose={() => setSuccessReport(null)}
        />
      )}

      {errorReport && (
        <ErrorState
          message={errorReport.message}
          isSafetyFailure={errorReport.isSafety}
          onRetry={() => {
            setErrorReport(null);
            refetch();
          }}
          onClose={() => setErrorReport(null)}
        />
      )}

    </div>
  );
};
export default AICopilotPanel;
