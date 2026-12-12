import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'wouter';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Layers,
  Search,
  Trash2,
  PackagePlus,
  Download,
  FileCode2,
  Sparkles,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  Eye,
  Pencil,
  Loader2,
} from 'lucide-react';
import {
  fetchPresetPacks,
  fetchCategories,
  togglePresetPackFree,
  updatePresetPack,
  deletePresetPack,
  formatFirestoreError,
  type PresetPack,
  type UpdatePresetPackInput,
} from '@/lib/firestore';
import { useToast } from '@/hooks/use-toast';
import { Switch } from '@/components/ui/switch';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

export default function PresetsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'free' | 'ad'>('all');
  const [deleteTarget, setDeleteTarget] = useState<PresetPack | null>(null);
  const [inspectTarget, setInspectTarget] = useState<PresetPack | null>(null);
  const [editTarget, setEditTarget] = useState<PresetPack | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editIsFree, setEditIsFree] = useState(false);

  const packsQuery = useQuery({
    queryKey: ['preset_packs'],
    queryFn: fetchPresetPacks,
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const packs = packsQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];

  const categoryOptions = useMemo(() => {
    const set = new Set<string>(categories.map((c) => c.name));
    packs.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [categories, packs]);

  const filteredPacks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packs.filter((pack) => {
      if (categoryFilter !== 'all' && pack.category !== categoryFilter) return false;
      if (statusFilter === 'free' && !pack.is_free) return false;
      if (statusFilter === 'ad' && pack.is_free) return false;
      if (!q) return true;
      return (
        pack.title.toLowerCase().includes(q) ||
        pack.category.toLowerCase().includes(q) ||
        pack.color_tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [packs, search, categoryFilter, statusFilter]);

  const toggleMutation = useMutation({
    mutationFn: ({ id, isFree }: { id: string; isFree: boolean }) =>
      togglePresetPackFree(id, isFree),
    onMutate: async ({ id, isFree }) => {
      await queryClient.cancelQueries({ queryKey: ['preset_packs'] });
      const prev = queryClient.getQueryData<PresetPack[]>(['preset_packs']);
      if (prev) {
        queryClient.setQueryData<PresetPack[]>(
          ['preset_packs'],
          prev.map((p) => (p.id === id ? { ...p, is_free: isFree } : p)),
        );
      }
      return { prev };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['preset_packs'], ctx.prev);
      toast({
        variant: 'destructive',
        title: 'Could not update status',
        description: formatFirestoreError(err),
      });
    },
    onSuccess: (_data, { isFree }) => {
      toast({
        title: isFree ? 'Marked as Daily Free Preset' : 'Switched to Ad-Unlocked',
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['preset_packs'] });
    },
  });

  const editMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdatePresetPackInput }) =>
      updatePresetPack(id, input),
    onSuccess: () => {
      setEditTarget(null);
      queryClient.invalidateQueries({ queryKey: ['preset_packs'] });
      toast({ title: 'Preset pack updated' });
    },
    onError: (err) => {
      toast({
        variant: 'destructive',
        title: 'Could not update pack',
        description: formatFirestoreError(err),
      });
    },
  });

  const openEdit = (pack: PresetPack) => {
    setEditTarget(pack);
    setEditTitle(pack.title);
    setEditCategory(pack.category);
    setEditTags(pack.color_tags.join(', '));
    setEditIsFree(pack.is_free);
  };

  const handleEditSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!editTarget || !editTitle.trim()) return;
    const tags = Array.from(
      new Set(
        editTags
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean),
      ),
    );
    editMutation.mutate({
      id: editTarget.id,
      input: {
        title: editTitle.trim(),
        category: editCategory,
        color_tags: tags,
        is_free: editIsFree,
      },
    });
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deletePresetPack(id),
    onSuccess: () => {
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['preset_packs'] });
      toast({ title: 'Preset pack deleted' });
    },
    onError: (err) => {
      toast({
        variant: 'destructive',
        title: 'Could not delete pack',
        description: formatFirestoreError(err),
      });
    },
  });

  return (
    <div className="space-y-8">
      <div className="rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-amber-400">
            Catalog inventory
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold text-slate-50 md:text-4xl">
            Manage Presets
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-400">
            Search uploaded preset packs, preview Before/After grades, toggle Daily Free vs
            Ad-Unlocked status, or delete packs.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => packsQuery.refetch()}
            disabled={packsQuery.isFetching}
            data-testid="button-refresh-presets"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-slate-100 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${packsQuery.isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/add-preset"
            data-testid="link-add-preset-cta"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
          >
            <PackagePlus className="h-4 w-4" />
            Add Preset Pack
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div
        className="rise grid gap-3 rounded-2xl border border-slate-700/60 bg-slate-800 p-4 md:grid-cols-[1fr_200px_180px]"
        style={{ animationDelay: '60ms' }}
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, category, or tag…"
            data-testid="input-search-presets"
            className="w-full rounded-xl border border-slate-700 bg-slate-900/80 py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          data-testid="select-filter-category"
          className="rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-200 focus:border-amber-400/60 focus:outline-none"
        >
          <option value="all">All categories</option>
          {categoryOptions.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'free' | 'ad')}
          data-testid="select-filter-status"
          className="rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-200 focus:border-amber-400/60 focus:outline-none"
        >
          <option value="all">All access types</option>
          <option value="free">Daily Free only</option>
          <option value="ad">Ad-Unlocked only</option>
        </select>
      </div>

      {/* Error State */}
      {packsQuery.isError && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div className="flex-1">
            <p className="font-medium text-rose-100">Unable to load preset packs</p>
            <p className="mt-1 text-xs text-rose-200/80">
              {formatFirestoreError(packsQuery.error)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => packsQuery.refetch()}
            className="rounded-lg border border-rose-400/30 px-3 py-1.5 text-xs text-rose-100 hover:bg-rose-500/20"
          >
            Retry
          </button>
        </div>
      )}

      {/* Table / List */}
      <section
        className="rise overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-800"
        style={{ animationDelay: '120ms' }}
      >
        <div className="flex items-center justify-between border-b border-slate-700/60 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Layers className="h-4 w-4 text-amber-400" />
            <h2 className="font-display text-base font-bold text-slate-100">Preset Packs</h2>
          </div>
          <span className="font-mono text-xs text-slate-400">
            Showing {filteredPacks.length} of {packs.length}
          </span>
        </div>

        {packsQuery.isLoading ? (
          <div className="divide-y divide-slate-700/50">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4 px-6 py-4">
                <div className="h-14 w-28 animate-pulse rounded-lg bg-slate-700" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-44 animate-pulse rounded bg-slate-700" />
                  <div className="h-3 w-28 animate-pulse rounded bg-slate-700" />
                </div>
                <div className="h-7 w-24 animate-pulse rounded bg-slate-700" />
              </div>
            ))}
          </div>
        ) : filteredPacks.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-slate-700 bg-slate-900/70 text-slate-500">
              <Layers className="h-5 w-5" />
            </div>
            <p className="font-display mt-4 text-base font-semibold text-slate-200">
              {packs.length === 0 ? 'No preset packs uploaded yet' : 'No matching preset packs'}
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-400">
              {packs.length === 0
                ? 'Upload your first preset pack with before/after photos and .dng files to populate the catalog.'
                : 'Try clearing your search or changing the category/access filter.'}
            </p>
            {packs.length === 0 && (
              <Link
                href="/add-preset"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
              >
                <PackagePlus className="h-3.5 w-3.5" />
                Add Preset Pack
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-700/60 bg-slate-900/40 font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
                  <th className="px-6 py-3.5">Before / After</th>
                  <th className="px-4 py-3.5">Pack</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Downloads</th>
                  <th className="px-4 py-3.5">Free / Ad Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {filteredPacks.map((pack) => (
                  <tr
                    key={pack.id}
                    data-testid={`row-preset-${pack.id}`}
                    className="transition hover:bg-slate-700/20"
                  >
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => setInspectTarget(pack)}
                        className="group relative flex items-center gap-1 overflow-hidden rounded-lg border border-slate-700 bg-slate-900 p-1 transition hover:border-amber-400/60"
                        title="Inspect Before / After"
                      >
                        <img
                          src={pack.before_image_url}
                          alt={`${pack.title} before`}
                          className="h-12 w-12 rounded object-cover"
                        />
                        <img
                          src={pack.after_image_url}
                          alt={`${pack.title} after`}
                          className="h-12 w-12 rounded object-cover"
                        />
                      </button>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-slate-100">{pack.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                          <FileCode2 className="h-3 w-3 text-slate-500" />
                          {pack.dng_files.length} .dng
                        </span>
                        {pack.color_tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-slate-900/80 px-2 py-0.5 font-mono text-[10px] text-slate-400"
                          >
                            #{tag}
                          </span>
                        ))}
                        {pack.color_tags.length > 3 && (
                          <span className="font-mono text-[10px] text-slate-500">
                            +{pack.color_tags.length - 3}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-0.5 font-mono text-[11px] text-indigo-200">
                        {pack.category || 'Uncategorized'}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-200">
                        <Download className="h-3.5 w-3.5 text-slate-500" />
                        {pack.downloads_count.toLocaleString()}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2.5">
                        <Switch
                          checked={pack.is_free}
                          onCheckedChange={(checked) =>
                            toggleMutation.mutate({ id: pack.id, isFree: checked })
                          }
                          data-testid={`switch-free-${pack.id}`}
                          aria-label={`Toggle Free status for ${pack.title}`}
                        />
                        {pack.is_free ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-amber-300">
                            <Sparkles className="h-3 w-3" /> Free
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-700/70 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
                            Ad
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInspectTarget(pack)}
                          className="rounded-lg border border-slate-700/80 bg-slate-900/60 p-2 text-slate-400 transition hover:border-slate-500 hover:text-slate-100"
                          title="Inspect pack"
                          aria-label={`Inspect ${pack.title}`}
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(pack)}
                          data-testid={`button-edit-preset-${pack.id}`}
                          className="rounded-lg border border-slate-700/80 bg-slate-900/60 p-2 text-slate-400 transition hover:border-amber-400/50 hover:text-amber-300"
                          title="Edit pack"
                          aria-label={`Edit ${pack.title}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(pack)}
                          data-testid={`button-delete-preset-${pack.id}`}
                          className="rounded-lg border border-slate-700/80 bg-slate-900/60 p-2 text-slate-400 transition hover:border-rose-400/50 hover:text-rose-400"
                          title="Delete preset pack"
                          aria-label={`Delete ${pack.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Inspect Pack Modal */}
      <Dialog open={Boolean(inspectTarget)} onOpenChange={(open) => !open && setInspectTarget(null)}>
        <DialogContent className="max-w-2xl border-slate-700 bg-slate-900 text-slate-100">
          {inspectTarget && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-xl text-slate-50">
                  {inspectTarget.title}
                </DialogTitle>
                <DialogDescription className="text-slate-400">
                  {inspectTarget.category} · {inspectTarget.downloads_count.toLocaleString()}{' '}
                  downloads · {inspectTarget.is_free ? 'Daily Free Preset' : 'Ad-Unlocked'}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
                  <p className="border-b border-slate-800 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-slate-400">
                    Before
                  </p>
                  <img
                    src={inspectTarget.before_image_url}
                    alt="Before"
                    className="h-56 w-full object-cover"
                  />
                </div>
                <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
                  <p className="border-b border-slate-800 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-amber-400">
                    After
                  </p>
                  <img
                    src={inspectTarget.after_image_url}
                    alt="After"
                    className="h-56 w-full object-cover"
                  />
                </div>
              </div>

              {inspectTarget.color_tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {inspectTarget.color_tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-0.5 font-mono text-[11px] text-indigo-200"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                  DNG Files ({inspectTarget.dng_files.length})
                </p>
                <ul className="mt-2 max-h-40 divide-y divide-slate-800 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/60">
                  {inspectTarget.dng_files.map((file, idx) => (
                    <li
                      key={`${file.name}-${idx}`}
                      className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs"
                    >
                      <span className="truncate text-slate-200">{file.name}</span>
                      {file.url && (
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 text-amber-400 hover:text-amber-300"
                        >
                          Open <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Pack Modal */}
      <Dialog open={Boolean(editTarget)} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent className="max-w-lg border-slate-700 bg-slate-900 text-slate-100">
          {editTarget && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-xl text-slate-50">
                  Edit Preset Pack
                </DialogTitle>
                <DialogDescription className="text-slate-400">
                  Update metadata for "{editTarget.title}" in Firestore.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="edit-pack-title"
                    className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400"
                  >
                    Pack Title
                  </label>
                  <input
                    id="edit-pack-title"
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    required
                    disabled={editMutation.isPending}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-slate-100 focus:border-amber-400/60 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-pack-category"
                    className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400"
                  >
                    Category
                  </label>
                  <select
                    id="edit-pack-category"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    disabled={editMutation.isPending}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-slate-100 focus:border-amber-400/60 focus:outline-none"
                  >
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="edit-pack-tags"
                    className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400"
                  >
                    Color / Mood Tags (comma-separated)
                  </label>
                  <input
                    id="edit-pack-tags"
                    type="text"
                    value={editTags}
                    onChange={(e) => setEditTags(e.target.value)}
                    placeholder="dark, moody, blue"
                    disabled={editMutation.isPending}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-slate-100 focus:border-amber-400/60 focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-700/70 bg-slate-800/70 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-100">Daily Free Preset</p>
                    <p className="text-xs text-slate-400">
                      {editIsFree ? 'Free download without ad' : 'Ad-unlocked pack'}
                    </p>
                  </div>
                  <Switch
                    checked={editIsFree}
                    onCheckedChange={setEditIsFree}
                    disabled={editMutation.isPending}
                    aria-label="Daily Free Preset"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditTarget(null)}
                    disabled={editMutation.isPending}
                    className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={editMutation.isPending || !editTitle.trim()}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                  >
                    {editMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent className="border-slate-700 bg-slate-900 text-slate-100">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-slate-50">
              Delete "{deleteTarget?.title}"?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              This permanently removes the preset pack document from Firestore. Uploaded files in
              Cloudinary are not automatically purged.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
              disabled={deleteMutation.isPending}
              className="bg-rose-500 text-white hover:bg-rose-600"
            >
              {deleteMutation.isPending ? 'Deleting…' : 'Delete Pack'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
