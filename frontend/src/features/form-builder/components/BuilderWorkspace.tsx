import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formsService } from '../../../services/forms.service';
import { fieldsService } from '../../../services/fields.service';
import type { FieldData } from '../../../services/fields.service';
import { workflowsService } from '../../../services/workflows.service';
import { useBuilderStore } from '../../../store/useBuilderStore';
import { useWorkflowStore } from '../../../store/useWorkflowStore';
import { FieldToolbox } from './FieldToolbox';
import { FieldCanvas } from './FieldCanvas';
import { PropertiesPanel } from './PropertiesPanel';
import { RulesPanel } from './RulesPanel';
import { BuilderToolbar } from './BuilderToolbar';
import { DuplicateFieldDialog } from './DuplicateFieldDialog';
import { UnsavedChangesDialog } from './UnsavedChangesDialog';
import { Card, CardContent } from '../../../components/ui/card';
import { AICopilotPanel } from '../../../components/ai/AICopilotPanel';
import { WorkflowBuilderWorkspace } from '../../workflow-builder/components/WorkflowBuilderWorkspace';
import { PublishDialog } from '../../forms/components/PublishDialog';
import { EditFormDialog } from '../../forms/components/EditFormDialog';

export const BuilderWorkspace: React.FC = () => {
  const { id: formIdStr } = useParams();
  const formId = Number(formIdStr);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    activeVersion,
    selectedField,
    draftField,
    isPropertiesExpanded,
    setSelectedField,
    setActiveVersion,
    togglePropertiesExpanded,
  } = useBuilderStore();

  // Tab switching state for right sidebar
  const [activeRightTab, setActiveRightTab] = useState<'properties' | 'rules'>('properties');
  const [searchParams, setSearchParams] = useSearchParams();
  const activeBuilderStep = (searchParams.get('step') as 'form' | 'workflow' | 'publish') || 'form';
  const { pendingUpdates, clearPendingUpdates } = useWorkflowStore();

  const [duplicatingField, setDuplicatingField] = useState<FieldData | null>(null);
  const [unsavedWarningOpen, setUnsavedWarningOpen] = useState(false);
  const [analyzerOpen, setAnalyzerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isSavingGlobal, setIsSavingGlobal] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<'back' | 'publish' | null>(null);

  // Compare draft vs selection to flag unsaved states
  const hasUnsavedFormChanges = JSON.stringify(selectedField) !== JSON.stringify(draftField);
  const hasUnsavedWorkflowChanges = Object.keys(pendingUpdates).length > 0;
  const isDirty = hasUnsavedFormChanges || hasUnsavedWorkflowChanges;

  const setActiveBuilderStep = (step: 'form' | 'workflow' | 'publish') => {
    if (step === 'publish' && isDirty) {
      setPendingNavigation('publish');
      setUnsavedWarningOpen(true);
      return;
    }
    setSearchParams(prev => {
      prev.set('step', step);
      return prev;
    }, { replace: true });
  };

  // Reset builder store state on mount and unmount to prevent stale state from leaking across forms
  useEffect(() => {
    setSelectedField(null);
    setActiveVersion(null);
    return () => {
      setSelectedField(null);
      setActiveVersion(null);
    };
  }, [setSelectedField, setActiveVersion]);

  // Warn before browser tab reload or close
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes in the editor. Leave anyway?';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Fetch Form
  const formQuery = useQuery({
    queryKey: ['forms', formId],
    queryFn: () => formsService.getForm(formId),
    enabled: !isNaN(formId),
  });

  // Fetch Versions
  const versionsQuery = useQuery({
    queryKey: ['form-versions', formId],
    queryFn: () => formsService.getFormVersions(formId),
    enabled: !isNaN(formId),
  });

  // Create Version Mutation (Auto-generate version 1 if none exist)
  const createVersionMutation = useMutation({
    mutationFn: ({ formId, versionNumber }: { formId: number; versionNumber: number }) =>
      formsService.createFormVersion(formId, { version_number: versionNumber }),
    onSuccess: (newVersion) => {
      setActiveVersion(newVersion);
      queryClient.invalidateQueries({ queryKey: ['form-versions', formId] });
    },
  });

  useEffect(() => {
    if (versionsQuery.data) {
      if (versionsQuery.data.length === 0) {
        createVersionMutation.mutate({ formId, versionNumber: 1 });
      } else {
        const latest = versionsQuery.data[versionsQuery.data.length - 1];
        if (!activeVersion || activeVersion.id !== latest.id) {
          setActiveVersion(latest);
        }
      }
    }
  }, [versionsQuery.data, formId, createVersionMutation, setActiveVersion, activeVersion]);

  // Fetch Fields
  const fieldsQuery = useQuery({
    queryKey: ['fields', activeVersion?.id],
    queryFn: () => fieldsService.getFields(activeVersion!.id),
    enabled: !!activeVersion,
  });

  const fields = useMemo(() => fieldsQuery.data || [], [fieldsQuery.data]);

  // Mutations
  const createFieldMutation = useMutation({
    mutationFn: (data: any) => fieldsService.createField(activeVersion!.id, data),
    onSuccess: (newField) => {
      queryClient.invalidateQueries({ queryKey: ['fields', activeVersion?.id] });
      setSelectedField(newField);
      setDuplicatingField(null);
    },
  });

  const updateFieldMutation = useMutation({
    mutationFn: ({ fieldId, data }: { fieldId: number; data: any }) =>
      fieldsService.updateField(fieldId, data),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['fields', activeVersion?.id] });
      setSelectedField(updated);
    },
  });

  const deleteFieldMutation = useMutation({
    mutationFn: fieldsService.deleteField,
    onSuccess: (_, deletedId) => {
      queryClient.invalidateQueries({ queryKey: ['fields', activeVersion?.id] });
      if (selectedField?.id === deletedId) {
        setSelectedField(null);
      }
    },
  });

  const handleAddField = (type: string, label: string) => {
    if (!activeVersion) return;
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const key = `key_${type}_${suffix}`;

    createFieldMutation.mutate({
      label,
      field_key: key,
      field_type: type,
      sort_order: fields.length + 1,
      is_required: false,
      placeholder: '',
      default_value: '',
      help_text: '',
    });
  };

  const handleSaveField = useCallback((draft: FieldData) => {
    updateFieldMutation.mutate({
      fieldId: draft.id,
      data: {
        label: draft.label,
        field_key: draft.field_key,
        field_type: draft.field_type,
        placeholder: draft.placeholder,
        default_value: draft.default_value,
        help_text: draft.help_text,
        sort_order: draft.sort_order,
        is_required: draft.is_required,
      },
    });
  }, [updateFieldMutation]);

  const handleDeleteField = useCallback((fieldId: number) => {
    deleteFieldMutation.mutate(fieldId);
  }, [deleteFieldMutation]);

  const handleConfirmDuplicate = () => {
    if (!activeVersion || !duplicatingField) return;
    const suffix = Math.floor(1000 + Math.random() * 9000);
    createFieldMutation.mutate({
      label: `${duplicatingField.label} (Copy)`,
      field_key: `${duplicatingField.field_key}_copy_${suffix}`,
      field_type: duplicatingField.field_type,
      placeholder: duplicatingField.placeholder,
      default_value: duplicatingField.default_value,
      help_text: duplicatingField.help_text,
      sort_order: fields.length + 1,
      is_required: duplicatingField.is_required,
    });
  };

  const handleReorderFields = async (draggedId: number, targetId: number) => {
    if (!activeVersion) return;
    const draggedField = fields.find((f) => f.id === draggedId);
    const targetField = fields.find((f) => f.id === targetId);

    if (draggedField && targetField) {
      const oldOrder = draggedField.sort_order;
      // Optimistic swap
      const updatedDragged = { ...draggedField, sort_order: targetField.sort_order };
      const updatedTarget = { ...targetField, sort_order: oldOrder };

      await fieldsService.updateField(draggedId, updatedDragged);
      await fieldsService.updateField(targetId, updatedTarget);
      queryClient.invalidateQueries({ queryKey: ['fields', activeVersion.id] });
    }
  };

  const handleBackNavigation = () => {
    if (isDirty) {
      setPendingNavigation('back');
      setUnsavedWarningOpen(true);
    } else {
      navigate('/forms');
    }
  };

  const handleGlobalSave = async () => {
    setIsSavingGlobal(true);
    try {
      if (hasUnsavedFormChanges && draftField) {
        await fieldsService.updateField(draftField.id, draftField);
        queryClient.invalidateQueries({ queryKey: ['fields'] });
      }
      if (hasUnsavedWorkflowChanges) {
        const updates = Object.values(pendingUpdates);
        await Promise.all(
          updates.map((draft) => workflowsService.updateStep(draft.id!, draft))
        );
        clearPendingUpdates();
        queryClient.invalidateQueries({ queryKey: ['workflow-steps'] });
      }
      setUnsavedWarningOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingGlobal(false);
    }
  };

  // Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement;
      const isInput =
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.getAttribute('contenteditable') === 'true');

      if (isInput) {
        if (e.key === 's' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          if (draftField) handleSaveField(draftField);
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          setSelectedField(null);
          if (active instanceof HTMLElement) active.blur();
        }
        return;
      }

      if (e.key === 'Escape') {
        setSelectedField(null);
      }
      if (e.key === 'Delete' && selectedField) {
        handleDeleteField(selectedField.id);
      }
      if (e.key === 's' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        if (draftField) handleSaveField(draftField);
      }
      if (e.key === 'd' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        if (selectedField) setDuplicatingField(selectedField);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedField, draftField, fields, handleSaveField, handleDeleteField, setSelectedField]);

  const isWorkspaceLoading = formQuery.isLoading || versionsQuery.isLoading || fieldsQuery.isLoading;

  if (isWorkspaceLoading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center text-slate-500">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900 mb-4" />
        <span>Loading Form Builder workspace...</span>
      </div>
    );
  }

  if (formQuery.isError) {
    return (
      <Card className="border-rose-200 bg-rose-50 text-left">
        <CardContent className="p-5 text-rose-700 font-medium text-sm text-center">
          Error loading builder workspace. Please check the URL and backend connectivity.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden">
      {/* Workspace Header Toolbar */}
      <BuilderToolbar
        formTitle={formQuery.data?.title || 'Form Editor'}
        versionNumber={activeVersion?.version_number || null}
        isPublished={formQuery.data?.is_published || false}
        isPropertiesExpanded={isPropertiesExpanded}
        onToggleProperties={togglePropertiesExpanded}
        hasUnsavedChanges={isDirty}
        onSaveClick={handleGlobalSave}
        isSaving={isSavingGlobal}
        onBackClick={handleBackNavigation}
        activeTab={activeRightTab}
        onTabChange={setActiveRightTab}
        onSettingsClick={() => setSettingsOpen(true)}
        onAnalyzeClick={() => setAnalyzerOpen(true)}
        activeBuilderStep={activeBuilderStep}
        onBuilderStepChange={setActiveBuilderStep}
      />

      {/* Builder Step 1: Form Schema */}
      {activeBuilderStep === 'form' && (
        <div className="flex-1 flex overflow-hidden">
          {/* Left toolbox */}
          <FieldToolbox
            onAddField={handleAddField}
            disabled={createFieldMutation.isPending}
          />

          {/* Center canvas */}
          <FieldCanvas
            fields={fields}
            selectedFieldId={selectedField?.id || null}
            onSelectField={(f) => {
              setSelectedField(f);
              setActiveRightTab('properties'); // auto-focus properties tab
            }}
            onDeleteField={handleDeleteField}
            onDuplicateField={setDuplicatingField}
            onReorderFields={handleReorderFields}
          />

          {/* Right properties / rules panel (collapsible) */}
          {isPropertiesExpanded && (
            <>
              {activeRightTab === 'properties' ? (
                <PropertiesPanel
                  onSaveField={handleSaveField}
                  isSaving={updateFieldMutation.isPending}
                />
              ) : (
                <RulesPanel fields={fields} />
              )}
            </>
          )}
        </div>
      )}

      {/* Builder Step 2: Workflow Pipeline */}
      {activeBuilderStep === 'workflow' && (
        <WorkflowBuilderWorkspace />
      )}

      {/* Builder Step 3: Publish Preview */}
      {activeBuilderStep === 'publish' && (
        <div className="flex-1 flex overflow-hidden relative">
          <PublishDialog
            isOpen={true}
            onClose={() => setActiveBuilderStep('workflow')}
            form={formQuery.data || null}
            inline={true}
          />
        </div>
      )}

      {/* Duplication confirmation Dialog */}
      <DuplicateFieldDialog
        isOpen={!!duplicatingField}
        onClose={() => setDuplicatingField(null)}
        field={duplicatingField}
        onConfirm={handleConfirmDuplicate}
        isPending={createFieldMutation.isPending}
      />

      {/* Unsaved changes Dialog warning */}
      <UnsavedChangesDialog
        isOpen={unsavedWarningOpen}
        onClose={() => setUnsavedWarningOpen(false)}
        onDiscard={() => {
          setSelectedField(null);
          clearPendingUpdates();
          setUnsavedWarningOpen(false);
          if (pendingNavigation === 'publish') {
            setSearchParams({ step: 'publish' });
          } else if (pendingNavigation === 'back') {
            navigate('/forms');
          }
          setPendingNavigation(null);
        }}
        onSave={async () => {
          await handleGlobalSave();
          if (pendingNavigation === 'publish') {
            setSearchParams({ step: 'publish' });
          } else if (pendingNavigation === 'back') {
            navigate('/forms');
          }
          setPendingNavigation(null);
        }}
        isSaving={isSavingGlobal}
      />

      {/* Form Settings Dialog */}
      <EditFormDialog
        isOpen={settingsOpen}
        onClose={() => {
          setSettingsOpen(false);
          queryClient.invalidateQueries({ queryKey: ['forms', formId] });
        }}
        form={formQuery.data || null}
      />

      {activeVersion && (
        <AICopilotPanel
          formId={formId}
          activeVersionId={activeVersion.id}
          isOpen={analyzerOpen}
          onClose={() => setAnalyzerOpen(false)}
        />
      )}
    </div>
  );
};
export default BuilderWorkspace;
