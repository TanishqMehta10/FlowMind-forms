import React from 'react';
import type { WorkflowTaskData } from '../../../services/tasks.service';
import { TaskStatusBadge } from './TaskStatusBadge';
import { Button } from '../../../components/ui/button';
import { Eye, Calendar, ShieldAlert } from 'lucide-react';
import { Card, CardContent } from '../../../components/ui/card';

interface TaskCardProps {
  task: WorkflowTaskData;
  onViewDetails: (taskId: number) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, onViewDetails }) => {
  return (
    <Card className="md:hidden text-left shadow-sm">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h4 className="text-xs font-mono font-bold text-slate-900">
            Task #{task.id}
          </h4>
          <TaskStatusBadge status={task.status} />
        </div>

        <div className="space-y-1.5 text-xs">
          <div className="flex items-center space-x-1.5 text-slate-500 font-semibold">
            <span>Step ID: #{task.workflow_step_id}</span>
          </div>

          <div className="flex items-center space-x-1.5 text-slate-500">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <span>{new Date(task.created_at).toLocaleString()}</span>
          </div>

          <div className="text-slate-600 font-medium">
            {task.assigned_to_user_id ? (
              <span className="bg-slate-100 px-2 py-0.5 border border-slate-200 rounded font-semibold text-slate-700">
                User #{task.assigned_to_user_id}
              </span>
            ) : task.assigned_to_role ? (
              <span className="bg-amber-50 px-2 py-0.5 border border-amber-200 rounded font-semibold text-amber-800 flex items-center w-max">
                <ShieldAlert className="h-3 w-3 mr-1 shrink-0" />
                Role: {task.assigned_to_role}
              </span>
            ) : (
              <span className="text-slate-400 italic">Unassigned</span>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-center"
            onClick={() => onViewDetails(task.id)}
          >
            <Eye className="h-4 w-4 mr-1.5 shrink-0" />
            Process Task
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
export default TaskCard;
