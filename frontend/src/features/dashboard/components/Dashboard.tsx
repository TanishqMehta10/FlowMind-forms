import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '../../../services/dashboard.service';
import { flowmindService } from '../../../services/flowmind.service';
import { DashboardHeader } from './DashboardHeader';
import { KPICard } from './KPICard';
import { WorkflowSummaryChart } from './WorkflowSummaryChart';
import { PendingTaskCard } from './PendingTaskCard';
import { RecentSubmissionCard } from './RecentSubmissionCard';
import { RecentActivityCard } from './RecentActivityCard';
import { KPICardSkeleton, ListSkeleton } from './LoadingSkeleton';
import { Card, CardContent } from '../../../components/ui/card';
import {
  Activity,
  Inbox,
  CheckCircle,
  XCircle,
  Sparkles,
  Cpu,
  Mic,
  ShieldCheck,
  Zap,
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  // Query summary metrics
  const summaryQuery = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: dashboardService.getSummary,
  });

  // Query user tasks queue
  const tasksQuery = useQuery({
    queryKey: ['dashboard', 'my-tasks'],
    queryFn: dashboardService.getMyTasks,
  });

  // Query workflows summary stats
  const wfSummaryQuery = useQuery({
    queryKey: ['dashboard', 'workflow-summary'],
    queryFn: dashboardService.getWorkflowSummary,
  });

  // Query recent submissions
  const submissionsQuery = useQuery({
    queryKey: ['dashboard', 'recent-submissions'],
    queryFn: dashboardService.getRecentSubmissions,
  });

  // Query recent timeline activities
  const activityQuery = useQuery({
    queryKey: ['dashboard', 'recent-activity'],
    queryFn: dashboardService.getRecentActivity,
  });

  // Query FlowMind AI telemetry stats
  const aiStatsQuery = useQuery({
    queryKey: ['dashboard', 'ai-stats'],
    queryFn: flowmindService.getAIDashboard,
  });

  const isLoading =
    summaryQuery.isLoading ||
    tasksQuery.isLoading ||
    wfSummaryQuery.isLoading ||
    submissionsQuery.isLoading ||
    activityQuery.isLoading ||
    aiStatsQuery.isLoading;

  const isError =
    summaryQuery.isError ||
    tasksQuery.isError ||
    wfSummaryQuery.isError ||
    submissionsQuery.isError ||
    activityQuery.isError ||
    aiStatsQuery.isError;

  if (isError) {
    return (
      <div className="space-y-6 text-left">
        <DashboardHeader />
        <Card className="border-rose-200 bg-rose-50">
          <CardContent className="p-5 text-rose-700 font-medium text-sm text-center">
            Error loading dashboard details. Please ensure the backend server is running and try refreshing.
          </CardContent>
        </Card>
      </div>
    );
  }

  const aiData = aiStatsQuery.data || {
    ai_generations: 0,
    analyzer_runs: 0,
    average_form_quality: 0.0,
    average_ai_confidence: 0.0,
    voice_usage: 0,
    text_usage: 0,
    success_rate: 100.0,
    most_common_recommendation: 'None',
    most_used_prompt_category: 'Custom Intake',
  };

  return (
    <div className="space-y-6 text-left">
      <DashboardHeader />

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {isLoading ? (
          <>
            <KPICardSkeleton />
            <KPICardSkeleton />
            <KPICardSkeleton />
            <KPICardSkeleton />
          </>
        ) : (
          <>
            <KPICard
              title="Active Workflows"
              value={summaryQuery.data?.total_active_workflows ?? 0}
              icon={Activity}
              colorClass="text-blue-600"
              bgColorClass="bg-blue-50"
            />
            <KPICard
              title="My Action Queue"
              value={summaryQuery.data?.my_assigned_tasks_count ?? 0}
              icon={Inbox}
              colorClass="text-amber-600"
              bgColorClass="bg-amber-50"
            />
            <KPICard
              title="Completed Workflows"
              value={summaryQuery.data?.total_completed_workflows ?? 0}
              icon={CheckCircle}
              colorClass="text-emerald-600"
              bgColorClass="bg-emerald-50"
            />
            <KPICard
              title="Rejected Workflows"
              value={summaryQuery.data?.total_rejected_workflows ?? 0}
              icon={XCircle}
              colorClass="text-rose-600"
              bgColorClass="bg-rose-50"
            />
          </>
        )}
      </div>

      {/* FlowMind AI Insights Section */}
      <Card className="border-indigo-100 bg-gradient-to-tr from-white to-slate-50 shadow-sm rounded-3xl overflow-hidden">
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center space-x-2 text-indigo-700 font-bold text-xs uppercase tracking-widest">
            <Sparkles className="h-4.5 w-4.5 fill-indigo-200" />
            <span>FlowMind AI Insights</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-white border border-slate-100 rounded-2xl flex items-center space-x-3">
              <div className="p-2.5 bg-indigo-50 rounded-xl text-indigo-650 shrink-0">
                <Cpu className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">AI Generations</p>
                <h4 className="text-base font-extrabold text-slate-900 mt-0.5">{aiData.ai_generations} Processes</h4>
              </div>
            </div>

            <div className="p-4 bg-white border border-slate-100 rounded-2xl flex items-center space-x-3">
              <div className="p-2.5 bg-violet-50 rounded-xl text-violet-650 shrink-0">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Form Quality Avg</p>
                <h4 className="text-base font-extrabold text-slate-900 mt-0.5">{aiData.average_form_quality}%</h4>
              </div>
            </div>

            <div className="p-4 bg-white border border-slate-100 rounded-2xl flex items-center space-x-3">
              <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-650 shrink-0">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">AI Confidence Avg</p>
                <h4 className="text-base font-extrabold text-slate-900 mt-0.5">{aiData.average_ai_confidence}%</h4>
              </div>
            </div>

            <div className="p-4 bg-white border border-slate-100 rounded-2xl flex items-center space-x-3">
              <div className="p-2.5 bg-blue-50 rounded-xl text-blue-650 shrink-0">
                <Mic className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Voice vs Text Usage</p>
                <h4 className="text-base font-extrabold text-slate-900 mt-0.5">
                  {aiData.voice_usage}v / {aiData.text_usage}t
                </h4>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold text-slate-600 bg-slate-50/50 p-4 border border-slate-100 rounded-2xl">
            <div className="space-y-1">
              <span className="text-slate-400 uppercase tracking-wider text-[9px] font-bold block">
                Top AI Recommendations Category
              </span>
              <span className="text-slate-800 text-xs font-bold">{aiData.most_common_recommendation}</span>
            </div>
            <div className="space-y-1">
              <span className="text-slate-400 uppercase tracking-wider text-[9px] font-bold block">
                Most Used Prompt Template
              </span>
              <span className="text-slate-800 text-xs font-bold">{aiData.most_used_prompt_category}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Visual Summary & Actions Queue */}
        <div className="space-y-6">
          {isLoading ? (
            <Card className="p-6">
              <ListSkeleton />
            </Card>
          ) : (
            <WorkflowSummaryChart summary={wfSummaryQuery.data ?? {}} />
          )}

          {isLoading ? (
            <Card className="p-6">
              <ListSkeleton />
            </Card>
          ) : (
            <PendingTaskCard tasks={tasksQuery.data ?? []} />
          )}
        </div>

        {/* Right Column: Responses Log & Audit Logs timeline */}
        <div className="space-y-6">
          {isLoading ? (
            <Card className="p-6">
              <ListSkeleton />
            </Card>
          ) : (
            <RecentSubmissionCard submissions={submissionsQuery.data ?? []} />
          )}

          {isLoading ? (
            <Card className="p-6">
              <ListSkeleton />
            </Card>
          ) : (
            <RecentActivityCard activities={activityQuery.data ?? []} />
          )}
        </div>
      </div>
    </div>
  );
};
export default Dashboard;
