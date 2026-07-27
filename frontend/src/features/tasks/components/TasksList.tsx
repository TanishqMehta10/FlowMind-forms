import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/ui/card';

export const TasksList: React.FC = () => {
  return (
    <div className="space-y-6 text-left">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 m-0">My Tasks</h1>
        <p className="text-sm text-slate-500 mt-1">Review active step inbox, approvals, and returns.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tasks Module</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-600">
            Inbox queues and approval actions will be implemented in subsequent phases.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
