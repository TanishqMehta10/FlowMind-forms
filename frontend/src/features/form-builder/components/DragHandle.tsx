import React from 'react';
import { GripVertical } from 'lucide-react';

export const DragHandle: React.FC = () => {
  return (
    <div className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-grab active:cursor-grabbing shrink-0">
      <GripVertical className="h-4 w-4" />
    </div>
  );
};
export default DragHandle;
