import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { LayoutDashboard, PackagePlus, Layers, Tags, SlidersHorizontal, LogOut, Menu, X, Loader2, Aperture } from 'lucide-react';
import { useAuth } from '@/auth/AuthProvider';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard, id: 'dashboard' },
  { href: '/add-preset', label: 'Add Preset Pack', icon: PackagePlus, id: 'add-preset' },
  { href: '/presets', label: 'Manage Presets', icon: Layers, id: 'presets' },
  { href: '/categories', label: 'Categories', icon: Tags, id: 'categories' },
  { href: '/settings', label: 'App Settings & Analytics', icon: SlidersHorizontal, id: 'settings' },
];

export function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-amber-400 to-indigo-500">
        <Aperture className="h-4 w-4 text-slate-950" strokeWidth={2.5} />
      </div>
      <div className="leading-none">
        <p className="font-display text-[15px] font-bold text-slate-50">Preset Zone</p>
        <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.25em] text-slate-500">Studio console</p>
      </div>
    </div>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const [loc] = useLocation();
  return (
    <nav className="space-y-1">
      {NAV.map(({ href, label, icon: Icon, id }) => {
        const active = href === '/' ? loc === '/' : loc.startsWith(href);
        return (
          <Link key={href} href={href} onClick={onNavigate} data-testid={`link-nav-${id}`}
            className={cn('group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all',
              active ? 'bg-slate-800 text-slate-50' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200')}>
            {active && <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-amber-400" />}
            <Icon className={cn('h-4 w-4 transition-transform group-hover:scale-110', active ? 'text-amber-400' : '')} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const doLogout = async () => {
    setBusy(true);
    try { await logout(); } finally { setBusy(false); }
  };
  const initials = (user?.email ?? '?').slice(0, 2).toUpperCase();

  return (
    <div className="grain min-h-[100dvh] bg-slate-900 text-slate-100">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-800 bg-slate-950/40 px-4 py-6 md:flex">
        <div className="px-2"><Brand /></div>
        <p className="mt-10 mb-3 px-3 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-600">Workspace</p>
        <NavList />
        <div className="mt-auto rounded-xl border border-indigo-500/20 bg-indigo-500/[0.06] p-3.5">
          <p className="font-mono text-[10px] uppercase tracking-widest text-indigo-300">Preset Zone</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">Firebase Firestore &amp; Cloudinary connected for catalog management.</p>
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="rise absolute inset-y-0 left-0 w-72 border-r border-slate-800 bg-slate-900 px-4 py-6">
            <div className="mb-8 flex items-center justify-between px-2">
              <Brand />
              <button onClick={() => setOpen(false)} data-testid="button-close-menu" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800"><X className="h-4 w-4" /></button>
            </div>
            <NavList onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <div className="md:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-800 bg-slate-900/80 px-4 backdrop-blur md:px-8">
          <button onClick={() => setOpen(true)} data-testid="button-open-menu" className="rounded-md p-2 text-slate-300 hover:bg-slate-800 md:hidden" aria-label="Open navigation">
            <Menu className="h-5 w-5" />
          </button>
          <div className="md:hidden"><Brand /></div>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden items-center gap-2.5 sm:flex">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-indigo-500/20 font-mono text-[11px] text-indigo-200 ring-1 ring-indigo-400/30">{initials}</div>
              <span data-testid="text-user-email" className="max-w-[200px] truncate text-sm text-slate-400">{user?.email}</span>
            </div>
            <button onClick={doLogout} disabled={busy} data-testid="button-logout"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm text-slate-200 transition hover:border-amber-400/50 hover:text-amber-300 active:scale-[0.97] disabled:opacity-60">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
              Logout
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-10">{children}</main>
      </div>
    </div>
  );
}
