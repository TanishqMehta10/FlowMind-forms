import { useState, useEffect } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { Topbar } from '@/components/Topbar';
import { ToastProvider } from '@/components/Toast';
import { AuthProvider, useAuth } from '@/lib/auth';
import { CommandPalette, type CommandItem } from '@/components/CommandPalette';
import { Dashboard } from '@/pages/Dashboard';
import { Forms } from '@/pages/Forms';
import { FormWorkspace } from '@/pages/FormWorkspace';
import { Submissions } from '@/pages/Submissions';
import { TaskCenter } from '@/pages/TaskCenter';
import { Analytics } from '@/pages/Analytics';
import { Settings } from '@/pages/Settings';
import { Auth } from '@/pages/Auth';
import { PublicForm } from '@/pages/PublicForm';
import { LandingPage } from '@/components/LandingPage';
import { navItems, type RouteId } from '@/lib/nav';
import type { FormDoc } from '@/types';
import { X, Sparkles, Settings as SettingsIcon, LogOut, Globe } from 'lucide-react';

function getPublicFormIdFromLocation(): string | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash;
  const path = window.location.pathname;
  const search = new URLSearchParams(window.location.search);

  // 1. Hash route e.g. #/f/f-101 or #/share/f-101
  const hashMatch = hash.match(/^#?\/(?:f|share|form)\/([^/?#]+)/i);
  if (hashMatch && hashMatch[1]) return hashMatch[1];

  // 2. Path route e.g. /f/f-101 or /share/f-101
  const pathMatch = path.match(/^\/(?:f|share|form)\/([^/?#]+)/i);
  if (pathMatch && pathMatch[1]) return pathMatch[1];

  // 3. Search query param e.g. ?f=f-101 or ?form=f-101
  if (search.get('f')) return search.get('f');
  if (search.get('form')) return search.get('form');

  return null;
}

function Shell() {
  const { session, loading, signOut } = useAuth();
  const [route, setRoute] = useState<RouteId>('landing');
  const [cmdOpen, setCmdOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [openFormId, setOpenFormId] = useState<string | null>(null);
  const [openFormDoc, setOpenFormDoc] = useState<FormDoc | null>(null);
  const [autoOpenAI, setAutoOpenAI] = useState(false);
  const [publicFormId, setPublicFormId] = useState<string | null>(getPublicFormIdFromLocation());

  useEffect(() => {
    const onLocationChange = () => {
      setPublicFormId(getPublicFormIdFromLocation());
    };
    window.addEventListener('hashchange', onLocationChange);
    window.addEventListener('popstate', onLocationChange);
    return () => {
      window.removeEventListener('hashchange', onLocationChange);
      window.removeEventListener('popstate', onLocationChange);
    };
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setCmdOpen((o) => !o); }
      if (e.key === 'Escape') { setCmdOpen(false); setMobileNavOpen(false); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const navigate = (r: RouteId) => { setRoute(r); setMobileNavOpen(false); };

  const handleOpenForm = (f: FormDoc) => {
    setOpenFormDoc(f);
    setOpenFormId(f.id);
    setAutoOpenAI(false);
    setRoute('workspace');
  };

  const openNewForm = () => {
    setOpenFormDoc(null);
    setOpenFormId(null);
    setAutoOpenAI(true);
    setRoute('workspace');
  };

  const clearPublicRoute = () => {
    if (window.history && window.history.pushState) {
      window.history.pushState('', '', window.location.pathname.replace(/\/f\/.*/, '/'));
    }
    window.location.hash = '';
    setPublicFormId(null);
  };

  const commandItems: CommandItem[] = navItems.map((n) => ({
    id: n.id, label: n.label, icon: n.icon, group: 'Navigate', action: () => navigate(n.id),
  }));

  // Public form route (bypasses authentication gate)
  if (publicFormId) {
    return <PublicForm formId={publicFormId} onBackToApp={clearPublicRoute} />;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-royal-500 to-accent-500 flex items-center justify-center animate-pulse-soft">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
      </div>
    );
  }

  // Show Landing Page if route is landing or if no session
  if (route === 'landing' || !session) {
    return <LandingPage onLaunchApp={() => setRoute('dashboard')} />;
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar route={route} onNavigate={navigate} onNewForm={openNewForm} />

      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-[140]">
          <div className="absolute inset-0 bg-ink-900/30 backdrop-blur-sm animate-fade-in" onClick={() => setMobileNavOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-72 bg-white shadow-clay-lg p-4 flex flex-col animate-slide-in-left">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-royal-500 to-accent-500 flex items-center justify-center"><Sparkles className="w-5 h-5 text-white" /></div>
                <span className="font-bold text-ink-900">FlowMind AI</span>
              </div>
              <button onClick={() => setMobileNavOpen(false)} className="p-2 rounded-lg text-ink-400 hover:bg-canvas"><X className="w-5 h-5" /></button>
            </div>
            <nav className="flex-1 flex flex-col gap-0.5 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button key={item.id} onClick={() => navigate(item.id)} className={`nav-link ${active ? 'nav-link-active' : ''}`}>
                    <Icon className={`w-[18px] h-[18px] ${active ? 'text-royal-600' : ''}`} />
                    <span className="flex-1 text-left">{item.label}</span>
                  </button>
                );
              })}
              <div className="h-px bg-ink-300/30 my-2" />
              <button onClick={() => navigate('landing')} className="nav-link">
                <Globe className="w-[18px] h-[18px]" /><span className="flex-1 text-left">Landing Page</span>
              </button>
              <button onClick={() => navigate('settings')} className={`nav-link ${route === 'settings' ? 'nav-link-active' : ''}`}>
                <SettingsIcon className="w-[18px] h-[18px]" /><span className="flex-1 text-left">Settings</span>
              </button>
              <button onClick={() => signOut()} className="nav-link text-coral-600">
                <LogOut className="w-[18px] h-[18px]" /><span className="flex-1 text-left">Sign out</span>
              </button>
            </nav>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar route={route} onOpenCommand={() => setCmdOpen(true)} onOpenMobileNav={() => setMobileNavOpen(true)} onNewForm={openNewForm} />
        <main className="flex-1 min-w-0">
          {route === 'dashboard' && <Dashboard onNavigate={navigate} onOpenForm={handleOpenForm} />}
          {route === 'forms' && <Forms onNavigate={navigate} onOpenForm={handleOpenForm} onNewForm={openNewForm} />}
          {route === 'workspace' && (
            <FormWorkspace
              formId={openFormId}
              form={openFormDoc}
              autoOpenAI={autoOpenAI}
              onBack={() => navigate('forms')}
            />
          )}
          {route === 'submissions' && <Submissions />}
          {route === 'tasks' && <TaskCenter onNavigate={navigate} onOpenForm={handleOpenForm} />}
          {route === 'analytics' && <Analytics />}
          {route === 'settings' && <Settings />}
        </main>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} items={commandItems} />
    </div>
  );
}

import { PWAInstallPrompt } from '@/components/PWAInstallPrompt';
import { ErrorBoundary } from '@/components/ErrorBoundary';

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <Shell />
          <PWAInstallPrompt />
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
