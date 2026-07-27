import React from 'react';
import type { WorkflowTaskData } from '../../../services/tasks.service';
import { TaskStatusBadge } from './TaskStatusBadge';
import { Button } from '../../../components/ui/button';
import { Eye, ShieldAlert } from 'lucide-react';

interface TaskTableProps {
  tasks: WorkflowTaskData[];
  onViewDetails: (taskId: number) => void;
}

export const TaskTable: React.FC<TaskTableProps> = ({ tasks, onViewDetails }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm hidden md:block">
      <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
        <thead className="bg-slate-50">
          <tr>
            <th className="px-6 py-3 text-[10px] font-bold text-slate-550 uppercase tracking-wider">
              Task ID
            </th>
            <th className="px-6 py-3 text-[10px] font-bold text-slate-550 uppercase tracking-wider">
              Step ID
            </th>
            <th className="px-6 py-3 text-[10px] font-bold text-slate-550 uppercase tracking-wider">
              Assigned To
            </th>
            <th className="px-6 py-3 text-[10px] font-bold text-slate-550 uppercase tracking-wider">
              Created Date
            </th>
            <th className="px-6 py-3 text-[10px] font-bold text-slate-550 uppercase tracking-wider">
              Status
            </th>
            <th className="px-6 py-3 text-[10px] font-bold text-slate-550 uppercase tracking-wider text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-slate-100">
          {tasks.map((task) => (
            <tr key={task.id} className="hover:bg-slate-50/50 transition-colors">
              <td className="px-6 py-4 font-mono font-bold text-slate-900">
                #{task.id}
              </td>
              <td className="px-6 py-4 font-semibold text-slate-650">
                Step #{task.workflow_step_id}
              </td>
              <td className="px-6 py-4 text-slate-600 font-medium">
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
              </td>
              <td className="px-6 py-4 text-slate-500 font-medium">
                {new Date(task.created_at).toLocaleString()}
              </td>
              <td className="px-6 py-4">
                <TaskStatusBadge status={task.status} />
              </td>
              <td className="px-6 py-4 text-right">
                <Button
                  variant="outline"
                  size="sm"
                  title="Claim or process task"
                  onClick={() => onViewDetails(task.id)}
                >
                  <Eye className="h-4 w-4 mr-1.5 shrink-0" />
                  Process Task
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
export default TaskTable;
