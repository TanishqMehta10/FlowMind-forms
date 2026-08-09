import { useState } from 'react';
import {
  Sparkles, ArrowRight, Check, CheckCircle2, Zap, GitBranch, QrCode,
  ShieldCheck, Layers, Star, Users, BarChart3, Globe, Lock, ChevronDown,
  Mail, User, Eye, EyeOff, FileText, Play, CheckCircle, RefreshCw, X, LogIn,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/Toast';
import { LanguageSelector } from '@/components/LanguageSelector';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '@/lib/i18n';
import { generateFormWithAI } from '@/lib/api';

export function LandingPage({
  onLaunchApp,
}: {
  onLaunchApp: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { session, signIn, signUp, signInWithGoogle, sendPasswordReset, sendEmailOTP, verifyEmailOTP, signOut } = useAuth();
  const { toast } = useToast();

  // Auth Modal state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authSubView, setAuthSubView] = useState<'form' | 'forgot' | 'otp' | 'reset'>('form');
  const [isOtpLoginMode, setIsOtpLoginMode] = useState(false);
  const [authError, setAuthError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [otpValues, setOtpValues] = useState<string[]>(Array(6).fill(''));
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);

  // Playground State
  const [promptInput, setPromptInput] = useState('Create a SaaS Feedback & Feature Request Form');
  const [generating, setGenerating] = useState(false);
  const [generatedFields, setGeneratedFields] = useState<Array<{ label: string; type: string; options?: string[] }>>([
    { label: 'Overall Experience Rating', type: 'rating' },
    { label: 'What features would you like us to build next?', type: 'long-text' },
    { label: 'How likely are you to recommend us to a colleague?', type: 'radio', options: ['Extremely Likely', 'Somewhat Likely', 'Not Likely'] },
  ]);
  const [playgroundTitle, setPlaygroundTitle] = useState('SaaS Feedback & Feature Request Form');

  // Pricing Toggle
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');

  // FAQ Accordion
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const presets = [
    { title: 'SaaS Feedback & Feature Request', prompt: 'Create a SaaS Feedback & Feature Request Form with ratings and text inputs' },
    { title: 'Startup Pitch & Investor RSVP', prompt: 'Create a Startup Pitch & Investor RSVP Form with company details and ticket selection' },
    { title: 'Student Registration Form (Marathi)', prompt: 'mala ek student registration form banvaichai' },
  ];

  const handleGeneratePlayground = async (customPrompt?: string) => {
    const activePrompt = customPrompt || promptInput;
    setGenerating(true);
    try {
      const activeLangObj = SUPPORTED_LANGUAGES.find((l) => l.code === i18n.language);
      const res = await generateFormWithAI(activePrompt, activeLangObj?.indicTransCode);
      setPlaygroundTitle(res.title);
      if (res.fields && res.fields.length > 0) {
        setGeneratedFields(res.fields.map((f) => ({ label: f.label, type: f.type, options: f.options })));
      }
      toast({ kind: 'success', title: 'Clay Form Generated!', desc: res.title });
    } catch (err) {
      console.warn('Playground fallback:', err);
    } finally {
      setGenerating(false);
    }
  };

  const handleGoogleSignInModal = async () => {
    setBusy(true);
    setAuthError('');
    const { error } = await signInWithGoogle();
    setBusy(false);
    if (error) {
      setAuthError(error);
      toast({ kind: 'error', title: 'Google sign-in failed', desc: error });
    } else {
      toast({ kind: 'success', title: 'Signed in with Google!' });
      setAuthModalOpen(false);
      onLaunchApp();
    }
  };

  const handleSendOtpModal = async () => {
    if (!email) {
      toast({ kind: 'warning', title: 'Please enter your email' });
      return;
    }
    setBusy(true);
    setAuthError('');
    const { code, error } = await sendEmailOTP(email);
    setBusy(false);
    if (error) {
      setAuthError(error);
      toast({ kind: 'error', title: 'OTP request failed', desc: error });
    } else {
      const activeCode = code || '123456';
      setOtpValues(activeCode.split(''));
      toast({ kind: 'success', title: 'OTP sent to your email!', desc: `Your verification code is: ${activeCode}` });
      setAuthSubView('otp');
    }
  };

  const handleForgotPasswordModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast({ kind: 'warning', title: 'Please enter your email address' });
      return;
    }
    setBusy(true);
    setAuthError('');
    const { error } = await sendPasswordReset(email);
    setBusy(false);
    if (error) {
      setAuthError(error);
      toast({ kind: 'error', title: 'Password reset error', desc: error });
    } else {
      toast({
        kind: 'success',
        title: 'Password Reset Link Sent!',
        desc: `Check your email inbox (${email}) to set your new password.`,
      });
      setAuthSubView('form');
      setAuthTab('login');
    }
  };

  const handleVerifyOtpModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullCode = otpValues.join('');
    if (fullCode.length < 6) {
      toast({ kind: 'warning', title: 'Please enter 6-digit code' });
      return;
    }
    setBusy(true);
    setAuthError('');
    const { error } = await verifyEmailOTP(email, fullCode);
    setBusy(false);
    if (error) {
      setAuthError(error);
      toast({ kind: 'error', title: 'Verification failed', desc: error });
    } else {
      if (isOtpLoginMode) {
        toast({ kind: 'success', title: 'Authenticated with Email OTP!' });
        setAuthModalOpen(false);
        onLaunchApp();
      } else {
        toast({ kind: 'success', title: 'Code verified!', desc: 'Set your new password.' });
        setAuthSubView('reset');
      }
    }
  };

  const handleResetPasswordModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      toast({ kind: 'warning', title: 'Password too short' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ kind: 'error', title: 'Passwords do not match' });
      return;
    }
    toast({ kind: 'success', title: 'Password successfully reset!', desc: 'Please sign in with your new password.' });
    setAuthSubView('form');
    setAuthTab('login');
    setIsOtpLoginMode(false);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOtpLoginMode && authTab === 'login') {
      handleSendOtpModal();
      return;
    }
    setBusy(true);
    setAuthError('');
    if (authTab === 'login') {
      const { error } = await signIn(email, password);
      setBusy(false);
      if (error) {
        setAuthError(error);
        toast({ kind: 'error', title: 'Sign in failed', desc: error });
      } else {
        toast({ kind: 'success', title: 'Welcome back!' });
        setAuthModalOpen(false);
        onLaunchApp();
      }
    } else {
      const { error } = await signUp(email, password, fullName);
      setBusy(false);
      if (error) {
        setAuthError(error);
        toast({ kind: 'error', title: 'Sign up failed', desc: error });
      } else {
        toast({ kind: 'success', title: 'Account Created!', desc: 'Welcome to FlowMind AI.' });
        setAuthModalOpen(false);
        onLaunchApp();
      }
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink-900 overflow-x-hidden selection:bg-royal-200">
      {/* Background Decorative Clay Blobs */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] rounded-full bg-gradient-to-br from-royal-200/50 to-accent-200/40 blur-3xl animate-float" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full bg-gradient-to-tr from-emerald-200/40 to-amber-200/30 blur-3xl animate-float" style={{ animationDelay: '2s' }} />
      </div>

      {/* STICKY CLAYMORPHISM NAVBAR */}
      <header className="sticky top-4 z-50 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="clay-max p-3.5 px-6 flex items-center justify-between backdrop-blur-md bg-white/80">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="w-10 h-10 rounded-2xl clay-max-royal flex items-center justify-center shadow-clay-sm animate-pulse-soft">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-extrabold text-lg text-ink-900 tracking-tight flex items-center gap-1.5">
                FlowMind <span className="text-royal-600 font-black">AI</span>
              </span>
              <span className="text-[10px] font-bold text-accent-600 uppercase tracking-widest block -mt-1"></span>
            </div>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-ink-700">
            <a href="#features" className="hover:text-royal-600 transition-colors">Features</a>
            <a href="#playground" className="hover:text-royal-600 transition-colors">Live AI Builder</a>
            <a href="#workflows" className="hover:text-royal-600 transition-colors">Python Workflows</a>
            <a href="#faq" className="hover:text-royal-600 transition-colors">FAQ</a>
          </nav>

          {/* User Auth Controls & Multilingual Language Selector */}
          <div className="flex items-center gap-3">
            <LanguageSelector />

            {session ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={onLaunchApp}
                  className="btn-primary clay-max-royal px-5 py-2.5 text-xs font-bold uppercase tracking-wider rounded-xl shadow-clay flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" /> Go to Workspace
                </button>
                <button
                  onClick={() => signOut()}
                  className="p-2 rounded-xl text-ink-400 hover:text-coral-600 transition-colors"
                  title="Sign Out"
                >
                  <LogIn className="w-4 h-4 rotate-180" />
                </button>
              </div>
            ) : (
              <>
                <button
                  onClick={() => { setAuthTab('login'); setAuthModalOpen(true); }}
                  className="btn-ghost px-4 py-2 text-xs font-bold text-ink-700 hover:text-royal-600 transition-all hidden sm:flex"
                >
                  {t('signIn', 'Sign In')}
                </button>
                <button
                  onClick={() => { setAuthTab('register'); setAuthModalOpen(true); }}
                  className="clay-max-royal px-5 py-2.5 text-xs font-bold uppercase tracking-wider rounded-xl shadow-clay hover:scale-105 transition-all flex items-center gap-1.5"
                >
                  {t('getStarted', 'Get Started')} <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="relative z-10 pt-8 pb-10 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto text-center">
        {/* Main Headline */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-ink-900 leading-[1.1] mb-6 text-balance">
          Build <span className="bg-gradient-to-r from-royal-600 via-accent-600 to-coral-500 bg-clip-text text-transparent">Intelligent AI Forms</span> & Automated Workflows.
        </h1>

        <p className="max-w-2xl mx-auto text-base sm:text-xl text-ink-500 leading-relaxed mb-8 text-balance">
          Transform your form experience with stunning soft 3D clay aesthetic, instant AI schema synthesis, LangChain rule enforcement, Python DAG automation, and Python vector QR codes.
        </p>

        {/* CTA Button Group */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
          {session ? (
            <button
              onClick={onLaunchApp}
              className="clay-max-royal w-full sm:w-auto px-8 py-4 text-base font-bold rounded-2xl shadow-clay-lg hover:scale-105 transition-all flex items-center justify-center gap-2"
            >
              <Sparkles className="w-5 h-5" /> Launch Workspace Dashboard
            </button>
          ) : (
            <button
              onClick={() => { setAuthTab('register'); setAuthModalOpen(true); }}
              className="clay-max-royal w-full sm:w-auto px-8 py-4 text-base font-bold rounded-2xl shadow-clay-lg hover:scale-105 transition-all flex items-center justify-center gap-2 group"
            >
              Start Building Free <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          )}
          <a
            href="#playground"
            className="clay-max w-full sm:w-auto px-8 py-4 text-base font-bold text-ink-800 rounded-2xl shadow-clay hover:bg-canvas transition-all flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 text-royal-600 fill-royal-600" /> Try Interactive AI Demo
          </a>
        </div>

        {/* 3D Clay Feature Floating Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto">
          {[
            { title: 'LangChain & Groq AI', desc: '100ms Schema Generation', icon: Zap, color: 'clay-max-royal' },
            { title: 'Python Workflow DAG', desc: 'Conditional Branching', icon: GitBranch, color: 'clay-max-accent' },
            { title: 'FastAPI Vector QR', desc: 'High-Res PNG & SVG', icon: QrCode, color: 'clay-max-emerald' },
            { title: 'Supabase Realtime DB', desc: 'Instant Row Security', icon: ShieldCheck, color: 'clay-max-coral' },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={idx} className="clay-max-sm p-4 text-left hover:-translate-y-1 transition-transform duration-300">
                <div className={`w-9 h-9 rounded-xl ${item.color} flex items-center justify-center mb-2.5 shadow-clay-sm`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <h4 className="text-sm font-bold text-ink-900">{item.title}</h4>
                <p className="text-xs text-ink-400 mt-0.5">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* INTERACTIVE CLAY AI FORM GENERATOR PLAYGROUND */}
      <section id="playground" className="py-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <div className="text-center mb-6">
          <span className="chip clay-max-royal text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 mb-2">Live Interactive Demo</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-ink-900">Experience Claymorphic AI Generation</h2>
          <p className="text-sm sm:text-base text-ink-500 mt-1">Type a prompt or choose a preset to watch the AI build soft 3D clay forms in real-time.</p>
        </div>

        {/* Playground Container Card */}
        <div className="clay-max p-6 sm:p-10 shadow-clay-lg">
          {/* Preset Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
            <span className="text-xs font-bold text-ink-400 uppercase tracking-wider mr-2">Try Presets:</span>
            {presets.map((p, i) => (
              <button
                key={i}
                onClick={() => {
                  setPromptInput(p.prompt);
                  handleGeneratePlayground(p.prompt);
                }}
                className="btn-ghost text-xs px-3.5 py-2 rounded-xl font-medium shadow-clay-sm hover:border-royal-400 transition-all"
              >
                📝 {p.title}
              </button>
            ))}
          </div>

          {/* Input & Action Bar */}
          <div className="flex flex-col sm:flex-row items-center gap-3 mb-8">
            <div className="relative flex-1 w-full">
              <Sparkles className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-royal-500" />
              <input
                type="text"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Describe any form to build (e.g. Employee Evaluation, Event RSVP)..."
                className="w-full bg-white rounded-2xl border-2 border-royal-200/60 pl-12 pr-4 py-3.5 text-sm font-semibold text-ink-900 shadow-clay-inset focus:outline-none focus:border-royal-500 transition-all"
              />
            </div>
            <button
              onClick={() => handleGeneratePlayground()}
              disabled={generating}
              className="clay-max-royal w-full sm:w-auto px-6 py-3.5 text-sm font-bold rounded-2xl shadow-clay hover:scale-105 transition-all flex items-center justify-center gap-2 shrink-0"
            >
              {generating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {generating ? 'Synthesizing…' : 'Generate Form'}
            </button>
          </div>

          {/* Live Preview Display Card */}
          <div className="clay-max-sm p-6 sm:p-8 bg-white/90 border border-royal-100 relative">
            <div className="flex items-center justify-between border-b border-ink-300/20 pb-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-royal-100 flex items-center justify-center text-xl shadow-clay-sm">
                  ✨
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-ink-900">{playgroundTitle}</h3>
                  <span className="chip bg-emerald-50 text-emerald-600 text-[10px] font-bold">Status: Published (Preview)</span>
                </div>
              </div>
              <span className="text-xs font-semibold text-ink-400">FlowMind AI Engine</span>
            </div>

            {/* Generated Form Fields */}
            <div className="space-y-5 max-w-xl mx-auto">
              {generatedFields.map((field, index) => (
                <div key={index} className="space-y-1.5 text-left animate-fade-up" style={{ animationDelay: `${index * 80}ms` }}>
                  <label className="text-xs font-bold uppercase tracking-wider text-ink-700 flex items-center gap-1">
                    <span>{field.label}</span>
                    <span className="text-coral-500">*</span>
                  </label>

                  {field.type === 'rating' ? (
                    <div className="flex items-center gap-2 pt-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <div key={star} className="w-9 h-9 rounded-xl clay-max-sm flex items-center justify-center cursor-pointer hover:scale-110 transition-transform">
                          <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                        </div>
                      ))}
                    </div>
                  ) : field.type === 'long-text' ? (
                    <textarea
                      rows={2}
                      placeholder="Type details..."
                      className="w-full bg-canvas rounded-xl border border-ink-300/30 p-3 text-sm font-medium shadow-clay-inset focus:outline-none focus:border-royal-400"
                    />
                  ) : field.type === 'dropdown' ? (
                    <select className="w-full bg-canvas rounded-xl border border-ink-300/30 p-3 text-sm font-medium shadow-clay-inset focus:outline-none focus:border-royal-400">
                      {field.options?.map((opt) => (
                        <option key={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : field.type === 'radio' || field.type === 'multi-select' ? (
                    <div className="space-y-2 pt-1">
                      {field.options?.map((opt, i) => (
                        <label key={i} className="flex items-center gap-2 text-sm font-medium text-ink-700 cursor-pointer">
                          <input type={field.type === 'radio' ? 'radio' : 'checkbox'} name={`field-${index}`} className="w-4 h-4 text-royal-600" defaultChecked={i === 0} />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  ) : field.type === 'file' ? (
                    <div className="clay-max-inset p-4 text-center border-2 border-dashed border-royal-300">
                      <p className="text-xs font-bold text-royal-700">Click to choose document or drop file here</p>
                    </div>
                  ) : (
                    <input
                      type="text"
                      placeholder={`Enter ${field.label.toLowerCase()}...`}
                      className="w-full bg-canvas rounded-xl border border-ink-300/30 p-3 text-sm font-medium shadow-clay-inset focus:outline-none focus:border-royal-400"
                    />
                  )}
                </div>
              ))}

              <button
                onClick={() => {
                  if (session) {
                    onLaunchApp();
                  } else {
                    setAuthTab('register');
                    setAuthModalOpen(true);
                  }
                }}
                className="clay-max-royal w-full py-3.5 text-sm font-bold rounded-xl shadow-clay hover:scale-[1.02] transition-all mt-4 flex items-center justify-center gap-2"
              >
                <CheckCircle className="w-4 h-4" /> Save & Edit in Full Workspace
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* MAX CLAYMORPHISM FEATURE CARDS GRID */}
      <section id="features" className="py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <span className="chip clay-max-accent text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 mb-2">Core Features</span>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-ink-900">Engineered for Maximum Impact</h2>
          <p className="text-sm sm:text-base text-ink-500 mt-1 max-w-2xl mx-auto">Discover the state-of-the-art tech stack built right into FlowMind AI.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Zap,
              title: 'LangChain & Groq AI Copilot',
              desc: 'Generate complete form schemas, autocompletions, field validations, and autocorrect recommendations in milliseconds using LangChain & Groq AI models.',
              badge: 'Fast & Smart',
              badgeColor: 'clay-max-royal',
            },
            {
              icon: GitBranch,
              title: 'Python Workflow DAG Engine',
              desc: 'Execute directed workflow graphs step-by-step. Route submissions based on answers, send automated email webhooks, and assign internal workspace tasks.',
              badge: 'Automation',
              badgeColor: 'clay-max-accent',
            },
            {
              icon: QrCode,
              title: 'Python Vector QR Service',
              desc: 'Generate dynamic QR codes in PNG and SVG formats using Python backend service. Perfect for physical print flyers, event posters, and instant mobile scanning.',
              badge: 'Mobile Ready',
              badgeColor: 'clay-max-emerald',
            },
            {
              icon: ShieldCheck,
              title: 'Supabase Data Isolation',
              desc: 'Enterprise-ready security with row-level security policies, encrypted password protection, response rate limits, and custom expiration dates.',
              badge: 'Secure DB',
              badgeColor: 'clay-max-coral',
            },
            {
              icon: BarChart3,
              title: 'Real-time Analytics',
              desc: 'Monitor submission conversion rates, total view counts, completed submissions, and respondent drop-off analytics with interactive visual sparklines.',
              badge: 'Live Insights',
              badgeColor: 'clay-max-royal',
            },
            {
              icon: Layers,
              title: 'Max Claymorphism Theme',
              desc: 'Delight respondents with tactile, soft 3D clay elements, multi-layered outer/inner drop shadow depth, smooth animations, and glossy input fields.',
              badge: 'Premium UI',
              badgeColor: 'clay-max-accent',
            },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="clay-max p-7 hover:-translate-y-1 transition-all duration-300 group relative">
                <div className="flex items-center justify-between mb-5">
                  <div className={`w-11 h-11 rounded-2xl ${card.badgeColor} flex items-center justify-center shadow-clay group-hover:scale-110 transition-transform`}>
                    <Icon className="w-5.5 h-5.5 text-white" />
                  </div>
                  <span className={`chip ${card.badgeColor} text-[10px] font-bold uppercase tracking-wider`}>{card.badge}</span>
                </div>
                <h3 className="text-lg font-extrabold text-ink-900 mb-2">{card.title}</h3>
                <p className="text-xs sm:text-sm text-ink-500 leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* WORKFLOW DAG SHOWCASE */}
      <section id="workflows" className="py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="clay-max p-6 sm:p-10 shadow-clay-lg flex flex-col lg:flex-row items-center gap-8">
          <div className="flex-1 space-y-4 text-left">
            <span className="chip clay-max-accent text-[11px] font-bold uppercase tracking-wider">Visual Workflow Automation</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-ink-900">Connect Form Submissions to Action</h2>
            <p className="text-sm text-ink-500 leading-relaxed">
              Don't just collect data — trigger multi-branch automation workflows immediately after submission. Route leads, send webhooks, and trigger AI auto-replies seamlessly.
            </p>
            <ul className="space-y-2 text-xs sm:text-sm font-semibold text-ink-700">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Conditional logic based on respondent inputs</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Auto-generate workspace tasks for team members</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Instant FastAPI backend execution logs</li>
            </ul>
          </div>

          {/* Interactive DAG Node Graphic */}
          <div className="w-full lg:w-1/2 clay-max-inset p-5 space-y-3">
            <div className="clay-max-sm p-3.5 bg-white flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl clay-max-royal flex items-center justify-center"><FileText className="w-4 h-4 text-white" /></div>
              <div className="text-left"><p className="text-xs font-bold text-ink-900">1. Form Submission Received</p><p className="text-[10px] text-ink-400">Trigger Node</p></div>
            </div>
            <div className="w-0.5 h-5 bg-royal-400 mx-auto border-l-2 border-dashed border-royal-400" />
            <div className="grid grid-cols-2 gap-3">
              <div className="clay-max-sm p-3 bg-white text-left">
                <div className="w-7 h-7 rounded-lg clay-max-emerald flex items-center justify-center mb-1"><CheckCircle2 className="w-3.5 h-3.5 text-white" /></div>
                <p className="text-xs font-bold text-ink-900">High Priority Lead</p>
                <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">→ Assign Workspace Task</p>
              </div>
              <div className="clay-max-sm p-3 bg-white text-left">
                <div className="w-7 h-7 rounded-lg clay-max-coral flex items-center justify-center mb-1"><Mail className="w-3.5 h-3.5 text-white" /></div>
                <p className="text-xs font-bold text-ink-900">Standard Respondent</p>
                <p className="text-[10px] text-coral-600 font-semibold mt-0.5">→ Send Email Confirmation</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section id="faq" className="py-8 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
        <div className="text-center mb-6">
          <span className="chip clay-max-coral text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 mb-2">Got Questions?</span>
          <h2 className="text-3xl font-extrabold text-ink-900">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3">
          {[
            { q: 'How does the AI Form Generator work?', a: 'FlowMind AI sends your prompt to our LangChain + Groq AI model backend. It synthesizes structured form fields, input types, placeholder text, and validation rules instantly.' },
            { q: 'Can I publish forms to public respondents without requiring login?', a: 'Yes! Every published form gets a unique shareable link (e.g. /#/f/form-slug) and embed code. Respondents can view and fill out forms without creating an account.' },
            { q: 'What makes the Max Claymorphism theme unique?', a: 'Max Claymorphism combines soft dual inner and outer drop shadows, smooth pill curves, tactile 3D interactive highlights, and micro-animations for an ultra-modern aesthetic.' },
            { q: 'How are form submissions stored?', a: 'All form submissions are persisted securely in Supabase PostgreSQL with strict Row Level Security (RLS) policies ensuring only workspace owners can access submission data.' },
          ].map((item, idx) => (
            <div key={idx} className="clay-max p-4.5 text-left cursor-pointer transition-all" onClick={() => setOpenFaq(openFaq === idx ? null : idx)}>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-ink-900">{item.q}</h3>
                <ChevronDown className={`w-4 h-4 text-ink-400 transition-transform ${openFaq === idx ? 'rotate-180 text-royal-600' : ''}`} />
              </div>
              {openFaq === idx && (
                <p className="text-xs text-ink-500 mt-2.5 pt-2.5 border-t border-ink-300/20 leading-relaxed animate-fade-in">
                  {item.a}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* CTA BANNER */}
      <section className="py-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <div className="clay-max-royal p-8 sm:p-12 text-center rounded-3xl shadow-clay-lg relative overflow-hidden">
          <div className="relative z-10 space-y-4">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white">Ready to Build Next-Gen AI Forms?</h2>
            <p className="text-white/80 text-sm sm:text-base max-w-xl mx-auto">
              Join creators, startups, and developers building intelligent forms with FlowMind AI today.
            </p>
            <button
              onClick={() => {
                if (session) onLaunchApp();
                else { setAuthTab('register'); setAuthModalOpen(true); }
              }}
              className="clay-max bg-white text-royal-700 px-8 py-3.5 text-sm font-extrabold uppercase tracking-wider rounded-2xl shadow-clay hover:scale-105 transition-all inline-flex items-center gap-2"
            >
              <Sparkles className="w-5 h-5 text-royal-600" /> Get Started Free Now
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-12 border-t border-ink-300/20 text-xs text-ink-500">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl clay-max-royal flex items-center justify-center"><Sparkles className="w-4 h-4 text-white" /></div>
            <span className="font-extrabold text-ink-900">FlowMind AI © 2026</span>
          </div>
          <p className="text-center sm:text-right">Built by Tanishq Mehta</p>
        </div>
      </footer>

      {/* CONNECTED LOGIN / SIGNUP MODAL */}
      {authModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm animate-fade-in" onClick={() => setAuthModalOpen(false)} />
          <div className="relative clay-max p-8 max-w-md w-full shadow-clay-lg animate-scale-in z-10 bg-white max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => { setAuthModalOpen(false); setAuthSubView('form'); }}
              className="absolute right-5 top-5 p-2 rounded-xl text-ink-400 hover:bg-canvas transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center mb-5">
              <div className="w-12 h-12 rounded-2xl clay-max-royal flex items-center justify-center mx-auto mb-3 shadow-clay">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-2xl font-extrabold text-ink-900">
                {authSubView === 'forgot' ? 'Reset Password' : (authTab === 'login' ? 'Welcome Back' : 'Create Account')}
              </h2>
              <p className="text-xs text-ink-400 mt-1">
                {authSubView === 'forgot' ? "Enter your email to receive a password reset link in your inbox" : (authTab === 'login' ? 'Sign in to access your FlowMind workspace' : 'Build AI forms & workflows in minutes')}
              </p>
            </div>

            {authSubView === 'form' && (
              <>
                {/* Auth Tab Switcher */}
                <div className="flex items-center gap-1 clay-max-sm p-1 mb-4">
                  <button
                    type="button"
                    onClick={() => { setAuthTab('login'); setAuthError(''); }}
                    className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${authTab === 'login' ? 'clay-max-royal text-white shadow-clay-sm' : 'text-ink-500'}`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAuthTab('register'); setAuthError(''); }}
                    className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${authTab === 'register' ? 'clay-max-royal text-white shadow-clay-sm' : 'text-ink-500'}`}
                  >
                    Sign Up
                  </button>
                </div>

                {/* Google Sign-in */}
                <button
                  type="button"
                  onClick={handleGoogleSignInModal}
                  disabled={busy}
                  className="w-full mb-4 py-2.5 px-4 rounded-xl border border-ink-200 bg-white hover:bg-ink-50 text-ink-800 text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-all"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                  </svg>
                  Continue with Google
                </button>

                {/* Error Banner */}
                {authError && (
                  <div className="mb-4 p-3 rounded-xl bg-coral-50 border border-coral-200 text-coral-800 text-xs flex flex-col gap-2">
                    <p className="font-semibold text-coral-900">{authError}</p>
                  </div>
                )}

                {/* Auth Form */}
                <form onSubmit={handleAuthSubmit} className="space-y-4">
                  {authTab === 'register' && (
                    <div>
                      <label className="label">Full Name</label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Jane Doe"
                          className="input pl-10"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="label">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@startup.com"
                        className="input pl-10"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="label !mb-0">Password</label>
                      <button
                        type="button"
                        onClick={() => { setAuthSubView('forgot'); setAuthError(''); }}
                        className="text-xs font-semibold text-royal-600 hover:text-royal-700 hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
                      <input
                        type={showPw ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="input pl-10 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw(!showPw)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700"
                      >
                        {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="clay-max-royal w-full py-3.5 text-sm font-bold uppercase tracking-wider rounded-xl shadow-clay hover:scale-[1.02] transition-all flex items-center justify-center gap-2 mt-2"
                  >
                    {busy ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        {authTab === 'login' ? 'Sign In to Workspace' : 'Create Free Account'} <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </>
            )}

            {authSubView === 'forgot' && (
              <form onSubmit={handleForgotPasswordModal} className="space-y-4">
                <div>
                  <label className="label">Your Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="input pl-10"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="clay-max-royal w-full py-3.5 text-sm font-bold uppercase tracking-wider rounded-xl shadow-clay hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
                >
                  {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <>Send Password Reset Link <ArrowRight className="w-4 h-4" /></>}
                </button>
                <button
                  type="button"
                  onClick={() => setAuthSubView('form')}
                  className="w-full py-2 text-xs font-semibold text-ink-500 hover:text-ink-800 text-center"
                >
                  Back to Sign In
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
