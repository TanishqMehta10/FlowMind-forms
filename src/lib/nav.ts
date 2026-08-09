import {
  LayoutDashboard, FileText, Inbox, CheckSquare,
  BarChart3, Settings, Globe, type LucideIcon,
} from 'lucide-react';

export type RouteId =
  | 'landing' | 'dashboard' | 'forms' | 'workspace' | 'submissions'
  | 'tasks' | 'analytics' | 'settings';

export interface NavItem {
  id: RouteId;
  label: string;
  icon: LucideIcon;
  badge?: string;
}

export const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'forms', label: 'Forms', icon: FileText },
  { id: 'submissions', label: 'Submissions', icon: Inbox },
  { id: 'tasks', label: 'Task Center', icon: CheckSquare },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

export const bottomNav: NavItem[] = [
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const routeMeta: Record<RouteId, { title: string; subtitle: string }> = {
  landing: { title: 'Landing Page', subtitle: 'Max Claymorphism startup landing page' },
  dashboard: { title: 'Dashboard', subtitle: 'Your automation workspace at a glance' },
  forms: { title: 'Forms', subtitle: 'Create, manage, and publish intelligent forms' },
  workspace: { title: 'Form Workspace', subtitle: 'Edit schema, workflow, and publish settings in one place' },
  submissions: { title: 'Submissions', subtitle: 'Review and act on incoming form data' },
  tasks: { title: 'Task Center', subtitle: 'Approvals and tasks assigned to you' },
  analytics: { title: 'Analytics', subtitle: 'Performance insights and AI recommendations' },
  settings: { title: 'Settings', subtitle: 'Workspace and account preferences' },
};
