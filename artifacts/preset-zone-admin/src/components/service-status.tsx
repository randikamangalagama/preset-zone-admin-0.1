import { CheckCircle2, CircleDashed, AlertTriangle } from 'lucide-react';
import { firebaseConfigured, missingFirebaseConfig, firebaseConfigError } from '@/config/firebase';
import { cloudinaryConfigured, missingCloudinaryConfig } from '@/config/cloudinary';
import { cn } from '@/lib/utils';

type Svc = { key: string; name: string; role: string; ok: boolean; missing: string[]; error?: string | null };

export function getServices(): Svc[] {
  return [
    { key: 'firebase', name: 'Firebase', role: 'Authentication and preset database', ok: firebaseConfigured && !firebaseConfigError, missing: missingFirebaseConfig, error: firebaseConfigError },
    { key: 'cloudinary', name: 'Cloudinary', role: 'Before/after image and file hosting', ok: cloudinaryConfigured, missing: missingCloudinaryConfig },
  ];
}

export function ServiceStatus({ compact = false }: { compact?: boolean }) {
  return (
    <div className="space-y-3">
      {getServices().map((s) => (
        <div key={s.key} data-testid={`status-service-${s.key}`}
          className={cn('rounded-xl border p-4 transition-colors', s.ok ? 'border-emerald-500/25 bg-emerald-500/5' : 'border-amber-400/25 bg-amber-400/[0.04]')}>
          <div className="flex items-start gap-3">
            {s.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              : s.error ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              : <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-slate-100">{s.name}</p>
                <span className={cn('font-mono text-[10px] uppercase tracking-widest', s.ok ? 'text-emerald-400' : 'text-amber-400')}>
                  {s.ok ? 'Connected' : 'Not configured'}
                </span>
              </div>
              <p className="text-xs text-slate-400">{s.role}</p>
              {s.error && <p className="mt-2 text-xs text-red-300">{s.error}</p>}
              {!s.ok && !compact && s.missing.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {s.missing.map((m) => (
                    <code key={m} className="rounded-md bg-slate-950/60 px-2 py-0.5 font-mono text-[11px] text-slate-300 ring-1 ring-slate-700">{m}</code>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
