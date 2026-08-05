import { useState, useEffect } from 'react';
import {
  Link2, QrCode, Code2, Eye, Lock, Globe, Clock, Copy, Check, Share2,
  ToggleLeft, ToggleRight, ExternalLink, Download, Sparkles,
} from 'lucide-react';
import { useToast } from '@/components/Toast';
import { supabase } from '@/lib/supabase';
import { fetchQRCodeFromBackend, apiGetForm, apiUpdateForm } from '@/lib/api';

export function PublishTab({ formId }: { formId: string | null }) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [settings, setSettings] = useState({
    password_protect: false,
    expiration: false,
    require_login: false,
    share_slug: '',
    title: 'Untitled Form',
  });
  const [loading, setLoading] = useState(true);
  const [qrCodeData, setQrCodeData] = useState<{ pngDataUrl: string; svg: string } | null>(null);

  useEffect(() => {
    if (!formId) { setLoading(false); return; }
    apiGetForm(formId).then((res) => {
      if (res && res.form) {
        setSettings({
          password_protect: res.form.password_protect || false,
          expiration: res.form.expiration || false,
          require_login: res.form.require_login || false,
          share_slug: res.form.share_slug || '',
          title: res.form.title || 'Untitled Form',
        });
        setLoading(false);
        return;
      }
      supabase.from('forms')
        .select('title, share_slug, password_protect, expiration, require_login')
        .eq('id', formId)
        .maybeSingle()
        .then(({ data }) => {
          if (data) setSettings(data as any);
          setLoading(false);
        });
    }).catch(() => setLoading(false));
  }, [formId]);

  // Construct real active application URL (hash-route & pathname fallback)
  const targetId = settings.share_slug || formId || 'demo';
  const link = `${window.location.origin}/#/f/${targetId}`;

  useEffect(() => {
    if (!loading && formId) {
      fetchQRCodeFromBackend(link).then((qr) => {
        if (qr) setQrCodeData(qr);
      });
    }
  }, [link, loading, formId]);

  const copy = () => {
    navigator.clipboard?.writeText(link);
    setCopied(true);
    toast({ kind: 'success', title: 'Shareable link copied!', desc: link });
    setTimeout(() => setCopied(false), 2000);
  };

  const openLink = () => {
    window.open(link, '_blank');
  };

  const toggle = async (key: 'password_protect' | 'expiration' | 'require_login') => {
    const newVal = !settings[key];
    setSettings((prev) => ({ ...prev, [key]: newVal }));
    if (formId) {
      await apiUpdateForm(formId, { [key]: newVal });
      await supabase.from('forms').update({ [key]: newVal }).eq('id', formId);
    }
    toast({ kind: 'info', title: `${key.replace('_', ' ')} ${newVal ? 'enabled' : 'disabled'}` });
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="skeleton h-32 w-full rounded-2xl mb-4" />
        <div className="skeleton h-48 w-full rounded-2xl" />
      </div>
    );
  }

  if (!formId) {
    return (
      <div className="p-8 max-w-xl mx-auto clay-lg p-12 text-center text-sm text-ink-500 my-12">
        <Sparkles className="w-8 h-8 text-royal-500 mx-auto mb-3" />
        Open or create a form from the Forms workspace to manage its public share links and QR codes.
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-8 max-w-[1200px] mx-auto space-y-6">
      {/* Shareable Link Card */}
      <div className="clay-lg p-6 animate-fade-up">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-royal-50 flex items-center justify-center">
            <Link2 className="w-5 h-5 text-royal-600" />
          </div>
          <div>
            <h3 className="font-bold text-ink-900">Shareable Public Link — {settings.title}</h3>
            <p className="text-xs text-ink-400">Anyone with this link can view and submit responses without logging in</p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="flex-1 clay-inset px-4 py-3 flex items-center gap-2">
            <Globe className="w-4 h-4 text-ink-400 shrink-0" />
            <span className="text-sm font-medium text-royal-700 truncate">{link}</span>
          </div>
          <button onClick={copy} className="btn-primary px-4 py-3 text-sm shrink-0">
            {copied ? <><Check className="w-4 h-4" /> Copied</> : <><Copy className="w-4 h-4" /> Copy Link</>}
          </button>
          <button onClick={openLink} className="btn-ghost px-4 py-3 text-sm shrink-0">
            <ExternalLink className="w-4 h-4" /> Open Link
          </button>
        </div>
      </div>

      {/* QR Code & Embed Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* QR Code */}
        <div className="clay p-6 animate-fade-up">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-9 h-9 rounded-xl bg-accent-50 flex items-center justify-center">
              <QrCode className="w-5 h-5 text-accent-600" />
            </div>
            <div>
              <h3 className="font-bold text-ink-900">Python QR Code Generator</h3>
              <p className="text-xs text-ink-400">Scan on mobile to open form directly (FastAPI + python-qrcode)</p>
            </div>
          </div>
          <div className="flex flex-col items-center gap-4">
            <a
              href={link}
              target="_blank"
              rel="noreferrer"
              className="w-48 h-48 rounded-2xl bg-white border-2 border-ink-300/30 p-3.5 flex items-center justify-center shadow-clay-sm hover:scale-105 transition-transform"
            >
              {qrCodeData?.pngDataUrl ? (
                <img src={qrCodeData.pngDataUrl} alt="Form QR Code" className="w-full h-full object-contain" />
              ) : (
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <rect x="0" y="0" width="28" height="28" fill="#4F46E5" rx="3" />
                  <rect x="4" y="4" width="20" height="20" fill="white" rx="2" />
                  <rect x="8" y="8" width="12" height="12" fill="#4F46E5" rx="1.5" />

                  <rect x="72" y="0" width="28" height="28" fill="#4F46E5" rx="3" />
                  <rect x="76" y="4" width="20" height="20" fill="white" rx="2" />
                  <rect x="80" y="8" width="12" height="12" fill="#4F46E5" rx="1.5" />

                  <rect x="0" y="72" width="28" height="28" fill="#4F46E5" rx="3" />
                  <rect x="4" y="76" width="20" height="20" fill="white" rx="2" />
                  <rect x="8" y="80" width="12" height="12" fill="#4F46E5" rx="1.5" />

                  {Array.from({ length: 80 }).map((_, i) => {
                    const gx = (i % 10) * 8 + 10;
                    const gy = Math.floor(i / 10) * 8 + 10;
                    if ((gx < 32 && gy < 32) || (gx > 60 && gy < 32) || (gx < 32 && gy > 60)) return null;
                    const active = (i * 17 + 5) % 3 === 0;
                    return active ? <rect key={i} x={gx} y={gy} width="6" height="6" rx="1" fill="#1A1B2E" /> : null;
                  })}
                </svg>
              )}
            </a>
            <div className="flex gap-2">
              <button
                onClick={openLink}
                className="btn-soft px-4 py-2 text-xs font-semibold"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Test Scan
              </button>
              <button
                onClick={() => {
                  if (qrCodeData?.pngDataUrl) {
                    const a = document.createElement('a');
                    a.href = qrCodeData.pngDataUrl;
                    a.download = `qrcode_${targetId}.png`;
                    a.click();
                  }
                  toast({ kind: 'success', title: 'QR code PNG downloaded' });
                }}
                className="btn-ghost px-4 py-2 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Download PNG
              </button>
            </div>
          </div>
        </div>

        {/* Embed Code */}
        <div className="clay p-6 animate-fade-up">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center">
              <Code2 className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h3 className="font-bold text-ink-900">iFrame Embed Code</h3>
              <p className="text-xs text-ink-400">Embed this form inside your website or app</p>
            </div>
          </div>
          <div className="clay-inset p-4 font-mono text-xs text-ink-700 overflow-x-auto leading-relaxed border border-ink-300/30">
            <span className="text-coral-500">&lt;iframe</span><br />
            &nbsp;&nbsp;<span className="text-royal-600">src</span>=<span className="text-emerald-600">"{link}"</span><br />
            &nbsp;&nbsp;<span className="text-royal-600">width</span>=<span className="text-emerald-600">"100%"</span><br />
            &nbsp;&nbsp;<span className="text-royal-600">height</span>=<span className="text-emerald-600">"680"</span><br />
            &nbsp;&nbsp;<span className="text-royal-600">frameborder</span>=<span className="text-emerald-600">"0"</span><br />
            <span className="text-coral-500">&gt;&lt;/iframe&gt;</span>
          </div>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(`<iframe src="${link}" width="100%" height="680" frameborder="0"></iframe>`);
              toast({ kind: 'success', title: 'Embed code copied to clipboard' });
            }}
            className="btn-ghost w-full mt-4 py-2.5 text-sm"
          >
            <Copy className="w-4 h-4" /> Copy embed code
          </button>
        </div>
      </div>

      {/* Access Control Options */}
      <div className="clay p-6 animate-fade-up">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center">
            <Lock className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <h3 className="font-bold text-ink-900">Access Control & Security</h3>
            <p className="text-xs text-ink-400">Manage visibility and response permissions</p>
          </div>
        </div>
        <div className="space-y-1">
          {[
            {
              key: 'password_protect' as const,
              icon: Lock,
              label: 'Password Protection',
              desc: 'Require respondents to enter a password before filling form (Default: 1234)',
              color: 'text-coral-600',
              bg: 'bg-coral-50',
            },
            {
              key: 'expiration' as const,
              icon: Clock,
              label: 'Expiration Date',
              desc: 'Automatically close form to new submissions',
              color: 'text-amber-600',
              bg: 'bg-amber-50',
            },
            {
              key: 'require_login' as const,
              icon: Eye,
              label: 'Require Login',
              desc: 'Restrict to authenticated workspace users only',
              color: 'text-royal-600',
              bg: 'bg-royal-50',
            },
          ].map((opt) => {
            const Icon = opt.icon;
            const on = settings[opt.key];
            return (
              <div key={opt.label} className="flex items-center gap-3 py-3 border-b border-ink-300/10 last:border-0">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${opt.bg}`}>
                  <Icon className={`w-5 h-5 ${opt.color}`} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-ink-900">{opt.label}</p>
                  <p className="text-xs text-ink-400">{opt.desc}</p>
                </div>
                <button onClick={() => toggle(opt.key)} aria-label={opt.label}>
                  {on ? (
                    <ToggleRight className="w-9 h-9 text-royal-600 transition-transform hover:scale-105" />
                  ) : (
                    <ToggleLeft className="w-9 h-9 text-ink-300 transition-transform hover:scale-105" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Public Preview Card */}
      <div className="clay-lg p-6 animate-fade-up">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-royal-50 flex items-center justify-center">
              <Eye className="w-5 h-5 text-royal-600" />
            </div>
            <div>
              <h3 className="font-bold text-ink-900">Public Live Form Link</h3>
              <p className="text-xs text-ink-400">Click below to open and test as an unauthenticated respondent</p>
            </div>
          </div>
          <button onClick={openLink} className="btn-primary px-4 py-2 text-sm">
            <Share2 className="w-4 h-4" /> Open Public Form
          </button>
        </div>
      </div>
    </div>
  );
}
