import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { FormData } from '../../../services/forms.service';
import { formsService } from '../../../services/forms.service';
import { fieldsService } from '../../../services/fields.service';
import { flowmindService } from '../../../services/flowmind.service';
import type { AIRecommendation } from '../../../services/flowmind.service';
import { Modal } from '../../../components/ui/modal';
import { Button } from '../../../components/ui/button';
import { useToastStore } from '../../../store/useToastStore';
import { useBuilderStore } from '../../../store/useBuilderStore';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Loader2,
  Sparkles,
  Copy,
  ExternalLink,
  RotateCcw,
  Settings,
  ShieldAlert,
  TrendingUp
} from 'lucide-react';

interface PublishDialogProps {
  isOpen: boolean;
  onClose: () => void;
  form: FormData | null;
  inline?: boolean;
}

export const PublishDialog: React.FC<PublishDialogProps> = ({ isOpen, onClose, form, inline }) => {
  const queryClient = useQueryClient();
  const { addToast } = useToastStore();
  const { setSelectedField, setPropertiesExpanded } = useBuilderStore();

  const [activeTab, setActiveTab] = useState<'blocking' | 'warnings' | 'optional'>('blocking');
  const [selectedVersionId, setSelectedVersionId] = useState<number | null>(null);
  
  // Wizard States: 'select_version' | 'validating' | 'report' | 'publishing_steps' | 'success'
  const [wizardState, setWizardState] = useState<'select_version' | 'validating' | 'report' | 'publishing_steps' | 'success'>('select_version');
  const [publishingStep, setPublishingStep] = useState<'validate' | 'fixes' | 'link' | 'publish' | 'done'>('validate');
  
  const [validationReport, setValidationReport] = useState<any>(null);
  const [applyingKey, setApplyingKey] = useState<string | null>(null);
  const [previewRec, setPreviewRec] = useState<AIRecommendation | null>(null);
  
  // Resolve All States
  const [isCombinedFixPreviewOpen, setIsCombinedFixPreviewOpen] = useState(false);
  const [isApplyingAll, setIsApplyingAll] = useState(false);

  // Undo Snapshot System
  const [undoSnapshot, setUndoSnapshot] = useState<any>(null);
  const [undoCountdown, setUndoCountdown] = useState<number>(0);

  const [publishedData, setPublishedData] = useState<{
    status: string;
    public_slug: string;
    public_url: string;
  } | null>(null);

  // Fetch form versions
  const versionsQuery = useQuery({
    queryKey: ['form-versions', form?.id],
    queryFn: () => formsService.getFormVersions(form!.id),
    enabled: !!form,
  });

  const versions = versionsQuery.data || [];
  
  // Auto-select latest version once loaded
  useEffect(() => {
    if (versions.length > 0 && !selectedVersionId) {
      // Find the latest version by version_number
      const latest = [...versions].sort((a, b) => b.version_number - a.version_number)[0];
      setSelectedVersionId(latest.id);
    }
  }, [versions, selectedVersionId]);

  // Load fields of active version to support "Go To Field"
  const fieldsQuery = useQuery({
    queryKey: ['fields', selectedVersionId],
    queryFn: () => fieldsService.getFields(selectedVersionId!),
    enabled: !!selectedVersionId,
  });
  const fields = fieldsQuery.data || [];

  // Mutations
  const publishMutation = useMutation({
    mutationFn: ({ formId, versionId }: { formId: number; versionId: number }) =>
      formsService.publishForm(formId, versionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forms'] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || err.response?.data?.detail || 'Failed to publish form.';
      addToast({ type: 'error', title: 'Publishing Failed', description: typeof msg === 'string' ? msg : 'Error occurred' });
      setWizardState('report');
    },
  });

  const unpublishMutation = useMutation({
    mutationFn: formsService.unpublishForm,
    onSuccess: () => {
      addToast({ type: 'success', title: 'Form unpublished successfully' });
      queryClient.invalidateQueries({ queryKey: ['forms'] });
      onClose();
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || err.response?.data?.detail || 'Failed to unpublish form.';
      addToast({ type: 'error', title: 'Failed to unpublish form', description: typeof msg === 'string' ? msg : 'Error occurred' });
    },
  });

  const createVersionMutation = useMutation({
    mutationFn: ({ formId, versionNumber }: { formId: number; versionNumber: number }) =>
      formsService.createFormVersion(formId, { version_number: versionNumber }),
    onSuccess: () => {
      addToast({ type: 'success', title: 'Form version created successfully' });
      versionsQuery.refetch();
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || err.response?.data?.detail || 'Failed to create form version.';
      addToast({ type: 'error', title: 'Failed to create version', description: typeof msg === 'string' ? msg : 'Error occurred' });
    },
  });

  // Undo Countdown Timer
  useEffect(() => {
    if (undoCountdown > 0) {
      const t = setTimeout(() => setUndoCountdown(undoCountdown - 1), 1000);
      return () => clearTimeout(t);
    } else if (undoCountdown === 0 && undoSnapshot) {
      setUndoSnapshot(null);
    }
  }, [undoCountdown, undoSnapshot]);

  // Unified pre-publish validation fetcher
  const runValidation = async () => {
    if (!form) return;
    setWizardState('validating');
    try {
      const report = await flowmindService.getPublishValidation(form.id);
      setValidationReport(report);
      setWizardState('report');
      
      // Determine default tab with issues
      if (report.critical_issues.length > 0) {
        setActiveTab('blocking');
      } else if (report.warnings.length > 0) {
        setActiveTab('warnings');
      } else {
        setActiveTab('optional');
      }
    } catch (err) {
      console.error(err);
      addToast({ type: 'error', title: 'Validation Error', description: 'Could not run readiness validation checks.' });
      setWizardState('select_version');
    }
  };

  // Capture pre-fix snapshot for Undo
  const captureSnapshot = async () => {
    try {
      const snap = await flowmindService.getFormSnapshot(form!.id);
      setUndoSnapshot(snap);
    } catch (err) {
      console.error(err);
    }
  };

  // Revert changes snapshot
  const handleUndo = async () => {
    if (!undoSnapshot || !form) return;
    try {
      await flowmindService.restoreFormSnapshot(form.id, undoSnapshot);
      addToast({ type: 'success', title: 'Changes Reverted', description: 'Form version configuration restored successfully.' });
      setUndoSnapshot(null);
      setUndoCountdown(0);
      
      // Refresh queries
      queryClient.invalidateQueries({ queryKey: ['fields', selectedVersionId] });
      queryClient.invalidateQueries({ queryKey: ['form-analysis', form.id] });
      
      // Run validator again
      const report = await flowmindService.getPublishValidation(form.id);
      setValidationReport(report);
    } catch (err) {
      console.error(err);
      addToast({ type: 'error', title: 'Undo Failed', description: 'Failed to revert snapshot.' });
    }
  };

  // Apply single fix
  const handleApplyFix = async (rec: AIRecommendation) => {
    if (!rec.action_data || !form) return;
    setApplyingKey(rec.problem);
    await captureSnapshot();

    try {
      const fixType = rec.action_data.fix_type;
      const payload = fixType === "add_field" ? rec.action_data.action_data : rec.action_data;
      
      await flowmindService.applyFix(form.id, fixType, payload);
      
      const isTech = rec.category === 'technical';
      addToast({
        type: 'success',
        title: isTech ? 'Technical Fix Applied Successfully' : 'AI Fix Applied',
        description: `Applied: ${rec.problem}`
      });

      // Start countdown
      setUndoCountdown(30);

      // Invalidate queries to trigger re-renders
      queryClient.invalidateQueries({ queryKey: ['fields', selectedVersionId] });
      queryClient.invalidateQueries({ queryKey: ['form-analysis', form.id] });

      // Re-run validation report dynamically
      const report = await flowmindService.getPublishValidation(form.id);
      setValidationReport(report);
    } catch (err) {
      console.error(err);
      addToast({ type: 'error', title: 'Fix Failed', description: 'Could not apply automatic fix.' });
      setUndoSnapshot(null);
    } finally {
      setApplyingKey(null);
    }
  };

  // Resolve All fixes in one combined blueprint transaction
  const handleResolveAll = async (fixesToApply: AIRecommendation[]) => {
    if (!form) return;
    setIsApplyingAll(true);
    await captureSnapshot();

    try {
      const subFixes = fixesToApply.map(f => ({
        fix_type: f.action_data.fix_type,
        action_data: f.action_data.fix_type === 'add_field' ? f.action_data.action_data : f.action_data
      }));

      await flowmindService.applyFix(form.id, 'resolve_all', { fixes: subFixes });
      
      addToast({
        type: 'success',
        title: 'All Fixes Applied Successfully',
        description: `Applied ${fixesToApply.length} form fixes.`
      });

      // Start countdown
      setUndoCountdown(30);

      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ['fields', selectedVersionId] });
      queryClient.invalidateQueries({ queryKey: ['form-analysis', form.id] });

      // Revalidate automatically
      const report = await flowmindService.getPublishValidation(form.id);
      setValidationReport(report);
      setIsCombinedFixPreviewOpen(false);

      // AUTO CONTINUE: If no critical issues remain, proceed to publish!
      if (report.critical_issues.length === 0) {
        startPublishingFlow();
      }
    } catch (err) {
      console.error(err);
      addToast({ type: 'error', title: 'Batch Fix Failed', description: 'Could not apply batch fixes.' });
    } finally {
      setIsApplyingAll(false);
    }
  };

  // Scroll and highlight field on canvas (Go To Field)
  const handleGoToField = (rec: any) => {
    const matchedField = fields.find((f: any) => f.field_key === rec.field_key);
    if (matchedField) {
      setSelectedField(matchedField);
      setPropertiesExpanded(true);
      onClose(); // Close publish wizard

      // Delay to let the modal close transition complete, then scroll and pulse highlight
      setTimeout(() => {
        const cardElem = document.getElementById(`field-card-${matchedField.id}`);
        if (cardElem) {
          cardElem.scrollIntoView({ behavior: 'smooth', block: 'center' });
          cardElem.classList.add('ring-4', 'ring-indigo-600', 'transition-all', 'duration-500');
          setTimeout(() => {
            cardElem.classList.remove('ring-4', 'ring-indigo-600');
          }, 2500);
        }
      }, 300);

      addToast({
        type: 'info',
        title: 'Go to Field',
        description: `Selected and highlighted: '${matchedField.label}'`
      });
    } else {
      addToast({
        type: 'error',
        title: 'Navigation Failed',
        description: 'Field could not be located on the current canvas.'
      });
    }
  };

  // Launch publishing stepper animations
  const startPublishingFlow = async () => {
    if (!form || !selectedVersionId) return;
    setWizardState('publishing_steps');
    
    // Step 1: Validating Form
    setPublishingStep('validate');
    await new Promise(r => setTimeout(r, 800));

    // Step 2: Applying AI Fixes
    setPublishingStep('fixes');
    await new Promise(r => setTimeout(r, 600));

    // Step 3: Generating Public Link
    setPublishingStep('link');
    await new Promise(r => setTimeout(r, 700));

    // Step 4: Publishing Form
    setPublishingStep('publish');
    try {
      const res = await publishMutation.mutateAsync({ formId: form.id, versionId: selectedVersionId });
      setPublishedData(res);
      setPublishingStep('done');
      setWizardState('success');
    } catch (err) {
      // Handled in mutation onError
    }
  };

  // Copy public slug url
  const copyPublicLink = () => {
    const slug = publishedData?.public_slug || form?.slug;
    if (!slug) return;
    const url = `${window.location.origin}/public-form/${slug}`;
    navigator.clipboard.writeText(url);
    addToast({ type: 'success', title: 'Link copied successfully' });
  };

  const getButtonLabel = (rec: AIRecommendation) => {
    const prob = rec.problem.toLowerCase();
    if (prob.includes('gdpr') || prob.includes('consent')) return 'Add Checkbox';
    if (prob.includes('email')) return 'Apply Validation';
    if (prob.includes('placeholder')) return 'Generate';
    if (prob.includes('upload') || prob.includes('security')) return 'Apply Automatically';
    if (
      prob.includes('help') || 
      prob.includes('tooltip') ||
      prob.includes('required') ||
      prob.includes('password') ||
      prob.includes('date') ||
      prob.includes('numeric') ||
      prob.includes('number')
    ) return 'Apply';
    return 'Apply AI Fix';
  };

  const criticalIssues = validationReport?.critical_issues || [];
  const warnings = validationReport?.warnings || [];
  const recommendations = validationReport?.recommendations || [];
  const readinessScore = validationReport?.readiness_score || 0;

  // Render individual recommendation fix card
  const renderFixCard = (rec: AIRecommendation, idx: number) => {
    const priorityColors = {
      critical: 'bg-rose-50 border-rose-250 text-rose-800',
      high: 'bg-amber-50 border-amber-250 text-amber-800',
      medium: 'bg-blue-50 border-blue-200 text-blue-800',
      low: 'bg-slate-50 border-slate-200 text-slate-700',
    };

    const hasFix = !!rec.action_data;

    return (
      <div key={idx} className="p-4 border border-slate-200 bg-white rounded-2xl space-y-3 shadow-xs text-left animate-fadeIn">
        <div className="flex items-start justify-between space-x-2">
          <div className="flex items-start space-x-2">
            {rec.priority === 'critical' ? (
              <ShieldAlert className="h-4.5 w-4.5 text-rose-500 shrink-0 mt-0.5" />
            ) : rec.priority === 'high' ? (
              <AlertTriangle className="h-4.5 w-4.5 text-amber-500 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4.5 w-4.5 text-blue-500 shrink-0 mt-0.5" />
            )}
            <div>
              {/* No internal UUIDs/database IDs: render friendly field label if available */}
              <h5 className="text-xs font-black text-slate-900 leading-snug">
                {rec.field_label ? `${rec.field_label}: ${rec.problem}` : rec.problem}
              </h5>
              <p className="text-[10px] text-slate-500 mt-1 font-medium leading-relaxed">
                <strong>Why it matters:</strong> {rec.reason}
              </p>
            </div>
          </div>
          <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full border shrink-0 ${priorityColors[rec.priority] || ''}`}>
            {rec.priority}
          </span>
        </div>

        <div className="pl-6 space-y-2 border-l-2 border-slate-100/80 text-[10px]">
          <p className="text-slate-650 font-semibold leading-relaxed">
            <strong>Suggested Fix:</strong> {rec.suggested_fix}
          </p>

          {rec.estimated_score_improvement && (
            <div className="flex items-center space-x-1 bg-indigo-50/40 p-2 rounded-xl border border-indigo-100/50 w-fit">
              <TrendingUp className="h-3.5 w-3.5 text-indigo-650 shrink-0" />
              <span className="text-[9px] text-indigo-750 font-bold">
                Impact: Score +{rec.estimated_score_improvement}%
              </span>
            </div>
          )}

          {/* Action controls */}
          <div className="flex items-center space-x-2 pt-1.5">
            {hasFix ? (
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
                    getButtonLabel(rec)
                  )}
                </Button>
              </>
            ) : (
              // Go To Field fallback button for unsupported automatic fixes
              rec.field_key && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleGoToField(rec)}
                  className="text-[10px] font-extrabold h-7 border-indigo-200 text-indigo-700 hover:bg-indigo-50 flex items-center space-x-1"
                >
                  <Settings className="h-3 w-3" />
                  <span>Go To Field</span>
                </Button>
              )
            )}
          </div>
        </div>
      </div>
    );
  };

  const getCombinedFixableCount = () => {
    return [...criticalIssues, ...warnings, ...recommendations].filter(r => !!r.action_data).length;
  };

  const title = form?.is_published ? 'Unpublish Form' : 'Guided Publish Wizard';

  const content = (
    <>
      {/* 30-Second floating Undo snapshot Recovery panel */}
      {undoCountdown > 0 && (
        <div className="mb-4 bg-slate-900/90 backdrop-blur-md text-white border border-slate-800 p-3 rounded-2xl flex items-center justify-between shadow-lg animate-slideUp z-50">
          <div className="flex items-center space-x-2 text-left">
            <RotateCcw className="h-4 w-4 text-indigo-400 animate-spin" />
            <div className="text-[10px]">
              <p className="font-extrabold text-white">AI configuration changes applied</p>
              <p className="text-slate-400 font-medium">Revert changes within {undoCountdown} seconds</p>
            </div>
          </div>
          <button
            onClick={handleUndo}
            className="text-[10px] font-black tracking-wider uppercase bg-white hover:bg-slate-100 text-slate-950 px-2.5 py-1.5 rounded-xl shadow-xs transition-all shrink-0"
          >
            Undo
          </button>
        </div>
      )}

      {wizardState === 'select_version' && (
        <div className="space-y-4 text-left">
          {form?.is_published ? (
            <div className="space-y-4">
              <div className="flex items-start space-x-2 bg-amber-50 border border-amber-200 p-3 rounded-lg text-sm text-amber-800">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <p>
                  Unpublishing this form will disable the public rendering URL. Users will no longer be able to submit responses.
                </p>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <Button variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    unpublishMutation.mutate(form.id);
                  }}
                  isLoading={unpublishMutation.isPending}
                >
                  Unpublish Form
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-start space-x-2 bg-emerald-50 border border-emerald-250 p-3.5 rounded-2xl text-sm text-emerald-800">
                <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-emerald-600" />
                <p className="text-xs leading-normal">
                  Publishing this form compiles configuration validators and deploys an anonymous response slug URL.
                </p>
              </div>

              {versionsQuery.isLoading ? (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="h-5 w-5 animate-spin text-slate-500 mr-2" />
                  <span className="text-xs text-slate-500 font-semibold">Loading form versions...</span>
                </div>
              ) : versions.length === 0 ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500">
                    This form does not have any versions. Create version 1 before publishing.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full text-xs font-bold py-2.5"
                    onClick={() => {
                      createVersionMutation.mutate({ formId: form!.id, versionNumber: 1 });
                    }}
                    isLoading={createVersionMutation.isPending}
                  >
                    Create Version 1
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="w-full text-left">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Select Version to Validate & Publish
                    </label>
                    <select
                      onChange={(e) => setSelectedVersionId(Number(e.target.value))}
                      className="block w-full px-3 py-2 bg-white border border-slate-350 rounded-lg text-slate-900 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
                      value={selectedVersionId || ''}
                    >
                      {versions.map((ver) => (
                        <option key={ver.id} value={ver.id}>
                          Version {ver.version_number} ({new Date(ver.created_at).toLocaleDateString()})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                    <Button type="button" variant="outline" className="text-xs font-extrabold" onClick={onClose}>
                      Cancel
                    </Button>
                    <Button
                      onClick={runValidation}
                      disabled={!selectedVersionId}
                      className="text-xs font-extrabold bg-slate-950 hover:bg-slate-850 text-white"
                    >
                      Start AI Diagnostics
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Validation diagnostic loader state */}
      {wizardState === 'validating' && (
        <div className="py-12 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-650" />
          <h4 className="text-xs font-black text-slate-900">Validating Form Structure</h4>
          <p className="text-[10px] text-slate-400 max-w-[200px] text-center">
            FlowMind AI is running comprehensive technical checks and compiling readiness scorecard...
          </p>
        </div>
      )}

      {/* Interactive Publish Readiness Report */}
      {wizardState === 'report' && validationReport && (
        <div className="space-y-4 text-left">
          {/* Readiness report header with circular gauge */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-3xl p-4 flex items-center justify-between">
            <div className="space-y-1">
              <h4 className="text-xs font-black text-slate-800">Publish Readiness Report</h4>
              <p className="text-[10px] text-slate-400 font-medium max-w-[200px] leading-snug">
                {criticalIssues.length > 0
                  ? 'Resolve outstanding blocking issues to proceed with form publishing.'
                  : 'All blocking criteria met! Ready for deployment.'}
              </p>
            </div>
            
            {/* SVG Circular Readiness Gauge */}
            <div className="relative flex items-center justify-center shrink-0">
              <svg className="w-16 h-16 transform -rotate-90">
                <circle cx="32" cy="32" r="28" stroke="#e2e8f0" strokeWidth="6" fill="transparent" />
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  stroke={criticalIssues.length > 0 ? '#ef4444' : '#10b981'}
                  strokeWidth="6"
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 28}
                  strokeDashoffset={2 * Math.PI * 28 - (readinessScore / 100) * (2 * Math.PI * 28)}
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <span className="absolute text-[10px] font-black text-slate-900">
                {readinessScore}%
              </span>
            </div>
          </div>

          {/* Grouped Folders Tab Selectors */}
          <div className="flex border-b border-slate-100 text-[11px] font-extrabold text-slate-500">
            <button
              onClick={() => setActiveTab('blocking')}
              className={`flex-1 pb-2 border-b-2 text-center transition-all ${
                activeTab === 'blocking'
                  ? 'border-indigo-600 text-indigo-650'
                  : 'border-transparent hover:text-slate-800'
              }`}
            >
              Blocking Issues ({criticalIssues.length})
            </button>
            <button
              onClick={() => setActiveTab('warnings')}
              className={`flex-1 pb-2 border-b-2 text-center transition-all ${
                activeTab === 'warnings'
                  ? 'border-indigo-600 text-indigo-650'
                  : 'border-transparent hover:text-slate-800'
              }`}
            >
              Recommendations ({warnings.length})
            </button>
            <button
              onClick={() => setActiveTab('optional')}
              className={`flex-1 pb-2 border-b-2 text-center transition-all ${
                activeTab === 'optional'
                  ? 'border-indigo-600 text-indigo-650'
                  : 'border-transparent hover:text-slate-800'
              }`}
            >
              UX & Accessibility ({recommendations.length})
            </button>
          </div>

          {/* Issues card lists */}
          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {activeTab === 'blocking' && (
              criticalIssues.length === 0 ? (
                <div className="py-8 text-center flex flex-col items-center justify-center">
                  <CheckCircle2 className="h-7 w-7 text-emerald-500 mb-2" />
                  <p className="text-xs font-black text-slate-800">Zero Blocking Issues</p>
                  <p className="text-[9px] text-slate-400 mt-0.5">Your form satisfies all database constraints.</p>
                </div>
              ) : (
                criticalIssues.map((rec: AIRecommendation, i: number) => renderFixCard(rec, i))
              )
            )}

            {activeTab === 'warnings' && (
              warnings.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center italic">No outstanding warnings found.</p>
              ) : (
                warnings.map((rec: AIRecommendation, i: number) => renderFixCard(rec, i))
              )
            )}

            {activeTab === 'optional' && (
              recommendations.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center italic">No UX layout improvements suggested.</p>
              ) : (
                recommendations.map((rec: AIRecommendation, i: number) => renderFixCard(rec, i))
              )
            )}
          </div>

          {/* Wizard Footer Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <div>
              {getCombinedFixableCount() > 1 && (
                <Button
                  size="sm"
                  onClick={() => {
                    setIsCombinedFixPreviewOpen(true);
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs h-9 shadow-xs"
                >
                  <Sparkles className="h-3.5 w-3.5 mr-1.5 animate-pulse text-amber-300 fill-amber-300" />
                  <span>Resolve All ({getCombinedFixableCount()})</span>
                </Button>
              )}
            </div>

            <div className="flex space-x-2">
              <Button variant="outline" className="text-xs font-extrabold" onClick={() => setWizardState('select_version')}>
                Back
              </Button>
              <Button
                disabled={criticalIssues.length > 0}
                onClick={startPublishingFlow}
                className="bg-slate-950 hover:bg-slate-850 text-white font-extrabold text-xs h-9"
              >
                {criticalIssues.length > 0 ? 'Fix Blockers to Publish' : 'Deploy and Publish'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Stepper deployment loader workflow screen */}
      {wizardState === 'publishing_steps' && (
        <div className="py-8 space-y-6 text-left">
          <h4 className="text-xs font-black text-slate-900 border-b border-slate-100 pb-2">Publishing Pipeline</h4>
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className={publishingStep === 'validate' ? 'text-indigo-650 font-bold' : 'text-slate-400'}>
                1. Validating Form Schema
              </span>
              {publishingStep === 'validate' ? (
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              )}
            </div>

            <div className="flex items-center justify-between text-xs font-medium">
              <span className={publishingStep === 'fixes' ? 'text-indigo-650 font-bold' : 'text-slate-400'}>
                2. Applying AI Metadata Fixes
              </span>
              {publishingStep === 'validate' ? (
                <span className="text-slate-300">-</span>
              ) : publishingStep === 'fixes' ? (
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              )}
            </div>

            <div className="flex items-center justify-between text-xs font-medium">
              <span className={publishingStep === 'link' ? 'text-indigo-650 font-bold' : 'text-slate-400'}>
                3. Generating Public Slug Link
              </span>
              {['validate', 'fixes'].includes(publishingStep) ? (
                <span className="text-slate-300">-</span>
              ) : publishingStep === 'link' ? (
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              )}
            </div>

            <div className="flex items-center justify-between text-xs font-medium">
              <span className={publishingStep === 'publish' ? 'text-indigo-650 font-bold' : 'text-slate-400'}>
                4. Registering Active Deployment
              </span>
              {['validate', 'fixes', 'link'].includes(publishingStep) ? (
                <span className="text-slate-300">-</span>
              ) : publishingStep === 'publish' ? (
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Success Modal screen */}
      {wizardState === 'success' && form && (
        <div className="py-4 space-y-6 text-center">
          <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-xs border border-emerald-100">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          
          <div className="space-y-1">
            <h3 className="text-sm font-black text-slate-900">Form Deployed Successfully</h3>
            <p className="text-xs text-slate-400 font-medium">
              Anonymous response collection slug is now active.
            </p>
          </div>

          {/* Copy Public Link box */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 flex items-center justify-between space-x-2">
            <span className="text-[10px] font-mono text-slate-600 truncate text-left flex-1 select-all">
              {window.location.origin}/public-form/{publishedData?.public_slug || form.slug}
            </span>
            <button
              onClick={copyPublicLink}
              className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-500 shrink-0 shadow-3xs"
              title="Copy link"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center space-x-2 pt-2 border-t border-slate-100">
            <Button
              variant="outline"
              className="flex-1 text-xs font-bold py-2.5 flex items-center justify-center space-x-1.5"
              onClick={() => {
                const slug = publishedData?.public_slug || form.slug;
                if (slug) {
                  window.open(`/public-form/${slug}`, '_blank');
                }
              }}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open Public Form</span>
            </Button>
            <Button
              className="flex-1 text-xs font-bold py-2.5 bg-slate-900 hover:bg-slate-800 text-white"
              onClick={onClose}
            >
              Done
            </Button>
          </div>
        </div>
      )}

      {/* Individual Fix Preview modal overlay */}
      {previewRec && (
        <Modal
          isOpen={true}
          onClose={() => setPreviewRec(null)}
          title={`Confirm AI Fix Preview`}
        >
          <div className="space-y-4 text-left">
            <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 space-y-3 text-[10px] font-medium leading-relaxed">
              <p className="text-slate-800"><strong>Problem Statement:</strong> {previewRec.reason}</p>
              <p className="text-slate-800"><strong>AI Action Proposal:</strong> {previewRec.suggested_fix}</p>
              
              {/* Preview Comparison Side-by-Side Panel */}
              <div className="grid grid-cols-2 gap-4 mt-2">
                <div className="border border-rose-150 bg-rose-50/30 p-2.5 rounded-xl space-y-1">
                  <p className="text-[9px] font-black text-rose-700 uppercase tracking-wide">Current Config</p>
                  {previewRec.action_data?.fix_type === 'add_options' && <p className="text-slate-450 italic">No select options configured</p>}
                  {previewRec.action_data?.fix_type === 'apply_metadata' && <p className="text-slate-450 italic">Missing placeholders / properties</p>}
                  {previewRec.action_data?.fix_type === 'add_field' && <p className="text-slate-450 italic">Field does not exist</p>}
                  {previewRec.action_data?.fix_type === 'add_workflow' && <p className="text-slate-450 italic">No workflow routing steps</p>}
                </div>
                <div className="border border-emerald-150 bg-emerald-50/30 p-2.5 rounded-xl space-y-1">
                  <p className="text-[9px] font-black text-emerald-700 uppercase tracking-wide">New Config</p>
                  
                  {previewRec.action_data?.fix_type === 'add_options' && (
                    <div className="space-y-1">
                      <p className="font-extrabold text-[9px] text-emerald-800">Intelligent Options:</p>
                      {previewRec.action_data.options.map((o: any, idx: number) => (
                        <p key={idx} className="font-mono text-[8px] text-slate-650">• {o.label} ({o.value})</p>
                      ))}
                    </div>
                  )}

                  {previewRec.action_data?.fix_type === 'apply_metadata' && (
                    <div className="space-y-0.5">
                      {previewRec.action_data.updates.map((up: any, idx: number) => (
                        <div key={idx} className="text-[9px]">
                          {up.placeholder && <p>• placeholder: "{up.placeholder}"</p>}
                          {up.is_required !== undefined && <p>• required: {up.is_required ? 'true' : 'false'}</p>}
                        </div>
                      ))}
                    </div>
                  )}

                  {previewRec.action_data?.fix_type === 'add_field' && (
                    <div className="text-[9px]">
                      <p>• Add field: <strong>{previewRec.action_data.action_data.label}</strong></p>
                      <p>• Type: {previewRec.action_data.action_data.field_type}</p>
                    </div>
                  )}

                  {previewRec.action_data?.fix_type === 'add_workflow' && (
                    <div className="space-y-0.5">
                      {previewRec.action_data.steps.map((s: any, idx: number) => (
                        <p key={idx} className="text-[8px]">• {s.name} ({s.assigned_to_role})</p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-2 border-t border-slate-100 pt-3">
              <Button variant="outline" className="text-xs font-bold" onClick={() => setPreviewRec(null)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  handleApplyFix(previewRec);
                  setPreviewRec(null);
                }}
                className="bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs h-9 px-4 rounded-xl"
              >
                Confirm and Apply Fix
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Resolve All combined preview modal */}
      {isCombinedFixPreviewOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsCombinedFixPreviewOpen(false)}
          title={`Preview Combined AI Blueprint Fixes`}
        >
          <div className="space-y-4 text-left">
            <p className="text-xs text-slate-500 font-medium">
              AI has generated a combined blueprint to resolve all fixable issues. Please review before applying.
            </p>

            <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 space-y-3 max-h-[250px] overflow-y-auto">
              {[...criticalIssues, ...warnings, ...recommendations].filter(r => !!r.action_data).map((rec: AIRecommendation, idx: number) => (
                <div key={idx} className="border-b border-slate-200/60 pb-2.5 last:border-0 last:pb-0 space-y-1">
                  <h6 className="text-[10px] font-black text-indigo-750 flex items-center">
                    <Sparkles className="h-3 w-3 mr-1 text-amber-500 fill-amber-500 shrink-0" />
                    <span>{rec.field_label ? `${rec.field_label}: ${rec.problem}` : rec.problem}</span>
                  </h6>
                  <p className="text-[9px] text-slate-500 font-medium">{rec.suggested_fix}</p>
                </div>
              ))}
            </div>

            <div className="flex justify-end space-x-2 border-t border-slate-100 pt-3">
              <Button variant="outline" className="text-xs font-bold" onClick={() => setIsCombinedFixPreviewOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  const fixes = [...criticalIssues, ...warnings, ...recommendations].filter(r => !!r.action_data);
                  handleResolveAll(fixes);
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs h-9 px-4 rounded-xl flex items-center"
                disabled={isApplyingAll}
              >
                {isApplyingAll ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                    <span>Applying...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                    <span>Approve and Apply</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );

  if (inline) {
    if (!isOpen) return null;
    return (
      <div className="w-full h-full flex flex-col items-center justify-start bg-slate-50/50 py-12 overflow-y-auto">
        <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-2xl text-left animate-in fade-in zoom-in-95 duration-150">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
          </div>
          <div className="p-6">
            {content}
          </div>
        </div>
      </div>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      {content}
    </Modal>
  );
};
export default PublishDialog;
