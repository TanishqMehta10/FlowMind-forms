import React from 'react';
import {
  Type,
  AlignLeft,
  Binary,
  Mail,
  Phone,
  Calendar,
  List,
  CheckSquare,
  CircleDot,
  Upload,
  FileText,
  Minus,
} from 'lucide-react';

interface FieldTypeItem {
  type: string;
  label: string;
  icon: any;
}

interface FieldToolboxProps {
  onAddField: (type: string, label: string) => void;
  disabled: boolean;
}

export const FieldToolbox: React.FC<FieldToolboxProps> = ({ onAddField, disabled }) => {
  const basicFields: FieldTypeItem[] = [
    { type: 'text', label: 'Short Text', icon: Type },
    { type: 'textarea', label: 'Long Text', icon: AlignLeft },
    { type: 'number', label: 'Number', icon: Binary },
    { type: 'email', label: 'Email', icon: Mail },
    { type: 'phone', label: 'Phone Number', icon: Phone },
    { type: 'date', label: 'Date Selector', icon: Calendar },
  ];

  const selectionFields: FieldTypeItem[] = [
    { type: 'select', label: 'Dropdown Select', icon: List },
    { type: 'radio', label: 'Radio Choices', icon: CircleDot },
    { type: 'checkbox', label: 'Checkbox Select', icon: CheckSquare },
  ];

  const advancedFields: FieldTypeItem[] = [
    { type: 'file', label: 'File Upload', icon: Upload },
    { type: 'paragraph', label: 'Paragraph text', icon: FileText },
    { type: 'divider', label: 'Section Divider', icon: Minus },
  ];

  const renderSection = (title: string, items: FieldTypeItem[]) => (
    <div className="space-y-2">
      <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider pl-1">
        {title}
      </h4>
      <div className="grid grid-cols-1 gap-1.5">
        {items.map((item) => (
          <button
            key={item.type}
            disabled={disabled}
            onClick={() => onAddField(item.type, item.label)}
            className="flex items-center space-x-2.5 px-3 py-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50 disabled:pointer-events-none transition-colors text-left text-sm font-medium text-slate-700"
          >
            <item.icon className="h-4 w-4 text-slate-500 shrink-0" />
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="w-64 bg-white border-r border-slate-200 h-full p-4 overflow-y-auto space-y-6 flex flex-col">
      <div className="text-left pb-2 border-b border-slate-100">
        <h3 className="text-sm font-bold text-slate-900">Fields Toolbox</h3>
        <p className="text-xs text-slate-500">Click an element to add to form.</p>
      </div>

      {renderSection('Basic Fields', basicFields)}
      {renderSection('Selection Options', selectionFields)}
      {renderSection('Advanced Elements', advancedFields)}
    </div>
  );
};
export default FieldToolbox;
