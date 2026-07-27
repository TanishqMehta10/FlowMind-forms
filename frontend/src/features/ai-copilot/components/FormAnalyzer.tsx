import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { flowmindService } from '../../../services/flowmind.service';
import type { AIRecommendation, AIScorecard } from '../../../services/flowmind.service';
import { Button } from '../../../components/ui/button';
import { 
  X, Sparkles, ShieldAlert, BadgeAlert, Info, 
  ChevronDown, ChevronRight, Award, FolderHeart, ShieldCheck, 
  HelpCircle, Settings, TrendingUp, RotateCcw, Sparkle, Loader2 
} from 'lucide-react';
import { useToastStore } from '../../../store/useToastStore';

interface FormAnalyzerProps {
  formId: number;
  activeVersionId: number;
  existingFields: any[];
  isOpen: boolean;
  onClose: () => void;
}

export const FormAnalyzer: React.FC<FormAnalyzerProps> = ({
  formId,
  activeVersionId,
  existingFields: _existingFields,
  isOpen,
  onClose,
}) => {
  const queryClient = useQueryClient();
  const { addToast } = useToastStore();
  
  // Loader overlay states
  const [isApplyingAll, setIsApplyingAll] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ label: string; done: boolean }[]>([]);

  // Action status indicators
  const [applyingKey, setApplyingKey] = useState<string | null>(null);
  const [previewRec, setPreviewRec] = useState<AIRecommendation | null>(null);
  const [showBatchPreview, setShowBatchPreview] = useState(false);

  // Undo support state
  const [undoSnapshot, setUndoSnapshot] = useState<any>(null);
  const [undoCountdown, setUndoCountdown] = useState(0);
  const countdownIntervalRef = useRef<any>(null);

  // Dismissed items list
  const [dismissedProblems, setDismissedProblems] = useState<string[]>([]);

  // Accordion section collapse state
  const [sectionsOpen, setSectionsOpen] = useState({
    improvements: true,
    business: true,
    workflow: true,
    technical: false,
    best_practices: false,
  });

  const toggleSection = (sec: keyof typeof sectionsOpen) => {
    setSectionsOpen((prev) => ({ ...prev, [sec]: !prev[sec] }));
  };

  // Query analysis report
  const { data: analysis, isLoading, isError, refetch } = useQuery({
    queryKey: ['form-analysis', formId],
    queryFn: () => flowmindService.analyzeForm(formId),
    enabled: isOpen && !isNaN(formId),
  });

  // Undo timer logic
  useEffect(() => {
    if (undoCountdown > 0) {
      countdownIntervalRef.current = setInterval(() => {
        setUndoCountdown((c) => {
          if (c <= 1) {
            clearInterval(countdownIntervalRef.current!);
            setUndoSnapshot(null);
            return 0;
          }
          return c - 1;
        });
      }, 1000);
    }
    return () => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, [undoCountdown]);

  // Capture current database state snapshot
  const captureSnapshot = async () => {
    try {
      const snapshot = await flowmindService.getFormSnapshot(formId);
      setUndoSnapshot(snapshot);
      setUndoCountdown(30);
    } catch (err) {
      console.error("Failed to capture snapshot:", err);
    }
  };

  // Perform a snapshot rollback
  const handleUndo = async () => {
    if (!undoSnapshot) return;
    try {
      await flowmindService.restoreFormSnapshot(formId, undoSnapshot);
      addToast({ type: 'success', title: 'Action Undone', description: 'Form state restored to original snapshot successfully.' });
      
      // Invalidate queries to refresh builder canvas
      queryClient.invalidateQueries({ queryKey: ['fields', activeVersionId] });
      queryClient.invalidateQueries({ queryKey: ['form-analysis', formId] });
      queryClient.invalidateQueries({ queryKey: ['conditional-rules', activeVersionId] });
      
      setUndoSnapshot(null);
      setUndoCountdown(0);
      refetch();
    } catch (err) {
      console.error(err);
      addToast({ type: 'error', title: 'Undo Failed', description: 'Failed to revert changes.' });
    }
  };

  // Apply a single recommendation fix
  const handleApplyFix = async (rec: AIRecommendation) => {
    if (!rec.action_data) return;
    setApplyingKey(rec.problem);
    
    // Capture snapshot for Undo first
    await captureSnapshot();

    try {
      const fixType = rec.action_data.fix_type;
      const payload = fixType === "add_field" ? rec.action_data.action_data : rec.action_data;
      
      await flowmindService.applyFix(formId, fixType, payload);
      
      const isTech = rec.category === 'technical';
      addToast({ 
        type: 'success', 
        title: isTech ? 'Technical Fix Applied Successfully' : 'AI Copilot Applied Fix', 
        description: `Successfully applied: ${rec.problem}` 
      });
      
      // Invalidate queries to trigger re-renders
      queryClient.invalidateQueries({ queryKey: ['fields', activeVersionId] });
      queryClient.invalidateQueries({ queryKey: ['form-analysis', formId] });
      queryClient.invalidateQueries({ queryKey: ['conditional-rules', activeVersionId] });
    } catch (err) {
      console.error(err);
      addToast({ type: 'error', title: 'Fix Failed', description: 'Could not automatically resolve this issue.' });
      setUndoSnapshot(null);
      setUndoCountdown(0);
    } finally {
      setApplyingKey(null);
    }
  };

  // Apply all recommendations in a unified batch process
  const handleResolveAll = async (actionableRecs: AIRecommendation[]) => {
    setShowBatchPreview(false);
    setIsApplyingAll(true);
    
    // Setup progress loader items
    const steps = [
      { label: 'Fields Analysis', done: false },
      { label: 'Workflow Approvals', done: false },
      { label: 'Validation Rules', done: false },
      { label: 'UX Best Practices', done: false },
    ];
    setBatchProgress(steps);

    // Capture Undo snapshot
    await captureSnapshot();

    try {
      const fixes = actionableRecs.map((r) => {
        const fixType = r.action_data!.fix_type;
        const payload = fixType === "add_field" ? r.action_data!.action_data : r.action_data!;
        return { fix_type: fixType, action_data: payload };
      });

      // Step 1: Resolve Fields
      setBatchProgress(p => p.map((s, idx) => idx === 0 ? { ...s, done: true } : s));
      await new Promise(r => setTimeout(r, 400));

      // Step 2: Resolve Workflows
      setBatchProgress(p => p.map((s, idx) => idx === 1 ? { ...s, done: true } : s));
      await new Promise(r => setTimeout(r, 400));

      // Step 3: Resolve Validation
      setBatchProgress(p => p.map((s, idx) => idx === 2 ? { ...s, done: true } : s));
      await new Promise(r => setTimeout(r, 400));

      // Call batch resolve-all backend endpoint
      await flowmindService.applyFix(formId, 'resolve_all', { fixes });

      // Step 4: Complete UX
      setBatchProgress(p => p.map((s, idx) => idx === 3 ? { ...s, done: true } : s));
      await new Promise(r => setTimeout(r, 400));

      addToast({ type: 'success', title: 'Batch Resolution Complete!', description: 'All generated improvements applied to form template.' });
      
      // Invalidate queries to refresh canvas
      queryClient.invalidateQueries({ queryKey: ['fields', activeVersionId] });
      queryClient.invalidateQueries({ queryKey: ['form-analysis', formId] });
      queryClient.invalidateQueries({ queryKey: ['conditional-rules', activeVersionId] });
    } catch (err) {
      console.error(err);
      addToast({ type: 'error', title: 'Batch Fix Failed', description: 'Failed to resolve all issues.' });
      setUndoSnapshot(null);
      setUndoCountdown(0);
    } finally {
      setIsApplyingAll(false);
    }
  };

  const handleDismiss = (problem: string) => {
    setDismissedProblems((p) => [...p, problem]);
    addToast({ type: 'info', title: 'Recommendation Dismissed', description: 'This recommendation will be ignored for this session.' });
  };

  if (!isOpen) return null;

  const scores: AIScorecard = analysis?.scores || {
    overall: 0,
    validation: 0,
    security: 0,
    accessibility: 0,
    ux: 0,
    performance: 0,
    compliance: 0,
    business_completeness: 0,
    workflow_quality: 0,
    ux_quality: 0,
  };

  const allRecommendations: AIRecommendation[] = analysis?.recommendations || [];
  
  // Filter dismissed items and only show actionable items
  const recommendations = allRecommendations.filter((r) => !dismissedProblems.includes(r.problem));
  
  const businessRecs = recommendations.filter((r) => r.category === 'business');
  const workflowRecs = recommendations.filter((r) => r.category === 'workflow');
  const techRecs = recommendations.filter((r) => r.category === 'technical' || !r.category);
  const bestPracticeRecs = recommendations.filter((r) => r.category === 'best_practices');

  // Filter items that have action payloads to support Resolve All
  const actionableRecommendations = recommendations.filter((r) => !!r.action_data);

  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (scores.overall / 100) * circumference;

  const renderRecommendationCard = (rec: AIRecommendation, idx: number) => {
    const priorityColors = {
      critical: 'bg-rose-50 border-rose-250 text-rose-800',
      high: 'bg-amber-50 border-amber-250 text-amber-800',
      medium: 'bg-blue-50 border-blue-200 text-blue-800',
      low: 'bg-slate-50 border-slate-200 text-slate-700',
    };

    return (
      <div key={idx} className="p-4 border border-slate-200 bg-white rounded-2xl space-y-3 shadow-xs text-left animate-fadeIn">
        <div className="flex items-start justify-between space-x-2">
          <div className="flex items-start space-x-2">
            {rec.priority === 'critical' ? (
              <ShieldAlert className="h-4.5 w-4.5 text-rose-500 shrink-0 mt-0.5" />
            ) : rec.priority === 'high' ? (
              <BadgeAlert className="h-4.5 w-4.5 text-amber-500 shrink-0 mt-0.5" />
            ) : (
              <Info className="h-4.5 w-4.5 text-blue-500 shrink-0 mt-0.5" />
            )}
            <div>
              <h5 className="text-xs font-black text-slate-900 leading-snug">{rec.problem}</h5>
              <p className="text-[10px] text-slate-500 mt-1 font-medium leading-relaxed">
                <strong>Why it matters:</strong> {rec.reason}
              </p>
            </div>
          </div>
          <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full border shrink-0 ${priorityColors[rec.priority]}`}>
            {rec.priority}
          </span>
        </div>

        <div className="pl-6 space-y-2 border-l-2 border-slate-100/80 text-[10px]">
          <p className="text-slate-600 font-medium leading-relaxed">
            <strong>Suggested Fix:</strong> {rec.suggested_fix}
          </p>
          {rec.industry_best_practice && (
            <p className="text-[9px] text-slate-400 italic">
              <strong>Best Practice:</strong> {rec.industry_best_practice}
            </p>
          )}
          {rec.expected_improvement && (
            <div className="flex items-center space-x-1.5 bg-indigo-50/40 p-2 rounded-xl border border-indigo-100/50">
              <TrendingUp className="h-3.5 w-3.5 text-indigo-650 shrink-0" />
              <span className="text-[9px] text-indigo-700 font-semibold leading-tight">
                <strong>Expected Impact:</strong> {rec.expected_improvement}
                {rec.estimated_score_improvement && ` (Est. Score +${rec.estimated_score_improvement}%)`}
              </span>
            </div>
          )}

          {/* Action buttons (Preview, Auto Fix, Dismiss) */}
          <div className="flex items-center space-x-2 pt-2">
            {rec.action_data && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setPreviewRec(rec)}
                  className="text-[10px] font-extrabold h-7 border-slate-250 bg-white hover:bg-slate-50"
                >
                  Preview
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleApplyFix(rec)}
                  disabled={applyingKey !== null || isApplyingAll}
                  className="text-[10px] font-extrabold h-7 bg-indigo-600 hover:bg-indigo-700 text-white flex items-center shadow-xs"
                >
                  {applyingKey === rec.problem ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin mr-1" />
                      Fixing...
                    </>
                  ) : (
                    rec.problem.toLowerCase().includes('gdpr') || rec.problem.toLowerCase().includes('consent') ? 'Add Checkbox' :
                    rec.problem.toLowerCase().includes('email') ? 'Apply Validation' :
                    rec.problem.toLowerCase().includes('placeholder') ? 'Generate' :
                    rec.problem.toLowerCase().includes('upload') || rec.problem.toLowerCase().includes('security') ? 'Apply Automatically' :
                    rec.problem.toLowerCase().includes('help') || 
                    rec.problem.toLowerCase().includes('tooltip') ||
                    rec.problem.toLowerCase().includes('required') ||
                    rec.problem.toLowerCase().includes('password') ||
                    rec.problem.toLowerCase().includes('date') ||
                    rec.problem.toLowerCase().includes('numeric') ||
                    rec.problem.toLowerCase().includes('number') ? 'Apply' :
                    'Auto Fix'
                  )}
                </Button>
              </>
            )}
            <button
              onClick={() => handleDismiss(rec.problem)}
              className="text-[10px] font-bold text-slate-450 hover:text-slate-700 px-2.5 py-1"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[500px] bg-slate-50/90 border-l border-slate-200/80 backdrop-blur-xl shadow-2xl z-40 flex flex-col text-slate-900 transition-all duration-300">
      {/* Header */}
      <div className="h-16 px-6 bg-white border-b border-slate-200 flex items-center justify-between text-left shrink-0">
        <div className="flex items-center space-x-2">
          <Sparkles className="h-5 w-5 text-indigo-650 animate-pulse" />
          <span className="text-sm font-bold tracking-tight">FlowMind AI Copilot</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {isLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mb-4" />
          <span className="text-xs font-semibold">FlowMind AI analyzing workspace models...</span>
        </div>
      ) : isError ? (
        <div className="flex-1 p-6 text-center text-rose-600 text-sm">
          Failed to load analysis report. Please verify connection and retry.
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-5 space-y-5 pb-24">
          
          {/* Resolve All Batch Action Header */}
          {actionableRecommendations.length > 1 && (
            <div className="bg-indigo-600 text-white rounded-2xl p-4 flex items-center justify-between shadow-md">
              <div className="text-left space-y-0.5">
                <h4 className="text-xs font-black flex items-center">
                  <Sparkle className="h-4 w-4 mr-1 text-amber-300 fill-amber-300 animate-pulse" />
                  Resolve All Recommendations
                </h4>
                <p className="text-[10px] text-indigo-200">AI can automatically apply {actionableRecommendations.length} fixes at once.</p>
              </div>
              <Button
                size="sm"
                onClick={() => setShowBatchPreview(true)}
                className="bg-white hover:bg-slate-50 text-indigo-700 font-extrabold text-[10px] shadow-sm shrink-0"
              >
                Resolve All
              </Button>
            </div>
          )}

          {/* Radial score card */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-5 shadow-lg flex items-center justify-between">
            <div className="text-left space-y-1 max-w-[280px]">
              <h3 className="text-xs font-black tracking-wider uppercase text-indigo-400 flex items-center">
                <Award className="h-4 w-4 mr-1" />
                Form Design Grade
              </h3>
              <p className="text-[10px] text-slate-350 leading-relaxed font-medium">
                Audited against accessibility guidelines, tax regulations, and routing steps.
              </p>
            </div>
            <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
              <svg className="absolute transform -rotate-90 h-20 w-20">
                <circle cx="40" cy="40" r={radius} stroke="#1e293b" strokeWidth="6" fill="transparent" />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  stroke="#818cf8"
                  strokeWidth="6"
                  fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  strokeLinecap="round"
                />
              </svg>
              <span className="text-base font-extrabold tracking-tight">{scores.overall}%</span>
            </div>
          </div>

          {/* Scores break-down progress lines */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 space-y-3 text-left shadow-xs">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Scorecard Metrics</h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              {[
                { label: 'Business Completeness', val: scores.business_completeness, accent: 'bg-emerald-500' },
                { label: 'Workflow Quality', val: scores.workflow_quality, accent: 'bg-indigo-500' },
                { label: 'UX & Accessibility', val: scores.ux_quality, accent: 'bg-amber-500' },
                { label: 'Security & Compliance', val: scores.security, accent: 'bg-rose-500' },
              ].map((c) => (
                <div key={c.label} className="space-y-1">
                  <div className="flex justify-between text-[9px] font-black text-slate-600">
                    <span>{c.label}</span>
                    <span>{c.val}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-500 ${c.accent}`} style={{ width: `${c.val}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Collapsible Accordion sections */}
          <div className="space-y-3">

            {/* SECTION 1: Business Completeness */}
            <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
              <button
                onClick={() => toggleSection('business')}
                className="w-full px-4 py-3 flex items-center justify-between bg-slate-50/60 hover:bg-slate-50 transition-colors"
              >
                <span className="text-xs font-black text-slate-800 flex items-center">
                  <FolderHeart className="h-4 w-4 mr-2 text-indigo-500" />
                  Business Completeness Analysis
                </span>
                {sectionsOpen.business ? <ChevronDown className="h-4 w-4 text-slate-500" /> : <ChevronRight className="h-4 w-4 text-slate-500" />}
              </button>
              {sectionsOpen.business && (
                <div className="p-4 border-t border-slate-100 space-y-3 bg-slate-50/20">
                  {businessRecs.length === 0 ? (
                    <p className="text-[10px] text-slate-400 py-1 text-left">All required business fields are correctly configured.</p>
                  ) : (
                    businessRecs.map((rec, index) => renderRecommendationCard(rec, index))
                  )}
                </div>
              )}
            </div>

            {/* SECTION 2: Workflow Routing */}
            <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
              <button
                onClick={() => toggleSection('workflow')}
                className="w-full px-4 py-3 flex items-center justify-between bg-slate-50/60 hover:bg-slate-50 transition-colors"
              >
                <span className="text-xs font-black text-slate-800 flex items-center">
                  <ShieldCheck className="h-4 w-4 mr-2 text-emerald-500" />
                  Workflow Routing Analysis
                </span>
                {sectionsOpen.workflow ? <ChevronDown className="h-4 w-4 text-slate-500" /> : <ChevronRight className="h-4 w-4 text-slate-500" />}
              </button>
              {sectionsOpen.workflow && (
                <div className="p-4 border-t border-slate-100 space-y-3 bg-slate-50/20">
                  {workflowRecs.length === 0 ? (
                    <p className="text-[10px] text-slate-400 py-1 text-left">Approval routing chains are set up correctly.</p>
                  ) : (
                    workflowRecs.map((rec, index) => renderRecommendationCard(rec, index))
                  )}
                </div>
              )}
            </div>

            {/* SECTION 3: UX & Best Practices */}
            <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
              <button
                onClick={() => toggleSection('best_practices')}
                className="w-full px-4 py-3 flex items-center justify-between bg-slate-50/60 hover:bg-slate-50 transition-colors"
              >
                <span className="text-xs font-black text-slate-800 flex items-center">
                  <HelpCircle className="h-4 w-4 mr-2 text-amber-500" />
                  UX & Best Practices
                </span>
                {sectionsOpen.best_practices ? <ChevronDown className="h-4 w-4 text-slate-500" /> : <ChevronRight className="h-4 w-4 text-slate-500" />}
              </button>
              {sectionsOpen.best_practices && (
                <div className="p-4 border-t border-slate-100 space-y-3 bg-slate-50/20">
                  {bestPracticeRecs.length === 0 ? (
                    <p className="text-[10px] text-slate-400 py-1 text-left">No UX formatting issues detected.</p>
                  ) : (
                    bestPracticeRecs.map((rec, index) => renderRecommendationCard(rec, index))
                  )}
                </div>
              )}
            </div>

            {/* SECTION 4: Technical Analysis */}
            <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
              <button
                onClick={() => toggleSection('technical')}
                className="w-full px-4 py-3 flex items-center justify-between bg-slate-50/60 hover:bg-slate-50 transition-colors"
              >
                <span className="text-xs font-black text-slate-800 flex items-center">
                  <Settings className="h-4 w-4 mr-2 text-slate-500" />
                  Technical Analysis Audit
                </span>
                {sectionsOpen.technical ? <ChevronDown className="h-4 w-4 text-slate-500" /> : <ChevronRight className="h-4 w-4 text-slate-500" />}
              </button>
              {sectionsOpen.technical && (
                <div className="p-4 border-t border-slate-100 space-y-3 bg-slate-50/20">
                  {techRecs.filter(r => !!r.action_data).length > 1 && (
                    <Button
                      size="sm"
                      onClick={() => handleResolveAll(techRecs.filter(r => !!r.action_data))}
                      disabled={isApplyingAll}
                      className="w-full text-[10px] font-black h-8 bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center space-x-1.5 shadow-sm rounded-xl mb-2"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-amber-300 fill-amber-300 animate-pulse" />
                      <span>Resolve All Technical Issues</span>
                    </Button>
                  )}
                  {techRecs.length === 0 ? (
                    <p className="text-[10px] text-slate-400 py-1 text-left">No technical validation warnings found.</p>
                  ) : (
                    techRecs.map((rec, index) => renderRecommendationCard(rec, index))
                  )}
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* FLOATING UNDO ACTION BANNER */}
      {undoCountdown > 0 && (
        <div className="absolute bottom-4 left-4 right-4 bg-slate-900/90 backdrop-blur-md text-white border border-slate-850 px-4 py-3.5 rounded-2xl flex items-center justify-between shadow-2xl z-50 animate-slideUp">
          <div className="flex items-center space-x-2 text-left">
            <RotateCcw className="h-4 w-4 text-indigo-400 animate-spin" />
            <div className="text-[10px]">
              <p className="font-extrabold">Changes applied dynamically by AI</p>
              <p className="text-slate-400 font-medium">Revert changes within {undoCountdown} seconds</p>
            </div>
          </div>
          <button
            onClick={handleUndo}
            className="text-[10px] font-black tracking-wider uppercase bg-white hover:bg-slate-100 text-slate-950 px-3 py-1.5 rounded-xl shadow-xs transition-all"
          >
            Undo
          </button>
        </div>
      )}

      {/* RESOLVE ALL PROPOSAL PREVIEW OVERLAY DRAWER */}
      {showBatchPreview && (
        <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs z-50 flex items-end justify-center">
          <div className="w-full bg-white rounded-t-3xl p-6 space-y-5 animate-slideUp text-left max-h-[80%] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-black flex items-center">
                <Sparkles className="h-5 w-5 text-indigo-650 mr-2" />
                Review AI Proposal
              </h4>
              <button onClick={() => setShowBatchPreview(false)} className="text-slate-400 hover:text-slate-950">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              FlowMind AI will merge all generated improvements into a single database transaction. Below are the actions to be applied:
            </p>

            <div className="space-y-2 border border-slate-200 rounded-2xl p-3 bg-slate-50/50 max-h-[300px] overflow-y-auto">
              {actionableRecommendations.map((r, idx) => (
                <div key={idx} className="flex justify-between items-center text-[10px] border-b border-slate-100 pb-1.5 last:border-b-0 last:pb-0">
                  <div className="text-left font-semibold text-slate-800">
                    <p>{r.problem}</p>
                    <p className="text-[9px] text-slate-400 font-medium">{r.suggested_fix}</p>
                  </div>
                  <span className="text-[8px] font-bold uppercase bg-indigo-50 border border-indigo-200 text-indigo-700 px-1.5 py-0.5 rounded-full shrink-0">
                    {r.action_data?.fix_type.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>

            <Button
              onClick={() => handleResolveAll(actionableRecommendations)}
              className="w-full bg-slate-950 hover:bg-slate-900 text-white font-extrabold text-xs py-3 rounded-2xl shadow-sm"
            >
              Apply All Actions
            </Button>
          </div>
        </div>
      )}

      {/* INDIVIDUAL RECOMMENDATION PREVIEW OVERLAY DRAWER */}
      {previewRec && (
        <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs z-50 flex items-end justify-center">
          <div className="w-full bg-white rounded-t-3xl p-6 space-y-4 animate-slideUp text-left">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-black flex items-center">
                <Sparkle className="h-4.5 w-4.5 text-indigo-600 mr-2" />
                Proposed Action Preview
              </h4>
              <button onClick={() => setPreviewRec(null)} className="text-slate-400 hover:text-slate-950">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="border border-slate-200 rounded-2xl p-4 space-y-3 bg-slate-50/50 text-[10px] font-medium leading-relaxed">
              <p className="text-slate-800"><strong>Problem Statement:</strong> {previewRec.reason}</p>
              <p className="text-slate-800"><strong>AI Action Proposal:</strong> {previewRec.suggested_fix}</p>
              
              {/* Conditional preview payload presentation */}
              {previewRec.action_data?.fix_type === "add_field" && (
                <div className="border border-indigo-150 bg-white p-3 rounded-xl space-y-1.5 shadow-2xs">
                  <p className="text-[11px] font-extrabold text-indigo-700">New Field Definition</p>
                  <p><strong>Field Label:</strong> {previewRec.action_data.action_data.label}</p>
                  <p><strong>Type:</strong> {previewRec.action_data.action_data.field_type}</p>
                  <p><strong>Required:</strong> {previewRec.action_data.action_data.is_required ? 'Yes' : 'No'}</p>
                  {previewRec.action_data.action_data.placeholder && <p><strong>Sample Placeholder:</strong> {previewRec.action_data.action_data.placeholder}</p>}
                </div>
              )}

              {previewRec.action_data?.fix_type === "add_workflow" && (
                <div className="border border-emerald-200 bg-white p-3 rounded-xl space-y-1.5 shadow-2xs">
                  <p className="text-[11px] font-extrabold text-emerald-700">Workflow Approval Chain steps</p>
                  {previewRec.action_data.steps.map((s: any, idx: number) => (
                    <div key={idx} className="flex items-center text-[9px] text-slate-700">
                      <span className="bg-slate-100 text-slate-850 px-1.5 py-0.5 rounded font-black mr-2 font-mono">{idx + 1}</span>
                      <span>{s.name} Assigned to: <strong>{s.assigned_to_role}</strong></span>
                    </div>
                  ))}
                </div>
              )}

              {previewRec.action_data?.fix_type === "apply_metadata" && (
                <div className="border border-amber-200 bg-white p-3 rounded-xl space-y-1 shadow-2xs">
                  <p className="text-[11px] font-extrabold text-amber-700">Metadata Updates</p>
                  {previewRec.action_data.updates.map((up: any, idx: number) => (
                    <p key={idx}><strong>Field key: {up.field_key}</strong> → placeholder: "{up.placeholder}"</p>
                  ))}
                </div>
              )}
            </div>

            <Button
              onClick={() => {
                handleApplyFix(previewRec);
                setPreviewRec(null);
              }}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs py-3 rounded-2xl shadow-sm"
            >
              Confirm and Apply Fix
            </Button>
          </div>
        </div>
      )}

      {/* BATCH RESOLVING PROGRESS LOADER OVERLAY */}
      {isApplyingAll && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center text-white p-8">
          <div className="space-y-6 max-w-sm w-full text-center">
            <div className="flex flex-col items-center space-y-2">
              <Loader2 className="h-10 w-10 text-indigo-400 animate-spin mb-2" />
              <h3 className="text-base font-black">Applying AI Improvements...</h3>
              <p className="text-[10px] text-slate-400 font-medium">Resolving form quality issues in database transaction</p>
            </div>
            
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 text-left space-y-3 font-mono text-[10px] shadow-2xl">
              {batchProgress.map((step, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <span className="text-slate-350">{step.label}</span>
                  {step.done ? (
                    <span className="text-emerald-400 font-bold">✔ OK</span>
                  ) : (
                    <span className="text-slate-600 animate-pulse">Running...</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
export default FormAnalyzer;
