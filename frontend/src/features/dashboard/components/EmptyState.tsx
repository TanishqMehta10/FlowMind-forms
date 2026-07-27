import React from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  message?: string;
  description?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  message = "No data available",
  description = "There are currently no items in this queue."
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
      <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
        <Inbox className="h-5 w-5" />
      </div>
      <h4 className="text-sm font-semibold text-slate-900">{message}</h4>
      <p className="text-xs text-slate-500 mt-1 max-w-xs">{description}</p>
    </div>
  );
};
