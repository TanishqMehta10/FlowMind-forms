import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/ui/card';
import { EmptyState } from './EmptyState';
import type { RecentSubmissionData } from '../../../services/dashboard.service';
import { Clipboard, Clock } from 'lucide-react';

interface RecentSubmissionCardProps {
  submissions: RecentSubmissionData[];
}

export const RecentSubmissionCard: React.FC<RecentSubmissionCardProps> = ({ submissions }) => {
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'rejected':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'returned':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'in_progress':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Recent Form Submissions</CardTitle>
      </CardHeader>
      <CardContent className="text-left">
        {submissions.length === 0 ? (
          <EmptyState
            message="No submissions yet"
            description="Submissions will display here once public form responses are received."
          />
        ) : (
          <div className="space-y-4 max-h-[320px] overflow-y-auto pr-1">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="p-3 bg-white border border-slate-100 rounded-lg hover:border-slate-200 transition-colors flex items-center justify-between"
              >
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900 flex items-center">
                    <Clipboard className="h-4 w-4 mr-1 text-slate-500" />
                    {sub.form_title}
                  </p>
                  <div className="flex items-center space-x-1.5 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      {new Date(sub.submitted_at).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>

                <div>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${getStatusColor(sub.status)}`}>
                    {sub.status.toUpperCase()}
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
