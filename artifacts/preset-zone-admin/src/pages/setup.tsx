import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { Brand } from '@/components/app-shell';
import { ServiceStatus } from '@/components/service-status';

const STEPS = [
  ['Create a Firebase project', 'Enable Email/Password sign-in and Firestore, then copy the web app config values into the VITE_FIREBASE_* environment variables.'],
  ['Create your admin account', 'Add your admin user in Firebase Authentication (there is no public signup page). Only accounts you create in Firebase Console can sign in.'],
  ['Connect Cloudinary', 'Create an unsigned upload preset and add only the cloud name and upload preset name as VITE_CLOUDINARY_* variables. Never put an API secret in the frontend.'],
  ['Reload and sign in', 'Once every service shows Connected, the login form unlocks.'],
];

export default function SetupPage() {
  return (
    <div className="grain min-h-[100dvh] bg-slate-900 px-5 py-10 sm:px-10">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <Brand />
          <Link href="/login" data-testid="link-back-login" className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-amber-300"><ArrowLeft className="h-4 w-4" />Sign in</Link>
        </div>
        <div className="rise mt-14">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-amber-400">Public setup checklist</p>
          <h1 className="font-display mt-2 text-4xl font-bold text-slate-50">Configure the studio</h1>
          <p className="mt-3 text-slate-400">This page only reports whether configuration values exist. It never shows private data or secrets.</p>
        </div>
        <ol className="mt-10 space-y-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="rise flex gap-4 rounded-2xl border border-slate-700/60 bg-slate-800 p-5" style={{ animationDelay: `${80 + i * 60}ms` }}>
              <span className="font-display text-2xl font-bold text-indigo-400/70">{String(i + 1).padStart(2, '0')}</span>
              <div><p className="font-medium text-slate-100">{t}</p><p className="mt-1 text-sm text-slate-400">{d}</p></div>
            </li>
          ))}
        </ol>
        <h2 className="font-display mb-4 mt-12 text-xl font-bold text-slate-100">Current status</h2>
        <ServiceStatus />
      </div>
    </div>
  );
}
