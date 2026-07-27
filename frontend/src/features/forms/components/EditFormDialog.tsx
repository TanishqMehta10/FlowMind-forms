import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { FormData } from '../../../services/forms.service';
import { formsService } from '../../../services/forms.service';
import { Modal } from '../../../components/ui/modal';
import { Input } from '../../../components/ui/input';
import { Button } from '../../../components/ui/button';

interface EditFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  form: FormData | null;
}

import { useToastStore } from '../../../store/useToastStore';

export const EditFormDialog: React.FC<EditFormDialogProps> = ({ isOpen, onClose, form }) => {
  const { register, handleSubmit, reset, formState: { errors } } = useForm();
  const [apiError, setApiError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { addToast } = useToastStore();

  useEffect(() => {
    if (form) {
      reset({
        title: form.title,
        description: form.description || '',
      });
    }
  }, [form, reset]);

  const mutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => formsService.updateForm(id, data),
    onSuccess: () => {
      addToast({ type: 'success', title: 'Form updated successfully' });
      queryClient.invalidateQueries({ queryKey: ['forms'] });
      onClose();
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || err.response?.data?.detail || 'Failed to update form.';
      setApiError(typeof msg === 'string' ? msg : JSON.stringify(msg));
      addToast({ type: 'error', title: 'Failed to update form', description: typeof msg === 'string' ? msg : 'Error occurred' });
    },
  });

  const onSubmit = (data: any) => {
    if (!form) return;
    setApiError(null);
    mutation.mutate({ id: form.id, data });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Form Details">
      {apiError && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-600 font-medium">
          {apiError}
        </div>
      )}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Form Title"
          placeholder="e.g. Purchase Request Form"
          error={errors.title?.message as string}
          {...register('title', { required: 'Form title is required' })}
        />

        <div className="w-full text-left">
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Description
          </label>
          <textarea
            placeholder="Describe what this form is used for..."
            rows={3}
            className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors"
            {...register('description')}
          />
        </div>

        <div className="flex justify-end space-x-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
};
export default EditFormDialog;
