import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/ui/card';

interface WorkflowSummaryChartProps {
  summary: Record<string, number>;
}

export const WorkflowSummaryChart: React.FC<WorkflowSummaryChartProps> = ({ summary }) => {
  const total = Object.values(summary).reduce((a, b) => a + b, 0) || 1;

  const statuses = [
    { key: 'completed', label: 'Completed', colorClass: 'bg-emerald-500', textClass: 'text-emerald-700 font-semibold' },
    { key: 'in_progress', label: 'In Progress', colorClass: 'bg-blue-500', textClass: 'text-blue-700 font-semibold' },
    { key: 'rejected', label: 'Rejected', colorClass: 'bg-rose-500', textClass: 'text-rose-700 font-semibold' },
    { key: 'returned', label: 'Returned', colorClass: 'bg-amber-500', textClass: 'text-amber-700 font-semibold' },
    { key: 'cancelled', label: 'Cancelled', colorClass: 'bg-slate-400', textClass: 'text-slate-700 font-semibold' },
  ];

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Workflow Status Distribution</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-left">
        {total === 0 || Object.keys(summary).length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">No workflows recorded.</p>
        ) : (
          statuses.map((status) => {
            const count = summary[status.key] || 0;
            const percentage = Math.round((count / total) * 100);

            return (
              <div key={status.key} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-600">{status.label}</span>
                  <span className={status.textClass}>
                    {count} ({percentage}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-500 ${status.colorClass}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
};
