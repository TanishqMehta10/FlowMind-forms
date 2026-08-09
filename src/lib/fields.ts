import {
  Type, AlignLeft, Mail, Phone, Hash, Calendar, Clock, Upload, CheckSquare,
  CircleDot, ChevronDownSquare, ListChecks, PenLine, Star, MapPin, Link2,
  DollarSign, KeyRound, LayoutGrid, Minus, Heading1, type LucideIcon,
} from 'lucide-react';
import type { FieldType } from '@/types';

export interface FieldMeta {
  type: FieldType;
  label: string;
  icon: LucideIcon;
  group: 'basic' | 'choice' | 'advanced' | 'layout';
  color: string;
}

export const fieldCatalog: FieldMeta[] = [
  { type: 'short-text', label: 'Short Text', icon: Type, group: 'basic', color: 'royal' },
  { type: 'long-text', label: 'Long Text', icon: AlignLeft, group: 'basic', color: 'royal' },
  { type: 'email', label: 'Email', icon: Mail, group: 'basic', color: 'emerald' },
  { type: 'phone', label: 'Phone', icon: Phone, group: 'basic', color: 'emerald' },
  { type: 'number', label: 'Number', icon: Hash, group: 'basic', color: 'amber' },
  { type: 'date', label: 'Date', icon: Calendar, group: 'basic', color: 'amber' },
  { type: 'time', label: 'Time', icon: Clock, group: 'basic', color: 'amber' },
  { type: 'file', label: 'File Upload', icon: Upload, group: 'basic', color: 'accent' },
  { type: 'checkbox', label: 'Checkbox', icon: CheckSquare, group: 'choice', color: 'royal' },
  { type: 'radio', label: 'Radio', icon: CircleDot, group: 'choice', color: 'royal' },
  { type: 'dropdown', label: 'Dropdown', icon: ChevronDownSquare, group: 'choice', color: 'royal' },
  { type: 'multi-select', label: 'Multi Select', icon: ListChecks, group: 'choice', color: 'royal' },
  { type: 'signature', label: 'Signature', icon: PenLine, group: 'advanced', color: 'accent' },
  { type: 'rating', label: 'Rating', icon: Star, group: 'advanced', color: 'amber' },
  { type: 'address', label: 'Address', icon: MapPin, group: 'advanced', color: 'emerald' },
  { type: 'website', label: 'Website', icon: Link2, group: 'advanced', color: 'royal' },
  { type: 'currency', label: 'Currency', icon: DollarSign, group: 'advanced', color: 'emerald' },
  { type: 'otp', label: 'OTP', icon: KeyRound, group: 'advanced', color: 'coral' },
  { type: 'section', label: 'Section', icon: LayoutGrid, group: 'layout', color: 'ink' },
  { type: 'divider', label: 'Divider', icon: Minus, group: 'layout', color: 'ink' },
  { type: 'heading', label: 'Heading', icon: Heading1, group: 'layout', color: 'ink' },
];

export const fieldMetaMap: Record<FieldType, FieldMeta> = fieldCatalog.reduce(
  (acc, m) => { acc[m.type] = m; return acc; },
  {} as Record<FieldType, FieldMeta>,
);

export const fieldGroups = [
  { key: 'basic', label: 'Basic Fields' },
  { key: 'choice', label: 'Choice Fields' },
  { key: 'advanced', label: 'Advanced' },
  { key: 'layout', label: 'Layout' },
] as const;
