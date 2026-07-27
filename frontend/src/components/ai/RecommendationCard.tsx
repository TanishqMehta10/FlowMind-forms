import React from 'react';
import type { AIRecommendation } from '../../services/flowmind.service';
import { Button } from '../ui/button';
import { ShieldAlert, BadgeAlert, Info, TrendingUp, Loader2 } from 'lucide-react';

interface RecommendationCardProps {
  recommendation: AIRecommendation;
  isApplying: boolean;
  onPreview: (rec: AIRecommendation) => void;
  onApply: (rec: AIRecommendation) => void;
  onDismiss: (problem: string) => void;
}

export const RecommendationCard: React.FC<RecommendationCardProps> = ({
  recommendation,
  isApplying,
  onPreview,
  onApply,
  onDismiss
}) => {
  const priorityColors = {
    critical: 'bg-rose-50 border-rose-200 text-rose-800',
    high: 'bg-amber-50 border-amber-200 text-amber-800',
    medium: 'bg-blue-50 border-blue-200 text-blue-800',
    low: 'bg-slate-50 border-slate-200 text-slate-700',
  };

  const isWorkflow = recommendation.category === 'workflow';
  const requiresApproval = recommendation.category === 'workflow' || recommendation.priority === 'critical' || recommendation.priority === 'high';

  return (
    <div className="p-4 border border-slate-200 bg-white rounded-2xl space-y-3 shadow-xs text-left transition-all hover:shadow-sm">
      <div className="flex items-start justify-between space-x-2">
        <div className="flex items-start space-x-2">
          {recommendation.priority === 'critical' ? (
            <ShieldAlert className="h-4.5 w-4.5 text-rose-500 shrink-0 mt-0.5" />
          ) : recommendation.priority === 'high' ? (
            <BadgeAlert className="h-4.5 w-4.5 text-amber-500 shrink-0 mt-0.5" />
          ) : (
            <Info className="h-4.5 w-4.5 text-blue-500 shrink-0 mt-0.5" />
          )}
          <div>
            <h5 className="text-xs font-black text-slate-900 leading-snug">{recommendation.problem}</h5>
            <p className="text-[10px] text-slate-500 mt-1 font-medium leading-relaxed">
              <strong>Context:</strong> {recommendation.reason}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end space-y-1 shrink-0">
          <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full border ${priorityColors[recommendation.priority]}`}>
            {recommendation.priority}
          </span>
          {requiresApproval && (
            <span className="text-[7px] font-bold uppercase px-1.5 py-0.5 rounded border border-rose-100 bg-rose-50/50 text-rose-600">
              Requires Admin Approval
            </span>
          )}
        </div>
      </div>

      <div className="pl-6 space-y-2 border-l-2 border-slate-100 text-[10px]">
        <p className="text-slate-600 font-medium leading-relaxed">
          <strong>Suggested Fix:</strong> {recommendation.suggested_fix}
        </p>
        
        {recommendation.expected_improvement && (
          <div className="flex items-center space-x-1.5 bg-indigo-50/40 p-2 rounded-xl border border-indigo-100/50">
            <TrendingUp className="h-3.5 w-3.5 text-indigo-650 shrink-0" />
            <span className="text-[9px] text-indigo-700 font-semibold leading-tight">
              <strong>Expected Impact:</strong> {recommendation.expected_improvement}
              {recommendation.estimated_score_improvement && ` (Est. Score +${recommendation.estimated_score_improvement}%)`}
            </span>
          </div>
        )}

        {/* Action Panel */}
        <div className="flex items-center space-x-2 pt-2">
          {recommendation.action_data && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onPreview(recommendation)}
                className="text-[10px] font-extrabold h-7 border-slate-250 bg-white hover:bg-slate-50"
              >
                Preview Diff
              </Button>
              <Button
                size="sm"
                onClick={() => onApply(recommendation)}
                disabled={isApplying}
                className="text-[10px] font-extrabold h-7 bg-indigo-600 hover:bg-indigo-700 text-white flex items-center shadow-xs"
              >
                {isApplying ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin mr-1" />
                    Applying...
                  </>
                ) : (
                  isWorkflow ? 'Configure Workflow' : 'Apply Auto-Fix'
                )}
              </Button>
            </>
          )}
          <button
            onClick={() => onDismiss(recommendation.problem)}
            className="text-[10px] font-bold text-slate-450 hover:text-slate-700 px-2.5 py-1"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};
export default RecommendationCard;
