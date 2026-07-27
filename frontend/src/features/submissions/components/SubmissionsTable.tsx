import React from 'react';
import type { SubmissionData } from '../../../services/submissions.service';
import { SubmissionStatusBadge } from './SubmissionStatusBadge';
import { Button } from '../../../components/ui/button';
import { Eye } from 'lucide-react';

interface SubmissionsTableProps {
  submissions: SubmissionData[];
  onViewDetails: (subId: number) => void;
}

export const SubmissionsTable: React.FC<SubmissionsTableProps> = ({
  submissions,
  onViewDetails,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm hidden md:block">
      <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
        <thead className="bg-slate-50">
          <tr>
            <th className="px-6 py-3 text-[10px] font-bold text-slate-550 uppercase tracking-wider">
              ID
            </th>
            <th className="px-6 py-3 text-[10px] font-bold text-slate-550 uppercase tracking-wider">
              Submitted Date
            </th>
            <th className="px-6 py-3 text-[10px] font-bold text-slate-550 uppercase tracking-wider">
              IP Address
            </th>
            <th className="px-6 py-3 text-[10px] font-bold text-slate-550 uppercase tracking-wider">
              Workflow Status
            </th>
            <th className="px-6 py-3 text-[10px] font-bold text-slate-550 uppercase tracking-wider text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-slate-100">
          {submissions.map((sub) => (
            <tr key={sub.id} className="hover:bg-slate-50/50 transition-colors">
              <td className="px-6 py-4 font-mono font-bold text-slate-900">
                #{sub.id}
              </td>
              <td className="px-6 py-4 text-slate-600 font-medium">
                {new Date(sub.submitted_at).toLocaleString()}
              </td>
              <td className="px-6 py-4 text-slate-500 font-mono">
                {sub.ip_address || '—'}
              </td>
              <td className="px-6 py-4">
                <SubmissionStatusBadge status={sub.status} />
              </td>
              <td className="px-6 py-4 text-right">
                <Button
                  variant="outline"
                  size="sm"
                  title="Inspect submission answers"
                  onClick={() => onViewDetails(sub.id)}
                >
                  <Eye className="h-4 w-4 mr-1.5 shrink-0" />
                  Inspect Answers
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
export default SubmissionsTable;
