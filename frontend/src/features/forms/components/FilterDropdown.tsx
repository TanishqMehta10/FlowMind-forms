import React from 'react';

interface FilterDropdownProps {
  value: string;
  onChange: (value: string) => void;
}

export const FilterDropdown: React.FC<FilterDropdownProps> = ({ value, onChange }) => {
  return (
    <div className="text-left">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors"
      >
        <option value="all">All Statuses</option>
        <option value="published">Published Only</option>
        <option value="draft">Drafts Only</option>
      </select>
    </div>
  );
};
