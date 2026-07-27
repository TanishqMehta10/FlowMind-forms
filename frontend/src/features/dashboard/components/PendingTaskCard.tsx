import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/ui/card';
import { EmptyState } from './EmptyState';
import { BadgeCheck, Calendar, Shield } from 'lucide-react';

interface Task {
  id: number;
  workflow_instance_id: number;
  workflow_step_id: number;
  assigned_to_role: string | null;
  status: string;
  created_at: string;
  comments: string | null;
}

interface PendingTaskCardProps {
  tasks: Task[];
}

export const PendingTaskCard: React.FC<PendingTaskCardProps> = ({ tasks }) => {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>My Action Queue</CardTitle>
      </CardHeader>
      <CardContent className="text-left">
        {tasks.length === 0 ? (
          <EmptyState
            message="All caught up!"
            description="No pending tasks require your approval at this time."
          />
        ) : (
          <div className="space-y-4 max-h-[320px] overflow-y-auto pr-1">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="p-3 bg-slate-50 border border-slate-100 rounded-lg hover:border-slate-300 transition-colors flex items-center justify-between"
              >
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900 flex items-center">
                    <BadgeCheck className="h-4 w-4 mr-1 text-slate-500" />
                    Task #{task.id} (Instance #{task.workflow_instance_id})
                  </p>
                  <div className="flex items-center space-x-3 text-xs text-slate-500">
                    <span className="flex items-center">
                      <Calendar className="h-3.5 w-3.5 mr-1" />
                      {new Date(task.created_at).toLocaleDateString()}
                    </span>
                    {task.assigned_to_role && (
                      <span className="flex items-center">
                        <Shield className="h-3.5 w-3.5 mr-1" />
                        Role: {task.assigned_to_role}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                    task.status === 'claimed'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-slate-100 text-slate-800'
                  }`}>
                    {task.status.toUpperCase()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
