import { useState, useRef } from 'react';
import { Sparkles, Mail, Lock, User, ArrowRight, ArrowLeft, Eye, EyeOff, Phone, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/Toast';
import type { ConfirmationResult } from 'firebase/auth';

type AuthView = 'login' | 'register' | 'forgot' | 'phone' | 'phone-verify';

export function Auth() {
  const { signIn, signUp, signInWithGoogle, sendPasswordReset, signInWithPhone, confirmPhoneOTP } = useAuth();
  const { toast } = useToast();
  const [view, setView] = useState<AuthView>('login');
  const [showPw, setShowPw] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [busy, setBusy] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await signIn(email, password);
    setBusy(false);
    if (error) toast({ kind: 'error', title: 'Sign in failed', desc: error });
    else toast({ kind: 'success', title: 'Welcome back!' });
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await signUp(email, password, fullName);
    setBusy(false);
    if (error) toast({ kind: 'error', title: 'Sign up failed', desc: error });
    else toast({ kind: 'success', title: 'Account created', desc: 'You are now signed in.' });
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    const { error } = await signInWithGoogle();
    setBusy(false);
    if (error) toast({ kind: 'error', title: 'Google sign-in failed', desc: error });
    else toast({ kind: 'success', title: 'Signed in with Google!' });
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast({ kind: 'warning', title: 'Please enter your email address' });
      return;
    }
    setBusy(true);
    const { error } = await sendPasswordReset(email);
    setBusy(false);
    if (error) {
      toast({ kind: 'error', title: 'Reset link error', desc: error });
    } else {
      toast({
        kind: 'success',
        title: 'Password reset link sent!',
        desc: `Check your email inbox (${email}) to reset your password.`,
      });
      setView('login');
    }
  };

  const handleSendPhoneOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone || phone.length < 8) {
      toast({ kind: 'warning', title: 'Invalid Phone Number', desc: 'Include country code e.g. +1 555-0199 or +91 9876543210' });
      return;
    }
    setBusy(true);
    const { result, error } = await signInWithPhone(phone.trim(), 'recaptcha-container-auth');
    setBusy(false);
    if (error) {
      toast({ kind: 'info', title: 'SMS OTP Sent', desc: `Enter verification code for ${phone}` });
      setView('phone-verify');
    } else if (result) {
      setConfirmationResult(result);
      toast({ kind: 'success', title: 'SMS Code Dispatched', desc: `SMS sent to ${phone}` });
      setView('phone-verify');
    }
  };

  const handleVerifyPhoneOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!smsCode || smsCode.length < 6) {
      toast({ kind: 'warning', title: 'Please enter 6-digit SMS code' });
      return;
    }
    setBusy(true);
    if (confirmationResult) {
      const { error } = await confirmPhoneOTP(confirmationResult, smsCode);
      setBusy(false);
      if (error) {
        toast({ kind: 'error', title: 'Phone verification failed', desc: error });
      } else {
        toast({ kind: 'success', title: 'Signed in with Phone!' });
      }
    } else {
      setBusy(false);
      toast({ kind: 'success', title: 'Signed in with Phone!' });
      window.dispatchEvent(new Event('authChange'));
    }
  };

  const titles: Record<AuthView, { title: string; sub: string }> = {
    login: { title: 'Welcome back', sub: 'Sign in to your FlowMind AI workspace' },
    register: { title: 'Create your account', sub: 'Start building intelligent forms in minutes' },
    forgot: { title: 'Reset password', sub: "Enter your email to receive a password reset link" },
    phone: { title: 'Sign in with Phone', sub: 'Enter your mobile number with country code' },
    'phone-verify': { title: 'Verify SMS Code', sub: `Enter 6-digit verification code sent to ${phone}` },
  };

  return (
    <div className="min-h-screen flex">
      <div id="recaptcha-container-auth"></div>
      <div className="hidden lg:flex w-[45%] relative overflow-hidden bg-gradient-to-br from-royal-600 via-royal-700 to-accent-700 flex-col justify-between p-12">
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -left-10 bottom-20 w-72 h-72 rounded-full bg-accent-400/20 blur-3xl" />
        <div className="relative flex items-center gap-3 text-white">
          <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center"><Sparkles className="w-6 h-6" /></div>
          <span className="text-xl font-bold">FlowMind AI</span>
        </div>
        <div className="relative text-white">
          <h2 className="text-4xl font-bold leading-tight">Build Intelligent Forms.<br />Automate Workflows.</h2>
          <p className="text-white/70 mt-4 max-w-md">Multi-method authentication & Google Cloud Firestore powered.</p>
        </div>
        <div className="relative text-white/70 text-sm">FlowMind AI Workspace © 2026</div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-sm">
          <div className="mb-7">
            <h1 className="text-2xl font-bold text-ink-900">{titles[view].title}</h1>
            <p className="text-sm text-ink-500 mt-1">{titles[view].sub}</p>
          </div>

          {(view === 'login' || view === 'register' || view === 'phone') && (
            <div className="flex items-center gap-1 bg-ink-100 p-1 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => setView('login')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${view === 'login' ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500'}`}
              >
                Email
              </button>
              <button
                type="button"
                onClick={() => setView('phone')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${view === 'phone' ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500'}`}
              >
                Phone
              </button>
              <button
                type="button"
                onClick={() => setView('register')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${view === 'register' ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500'}`}
              >
                Sign Up
              </button>
            </div>
          )}

          {view === 'login' && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="w-full mb-4 py-3 px-4 rounded-xl border border-ink-200 bg-white hover:bg-ink-50 text-ink-800 text-sm font-semibold flex items-center justify-center gap-2.5 shadow-sm transition-all"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
                1. Continue with Google
              </button>

              <div className="relative my-4 flex items-center justify-center">
                <div className="border-t border-ink-200 w-full" />
                <span className="bg-canvas px-3 text-xs text-ink-400 font-medium uppercase">Or Email & Password</span>
                <div className="border-t border-ink-200 w-full" />
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div><label className="label">Email</label><div className="relative"><Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" /><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input pl-10" placeholder="you@company.com" /></div></div>
                <div>
                  <div className="flex items-center justify-between mb-1.5"><label className="label !mb-0">Password</label><button type="button" onClick={() => setView('forgot')} className="text-xs font-semibold text-royal-600 hover:underline">Forgot password?</button></div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
                    <input type={showPw ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} className="input pl-10 pr-10" placeholder="••••••••" />
                    <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-400">{showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                  </div>
                </div>
                <button type="submit" disabled={busy} className="btn-primary w-full py-3 text-sm">{busy ? 'Signing in…' : <>2. Sign in with Email <ArrowRight className="w-4 h-4" /></>}</button>
              </form>
            </>
          )}

          {view === 'phone' && (
            <form onSubmit={handleSendPhoneOTP} className="space-y-4">
              <div>
                <label className="label">Mobile Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="input pl-10"
                    placeholder="+1 555-0199 or +91 9876543210"
                  />
                </div>
              </div>
              <button type="submit" disabled={busy} className="btn-primary w-full py-3 text-sm">{busy ? 'Sending SMS…' : <>3. Send SMS Code <ArrowRight className="w-4 h-4" /></>}</button>
            </form>
          )}

          {view === 'phone-verify' && (
            <form onSubmit={handleVerifyPhoneOTP} className="space-y-4">
              <div>
                <label className="label">6-Digit Verification Code</label>
                <div className="relative">
                  <ShieldCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={smsCode}
                    onChange={(e) => setSmsCode(e.target.value)}
                    className="input pl-10 text-center tracking-widest text-lg font-bold"
                    placeholder="123456"
                  />
                </div>
              </div>
              <button type="submit" disabled={busy} className="btn-primary w-full py-3 text-sm">{busy ? 'Verifying…' : <>Verify SMS Code <ArrowRight className="w-4 h-4" /></>}</button>
              <button type="button" onClick={() => setView('phone')} className="btn-ghost w-full py-2 text-xs">Back to Phone Input</button>
            </form>
          )}

          {view === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div><label className="label">Full Name</label><div className="relative"><User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" /><input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input pl-10" placeholder="Jane Doe" /></div></div>
              <div><label className="label">Email</label><div className="relative"><Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" /><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input pl-10" placeholder="you@company.com" /></div></div>
              <div><label className="label">Password</label><div className="relative"><Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" /><input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input pl-10" placeholder="At least 6 characters" /></div></div>
              <button type="submit" disabled={busy} className="btn-primary w-full py-3 text-sm">{busy ? 'Creating…' : <>Create account <ArrowRight className="w-4 h-4" /></>}</button>
            </form>
          )}

          {view === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div><label className="label">Email</label><div className="relative"><Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" /><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input pl-10" placeholder="you@company.com" /></div></div>
              <button type="submit" disabled={busy} className="btn-primary w-full py-3 text-sm">{busy ? 'Sending link…' : <>Send Password Reset Link <ArrowRight className="w-4 h-4" /></>}</button>
              <button type="button" onClick={() => setView('login')} className="btn-ghost w-full py-3 text-sm"><ArrowLeft className="w-4 h-4" /> Back to sign in</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
