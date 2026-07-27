import React from 'react';
import type { FieldData } from '../../../services/fields.service';
import { Modal } from '../../../components/ui/modal';
import { Button } from '../../../components/ui/button';

interface DuplicateFieldDialogProps {
  isOpen: boolean;
  onClose: () => void;
  field: FieldData | null;
  onConfirm: () => void;
  isPending: boolean;
}

export const DuplicateFieldDialog: React.FC<DuplicateFieldDialogProps> = ({
  isOpen,
  onClose,
  field,
  onConfirm,
  isPending,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Duplicate Form Field">
      <div className="space-y-4 text-left">
        <p className="text-sm text-slate-600">
          This will create a new copy of the field <span className="font-semibold text-slate-900">"{field?.label}"</span> with identical properties and options.
        </p>
        <div className="flex justify-end space-x-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={onConfirm} isLoading={isPending}>
            Duplicate Field
          </Button>
        </div>
      </div>
    </Modal>
  );
};
export default DuplicateFieldDialog;
