import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { FormData } from '../../../services/forms.service';
import { formsService } from '../../../services/forms.service';
import { Modal } from '../../../components/ui/modal';
import { Button } from '../../../components/ui/button';

interface DeleteFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  form: FormData | null;
}

import { useToastStore } from '../../../store/useToastStore';

export const DeleteFormDialog: React.FC<DeleteFormDialogProps> = ({ isOpen, onClose, form }) => {
  const [apiError, setApiError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { addToast } = useToastStore();

  const mutation = useMutation({
    mutationFn: formsService.deleteForm,
    onSuccess: () => {
      addToast({ type: 'success', title: 'Form deleted successfully' });
      queryClient.invalidateQueries({ queryKey: ['forms'] });
      onClose();
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || err.response?.data?.detail || 'Failed to delete form.';
      setApiError(typeof msg === 'string' ? msg : JSON.stringify(msg));
      addToast({ type: 'error', title: 'Failed to delete form', description: typeof msg === 'string' ? msg : 'Error occurred' });
    },
  });

  const handleDelete = () => {
    if (!form) return;
    setApiError(null);
    mutation.mutate(form.id);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Delete Form">
      {apiError && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-600 font-medium">
          {apiError}
        </div>
      )}
      <div className="space-y-4 text-left">
        <p className="text-sm text-slate-600">
          Are you sure you want to delete <span className="font-semibold text-slate-900">"{form?.title}"</span>?
          This action is permanent and cannot be undone. All fields and steps will be deleted.
        </p>

        <div className="flex justify-end space-x-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete} isLoading={mutation.isPending}>
            Delete Form
          </Button>
        </div>
      </div>
    </Modal>
  );
};
export default DeleteFormDialog;
