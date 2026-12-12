import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  SlidersHorizontal,
  Smartphone,
  Save,
  Loader2,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  Download,
  Package,
  Sparkles,
  BarChart3,
  Crown,
  Megaphone,
  BadgeDollarSign,
} from 'lucide-react';
import {
  fetchAppConfig,
  saveAppConfig,
  fetchPresetPacks,
  fetchCategories,
  formatFirestoreError,
  type AdMobConfig,
  type AppConfigValues,
} from '@/lib/firestore';
import { useToast } from '@/hooks/use-toast';
import { Switch } from '@/components/ui/switch';

const EMPTY_FORM: AppConfigValues = {
  android_banner_id: '',
  android_native_id: '',
  android_rewarded_id: '',
  ios_banner_id: '',
  ios_native_id: '',
  ios_rewarded_id: '',
  show_pro_tab: false,
  ads_enabled: true,
  monthly_price: '',
  lifetime_price: '',
};

const ANDROID_FIELDS: Array<{ key: keyof AdMobConfig; label: string; hint: string }> = [
  {
    key: 'android_banner_id',
    label: 'Android Banner ID',
    hint: 'Displayed in persistent bottom or inline banner slots on Android.',
  },
  {
    key: 'android_native_id',
    label: 'Android Native ID',
    hint: 'Rendered inside feed cards and preset grids on Android.',
  },
  {
    key: 'android_rewarded_id',
    label: 'Android Rewarded ID',
    hint: 'Shown before unlocking ad-gated preset packs on Android.',
  },
];

const IOS_FIELDS: Array<{ key: keyof AdMobConfig; label: string; hint: string }> = [
  {
    key: 'ios_banner_id',
    label: 'iOS Banner ID',
    hint: 'Displayed in persistent bottom or inline banner slots on iOS.',
  },
  {
    key: 'ios_native_id',
    label: 'iOS Native ID',
    hint: 'Rendered inside feed cards and preset grids on iOS.',
  },
  {
    key: 'ios_rewarded_id',
    label: 'iOS Rewarded ID',
    hint: 'Shown before unlocking ad-gated preset packs on iOS.',
  },
];

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [form, setForm] = useState<AppConfigValues>(EMPTY_FORM);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const configQuery = useQuery({
    queryKey: ['app_config'],
    queryFn: fetchAppConfig,
  });

  const packsQuery = useQuery({
    queryKey: ['preset_packs'],
    queryFn: fetchPresetPacks,
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  useEffect(() => {
    if (configQuery.data) {
      setForm({
        android_banner_id: configQuery.data.android_banner_id,
        android_native_id: configQuery.data.android_native_id,
        android_rewarded_id: configQuery.data.android_rewarded_id,
        ios_banner_id: configQuery.data.ios_banner_id,
        ios_native_id: configQuery.data.ios_native_id,
        ios_rewarded_id: configQuery.data.ios_rewarded_id,
        show_pro_tab: configQuery.data.show_pro_tab,
        ads_enabled: configQuery.data.ads_enabled,
        monthly_price: configQuery.data.monthly_price,
        lifetime_price: configQuery.data.lifetime_price,
      });
    }
  }, [configQuery.data]);

  const isDirty = useMemo(() => {
    const saved = configQuery.data;
    if (!saved) {
      return (
        form.android_banner_id.trim().length > 0 ||
        form.android_native_id.trim().length > 0 ||
        form.android_rewarded_id.trim().length > 0 ||
        form.ios_banner_id.trim().length > 0 ||
        form.ios_native_id.trim().length > 0 ||
        form.ios_rewarded_id.trim().length > 0 ||
        form.show_pro_tab !== EMPTY_FORM.show_pro_tab ||
        form.ads_enabled !== EMPTY_FORM.ads_enabled ||
        form.monthly_price.trim().length > 0 ||
        form.lifetime_price.trim().length > 0
      );
    }
    return (
      form.android_banner_id.trim() !== saved.android_banner_id ||
      form.android_native_id.trim() !== saved.android_native_id ||
      form.android_rewarded_id.trim() !== saved.android_rewarded_id ||
      form.ios_banner_id.trim() !== saved.ios_banner_id ||
      form.ios_native_id.trim() !== saved.ios_native_id ||
      form.ios_rewarded_id.trim() !== saved.ios_rewarded_id ||
      form.show_pro_tab !== saved.show_pro_tab ||
      form.ads_enabled !== saved.ads_enabled ||
      form.monthly_price.trim() !== saved.monthly_price ||
      form.lifetime_price.trim() !== saved.lifetime_price
    );
  }, [form, configQuery.data]);

  const configuredCount = useMemo(
    () =>
      [
        form.android_banner_id,
        form.android_native_id,
        form.android_rewarded_id,
        form.ios_banner_id,
        form.ios_native_id,
        form.ios_rewarded_id,
      ].filter((v) => v.trim().length > 0).length,
    [form],
  );

  const analytics = useMemo(() => {
    const packs = packsQuery.data ?? [];
    const categories = categoriesQuery.data ?? [];
    const totalDownloads = packs.reduce((sum, p) => sum + p.downloads_count, 0);
    const adUnlockedPacks = packs.filter((p) => !p.is_free).length;
    const freePacks = packs.length - adUnlockedPacks;
    return {
      totalPacks: packs.length,
      totalDownloads,
      adUnlockedPacks,
      freePacks,
      totalCategories: categories.length,
    };
  }, [packsQuery.data, categoriesQuery.data]);

  const saveMutation = useMutation({
    mutationFn: (next: AppConfigValues) => saveAppConfig(next),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['app_config'] });
      toast({
        title: 'App configuration saved',
        description: 'Updated settings/app_config in Firestore.',
      });
    },
    onError: (err) => {
      toast({
        variant: 'destructive',
        title: 'Could not save app configuration',
        description: formatFirestoreError(err),
      });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(form);
  };

  const handleCopy = async (key: keyof AdMobConfig) => {
    const value = form[key].trim();
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      toast({ variant: 'destructive', title: 'Could not copy to clipboard' });
    }
  };

  const renderField = ({
    key,
    label,
    hint,
  }: {
    key: keyof AdMobConfig;
    label: string;
    hint: string;
  }) => {
    const value = form[key];
    const trimmed = value.trim();
    const looksUnusual = trimmed.length > 0 && !trimmed.startsWith('ca-app-pub-');

    return (
      <div key={key}>
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={key}
            className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-300"
          >
            {label}
          </label>
          <span className="font-mono text-[10px] text-slate-500">{key}</span>
        </div>
        <div className="relative mt-2 flex items-center">
          <input
            id={key}
            type="text"
            value={value}
            onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
            placeholder="ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY"
            disabled={configQuery.isLoading || saveMutation.isPending}
            data-testid={`input-${key}`}
            className="w-full rounded-xl border border-slate-700 bg-slate-900/80 py-2.5 pl-4 pr-11 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20 disabled:opacity-60"
          />
          {trimmed && (
            <button
              type="button"
              onClick={() => handleCopy(key)}
              className="absolute right-2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
              title={`Copy ${label}`}
              aria-label={`Copy ${label}`}
            >
              {copiedKey === key ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>
        <p className="mt-1.5 text-[11px] text-slate-500">
          {looksUnusual ? (
            <span className="text-amber-300">
              Production AdMob unit IDs usually start with ca-app-pub-
            </span>
          ) : (
            hint
          )}
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <div className="rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-amber-400">
            Remote configuration
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold text-slate-50 md:text-4xl">
            App Settings &amp; Analytics
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Manage remote mobile app configuration in Firestore (settings/app_config) and monitor
            monetization readiness across your catalog.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            configQuery.refetch();
            packsQuery.refetch();
            categoriesQuery.refetch();
          }}
          disabled={configQuery.isFetching}
          data-testid="button-refresh-settings"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-slate-100 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${configQuery.isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Analytics Snapshot */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            id: 'ad-gated',
            label: 'Ad-Unlocked Packs',
            value: packsQuery.isLoading ? '…' : analytics.adUnlockedPacks.toLocaleString(),
            sub: `${analytics.freePacks} daily free`,
            icon: BarChart3,
            accent: 'text-amber-400',
          },
          {
            id: 'total-downloads',
            label: 'Total Downloads',
            value: packsQuery.isLoading ? '…' : analytics.totalDownloads.toLocaleString(),
            sub: 'Across all packs',
            icon: Download,
            accent: 'text-indigo-300',
          },
          {
            id: 'catalog-packs',
            label: 'Catalog Packs',
            value: packsQuery.isLoading ? '…' : analytics.totalPacks.toLocaleString(),
            sub: `${analytics.totalCategories} categories`,
            icon: Package,
            accent: 'text-indigo-300',
          },
          {
            id: 'admob-units',
            label: 'AdMob Units Set',
            value: configQuery.isLoading ? '…' : `${configuredCount} / 6`,
            sub: 'settings/app_config',
            icon: Sparkles,
            accent: configuredCount === 6 ? 'text-emerald-400' : 'text-amber-400',
          },
        ].map(({ id, label, value, sub, icon: Icon, accent }, i) => (
          <div
            key={id}
            style={{ animationDelay: `${60 + i * 50}ms` }}
            className="rise rounded-2xl border border-slate-700/60 bg-slate-800 p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">{label}</span>
              <Icon className={`h-4 w-4 ${accent}`} />
            </div>
            <p className="font-display mt-3 text-2xl font-bold text-slate-50">{value}</p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-slate-500">
              {sub}
            </p>
          </div>
        ))}
      </div>

      {/* Error State */}
      {configQuery.isError && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div className="flex-1">
            <p className="font-medium text-rose-100">Unable to load settings/app_config</p>
            <p className="mt-1 text-xs text-rose-200/80">
              {formatFirestoreError(configQuery.error)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => configQuery.refetch()}
            className="rounded-lg border border-rose-400/30 px-3 py-1.5 text-xs text-rose-100 hover:bg-rose-500/20"
          >
            Retry
          </button>
        </div>
      )}

      {/* AdMob Configuration Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <section
          className="rise rounded-2xl border border-slate-700/60 bg-slate-800 p-6"
          style={{ animationDelay: '180ms' }}
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-700/60 pb-5">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-400/15 text-amber-400">
                <SlidersHorizontal className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-100">
                  AdMob Configuration
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Enter your production AdMob Ad Unit IDs. Saved directly to Firestore{' '}
                  <span className="font-mono text-indigo-300">settings/app_config</span> so the
                  mobile app can fetch them dynamically.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isDirty && (
                <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-amber-300">
                  Unsaved changes
                </span>
              )}
              {configQuery.data?.updated_at && (
                <span className="font-mono text-[10px] text-slate-500">
                  Saved {configQuery.data.updated_at.toLocaleString()}
                </span>
              )}
            </div>
          </div>

          {configQuery.isLoading ? (
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              {[0, 1].map((col) => (
                <div key={col} className="space-y-4">
                  <div className="h-5 w-32 animate-pulse rounded bg-slate-700" />
                  <div className="h-11 animate-pulse rounded-xl bg-slate-900/70" />
                  <div className="h-11 animate-pulse rounded-xl bg-slate-900/70" />
                  <div className="h-11 animate-pulse rounded-xl bg-slate-900/70" />
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              {/* Android Column */}
              <div className="space-y-5 rounded-xl border border-slate-700/60 bg-slate-900/40 p-5">
                <div className="flex items-center gap-2.5">
                  <Smartphone className="h-4 w-4 text-emerald-400" />
                  <h3 className="font-display text-sm font-bold text-slate-100">Android Ad Units</h3>
                </div>
                <div className="space-y-4">{ANDROID_FIELDS.map(renderField)}</div>
              </div>

              {/* iOS Column */}
              <div className="space-y-5 rounded-xl border border-slate-700/60 bg-slate-900/40 p-5">
                <div className="flex items-center gap-2.5">
                  <Smartphone className="h-4 w-4 text-indigo-300" />
                  <h3 className="font-display text-sm font-bold text-slate-100">iOS Ad Units</h3>
                </div>
                <div className="space-y-4">{IOS_FIELDS.map(renderField)}</div>
              </div>
            </div>
          )}

          {/* Pro Tab, Global Ad Kill Switch & Dynamic Pricing */}
          {!configQuery.isLoading && (
            <div className="mt-6 space-y-5 rounded-xl border border-slate-700/60 bg-slate-900/40 p-5">
              <div className="flex items-center gap-2.5">
                <BadgeDollarSign className="h-4 w-4 text-amber-400" />
                <h3 className="font-display text-sm font-bold text-slate-100">
                  Monetization, Pro Tab &amp; Pricing
                </h3>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-700/70 bg-slate-900/70 px-4 py-3.5">
                  <div className="flex items-start gap-3">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-500/15 text-indigo-300">
                      <Crown className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-slate-100">Show Pro Tab</p>
                        <span className="font-mono text-[10px] text-slate-500">show_pro_tab</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {form.show_pro_tab
                          ? 'Pro / VIP upgrade tab is visible in the mobile app.'
                          : 'Pro / VIP upgrade tab is hidden from mobile navigation.'}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={form.show_pro_tab}
                    onCheckedChange={(checked) =>
                      setForm((prev) => ({ ...prev, show_pro_tab: checked }))
                    }
                    disabled={configQuery.isLoading || saveMutation.isPending}
                    data-testid="switch-show_pro_tab"
                    aria-label="Show Pro Tab in mobile app"
                  />
                </div>

                <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-700/70 bg-slate-900/70 px-4 py-3.5">
                  <div className="flex items-start gap-3">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-400/15 text-amber-400">
                      <Megaphone className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-slate-100">Global Ad Switch</p>
                        <span className="font-mono text-[10px] text-slate-500">ads_enabled</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {form.ads_enabled
                          ? 'Ads are active across banner, native, and rewarded placements.'
                          : 'Kill switch active — all mobile app ads are disabled globally.'}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={form.ads_enabled}
                    onCheckedChange={(checked) =>
                      setForm((prev) => ({ ...prev, ads_enabled: checked }))
                    }
                    disabled={configQuery.isLoading || saveMutation.isPending}
                    data-testid="switch-ads_enabled"
                    aria-label="Enable ads globally"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="monthly_price"
                      className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-300"
                    >
                      Monthly Price
                    </label>
                    <span className="font-mono text-[10px] text-slate-500">monthly_price</span>
                  </div>
                  <input
                    id="monthly_price"
                    type="text"
                    value={form.monthly_price}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, monthly_price: e.target.value }))
                    }
                    placeholder="e.g. $4.99/mo"
                    disabled={configQuery.isLoading || saveMutation.isPending}
                    data-testid="input-monthly_price"
                    className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20 disabled:opacity-60"
                  />
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Dynamic display text shown for the monthly Pro subscription.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="lifetime_price"
                      className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-300"
                    >
                      Lifetime Price
                    </label>
                    <span className="font-mono text-[10px] text-slate-500">lifetime_price</span>
                  </div>
                  <input
                    id="lifetime_price"
                    type="text"
                    value={form.lifetime_price}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, lifetime_price: e.target.value }))
                    }
                    placeholder="e.g. $29.99"
                    disabled={configQuery.isLoading || saveMutation.isPending}
                    data-testid="input-lifetime_price"
                    className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20 disabled:opacity-60"
                  />
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Dynamic display text shown for the one-time lifetime Pro unlock.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/60 pt-5">
            <p className="text-xs text-slate-500">
              Document path: <span className="font-mono text-slate-300">settings/app_config</span>
            </p>
            <button
              type="submit"
              disabled={configQuery.isLoading || saveMutation.isPending}
              data-testid="button-save-admob"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saveMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save App Configuration
                </>
              )}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
