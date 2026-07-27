import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/ui/card';
import { EmptyState } from './EmptyState';
import type { RecentActivityData } from '../../../services/dashboard.service';
import { MessageSquare, RefreshCcw, CheckCircle, XCircle } from 'lucide-react';

interface RecentActivityCardProps {
  activities: RecentActivityData[];
}

export const RecentActivityCard: React.FC<RecentActivityCardProps> = ({ activities }) => {
  const getActionIcon = (action: string) => {
    switch (action.toLowerCase()) {
      case 'approve':
        return <CheckCircle className="h-4 w-4 text-emerald-600" />;
      case 'reject':
        return <XCircle className="h-4 w-4 text-rose-600" />;
      case 'return':
        return <RefreshCcw className="h-4 w-4 text-amber-500" />;
      default:
        return <MessageSquare className="h-4 w-4 text-slate-500" />;
    }
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Recent Activity Log</CardTitle>
      </CardHeader>
      <CardContent className="text-left">
        {activities.length === 0 ? (
          <EmptyState
            message="No activity logged"
            description="Audit events will list here once workflows progress."
          />
        ) : (
          <div className="space-y-4 max-h-[320px] overflow-y-auto pr-1">
            {activities.map((act) => (
              <div
                key={act.id}
                className="p-3 bg-white border border-slate-100 rounded-lg hover:border-slate-200 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {getActionIcon(act.action)}
                    <span className="text-sm font-semibold text-slate-900">
                      {act.actor_name || 'System'}
                    </span>
                    <span className="text-xs text-slate-500">
                      {act.action.toUpperCase()}D task
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {new Date(act.created_at).toLocaleTimeString(undefined, {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div className="mt-1 pl-6 space-y-1">
                  <p className="text-xs text-slate-500">
                    Linked to Workflow Instance #{act.workflow_instance_id}
                  </p>
                  {act.comments && (
                    <p className="text-xs text-slate-600 bg-slate-50 px-2 py-1 rounded border-l-2 border-slate-300 italic">
                      "{act.comments}"
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
