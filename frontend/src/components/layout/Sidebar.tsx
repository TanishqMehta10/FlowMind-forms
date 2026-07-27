import React from 'react';
import { NavLink } from 'react-router-dom';
import { useSidebarStore } from '../../store/useSidebarStore';
import {
  LayoutDashboard,
  FileText,
  Inbox,
  Settings,
  ChevronLeft,
  ChevronRight,
  Layers,
  History,
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { isCollapsed, toggleSidebar } = useSidebarStore();

  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Forms', path: '/forms', icon: FileText },
    { name: 'Submissions', path: '/submissions', icon: Layers },
    { name: 'My Tasks', path: '/tasks', icon: Inbox },
    { name: 'Audit Logs', path: '/audit-logs', icon: History },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <aside
      className={`bg-slate-900 text-slate-300 flex flex-col transition-all duration-300 border-r border-slate-800 ${
        isCollapsed ? 'w-16' : 'w-64'
      } h-screen sticky top-0`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800">
        {!isCollapsed && (
          <span className="text-lg font-bold text-white tracking-wide">
            Workflow Platform
          </span>
        )}
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-2 py-4 space-y-1.5 overflow-y-auto">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center ${
                isCollapsed ? 'justify-center' : 'space-x-3 px-3'
              } py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-slate-800 text-white'
                  : 'hover:bg-slate-800/50 hover:text-white text-slate-400'
              }`
            }
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {!isCollapsed && <span>{item.name}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Footer / Status */}
      <div className="p-4 border-t border-slate-800 text-center text-xs text-slate-500">
        {!isCollapsed ? 'Version 1.0.0' : 'v1'}
      </div>
    </aside>
  );
};
