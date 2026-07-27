import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksService } from '../../../services/tasks.service';
import type { WorkflowTaskData } from '../../../services/tasks.service';
import { Button } from '../../../components/ui/button';
import { useAuthStore } from '../../../store/useAuthStore';
import { ShieldAlert, CheckCircle2, AlertTriangle, XOctagon, UserPlus } from 'lucide-react';

interface ApprovalPanelProps {
  task: WorkflowTaskData;
  onActionSuccess?: () => void;
}

import { useToastStore } from '../../../store/useToastStore';

export const ApprovalPanel: React.FC<ApprovalPanelProps> = ({ task, onActionSuccess }) => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { addToast } = useToastStore();
  const [decisionComments, setDecisionComments] = useState('');

  const claimMutation = useMutation({
    mutationFn: () => tasksService.claimTask(task.id),
    onSuccess: () => {
      addToast({ type: 'success', title: 'Task claimed successfully' });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks', 'detail', task.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err: any) => {
      addToast({ type: 'error', title: 'Failed to claim task', description: err?.message || 'Error occurred' });
    },
  });

  const actionMutation = useMutation({
    mutationFn: ({ action, comments }: { action: 'approve' | 'reject' | 'return'; comments: string }) => {
      if (action === 'approve') return tasksService.approveTask(task.id, comments);
      if (action === 'reject') return tasksService.rejectTask(task.id, comments);
      return tasksService.returnTask(task.id, comments);
    },
    onSuccess: (_, variables) => {
      const verb = variables.action === 'approve' ? 'approved' : variables.action === 'reject' ? 'rejected' : 'returned';
      addToast({ type: 'success', title: `Task ${verb} successfully` });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks', 'detail', task.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['submissions'] });
      if (onActionSuccess) onActionSuccess();
    },
    onError: (err: any) => {
      addToast({ type: 'error', title: 'Action failed', description: err?.message || 'Error occurred' });
    },
  });

  const handleAction = (action: 'approve' | 'reject' | 'return') => {
    actionMutation.mutate({ action, comments: decisionComments.trim() });
  };

  const isResolved = ['completed', 'rejected', 'returned', 'cancelled'].includes(task.status.toLowerCase());

  if (isResolved) {
    return (
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-500 font-semibold text-center leading-relaxed">
        This task has already been resolved and is closed. No further actions can be taken.
      </div>
    );
  }

  // 1. Task is not claimed yet
  if (!task.claimed_by) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-4">
        <div className="flex items-start space-x-2.5">
          <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-slate-900">Task Unclaimed</h4>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
              This step belongs to a shared role queue. Claim this task to assign it to yourself and start processing decisions.
            </p>
          </div>
        </div>
        <Button
          size="sm"
          onClick={() => claimMutation.mutate()}
          isLoading={claimMutation.isPending}
          className="w-full"
        >
          <UserPlus className="h-4 w-4 mr-1.5 shrink-0" />
          Claim Task
        </Button>
      </div>
    );
  }

  // 2. Task claimed by another user
  const isClaimedByMe = user && task.claimed_by === user.id;
  if (!isClaimedByMe) {
    return (
      <div className="p-4 bg-amber-50/50 border border-amber-200 rounded-2xl text-xs text-slate-500 font-semibold text-center flex items-center justify-center space-x-2">
        <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0" />
        <span>This task is currently claimed by User ID #{task.claimed_by}.</span>
      </div>
    );
  }

  // 3. Task claimed by current user: Display Decision Controls
  return (
    <div className="bg-white border border-slate-250 rounded-2xl p-5 text-left space-y-4 shadow-sm">
      <div className="border-b border-slate-100 pb-2">
        <h4 className="text-xs font-bold text-slate-900">Process Decision</h4>
        <p className="text-[10px] text-slate-500 mt-0.5">Please provide decision notes before taking action.</p>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Decision Comments</label>
        <textarea
          value={decisionComments}
          onChange={(e) => setDecisionComments(e.target.value)}
          placeholder="Provide context or instructions for this action decision..."
          rows={3}
          className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 text-xs placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900"
        />
      </div>

      <div className="flex flex-col sm:flex-row gap-2 pt-2">
        <Button
          disabled={actionMutation.isPending}
          isLoading={actionMutation.isPending && actionMutation.variables?.action === 'approve'}
          onClick={() => handleAction('approve')}
          className="flex-1 bg-emerald-650 hover:bg-emerald-700 text-white font-bold"
        >
          <CheckCircle2 className="h-4 w-4 mr-1.5 shrink-0" />
          Approve
        </Button>
        <Button
          variant="outline"
          disabled={actionMutation.isPending}
          isLoading={actionMutation.isPending && actionMutation.variables?.action === 'return'}
          onClick={() => handleAction('return')}
          className="flex-1 text-amber-700 border-amber-250 hover:bg-amber-50"
        >
          <AlertTriangle className="h-4 w-4 mr-1.5 shrink-0" />
          Return
        </Button>
        <Button
          variant="outline"
          disabled={actionMutation.isPending}
          isLoading={actionMutation.isPending && actionMutation.variables?.action === 'reject'}
          onClick={() => handleAction('reject')}
          className="flex-1 text-rose-700 border-rose-250 hover:bg-rose-50"
        >
          <XOctagon className="h-4 w-4 mr-1.5 shrink-0" />
          Reject
        </Button>
      </div>
    </div>
  );
};
export default ApprovalPanel;
