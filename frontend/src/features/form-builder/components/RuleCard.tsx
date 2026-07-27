import React from 'react';
import type { ConditionalRuleData } from '../../../services/conditional-rules.service';
import type { FieldData } from '../../../services/fields.service';
import { useBuilderStore } from '../../../store/useBuilderStore';
import { Card, CardContent } from '../../../components/ui/card';
import { Edit3, Trash2, Shield, Eye, EyeOff, Lock, Unlock, AlertTriangle } from 'lucide-react';

interface RuleCardProps {
  rule: ConditionalRuleData;
  fields: FieldData[];
  onEdit: (rule: ConditionalRuleData) => void;
  onDelete: (rule: ConditionalRuleData) => void;
  onToggleActive: (rule: ConditionalRuleData) => void;
}

export const RuleCard: React.FC<RuleCardProps> = ({
  rule,
  fields,
  onEdit,
  onDelete,
  onToggleActive,
}) => {
  const { setActiveRuleReferences } = useBuilderStore();

  const sourceField = fields.find((f) => f.id === rule.source_field_id);
  const targetField = fields.find((f) => f.id === rule.target_field_id);

  const sourceLabel = sourceField ? sourceField.label : `Field #${rule.source_field_id}`;
  const targetLabel = targetField ? targetField.label : `Field #${rule.target_field_id}`;

  const getActionIcon = (action: string) => {
    switch (action.toLowerCase()) {
      case 'show':
        return <Eye className="h-3.5 w-3.5 text-emerald-600 mr-1 shrink-0" />;
      case 'hide':
        return <EyeOff className="h-3.5 w-3.5 text-rose-600 mr-1 shrink-0" />;
      case 'enable':
        return <Unlock className="h-3.5 w-3.5 text-blue-600 mr-1 shrink-0" />;
      case 'disable':
        return <Lock className="h-3.5 w-3.5 text-slate-500 mr-1 shrink-0" />;
      case 'require':
        return <Shield className="h-3.5 w-3.5 text-amber-600 mr-1 shrink-0" />;
      default:
        return <AlertTriangle className="h-3.5 w-3.5 text-slate-400 mr-1 shrink-0" />;
    }
  };

  const getOperatorText = (op: string) => {
    return op.replace('_', ' ');
  };

  // Hover highlighting
  const handleMouseEnter = () => {
    setActiveRuleReferences([rule.source_field_id, rule.target_field_id]);
  };

  const handleMouseLeave = () => {
    setActiveRuleReferences([]);
  };

  return (
    <Card
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`border-slate-200 hover:border-slate-350 hover:shadow-sm transition-all text-left ${
        !rule.is_active ? 'opacity-60 bg-slate-50/50' : 'bg-white'
      }`}
    >
      <CardContent className="p-4 space-y-3">
        {/* Sentence layout */}
        <div className="text-sm text-slate-700 leading-relaxed">
          <span className="font-semibold text-slate-900 mr-1">If</span>
          <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-800 font-medium mr-1.5">
            {sourceLabel}
          </span>
          <span className="text-slate-500 italic mr-1.5">
            {getOperatorText(rule.operator)}
          </span>
          {rule.comparison_value !== null && (
            <span className="font-semibold text-slate-900 bg-slate-50 px-1.5 py-0.5 border border-slate-200 rounded mr-1.5">
              "{rule.comparison_value}"
            </span>
          )}
          <span className="font-semibold text-slate-900 mr-1">Then</span>
          <span className="inline-flex items-center bg-slate-100 px-1.5 py-0.5 rounded text-slate-800 font-medium mr-1.5">
            {getActionIcon(rule.action_type)}
            {rule.action_type.toUpperCase()}
          </span>
          <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-800 font-medium">
            {targetLabel}
          </span>
        </div>

        {/* Footer controls */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <span className="text-[10px] text-slate-400 font-mono">
            Execution Order: {rule.execution_order}
          </span>

          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => onToggleActive(rule)}
              className={`text-xs font-semibold px-2 py-0.5 rounded-full border transition-colors ${
                rule.is_active
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
              }`}
            >
              {rule.is_active ? 'ACTIVE' : 'INACTIVE'}
            </button>
            <button
              onClick={() => onEdit(rule)}
              className="p-1 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
              title="Edit Rule"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => onDelete(rule)}
              className="p-1 rounded text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
              title="Delete Rule"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
export default RuleCard;
