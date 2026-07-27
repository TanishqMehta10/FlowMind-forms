import React from 'react';

interface SubmissionStatusBadgeProps {
  status: string;
}

export const SubmissionStatusBadge: React.FC<SubmissionStatusBadgeProps> = ({ status }) => {
  const getBadgeConfig = () => {
    switch (status?.toLowerCase()) {
      case 'completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-250';
      case 'rejected':
        return 'bg-rose-50 text-rose-700 border-rose-250';
      case 'cancelled':
        return 'bg-slate-100 text-slate-600 border-slate-200';
      case 'in_progress':
        return 'bg-blue-50 text-blue-700 border-blue-250';
      case 'returned':
        return 'bg-amber-50 text-amber-700 border-amber-250';
      default: // submitted / draft
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border uppercase tracking-wider ${getBadgeConfig()}`}>
      {status?.replace('_', ' ')}
    </span>
  );
};
export default SubmissionStatusBadge;
