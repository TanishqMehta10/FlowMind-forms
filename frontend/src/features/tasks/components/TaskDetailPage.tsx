import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { tasksService } from '../../../services/tasks.service';
import { workflowsService } from '../../../services/workflows.service';
import { submissionsService } from '../../../services/submissions.service';
import { formsService } from '../../../services/forms.service';
import { TaskStatusBadge } from './TaskStatusBadge';
import { ApprovalPanel } from './ApprovalPanel';
import { CommentTimeline } from './CommentTimeline';
import { AnswerViewer } from '../../submissions/components/AnswerViewer';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { ArrowLeft, Calendar, FileText, User, Layers, ShieldCheck, CheckCircle2, Circle, Clock } from 'lucide-react';

export const TaskDetailPage: React.FC = () => {
  const { id: taskIdStr } = useParams();
  const taskId = Number(taskIdStr);
  const navigate = useNavigate();

  // 1. Fetch Task Details
  const {
    data: task,
    isLoading: isLoadingTask,
    isError: isErrorTask,
  } = useQuery({
    queryKey: ['tasks', 'detail', taskId],
    queryFn: () => tasksService.getTask(taskId),
    enabled: !isNaN(taskId),
  });

  // 2. Fetch Workflow Instance using instance ID from task
  const { data: instance, isLoading: isLoadingInstance } = useQuery({
    queryKey: ['workflow-instance-detail', task?.workflow_instance_id],
    queryFn: () => workflowsService.getWorkflowInstance(task!.workflow_instance_id),
    enabled: !!task?.workflow_instance_id,
  });

  // 3. Fetch Submission Details using submission ID from instance
  const { data: submission } = useQuery({
    queryKey: ['submissions', 'detail', instance?.submission_id],
    queryFn: () => submissionsService.getSubmission(instance!.submission_id),
    enabled: !!instance?.submission_id,
  });

  // 4. Fetch Form details
  const { data: form } = useQuery({
    queryKey: ['forms', submission?.form_id],
    queryFn: () => formsService.getForm(submission!.form_id),
    enabled: !!submission?.form_id,
  });

  // 5. Fetch Workflow Steps config
  const { data: steps = [] } = useQuery({
    queryKey: ['workflow-steps', instance?.workflow_definition_id],
    queryFn: () => workflowsService.getSteps(instance!.workflow_definition_id),
    enabled: !!instance?.workflow_definition_id,
  });

  const isPageLoading = isLoadingTask || isLoadingInstance;

  if (isPageLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-slate-500">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900 mb-4" />
        <span>Loading task workspace details...</span>
      </div>
    );
  }

  if (isErrorTask || !task) {
    return (
      <div className="max-w-md mx-auto text-center py-12">
        <h3 className="text-sm font-bold text-slate-900">Task Not Found</h3>
        <p className="text-xs text-slate-500 mt-1">
          The requested workflow task does not exist or has been deleted.
        </p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => navigate('/tasks')}>
          Go back to Inbox
        </Button>
      </div>
    );
  }

  // Calculate Workflow Progress Steps
  const sortedSteps = [...steps].sort((a, b) => a.step_order - b.step_order);
  const currentStepIdx = sortedSteps.findIndex((s) => s.id === instance?.current_step_id);

  const workflowProgress = sortedSteps.map((step, idx) => {
    let state: 'completed' | 'current' | 'pending' = 'pending';

    if (instance?.status === 'completed') {
      state = 'completed';
    } else if (instance?.status === 'rejected' || instance?.status === 'cancelled') {
      state = idx <= currentStepIdx ? 'current' : 'pending';
    } else {
      if (idx < currentStepIdx) state = 'completed';
      else if (idx === currentStepIdx) state = 'current';
    }

    return {
      ...step,
      state,
    };
  });

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Button variant="outline" size="sm" onClick={() => navigate('/tasks')}>
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Back
          </Button>
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center">
              <Layers className="h-5 w-5 mr-2 text-slate-500" />
              Task Details
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Inspection and decision center for Task #{task.id}.
            </p>
          </div>
        </div>
      </div>

      {/* Meta attributes card */}
      <Card className="border-slate-200 bg-white">
        <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
          <div className="flex items-center space-x-2 text-slate-600">
            <Calendar className="h-4.5 w-4.5 text-slate-400 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Assigned Date</p>
              <p className="font-medium text-slate-800">
                {new Date(task.created_at).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-slate-600">
            <User className="h-4.5 w-4.5 text-slate-400 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Assigned By User</p>
              <p className="font-medium text-slate-800">
                {task.assigned_by ? `User ID #${task.assigned_by}` : 'System Engine'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-slate-600">
            <FileText className="h-4.5 w-4.5 text-slate-400 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Form Name</p>
              <p className="font-medium text-slate-800">
                {form ? form.title : 'Loading...'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-slate-600">
            <Clock className="h-4.5 w-4.5 text-slate-400 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Task Status</p>
              <div className="mt-0.5">
                <TaskStatusBadge status={task.status} />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Grid contents */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Form Submissions answers */}
        <div className="lg:col-span-2 space-y-6">
          {submission ? (
            <Card className="border-slate-200 bg-white">
              <CardContent className="p-6">
                <AnswerViewer answers={submission.answers} />
              </CardContent>
            </Card>
          ) : (
            <Card className="border-slate-200 bg-slate-50/50">
              <CardContent className="p-6 text-center text-slate-400 text-xs">
                Loading submission answers...
              </CardContent>
            </Card>
          )}

          {/* Comments and timeline activity logs */}
          <Card className="border-slate-200 bg-white">
            <CardContent className="p-6">
              <CommentTimeline taskId={task.id} comments={task.comments} />
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Workflow Map steps tracker and Approval action buttons panel */}
        <div className="space-y-6">
          {/* Decision Panel */}
          <ApprovalPanel task={task} onActionSuccess={() => navigate('/tasks')} />

          {/* Workflow Progress Steps Map */}
          {instance && (
            <Card className="border-slate-200 bg-white text-left">
              <CardContent className="p-5 space-y-4">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center">
                    <ShieldCheck className="h-4.5 w-4.5 mr-1 text-slate-500" />
                    Workflow Map
                  </h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Visual path progress status (instance status: <span className="font-bold uppercase">{instance.status}</span>)
                  </p>
                </div>

                <div className="space-y-4 text-xs pl-2">
                  {workflowProgress.length === 0 ? (
                    <p className="text-slate-400 italic text-[11px]">No steps configured</p>
                  ) : (
                    workflowProgress.map((step) => {
                      const isDone = step.state === 'completed';
                      const isCurrent = step.state === 'current';

                      return (
                        <div key={step.id} className="flex items-start space-x-3">
                          <div className="mt-0.5 shrink-0">
                            {isDone ? (
                              <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                            ) : isCurrent ? (
                              <div className="h-4.5 w-4.5 rounded-full border-4 border-blue-600 bg-white animate-pulse" />
                            ) : (
                              <Circle className="h-4.5 w-4.5 text-slate-300" />
                            )}
                          </div>
                          <div>
                            <p className={`font-bold ${isCurrent ? 'text-blue-700' : isDone ? 'text-slate-700' : 'text-slate-400'}`}>
                              {step.step_name}
                            </p>
                            <p className="text-[9px] text-slate-400 font-mono uppercase mt-0.5">
                              {step.step_type} Step • Order {step.step_order}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
export default TaskDetailPage;
