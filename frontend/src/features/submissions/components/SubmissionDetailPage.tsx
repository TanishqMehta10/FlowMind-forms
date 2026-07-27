import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { submissionsService } from '../../../services/submissions.service';
import { formsService } from '../../../services/forms.service';
import { AnswerViewer } from './AnswerViewer';
import { WorkflowStatusCard } from './WorkflowStatusCard';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { ArrowLeft, Database, Globe, Calendar, Terminal } from 'lucide-react';

export const SubmissionDetailPage: React.FC = () => {
  const { id: subIdStr } = useParams();
  const subId = Number(subIdStr);
  const navigate = useNavigate();

  // Fetch submission details
  const {
    data: submission,
    isLoading: isLoadingSub,
    isError: isErrorSub,
  } = useQuery({
    queryKey: ['submissions', 'detail', subId],
    queryFn: () => submissionsService.getSubmission(subId),
    enabled: !isNaN(subId),
  });

  // Fetch form details
  const { data: form } = useQuery({
    queryKey: ['forms', submission?.form_id],
    queryFn: () => formsService.getForm(submission!.form_id),
    enabled: !!submission?.form_id,
  });

  if (isLoadingSub) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-slate-500">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900 mb-4" />
        <span>Loading submission details...</span>
      </div>
    );
  }

  if (isErrorSub || !submission) {
    return (
      <div className="max-w-md mx-auto text-center py-12">
        <h3 className="text-sm font-bold text-slate-900">Submission Not Found</h3>
        <p className="text-xs text-slate-500 mt-1">
          The requested submission record does not exist or has been deleted.
        </p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => navigate('/submissions')}>
          Go back to Submissions
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Button variant="outline" size="sm" onClick={() => navigate('/submissions')}>
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Back
          </Button>
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center">
              <Database className="h-5 w-5 mr-2 text-slate-500" />
              Submission Details
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Inspection dashboard for Submission #{submission.id}.
            </p>
          </div>
        </div>
      </div>

      {/* Meta attributes card */}
      <Card className="border-slate-200 bg-white">
        <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="flex items-center space-x-2 text-slate-600">
            <Calendar className="h-4.5 w-4.5 text-slate-400 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Submitted Date</p>
              <p className="font-medium text-slate-800">
                {new Date(submission.submitted_at).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-slate-600">
            <Globe className="h-4.5 w-4.5 text-slate-400 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">IP Address</p>
              <p className="font-medium font-mono text-slate-800">
                {submission.ip_address || '—'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-slate-600">
            <Terminal className="h-4.5 w-4.5 text-slate-400 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Form Template</p>
              <p className="font-medium text-slate-800">
                {form ? form.title : `Form ID #${submission.form_id}`}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Grid contents */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left column: Submitted Answers */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-slate-200 bg-white">
            <CardContent className="p-6">
              <AnswerViewer answers={submission.answers} />
            </CardContent>
          </Card>
        </div>

        {/* Right column: Workflow tracker */}
        <div className="space-y-6">
          <WorkflowStatusCard submissionId={submission.id} />
        </div>
      </div>
    </div>
  );
};
export default SubmissionDetailPage;
