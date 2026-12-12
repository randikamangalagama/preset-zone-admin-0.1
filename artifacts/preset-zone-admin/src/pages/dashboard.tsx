import { useMemo } from 'react';
import { Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import {
  Package,
  Download,
  Tags,
  Sparkles,
  ArrowUpRight,
  PackagePlus,
  Trophy,
  AlertCircle,
  RefreshCw,
  Users,
  Activity,
  Crown,
} from 'lucide-react';
import { useAuth } from '@/auth/AuthProvider';
import { ServiceStatus } from '@/components/service-status';
import {
  fetchCategories,
  fetchPresetPacks,
  fetchUsers,
  formatFirestoreError,
} from '@/lib/firestore';

export default function DashboardPage() {
  const { user } = useAuth();
  const name = user?.displayName || user?.email?.split('@')[0] || 'creator';

  const packsQuery = useQuery({
    queryKey: ['preset_packs'],
    queryFn: fetchPresetPacks,
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
  });

  const packs = packsQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];
  const users = usersQuery.data ?? [];
  const isLoading = packsQuery.isLoading || categoriesQuery.isLoading;
  const usersLoading = usersQuery.isLoading;

  const { totalDownloads, freeCount, topPresets, maxDownloads } = useMemo(() => {
    let downloads = 0;
    let free = 0;
    for (const p of packs) {
      downloads += p.downloads_count;
      if (p.is_free) free += 1;
    }
    const sorted = [...packs]
      .sort((a, b) => b.downloads_count - a.downloads_count)
      .slice(0, 5);
    const maxDl = sorted.length > 0 ? Math.max(sorted[0].downloads_count, 1) : 1;
    return {
      totalDownloads: downloads,
      freeCount: free,
      topPresets: sorted,
      maxDownloads: maxDl,
    };
  }, [packs]);

  const { totalUsers, activeTodayCount, proUsersCount, proPercent } = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startMs = startOfToday.getTime();

    let activeToday = 0;
    let proCount = 0;
    for (const appUser of users) {
      if (appUser.isPro) proCount += 1;
      if (appUser.lastActive && appUser.lastActive.getTime() >= startMs) {
        activeToday += 1;
      }
    }

    const total = users.length;
    const pct = total > 0 ? Math.round((proCount / total) * 100) : 0;

    return {
      totalUsers: total,
      activeTodayCount: activeToday,
      proUsersCount: proCount,
      proPercent: pct,
    };
  }, [users]);

  const userStats = [
    {
      id: 'total-users',
      label: 'Total App Users',
      value: usersLoading ? '…' : totalUsers.toLocaleString(),
      sub: 'Registered devices',
      icon: Users,
      accent: 'text-indigo-300',
    },
    {
      id: 'active-today',
      label: 'Active Users Today',
      value: usersLoading ? '…' : activeTodayCount.toLocaleString(),
      sub: 'Active since midnight',
      icon: Activity,
      accent: 'text-emerald-400',
    },
    {
      id: 'pro-users',
      label: 'Total Pro / VIP Users',
      value: usersLoading ? '…' : proUsersCount.toLocaleString(),
      sub: totalUsers > 0 ? `${proPercent}% of total users` : 'VIP subscribers',
      icon: Crown,
      accent: 'text-amber-400',
    },
  ];

  const stats = [
    {
      id: 'packs',
      label: 'Total Preset Packs',
      value: isLoading ? '…' : packs.length.toLocaleString(),
      sub: 'Published in Firestore',
      icon: Package,
      accent: 'text-amber-400',
    },
    {
      id: 'downloads',
      label: 'Total Downloads',
      value: isLoading ? '…' : totalDownloads.toLocaleString(),
      sub: 'Across all packs',
      icon: Download,
      accent: 'text-indigo-300',
    },
    {
      id: 'free',
      label: 'Daily Free Presets',
      value: isLoading ? '…' : freeCount.toLocaleString(),
      sub: `${Math.max(0, packs.length - freeCount)} ad-unlocked`,
      icon: Sparkles,
      accent: 'text-emerald-400',
    },
    {
      id: 'categories',
      label: 'Categories',
      value: isLoading ? '…' : categories.length.toLocaleString(),
      sub: 'Active catalog shelves',
      icon: Tags,
      accent: 'text-indigo-300',
    },
  ];

  const hasError = packsQuery.isError || categoriesQuery.isError;
  const errorMessage = formatFirestoreError(packsQuery.error ?? categoriesQuery.error);
  const isRefreshing =
    packsQuery.isFetching || categoriesQuery.isFetching || usersQuery.isFetching;

  return (
    <div className="space-y-10">
      <div className="rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-amber-400">
            Dashboard
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold text-slate-50 md:text-4xl">
            Welcome back, <span className="text-indigo-300">{name}</span>.
          </h1>
          <p className="mt-3 max-w-xl text-sm text-slate-400">
            Live overview of your Preset Zone mobile app users, catalog downloads, and
            top-performing preset packs from Firestore.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              packsQuery.refetch();
              categoriesQuery.refetch();
              usersQuery.refetch();
            }}
            disabled={isRefreshing}
            data-testid="button-refresh-dashboard"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-slate-100 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/add-preset"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
          >
            <PackagePlus className="h-4 w-4" />
            Add Preset Pack
          </Link>
        </div>
      </div>

      {hasError && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div className="flex-1">
            <p className="font-medium text-rose-100">Could not read Firestore analytics</p>
            <p className="mt-1 text-xs text-rose-200/80">{errorMessage}</p>
          </div>
        </div>
      )}

      {usersQuery.isError && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div className="flex-1">
            <p className="font-medium text-amber-100">Could not load app user analytics</p>
            <p className="mt-1 text-xs text-amber-200/80">
              {formatFirestoreError(usersQuery.error)}
            </p>
          </div>
        </div>
      )}

      {/* Mobile App Users & VIP Stats */}
      <div className="space-y-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
          Mobile App Users
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {userStats.map(({ label, value, sub, icon: Icon, id, accent }, i) => (
            <div
              key={id}
              style={{ animationDelay: `${40 + i * 50}ms` }}
              data-testid={`card-stat-${id}`}
              className="rise rounded-2xl border border-slate-700/60 bg-slate-800 p-5 transition hover:-translate-y-0.5 hover:border-slate-600"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">{label}</span>
                <Icon className={`h-4 w-4 ${accent}`} />
              </div>
              <p
                data-testid={`text-stat-${id}`}
                className="font-display mt-4 text-3xl font-bold text-slate-50"
              >
                {value}
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-slate-500">
                {sub}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Catalog Summary Cards */}
      <div className="space-y-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
          Catalog &amp; Downloads
        </p>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map(({ label, value, sub, icon: Icon, id, accent }, i) => (
            <div
              key={id}
              style={{ animationDelay: `${80 + i * 60}ms` }}
              data-testid={`card-stat-${id}`}
              className="rise rounded-2xl border border-slate-700/60 bg-slate-800 p-5 transition hover:-translate-y-0.5 hover:border-slate-600"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">{label}</span>
                <Icon className={`h-4 w-4 ${accent}`} />
              </div>
              <p
                data-testid={`text-stat-${id}`}
                className="font-display mt-4 text-3xl font-bold text-slate-50"
              >
                {value}
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-slate-500">
                {sub}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        {/* Top 5 Most Downloaded Presets */}
        <section
          className="rise rounded-2xl border border-slate-700/60 bg-slate-800 p-6"
          style={{ animationDelay: '300ms' }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-4 w-4 text-amber-400" />
              <h2 className="font-display text-lg font-bold text-slate-100">
                Top 5 Most Downloaded Presets
              </h2>
            </div>
            <Link
              href="/presets"
              className="inline-flex items-center gap-1 text-xs text-indigo-300 hover:text-indigo-200"
            >
              All presets <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <div className="mt-5 space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-900/60" />
              ))}
            </div>
          ) : topPresets.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-700 bg-slate-900/40 px-6 py-10 text-center">
              <p className="text-sm font-medium text-slate-200">No preset packs yet</p>
              <p className="mt-1 text-xs text-slate-400">
                Publish your first preset pack to start tracking downloads here.
              </p>
              <Link
                href="/add-preset"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300"
              >
                <PackagePlus className="h-3.5 w-3.5" />
                Add Preset Pack
              </Link>
            </div>
          ) : (
            <ol className="mt-5 divide-y divide-slate-700/50">
              {topPresets.map((pack, index) => {
                const barWidth = Math.max(
                  6,
                  Math.round((pack.downloads_count / maxDownloads) * 100),
                );
                return (
                  <li
                    key={pack.id}
                    data-testid={`row-top-preset-${index + 1}`}
                    className="flex items-center gap-4 py-3.5"
                  >
                    <span className="w-6 font-mono text-xs font-semibold text-amber-400">
                      #{index + 1}
                    </span>
                    <img
                      src={pack.after_image_url || pack.before_image_url}
                      alt={pack.title}
                      className="h-11 w-11 shrink-0 rounded-lg border border-slate-700 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-slate-100">
                          {pack.title}
                        </p>
                        {pack.is_free && (
                          <span className="shrink-0 rounded-full bg-amber-400/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-amber-300">
                            Free
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="font-mono text-[10px] text-indigo-300">
                          {pack.category || 'Uncategorized'}
                        </span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-900">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-indigo-400"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-sm font-semibold text-slate-100">
                        {pack.downloads_count.toLocaleString()}
                      </p>
                      <p className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                        downloads
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* Services & Quick Links */}
        <section
          className="rise rounded-2xl border border-slate-700/60 bg-slate-800 p-6"
          style={{ animationDelay: '380ms' }}
        >
          <h2 className="font-display text-lg font-bold text-slate-100">Services</h2>
          <p className="mb-5 mt-1 text-xs text-slate-500">Live configuration check</p>
          <ServiceStatus compact />

          <div className="mt-6 border-t border-slate-700/60 pt-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">
              Quick actions
            </p>
            <div className="mt-3 space-y-2">
              <Link
                href="/categories"
                className="flex items-center justify-between rounded-xl border border-slate-700/60 bg-slate-900/50 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition hover:border-amber-400/40 hover:text-amber-300"
              >
                <span>Organize categories</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/presets"
                className="flex items-center justify-between rounded-xl border border-slate-700/60 bg-slate-900/50 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition hover:border-amber-400/40 hover:text-amber-300"
              >
                <span>Manage preset catalog</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
