import React from 'react';
import { Modal } from '../../../components/ui/modal';
import { Button } from '../../../components/ui/button';

interface UnsavedChangesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onDiscard: () => void;
  onSave: () => void;
  isSaving: boolean;
}

export const UnsavedChangesDialog: React.FC<UnsavedChangesDialogProps> = ({
  isOpen,
  onClose,
  onDiscard,
  onSave,
  isSaving,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Unsaved Field Changes">
      <div className="space-y-4 text-left">
        <p className="text-sm text-slate-600">
          You have unsaved changes in the field properties editor panel. If you leave now, these edits will be discarded.
        </p>
        <div className="flex justify-end space-x-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onDiscard} disabled={isSaving}>
            Discard Changes
          </Button>
          <Button onClick={onSave} isLoading={isSaving}>
            Save Changes
          </Button>
        </div>
      </div>
    </Modal>
  );
};
export default UnsavedChangesDialog;
