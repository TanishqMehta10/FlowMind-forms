import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { submissionsService } from '../../../services/submissions.service';
import { workflowsService } from '../../../services/workflows.service';
import { SubmissionStatusBadge } from './SubmissionStatusBadge';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { GitFork, AlertCircle, Play, Calendar, User, GitPullRequest } from 'lucide-react';

interface WorkflowStatusCardProps {
  submissionId: number;
}

export const WorkflowStatusCard: React.FC<WorkflowStatusCardProps> = ({ submissionId }) => {
  const queryClient = useQueryClient();

  // Fetch active workflow instance for submission
  const {
    data: workflowInstance,
    isLoading: isLoadingWorkflow,
    isError: isErrorWorkflow,
  } = useQuery({
    queryKey: ['workflow-instance', submissionId],
    queryFn: () => submissionsService.getSubmissionWorkflow(submissionId),
    retry: false, // 404 is expected if workflow hasn't started yet
  });

  // Fetch steps of the active workflow definition if it exists
  const { data: steps = [] } = useQuery({
    queryKey: ['workflow-steps', workflowInstance?.workflow_definition_id],
    queryFn: () => workflowsService.getSteps(workflowInstance!.workflow_definition_id),
    enabled: !!workflowInstance?.workflow_definition_id,
  });

  const startWorkflowMutation = useMutation({
    mutationFn: () => submissionsService.startWorkflow(submissionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflow-instance', submissionId] });
      queryClient.invalidateQueries({ queryKey: ['submissions'] });
    },
  });

  if (isLoadingWorkflow) {
    return (
      <Card className="border-slate-200 bg-white">
        <CardContent className="p-5 flex items-center justify-center text-slate-400">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-slate-900 mr-2" />
          <span className="text-xs">Loading workflow state...</span>
        </CardContent>
      </Card>
    );
  }

  // Workflow has not started yet
  const noWorkflow = isErrorWorkflow || !workflowInstance;

  if (noWorkflow) {
    return (
      <Card className="border-slate-200 bg-slate-50/50 text-left">
        <CardContent className="p-5 space-y-4">
          <div className="flex items-start space-x-3">
            <div className="h-9 w-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
              <GitFork className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">No Workflow Execution Started</h4>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                This submission has not triggered any review approvals pipeline. You can start the default workflow pipeline manually below.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => startWorkflowMutation.mutate()}
            isLoading={startWorkflowMutation.isPending}
            className="w-full sm:w-auto"
          >
            <Play className="h-3.5 w-3.5 mr-1.5" />
            Start Workflow Pipeline
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Find step label
  const currentStep = steps.find((s) => s.id === workflowInstance.current_step_id);
  const currentStepLabel = currentStep ? currentStep.step_name : `Step ID #${workflowInstance.current_step_id}`;

  return (
    <Card className="border-slate-200 bg-white text-left">
      <CardContent className="p-5 space-y-4">
        {/* Status Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <GitPullRequest className="h-4 w-4 text-slate-500" />
            <h4 className="text-sm font-bold text-slate-900">Workflow Pipeline</h4>
          </div>
          <SubmissionStatusBadge status={workflowInstance.status} />
        </div>

        {/* Workflow properties detail list */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="flex items-center space-x-2 text-slate-600">
            <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Started At</p>
              <p className="font-medium text-slate-800">
                {new Date(workflowInstance.started_at).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-slate-600">
            <User className="h-4 w-4 text-slate-400 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Triggered By User ID</p>
              <p className="font-medium text-slate-800">
                {workflowInstance.started_by || 'System Automatic'}
              </p>
            </div>
          </div>
        </div>

        {/* Current Node Step */}
        {workflowInstance.status === 'in_progress' && (
          <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl flex items-start space-x-2.5">
            <AlertCircle className="h-4.5 w-4.5 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <h5 className="text-xs font-bold text-slate-900">Current Pending Step</h5>
              <p className="text-xs font-semibold text-blue-700 mt-0.5">{currentStepLabel}</p>
            </div>
          </div>
        )}

        {workflowInstance.status === 'completed' && (
          <div className="p-3 bg-emerald-50/50 border border-emerald-100 rounded-xl flex items-start space-x-2.5 text-xs text-emerald-800 leading-relaxed">
            Approval process completed successfully. The form response submission has been fully authorized.
          </div>
        )}
      </CardContent>
    </Card>
  );
};
export default WorkflowStatusCard;
