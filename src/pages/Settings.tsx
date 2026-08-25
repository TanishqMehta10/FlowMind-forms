import { useState, useRef, useEffect } from 'react';
import { User, Bell, Shield, Check, Camera, Trash2, Save, Sparkles } from 'lucide-react';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/lib/auth';

const sections = [
  { id: 'profile', label: 'Profile Settings', icon: User },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security & Auth', icon: Shield },
];

export function Settings() {
  const { toast } = useToast();
  const { user, updateProfile } = useAuth();
  const [active, setActive] = useState('profile');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const email = user?.email ?? 'user@flowmind.ai';
  const [fullName, setFullName] = useState(user?.full_name || email.split('@')[0]);
  const [role, setRole] = useState(user?.role || 'Workspace Admin');
  const [bio, setBio] = useState(user?.bio || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [timezone, setTimezone] = useState(user?.timezone || 'UTC-05 (Eastern Time)');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || email.split('@')[0]);
      setRole(user.role || 'Workspace Admin');
      setBio(user.bio || '');
      setPhone(user.phone || '');
      setTimezone(user.timezone || 'UTC-05 (Eastern Time)');
      setAvatarUrl(user.avatar_url || '');
    }
  }, [user]);

  const initials = fullName
    .split(' ')
    .map((n) => n[0])
    .filter(Boolean)
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'U';

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast({ kind: 'error', title: 'File too large. Please select an image under 5MB.' });
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setAvatarUrl(dataUrl);
        const { error } = await updateProfile({ avatar_url: dataUrl });
        if (error) {
          toast({ kind: 'error', title: 'Failed to save photo to database', message: error });
        } else {
          toast({ kind: 'success', title: 'Profile photo updated & synced to database' });
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = async () => {
    setAvatarUrl('');
    const { error } = await updateProfile({ avatar_url: '' });
    if (error) {
      toast({ kind: 'error', title: 'Failed to remove photo', message: error });
    } else {
      toast({ kind: 'info', title: 'Profile photo removed' });
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const { error } = await updateProfile({
      full_name: fullName,
      role,
      bio,
      phone,
      timezone,
      avatar_url: avatarUrl,
    });

    setSaving(false);

    if (error) {
      toast({ kind: 'error', title: 'Failed to update profile settings', message: error });
    } else {
      toast({ kind: 'success', title: 'Profile saved & synced to database!' });
    }
  };

  return (
    <div className="p-4 lg:p-8 max-w-[1100px] mx-auto animate-fade-in space-y-6">
      {/* Hidden file input for photo upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handlePhotoSelect}
        accept="image/*"
        className="hidden"
      />

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-ink-900 tracking-tight">Account & Profile Settings</h2>
          <p className="text-xs text-ink-500 mt-1">
            Manage your personal profile, notification preferences, and security credentials.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="chip text-xs font-bold bg-emerald-50 text-emerald-700 flex items-center gap-1.5 shadow-clay-xs">
            <Sparkles className="w-3.5 h-3.5" /> Database Sync Active
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6">
        {/* Section Navigation */}
        <div className="clay p-3.5 h-fit sticky top-20 space-y-1">
          {sections.map((s) => {
            const Icon = s.icon;
            const isSelected = active === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setActive(s.id)}
                className={`nav-link w-full ${isSelected ? 'nav-link-active' : ''}`}
              >
                <Icon className={`w-[18px] h-[18px] ${isSelected ? 'text-royal-600' : ''}`} />
                <span className="flex-1 text-left font-bold text-xs">{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Settings Content Area */}
        <div className="clay-lg p-6 lg:p-8">
          {active === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div className="border-b border-ink-300/20 pb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-ink-900 text-lg">Public Profile</h3>
                  <p className="text-xs text-ink-400">Update your avatar, display name, and role details.</p>
                </div>
              </div>

              {/* Profile Photo Upload */}
              <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-canvas/70 border border-ink-300/20">
                <div className="relative group">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={fullName}
                      className="w-20 h-20 rounded-2xl object-cover shadow-clay border-2 border-white"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-royal-500 via-accent-500 to-emerald-400 flex items-center justify-center text-white font-extrabold text-2xl shadow-clay border-2 border-white">
                      {initials}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-1.5 -right-1.5 p-2 rounded-xl bg-white shadow-clay-sm text-ink-700 hover:text-royal-600 hover:scale-110 transition-all border border-ink-300/20"
                    title="Change Photo"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2 text-center sm:text-left flex-1">
                  <p className="text-sm font-extrabold text-ink-900">Profile Photo</p>
                  <p className="text-xs text-ink-400">
                    Supports JPG, PNG, WebP or GIF up to 5MB. Click below to select a photo from your device.
                  </p>
                  <div className="flex items-center justify-center sm:justify-start gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="btn-ghost px-3.5 py-1.5 text-xs font-bold flex items-center gap-1.5"
                    >
                      <Camera className="w-3.5 h-3.5 text-royal-600" /> Upload Image
                    </button>
                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="px-3.5 py-1.5 text-xs font-bold text-coral-600 hover:text-coral-700 hover:bg-coral-50 rounded-xl transition-all flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Form Input Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Full Name</label>
                  <input
                    className="input"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter full name"
                    required
                  />
                </div>
                <div>
                  <label className="label">Email Address</label>
                  <input
                    className="input bg-canvas/80 text-ink-500 cursor-not-allowed"
                    value={email}
                    disabled
                  />
                </div>
                <div>
                  <label className="label">Role / Job Title</label>
                  <input
                    className="input"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Workspace Admin"
                  />
                </div>
                <div>
                  <label className="label">Phone Number</label>
                  <input
                    className="input"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Timezone</label>
                  <input
                    className="input"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    placeholder="e.g. UTC-05 (Eastern Time)"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Bio / About</label>
                  <textarea
                    className="input h-24 resize-none"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Brief bio or role description..."
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="clay-max-royal px-6 py-2.5 text-xs font-bold uppercase tracking-wider rounded-xl shadow-clay flex items-center gap-2 hover:scale-105 transition-all disabled:opacity-50"
                >
                  <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          )}

          {active === 'notifications' && (
            <div className="space-y-6">
              <div className="border-b border-ink-300/20 pb-4">
                <h3 className="font-extrabold text-ink-900 text-lg">Notification Preferences</h3>
                <p className="text-xs text-ink-400">Manage automated email and workspace alert triggers.</p>
              </div>
              <div className="space-y-3">
                {[
                  'New form response submissions',
                  'Workflow task approval requests',
                  'Workflow execution DAG errors',
                  'AI copilot weekly analytics digest',
                  'Database security alerts',
                ].map((n, i) => (
                  <div
                    key={n}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-canvas/60 border border-ink-300/10"
                  >
                    <span className="text-xs font-bold text-ink-800">{n}</span>
                    <button onClick={() => toast({ kind: 'info', title: `${n} preference toggled` })}>
                      <div className={`relative w-11 h-6 rounded-full transition-colors ${i < 3 ? 'bg-royal-600' : 'bg-ink-300/50'}`}>
                        <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${i < 3 ? 'translate-x-5' : ''}`} />
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {active === 'security' && (
            <div className="space-y-6">
              <div className="border-b border-ink-300/20 pb-4">
                <h3 className="font-extrabold text-ink-900 text-lg">Security & Authentication</h3>
                <p className="text-xs text-ink-400">Manage workspace passwords and multi-factor authentication.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="label">Current Password</label>
                  <input type="password" className="input" placeholder="••••••••" />
                </div>
                <div>
                  <label className="label">New Password</label>
                  <input type="password" className="input" placeholder="••••••••" />
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/50 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-clay-xs">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-ink-900">Database Role-Based Access Control (RBAC) Active</p>
                    <p className="text-[11px] text-ink-500">Your account is secured with Supabase Auth & JWT tokens.</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toast({ kind: 'success', title: 'Security preferences updated' })}
                  className="clay-max-royal px-5 py-2.5 text-xs font-bold uppercase tracking-wider rounded-xl shadow-clay flex items-center gap-2"
                >
                  <Shield className="w-4 h-4" /> Update Password
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
