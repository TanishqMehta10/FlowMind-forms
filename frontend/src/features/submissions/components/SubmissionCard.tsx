import React from 'react';
import type { SubmissionData } from '../../../services/submissions.service';
import { SubmissionStatusBadge } from './SubmissionStatusBadge';
import { Button } from '../../../components/ui/button';
import { Eye, Calendar, Globe } from 'lucide-react';
import { Card, CardContent } from '../../../components/ui/card';

interface SubmissionCardProps {
  submission: SubmissionData;
  onViewDetails: (subId: number) => void;
}

export const SubmissionCard: React.FC<SubmissionCardProps> = ({
  submission,
  onViewDetails,
}) => {
  return (
    <Card className="md:hidden text-left shadow-sm">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h4 className="text-xs font-mono font-bold text-slate-900">
            Submission #{submission.id}
          </h4>
          <SubmissionStatusBadge status={submission.status} />
        </div>

        <div className="space-y-1.5 text-xs">
          <div className="flex items-center space-x-1.5 text-slate-500">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <span>{new Date(submission.submitted_at).toLocaleString()}</span>
          </div>
          <div className="flex items-center space-x-1.5 text-slate-500 font-mono">
            <Globe className="h-3.5 w-3.5 shrink-0" />
            <span>IP: {submission.ip_address || '—'}</span>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-center"
            onClick={() => onViewDetails(submission.id)}
          >
            <Eye className="h-4 w-4 mr-1.5 shrink-0" />
            Inspect Answers
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
export default SubmissionCard;
