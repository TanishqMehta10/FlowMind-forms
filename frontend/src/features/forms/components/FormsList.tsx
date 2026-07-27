import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { FormData } from '../../../services/forms.service';
import { formsService } from '../../../services/forms.service';
import { SearchBar } from './SearchBar';
import { FilterDropdown } from './FilterDropdown';
import { FormsTable } from './FormsTable';
import { FormCard } from './FormCard';
import { CreateFormDialog } from './CreateFormDialog';
import { DeleteFormDialog } from './DeleteFormDialog';
import { PublishDialog } from './PublishDialog';
import { Button } from '../../../components/ui/button';
import { Card, CardContent } from '../../../components/ui/card';
import { Plus, ListFilter, Clipboard } from 'lucide-react';
import { Pagination } from '../../../components/ui/pagination';
import { useToastStore } from '../../../store/useToastStore';
import { FlowMindAssistant } from '../../ai-copilot/components/FlowMindAssistant';
import { BlueprintPreview } from '../../ai-copilot/components/BlueprintPreview';
import type { AIBlueprint } from '../../../services/flowmind.service';
import { flowmindService } from '../../../services/flowmind.service';

export const FormsList: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [page, setPage] = useState(1);
  const limit = 10;

  const queryClient = useQueryClient();
  const { addToast } = useToastStore();

  // FlowMind AI generated blueprint state
  const [activeBlueprint, setActiveBlueprint] = useState<AIBlueprint | null>(null);
  const [activeBlueprintId, setActiveBlueprintId] = useState<number | null>(null);
  const [isCommittingBlueprint, setIsCommittingBlueprint] = useState(false);

  // Dialog open triggers
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);

  // Active form focus trackers
  const [focusedForm, setFocusedForm] = useState<FormData | null>(null);

  // Query forms
  const { data, isLoading, isError } = useQuery({
    queryKey: ['forms', page, searchQuery, filterStatus],
    queryFn: () => formsService.getForms({
      page,
      limit,
      search: searchQuery || undefined,
      status: filterStatus !== 'all' ? filterStatus : undefined,
    }),
  });

  const forms = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / limit);

  const archiveMutation = useMutation({
    mutationFn: (formId: number) => formsService.archiveForm(formId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forms'] });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: (formId: number) => formsService.restoreForm(formId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forms'] });
    },
  });

  const handleDeleteClick = (form: FormData) => {
    setFocusedForm(form);
    setDeleteOpen(true);
  };

  const handlePublishClick = (form: FormData) => {
    setFocusedForm(form);
    setPublishOpen(true);
  };

  const handleArchive = (form: FormData) => {
    archiveMutation.mutate(form.id);
  };

  const handleRestore = (form: FormData) => {
    restoreMutation.mutate(form.id);
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setPage(1); // Reset to page 1 on search
  };

  const handleFilterChange = (val: string) => {
    setFilterStatus(val);
    setPage(1); // Reset to page 1 on filter
  };

  const handleCommitBlueprint = async (finalized: AIBlueprint) => {
    setIsCommittingBlueprint(true);
    try {
      await flowmindService.commitBlueprint(finalized, activeBlueprintId || undefined);
      addToast({ type: 'success', title: 'Process Built Successfully!', description: 'Your AI form and workflow are now live in the system.' });
      setActiveBlueprint(null);
      setActiveBlueprintId(null);
      queryClient.invalidateQueries({ queryKey: ['forms'] });
    } catch (e: any) {
      console.error(e);
      addToast({ type: 'error', title: 'Commit Failed', description: e.response?.data?.message || 'Error committing blueprint.' });
    } finally {
      setIsCommittingBlueprint(false);
    }
  };

  const handleCancelBlueprint = () => {
    setActiveBlueprint(null);
    setActiveBlueprintId(null);
  };

  // If viewing the preview screen for a generated FlowMind blueprint
  if (activeBlueprint) {
    return (
      <div className="space-y-6 text-left">
        <BlueprintPreview
          blueprint={activeBlueprint}
          blueprintId={activeBlueprintId || undefined}
          onCommit={handleCommitBlueprint}
          onCancel={handleCancelBlueprint}
          isPending={isCommittingBlueprint}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left relative">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 m-0 font-display">Forms</h1>
          <p className="text-sm text-slate-500 mt-1">Create, configure, and publish dynamic templates.</p>
        </div>
        <div>
          <Button onClick={() => setCreateOpen(true)} className="flex items-center space-x-2 w-full sm:w-auto bg-slate-900 text-white hover:bg-slate-800">
            <Plus className="h-4 w-4" />
            <span>Create Form</span>
          </Button>
        </div>
      </div>

      {/* Filters & Control bar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <SearchBar value={searchQuery} onChange={handleSearchChange} />
        <div className="flex items-center space-x-2">
          <ListFilter className="h-4 w-4 text-slate-400" />
          <FilterDropdown value={filterStatus} onChange={handleFilterChange} />
        </div>
      </div>

      {/* Main Grid display */}
      {isLoading ? (
        <Card className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-10 bg-slate-200 rounded w-full" />
            <div className="h-10 bg-slate-200 rounded w-full" />
            <div className="h-10 bg-slate-200 rounded w-full" />
          </div>
        </Card>
      ) : isError ? (
        <Card className="border-rose-200 bg-rose-50">
          <CardContent className="p-5 text-rose-700 font-medium text-sm text-center">
            Error loading forms from backend. Please verify your connection status and reload.
          </CardContent>
        </Card>
      ) : forms.length === 0 ? (
        <Card className="py-12 border-dashed border-slate-200">
          <div className="flex flex-col items-center justify-center text-center">
            <div className="h-12 w-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
              <Clipboard className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">No forms found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              Try adjusting your search criteria, filter configuration, or click Create Form to begin.
            </p>
          </div>
        </Card>
      ) : (
        <>
          {/* Desktop Table View */}
          <FormsTable
            forms={forms}
            onDelete={handleDeleteClick}
            onPublishToggle={handlePublishClick}
            onArchive={handleArchive}
            onRestore={handleRestore}
          />

          {/* Mobile Grid Cards View */}
          <div className="grid grid-cols-1 gap-4 md:hidden">
            {forms.map((form) => (
              <FormCard
                key={form.id}
                form={form}
                onDelete={handleDeleteClick}
                onPublishToggle={handlePublishClick}
                onArchive={handleArchive}
                onRestore={handleRestore}
              />
            ))}
          </div>

          {/* Pagination Controls */}
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Floating FlowMind Assistant widget */}
      <FlowMindAssistant
        onBlueprintGenerated={(blueprint, id) => {
          setActiveBlueprint(blueprint);
          setActiveBlueprintId(id);
        }}
      />

      {/* Operations Dialog Modals */}
      <CreateFormDialog
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
      />

      <DeleteFormDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        form={focusedForm}
      />

      <PublishDialog
        isOpen={publishOpen}
        onClose={() => setPublishOpen(false)}
        form={focusedForm}
      />
    </div>
  );
};
export default FormsList;
