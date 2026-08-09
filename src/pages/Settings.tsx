import { useState } from 'react';
import { User, Bell, Shield, CreditCard, Palette, Globe, Check } from 'lucide-react';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/lib/auth';

const sections = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'billing', label: 'Billing', icon: CreditCard },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'workspace', label: 'Workspace', icon: Globe },
];

export function Settings() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [active, setActive] = useState('profile');
  const email = user?.email ?? 'user@flowmind.ai';
  const name = user?.full_name ?? email.split('@')[0];
  const initials = name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="p-4 lg:p-8 max-w-[1100px] mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-6">
        {/* Section nav */}
        <div className="clay p-3 h-fit sticky top-20">
          {sections.map((s) => {
            const Icon = s.icon;
            return (
              <button key={s.id} onClick={() => setActive(s.id)} className={`nav-link w-full ${active === s.id ? 'nav-link-active' : ''}`}>
                <Icon className={`w-[18px] h-[18px] ${active === s.id ? 'text-royal-600' : ''}`} />
                <span className="flex-1 text-left">{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="clay-lg p-6 lg:p-8 animate-fade-in">
          {active === 'profile' && (
            <div className="space-y-5">
              <h3 className="font-bold text-ink-900 text-lg">Profile</h3>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-coral-400 flex items-center justify-center text-white font-bold text-xl">{initials}</div>
                <button onClick={() => toast({ kind: 'info', title: 'Upload a new photo' })} className="btn-ghost px-4 py-2 text-sm">Change photo</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="label">Full Name</label><input className="input" defaultValue={name} /></div>
                <div><label className="label">Email</label><input className="input" defaultValue={email} /></div>
                <div><label className="label">Role</label><input className="input" defaultValue="Workspace Admin" /></div>
                <div><label className="label">Timezone</label><input className="input" defaultValue="UTC-08 (Pacific)" /></div>
              </div>
              <button onClick={() => toast({ kind: 'success', title: 'Profile saved' })} className="btn-primary px-5 py-2.5 text-sm">Save changes</button>
            </div>
          )}
          {active === 'notifications' && (
            <div className="space-y-5">
              <h3 className="font-bold text-ink-900 text-lg">Notifications</h3>
              {['New submissions', 'Approval requests', 'Workflow failures', 'AI insights digest', 'Weekly analytics report'].map((n, i) => (
                <div key={n} className="flex items-center justify-between py-2 border-b border-ink-300/10 last:border-0">
                  <span className="text-sm font-medium text-ink-700">{n}</span>
                  <button onClick={() => toast({ kind: 'info', title: `${n} toggled` })}>
                    <div className={`relative w-10 h-6 rounded-full transition-colors ${i < 3 ? 'bg-royal-600' : 'bg-ink-300/50'}`}>
                      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${i < 3 ? 'translate-x-4' : ''}`} />
                    </div>
                  </button>
                </div>
              ))}
            </div>
          )}
          {active === 'security' && (
            <div className="space-y-5">
              <h3 className="font-bold text-ink-900 text-lg">Security</h3>
              <div><label className="label">Current Password</label><input type="password" className="input" placeholder="••••••••" /></div>
              <div><label className="label">New Password</label><input type="password" className="input" placeholder="••••••••" /></div>
              <div className="clay-sm p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center"><Check className="w-4 h-4 text-emerald-600" /></div>
                <div><p className="text-sm font-semibold text-ink-900">Two-factor authentication</p><p className="text-xs text-ink-400">Enabled via authenticator app</p></div>
              </div>
              <button onClick={() => toast({ kind: 'success', title: 'Password updated' })} className="btn-primary px-5 py-2.5 text-sm">Update password</button>
            </div>
          )}
          {active === 'billing' && (
            <div className="space-y-5">
              <h3 className="font-bold text-ink-900 text-lg">Billing</h3>
              <div className="clay-sm p-5 bg-gradient-to-br from-royal-50 to-accent-50">
                <div className="flex items-center justify-between">
                  <div><p className="text-sm font-semibold text-ink-500">Current plan</p><p className="text-2xl font-bold text-ink-900">Pro · $29/mo</p></div>
                  <button className="btn-ghost px-4 py-2 text-sm">Manage plan</button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="clay-sm p-4"><p className="text-xs text-ink-400">Forms</p><p className="text-lg font-bold text-ink-900">6 / Unlimited</p></div>
                <div className="clay-sm p-4"><p className="text-xs text-ink-400">Submissions this month</p><p className="text-lg font-bold text-ink-900">8,497 / 50,000</p></div>
              </div>
            </div>
          )}
          {active === 'appearance' && (
            <div className="space-y-5">
              <h3 className="font-bold text-ink-900 text-lg">Appearance</h3>
              <div><label className="label">Theme</label><div className="flex gap-3">
                {['Light', 'System', 'Dark'].map((t, i) => (
                  <button key={t} className={`flex-1 clay-sm p-4 text-center text-sm font-semibold transition-all ${i === 0 ? 'ring-2 ring-royal-400 text-royal-700' : 'text-ink-500 hover:bg-canvas'}`}>{t}</button>
                ))}
              </div></div>
              <p className="text-xs text-ink-400">FlowMind AI is optimized for a light, calm workspace aesthetic.</p>
            </div>
          )}
          {active === 'workspace' && (
            <div className="space-y-5">
              <h3 className="font-bold text-ink-900 text-lg">Workspace</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="label">Workspace Name</label><input className="input" defaultValue="FlowMind HQ" /></div>
                <div><label className="label">Workspace URL</label><input className="input" defaultValue="flowmind-hq" /></div>
              </div>
              <div><label className="label">Team Members</label>
                <div className="space-y-2">
                  {[{ n: 'Alex Kim', e: 'alex@flowmind.ai', r: 'Admin' }, { n: 'Priya Shah', e: 'priya@flowmind.ai', r: 'Editor' }, { n: 'Sam Lee', e: 'sam@flowmind.ai', r: 'Viewer' }].map((m) => (
                    <div key={m.e} className="flex items-center gap-3 clay-sm p-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-royal-400 to-accent-400 flex items-center justify-center text-white text-xs font-bold">{m.n.split(' ').map((x) => x[0]).join('')}</div>
                      <div className="flex-1"><p className="text-sm font-semibold text-ink-900">{m.n}</p><p className="text-xs text-ink-400">{m.e}</p></div>
                      <span className="chip text-[10px] bg-canvas text-ink-500">{m.r}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
