import React, { useState } from 'react';
import type { AIRecommendation } from '../../services/flowmind.service';
import { RecommendationCard } from './RecommendationCard';
import { ChevronDown, ChevronRight, FolderLock, Workflow, Brush, BookOpen } from 'lucide-react';

interface RecommendationListProps {
  recommendations: AIRecommendation[];
  isApplying: boolean;
  applyingProblem: string | null;
  onPreview: (rec: AIRecommendation) => void;
  onApply: (rec: AIRecommendation) => void;
  onDismiss: (problem: string) => void;
}

export const RecommendationList: React.FC<RecommendationListProps> = ({
  recommendations,
  isApplying,
  applyingProblem,
  onPreview,
  onApply,
  onDismiss
}) => {
  const [sectionsOpen, setSectionsOpen] = useState({
    security: true,
    workflow: true,
    ux: true,
    business: true,
  });

  const toggleSection = (sec: keyof typeof sectionsOpen) => {
    setSectionsOpen((prev) => ({ ...prev, [sec]: !prev[sec] }));
  };

  const securityRecs = recommendations.filter((r) => r.category === 'security' || r.category === 'compliance');
  const workflowRecs = recommendations.filter((r) => r.category === 'workflow');
  const uxRecs = recommendations.filter((r) => r.category === 'ux' || r.category === 'accessibility' || r.category === 'best_practices');
  const businessRecs = recommendations.filter((r) => r.category === 'business');

  const renderSectionHeader = (title: string, icon: any, count: number, isOpen: boolean, onClick: () => void) => {
    const Icon = icon;
    return (
      <button
        onClick={onClick}
        className="w-full px-4 py-3 flex items-center justify-between bg-slate-50 hover:bg-slate-100/80 transition-colors border-b border-slate-150"
      >
        <span className="text-xs font-black text-slate-800 flex items-center">
          <Icon className="h-4 w-4 mr-2 text-slate-650" />
          {title} ({count})
        </span>
        {isOpen ? <ChevronDown className="h-4 w-4 text-slate-500" /> : <ChevronRight className="h-4 w-4 text-slate-500" />}
      </button>
    );
  };

  return (
    <div className="space-y-3">
      {/* 1. Security & Compliance */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {renderSectionHeader('Security & Compliance', FolderLock, securityRecs.length, sectionsOpen.security, () => toggleSection('security'))}
        {sectionsOpen.security && (
          <div className="p-4 space-y-3 bg-slate-50/20">
            {securityRecs.length === 0 ? (
              <p className="text-[10px] text-slate-450 text-left">No security or GDPR compliance issues detected.</p>
            ) : (
              securityRecs.map((rec, index) => (
                <RecommendationCard
                  key={index}
                  recommendation={rec}
                  isApplying={isApplying && applyingProblem === rec.problem}
                  onPreview={onPreview}
                  onApply={onApply}
                  onDismiss={onDismiss}
                />
              ))
            )}
          </div>
        )}
      </div>

      {/* 2. Workflow Quality */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {renderSectionHeader('Workflow Approvals', Workflow, workflowRecs.length, sectionsOpen.workflow, () => toggleSection('workflow'))}
        {sectionsOpen.workflow && (
          <div className="p-4 space-y-3 bg-slate-50/20">
            {workflowRecs.length === 0 ? (
              <p className="text-[10px] text-slate-450 text-left">Workflow routing configurations look correct.</p>
            ) : (
              workflowRecs.map((rec, index) => (
                <RecommendationCard
                  key={index}
                  recommendation={rec}
                  isApplying={isApplying && applyingProblem === rec.problem}
                  onPreview={onPreview}
                  onApply={onApply}
                  onDismiss={onDismiss}
                />
              ))
            )}
          </div>
        )}
      </div>

      {/* 3. UX & Styling */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {renderSectionHeader('UX & Accessibility', Brush, uxRecs.length, sectionsOpen.ux, () => toggleSection('ux'))}
        {sectionsOpen.ux && (
          <div className="p-4 space-y-3 bg-slate-50/20">
            {uxRecs.length === 0 ? (
              <p className="text-[10px] text-slate-450 text-left">No layout or description suggestions.</p>
            ) : (
              uxRecs.map((rec, index) => (
                <RecommendationCard
                  key={index}
                  recommendation={rec}
                  isApplying={isApplying && applyingProblem === rec.problem}
                  onPreview={onPreview}
                  onApply={onApply}
                  onDismiss={onDismiss}
                />
              ))
            )}
          </div>
        )}
      </div>

      {/* 4. Business Completeness */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {renderSectionHeader('Business Process Logic', BookOpen, businessRecs.length, sectionsOpen.business, () => toggleSection('business'))}
        {sectionsOpen.business && (
          <div className="p-4 space-y-3 bg-slate-50/20">
            {businessRecs.length === 0 ? (
              <p className="text-[10px] text-slate-450 text-left">Form contains all critical business identifiers.</p>
            ) : (
              businessRecs.map((rec, index) => (
                <RecommendationCard
                  key={index}
                  recommendation={rec}
                  isApplying={isApplying && applyingProblem === rec.problem}
                  onPreview={onPreview}
                  onApply={onApply}
                  onDismiss={onDismiss}
                />
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
export default RecommendationList;
