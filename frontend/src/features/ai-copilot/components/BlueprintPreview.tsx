import React, { useState } from 'react';
import type { AIBlueprint } from '../../../services/flowmind.service';
import { Button } from '../../../components/ui/button';
import { Card, CardContent } from '../../../components/ui/card';
import { Edit3, Trash2, Plus, Info, ShieldAlert, Cpu, Layers, GitFork } from 'lucide-react';

interface BlueprintPreviewProps {
  blueprint: AIBlueprint;
  blueprintId?: number;
  onCommit: (finalized: AIBlueprint) => void;
  onCancel: () => void;
  isPending: boolean;
}

export const BlueprintPreview: React.FC<BlueprintPreviewProps> = ({
  blueprint: initialBlueprint,
  onCommit,
  onCancel,
  isPending,
}) => {
  const [blueprint, setBlueprint] = useState<AIBlueprint>({ ...initialBlueprint });
  const [showExplanation, setShowExplanation] = useState(false);
  const [editingFieldId, setEditingFieldId] = useState<number | null>(null);
  const [editLabel, setEditLabel] = useState('');

  const summary = {
    fields: blueprint.fields.length,
    steps: blueprint.workflow?.steps.length || 0,
    rules: blueprint.rules.length,
  };

  const handleUpdateField = (index: number) => {
    const updated = { ...blueprint };
    updated.fields[index].label = editLabel;
    setBlueprint(updated);
    setEditingFieldId(null);
  };

  const handleDeleteField = (index: number) => {
    const updated = { ...blueprint };
    updated.fields.splice(index, 1);
    setBlueprint(updated);
  };

  const handleDeleteStep = (index: number) => {
    if (!blueprint.workflow) return;
    const updated = { ...blueprint };
    if (updated.workflow) {
      updated.workflow.steps.splice(index, 1);
      setBlueprint(updated);
    }
  };

  const handleAddCustomField = () => {
    const updated = { ...blueprint };
    const customKey = `custom_field_${Math.floor(1000 + Math.random() * 9000)}`;
    updated.fields.push({
      label: 'New Custom Field',
      field_key: customKey,
      field_type: 'text',
      is_required: false,
      explanation: 'Custom field added during blueprint review.',
    });
    setBlueprint(updated);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-4 bg-slate-50/50 rounded-3xl border border-slate-200/80 backdrop-blur-md text-left">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center space-x-2 text-indigo-600 font-bold text-xs uppercase tracking-widest">
            <Cpu className="h-4 w-4" />
            <span>FlowMind AI Blueprint Draft</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">Review Business Process Blueprint</h2>
          <p className="text-xs text-slate-500 mt-0.5">Inspect and customize components before database injection.</p>
        </div>
        <div className="flex items-center space-x-2 shrink-0">
          <Button variant="outline" size="sm" onClick={onCancel} disabled={isPending}>
            Discard
          </Button>
          <Button
            size="sm"
            onClick={() => onCommit(blueprint)}
            disabled={isPending}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
          >
            {isPending ? 'Committing...' : 'Commit & Build Process'}
          </Button>
        </div>
      </div>

      {/* Blueprint Analytics Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <Card className="bg-white border-slate-200/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">AI Confidence</p>
              <h3 className={`text-xl font-bold mt-1 ${blueprint.ai_confidence >= 70 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {blueprint.ai_confidence}%
              </h3>
            </div>
            <Cpu className="h-7 w-7 text-indigo-500/20" />
          </CardContent>
        </Card>
        <Card className="bg-white border-slate-200/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Form Fields</p>
              <h3 className="text-xl font-bold text-slate-800 mt-1">{summary.fields} Fields</h3>
            </div>
            <Layers className="h-7 w-7 text-slate-500/20" />
          </CardContent>
        </Card>
        <Card className="bg-white border-slate-200/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Workflow Stages</p>
              <h3 className="text-xl font-bold text-slate-800 mt-1">{summary.steps} Steps</h3>
            </div>
            <GitFork className="h-7 w-7 text-slate-500/20" />
          </CardContent>
        </Card>
        <Card className="bg-white border-slate-200/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Logical Rules</p>
              <h3 className="text-xl font-bold text-slate-800 mt-1">{summary.rules} Rules</h3>
            </div>
            <Info className="h-7 w-7 text-slate-500/20" />
          </CardContent>
        </Card>
      </div>

      {blueprint.ai_confidence < 70 && (
        <div className="p-4 bg-amber-50 border border-amber-250 rounded-2xl flex items-start space-x-2 text-amber-800 text-xs">
          <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600 mt-0.5 animate-bounce" />
          <div>
            <span className="font-bold">⚠️ Low Confidence Warning:</span> FlowMind AI confidence is below the threshold ({blueprint.ai_confidence}%). Please double-check fields, required states, and assignee roles before clicking commit.
          </div>
        </div>
      )}

      {/* Form Details Section */}
      <div className="space-y-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center uppercase tracking-wider">
            <Layers className="h-4 w-4 mr-2 text-indigo-500" />
            1. Form Schema Config
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase">Form Title</label>
              <input
                type="text"
                value={blueprint.form_title}
                onChange={(e) => setBlueprint({ ...blueprint, form_title: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 border border-slate-350 rounded-xl text-xs bg-slate-50 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase">Description</label>
              <textarea
                value={blueprint.form_description || ''}
                onChange={(e) => setBlueprint({ ...blueprint, form_description: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 border border-slate-350 rounded-xl text-xs bg-slate-50 focus:outline-none"
                rows={2}
              />
            </div>
          </div>
        </div>

        {/* Fields Editor Table */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center uppercase tracking-wider">
              <Plus className="h-4 w-4 mr-2 text-indigo-500" />
              2. Fields list
            </h3>
            <Button variant="outline" size="sm" onClick={handleAddCustomField} className="text-xs">
              <Plus className="h-3 w-3 mr-1" /> Add Field
            </Button>
          </div>
          <div className="space-y-2">
            {blueprint.fields.map((f, idx) => (
              <div key={idx} className="p-3.5 border border-slate-100 bg-slate-50/50 rounded-xl flex items-start justify-between space-x-3 hover:border-slate-200 transition-colors">
                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center space-x-2">
                    {editingFieldId === idx ? (
                      <input
                        type="text"
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        onBlur={() => handleUpdateField(idx)}
                        onKeyDown={(e) => e.key === 'Enter' && handleUpdateField(idx)}
                        className="border border-slate-300 rounded px-2 py-0.5 text-xs focus:outline-none"
                        autoFocus
                      />
                    ) : (
                      <span className="text-xs font-bold text-slate-800">{f.label}</span>
                    )}
                    <span className="text-[9px] font-bold uppercase tracking-wider bg-slate-200/60 px-1.5 py-0.5 rounded text-slate-500">
                      {f.field_type}
                    </span>
                    {f.is_required && (
                      <span className="text-[8px] font-bold uppercase bg-rose-50 border border-rose-200 text-rose-600 px-1.5 py-0.5 rounded">
                        Required
                      </span>
                    )}
                  </div>
                  {f.explanation && (
                    <div className="text-[10px] text-indigo-600 bg-indigo-50/40 p-2 rounded-lg border border-indigo-100 flex items-start">
                      <Cpu className="h-3 w-3 mr-1 mt-0.5 text-indigo-500 shrink-0" />
                      <span><strong>AI Reason:</strong> {f.explanation}</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => {
                      setEditingFieldId(idx);
                      setEditLabel(f.label);
                    }}
                    className="p-1 rounded hover:bg-slate-200 text-slate-500 transition-colors"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteField(idx)}
                    className="p-1 rounded hover:bg-rose-100 text-rose-600 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Workflow Approval Chain */}
        {blueprint.workflow && (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center uppercase tracking-wider">
              <GitFork className="h-4 w-4 mr-2 text-indigo-500" />
              3. Approval Chain Steps
            </h3>
            <div className="space-y-3">
              {blueprint.workflow.steps.map((step, idx) => (
                <div key={idx} className="p-3.5 border border-slate-100 bg-slate-50/50 rounded-xl flex items-start justify-between space-x-3">
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center space-x-2">
                      <span className="h-5 w-5 bg-indigo-600 text-white rounded-full flex items-center justify-center text-[10px] font-bold">
                        {step.sort_order}
                      </span>
                      <span className="text-xs font-bold text-slate-800">{step.name}</span>
                      <span className="text-[9px] font-semibold bg-slate-200/60 px-1.5 py-0.5 rounded text-slate-500 uppercase tracking-wider">
                        Role: {step.assigned_to_role}
                      </span>
                    </div>
                    {step.explanation && (
                      <div className="text-[10px] text-indigo-600 bg-indigo-50/40 p-2 rounded-lg border border-indigo-100 flex items-start">
                        <Cpu className="h-3 w-3 mr-1 mt-0.5 text-indigo-500 shrink-0" />
                        <span><strong>AI Reason:</strong> {step.explanation}</span>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeleteStep(idx)}
                    className="p-1 rounded hover:bg-rose-100 text-rose-600 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Workflow Explanations Drawer Toggle */}
            <div className="border-t border-slate-100 mt-4 pt-4 text-left">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowExplanation(!showExplanation)}
                className="w-full justify-between"
              >
                <span className="flex items-center text-indigo-600 font-bold">
                  <Cpu className="h-4 w-4 mr-2" />
                  Explain Workflow Bottlenecks & Optimizations
                </span>
                <span className="text-xs font-bold text-slate-400">{showExplanation ? 'Hide' : 'Show'}</span>
              </Button>
              {showExplanation && (
                <div className="mt-3 p-4 bg-indigo-50/30 rounded-2xl border border-indigo-100 text-xs text-indigo-900 space-y-2 animate-fadeIn">
                  <p><strong>Workflow Stages:</strong> {summary.steps} sequential approval check-gates.</p>
                  <p><strong>Estimated Completion Time:</strong> ~2.5 business days from intake to final sign-off.</p>
                  <p><strong>Potential Bottleneck:</strong> HR Review Stage ({blueprint.workflow.steps.find(s => s.assigned_to_role === 'hr')?.name || 'HR approval'}). Operations workload data shows HR roles have high queues.</p>
                  <p><strong>FlowMind AI Optimization:</strong> Set up an auto-escalation timer of 24 hours on HR steps, routing to procurement manager backup if unresolved.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
