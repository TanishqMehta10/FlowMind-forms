import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/ui/card';

export const SubmissionsList: React.FC = () => {
  return (
    <div className="space-y-6 text-left">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 m-0">Submissions</h1>
        <p className="text-sm text-slate-500 mt-1">Audit submissions answers and launch processes.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Submissions Module</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-600">
            Form submission history and workflows dashboard will be implemented in subsequent phases.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
