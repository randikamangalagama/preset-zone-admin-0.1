import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'wouter';
import { Loader2, Lock, Mail, AlertCircle, ArrowRight, Settings2 } from 'lucide-react';
import { useAuth } from '@/auth/AuthProvider';
import { firebaseConfigured, firebaseConfigError } from '@/config/firebase';
import { Brand } from '@/components/app-shell';
import { ServiceStatus } from '@/components/service-status';
import hero from '@/assets/login-hero.jpg';

const GRADE = ['#1e1b4b', '#4338ca', '#818cf8', '#fcd34d', '#f59e0b', '#b45309'];

export default function LoginPage() {
  const { user, loading, error, login } = useAuth();
  const [, navigate] = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const ready = firebaseConfigured && !firebaseConfigError;

  useEffect(() => { if (user) navigate('/'); }, [user, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setLocalError(null);
    if (!email || !password) { setLocalError('Enter your email and password.'); return; }
    setPending(true);
    try { await login(email.trim(), password); }
    catch (err) { setLocalError(err instanceof Error ? err.message : 'Sign-in failed. Try again.'); }
    finally { setPending(false); }
  };
  const shownError = localError ?? error;
  const disabled = !ready || pending || loading;

  return (
    <div className="grain grid min-h-[100dvh] bg-slate-900 lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden lg:block">
        <img src={hero} alt="" className="kenburns absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-indigo-950/40" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-slate-900" />
        <div className="relative flex h-full flex-col justify-between p-10">
          <Brand />
          <div className="rise max-w-md">
            <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-amber-300">Blue hour · +0.35 ev · warm split</p>
            <h2 className="font-display mt-4 text-5xl font-extrabold leading-[0.95] text-slate-50">Your look,<br />graded and<br /><span className="text-amber-400">ready to ship.</span></h2>
            <div className="mt-8 flex h-2 w-64 overflow-hidden rounded-full">
              {GRADE.map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}
            </div>
            <div className="mt-2 flex w-64 justify-between font-mono text-[9px] uppercase tracking-widest text-slate-400"><span>Shadows</span><span>Highlights</span></div>
          </div>
        </div>
      </div>

      <div className="relative flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="pointer-events-none absolute -top-32 right-0 h-80 w-80 rounded-full bg-indigo-600/10 blur-3xl" />
        <div className="w-full max-w-md">
          <div className="mb-10 lg:hidden"><Brand /></div>
          <div className="rise">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-indigo-300">Admin access</p>
            <h1 className="font-display mt-2 text-3xl font-bold text-slate-50">Sign in to the studio</h1>
            <p className="mt-2 text-sm text-slate-400">Invite-only. Sign in with your Firebase admin email and password; there is no public signup.</p>
          </div>

          {!ready && (
            <div data-testid="status-setup-required" className="rise mt-6 rounded-xl border border-amber-400/30 bg-amber-400/[0.06] p-4" style={{ animationDelay: '80ms' }}>
              <p className="text-sm font-medium text-amber-200">Sign-in is paused until Firebase is configured</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">Add the missing environment values below, then reload. No account data is reachable until then.</p>
            </div>
          )}

          <form onSubmit={submit} className="rise mt-6 space-y-4" style={{ animationDelay: '140ms' }}>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-300">Email</span>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!ready} data-testid="input-email"
                  placeholder="you@studio.com" className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2.5 pl-10 pr-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition focus:border-amber-400/60 focus:ring-2 focus:ring-amber-400/20 disabled:cursor-not-allowed disabled:opacity-50" />
              </div>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-300">Password</span>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={!ready} data-testid="input-password"
                  placeholder="••••••••" className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2.5 pl-10 pr-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition focus:border-amber-400/60 focus:ring-2 focus:ring-amber-400/20 disabled:cursor-not-allowed disabled:opacity-50" />
              </div>
            </label>

            {shownError && ready && (
              <div data-testid="text-login-error" role="alert" className="flex gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{shownError}
              </div>
            )}

            <button type="submit" disabled={disabled} data-testid="button-sign-in"
              className="group flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400">
              {pending ? <><Loader2 className="h-4 w-4 animate-spin" />Signing in…</> : <>Sign in<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></>}
            </button>
          </form>

          <div className="rise mt-10" style={{ animationDelay: '220ms' }}>
            <div className="mb-3 flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">Service status</p>
              <Link href="/setup" data-testid="link-setup" className="flex items-center gap-1 text-xs text-indigo-300 hover:text-indigo-200"><Settings2 className="h-3 w-3" />Setup guide</Link>
            </div>
            <ServiceStatus />
          </div>
        </div>
      </div>
    </div>
  );
}
