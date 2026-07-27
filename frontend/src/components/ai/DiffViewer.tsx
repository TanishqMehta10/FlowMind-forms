import React from 'react';
import { PlusCircle, MinusCircle, Edit, Sparkles, X } from 'lucide-react';

interface DiffViewerProps {
  diff: {
    added_fields?: any[];
    updated_fields?: any[];
    deleted_fields?: any[];
    workflow_changes?: any[];
    validation_changes?: any[];
  };
  onClose: () => void;
}

export const DiffViewer: React.FC<DiffViewerProps> = ({ diff, onClose }) => {
  const hasAdded = (diff.added_fields?.length || 0) > 0;
  const hasUpdated = (diff.updated_fields?.length || 0) > 0;
  const hasDeleted = (diff.deleted_fields?.length || 0) > 0;
  const hasWorkflow = (diff.workflow_changes?.length || 0) > 0;
  const hasValidation = (diff.validation_changes?.length || 0) > 0;
  const hasChanges = hasAdded || hasUpdated || hasDeleted || hasWorkflow || hasValidation;

  return (
    <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs z-50 flex items-end justify-center">
      <div className="w-full bg-white rounded-t-3xl p-6 space-y-4 animate-slideUp text-left max-h-[85%] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h4 className="text-sm font-black flex items-center">
            <Sparkles className="h-5 w-5 text-indigo-650 mr-2" />
            Proposed Modifications Preview
          </h4>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400">
            <X className="h-5 w-5" />
          </button>
        </div>

        {!hasChanges ? (
          <p className="text-xs text-slate-500 text-center py-6 font-semibold">
            No modifications proposed. The form already matches this specification.
          </p>
        ) : (
          <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1">
            {/* Added Fields */}
            {hasAdded && (
              <div className="space-y-2">
                <span className="text-[10px] font-black uppercase text-emerald-600 flex items-center">
                  <PlusCircle className="h-4 w-4 mr-1.5 shrink-0" />
                  Added Fields ({diff.added_fields?.length})
                </span>
                <div className="border border-emerald-100 bg-emerald-50/20 rounded-2xl p-3 space-y-2">
                  {diff.added_fields?.map((f, idx) => (
                    <div key={idx} className="flex justify-between items-center text-[10px] border-b border-emerald-100/55 last:border-b-0 pb-1.5 last:pb-0">
                      <div className="text-left">
                        <p className="font-extrabold text-slate-800">{f.label}</p>
                        <p className="text-[9px] text-slate-450 font-mono">key: {f.field_key}</p>
                      </div>
                      <span className="text-[8px] font-black uppercase bg-emerald-100/70 border border-emerald-250 text-emerald-800 px-2 py-0.5 rounded-full">
                        {f.field_type}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Updated Fields */}
            {hasUpdated && (
              <div className="space-y-2">
                <span className="text-[10px] font-black uppercase text-amber-600 flex items-center">
                  <Edit className="h-4 w-4 mr-1.5 shrink-0" />
                  Updated Fields ({diff.updated_fields?.length})
                </span>
                <div className="border border-amber-100 bg-amber-50/15 rounded-2xl p-3 space-y-2">
                  {diff.updated_fields?.map((f, idx) => (
                    <div key={idx} className="text-[10px] border-b border-amber-100/40 last:border-b-0 pb-2 last:pb-0 space-y-1">
                      <div className="flex justify-between">
                        <span className="font-extrabold text-slate-800">{f.label}</span>
                        <span className="text-[9px] text-slate-450 font-mono">key: {f.field_key}</span>
                      </div>
                      <div className="pl-3 border-l border-amber-250 text-[9px] space-y-0.5 text-slate-650">
                        {Object.entries(f.changes || {}).map(([attr, change]: any) => (
                          <p key={attr}>
                            Change <strong className="text-slate-850 font-semibold">{attr}</strong>: 
                            <span className="line-through text-rose-500 mx-1">"{String(change.old)}"</span> → 
                            <span className="text-emerald-600 ml-1">"{String(change.new)}"</span>
                          </p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Deleted Fields */}
            {hasDeleted && (
              <div className="space-y-2">
                <span className="text-[10px] font-black uppercase text-rose-600 flex items-center">
                  <MinusCircle className="h-4 w-4 mr-1.5 shrink-0" />
                  Deleted Fields ({diff.deleted_fields?.length})
                </span>
                <div className="border border-rose-100 bg-rose-50/20 rounded-2xl p-3 space-y-2">
                  {diff.deleted_fields?.map((f, idx) => (
                    <div key={idx} className="flex justify-between items-center text-[10px] border-b border-rose-100/40 last:border-b-0 pb-1.5 last:pb-0">
                      <span className="font-extrabold text-slate-800">{f.label}</span>
                      <span className="text-[9px] text-slate-450 font-mono">key: {f.field_key}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Workflow Changes */}
            {hasWorkflow && (
              <div className="space-y-2">
                <span className="text-[10px] font-black uppercase text-indigo-600 flex items-center">
                  <Sparkles className="h-4 w-4 mr-1.5 shrink-0" />
                  Workflow Steps Updates
                </span>
                <div className="border border-indigo-150 bg-indigo-50/20 rounded-2xl p-3 space-y-1.5">
                  {diff.workflow_changes?.map((w, idx) => (
                    <div key={idx} className="text-[9px] text-slate-700 flex justify-between">
                      <span>Step <strong>{w.step_name}</strong></span>
                      <span className="font-bold text-indigo-700 uppercase">{w.change_type.replace('_', ' ')}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
export default DiffViewer;
