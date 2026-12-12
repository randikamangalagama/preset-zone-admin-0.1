import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Tags,
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  Check,
  X,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import {
  fetchCategories,
  fetchPresetPacks,
  createCategory,
  updateCategoryName,
  reorderCategories,
  deleteCategory,
  formatFirestoreError,
  type Category,
} from '@/lib/firestore';
import { useToast } from '@/hooks/use-toast';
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

export default function CategoriesPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const packsQuery = useQuery({
    queryKey: ['preset_packs'],
    queryFn: fetchPresetPacks,
  });

  const categories = categoriesQuery.data ?? [];
  const packs = packsQuery.data ?? [];

  const packCountByCategory = packs.reduce<Record<string, number>>((acc, pack) => {
    const key = pack.category.trim().toLowerCase();
    if (key) acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  const addMutation = useMutation({
    mutationFn: async (name: string) => {
      const nextOrder =
        categories.length > 0 ? Math.max(...categories.map((c) => c.order)) + 1 : 0;
      return createCategory(name, nextOrder);
    },
    onSuccess: () => {
      setNewName('');
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast({ title: 'Category added', description: 'Saved to Firestore.' });
    },
    onError: (err) => {
      toast({
        variant: 'destructive',
        title: 'Could not add category',
        description: formatFirestoreError(err),
      });
    },
  });

  const renameMutation = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => updateCategoryName(id, name),
    onSuccess: () => {
      setEditingId(null);
      setEditingName('');
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast({ title: 'Category updated' });
    },
    onError: (err) => {
      toast({
        variant: 'destructive',
        title: 'Could not rename category',
        description: formatFirestoreError(err),
      });
    },
  });

  const reorderMutation = useMutation({
    mutationFn: (orderedIds: string[]) => reorderCategories(orderedIds),
    onMutate: async (orderedIds) => {
      await queryClient.cancelQueries({ queryKey: ['categories'] });
      const prev = queryClient.getQueryData<Category[]>(['categories']);
      if (prev) {
        const byId = new Map(prev.map((c) => [c.id, c]));
        const next = orderedIds
          .map((id, idx) => {
            const found = byId.get(id);
            return found ? { ...found, order: idx } : null;
          })
          .filter((c): c is Category => c !== null);
        queryClient.setQueryData(['categories'], next);
      }
      return { prev };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['categories'], ctx.prev);
      toast({
        variant: 'destructive',
        title: 'Could not reorder categories',
        description: formatFirestoreError(err),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: () => {
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast({ title: 'Category deleted' });
    },
    onError: (err) => {
      toast({
        variant: 'destructive',
        title: 'Could not delete category',
        description: formatFirestoreError(err),
      });
    },
  });

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const duplicate = categories.some(
      (c) => c.name.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (duplicate) {
      toast({
        variant: 'destructive',
        title: 'Duplicate category',
        description: `"${trimmed}" already exists.`,
      });
      return;
    }
    addMutation.mutate(trimmed);
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setEditingName(cat.name);
  };

  const commitEdit = (id: string) => {
    const trimmed = editingName.trim();
    if (!trimmed) return;
    renameMutation.mutate({ id, name: trimmed });
  };

  const moveCategory = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= categories.length) return;
    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    reorderMutation.mutate(reordered.map((c) => c.id));
  };

  return (
    <div className="space-y-8">
      <div className="rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-amber-400">
            Catalog structure
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold text-slate-50 md:text-4xl">
            Categories
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-400">
            Create, rename, reorder, and delete preset shelves stored in Firestore. Order controls
            how categories appear in dropdowns and the app.
          </p>
        </div>
        <button
          type="button"
          onClick={() => categoriesQuery.refetch()}
          disabled={categoriesQuery.isFetching}
          data-testid="button-refresh-categories"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-slate-100 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${categoriesQuery.isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Add Category Card */}
      <form
        onSubmit={handleAdd}
        className="rise rounded-2xl border border-slate-700/60 bg-slate-800 p-5"
        style={{ animationDelay: '60ms' }}
      >
        <label
          htmlFor="new-category-name"
          className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400"
        >
          New category
        </label>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            id="new-category-name"
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Moody Film, Golden Hour, Street Editorial"
            disabled={addMutation.isPending}
            data-testid="input-new-category"
            className="flex-1 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={addMutation.isPending || !newName.trim()}
            data-testid="button-add-category"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {addMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Add Category
          </button>
        </div>
      </form>

      {/* Error State */}
      {categoriesQuery.isError && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div className="flex-1">
            <p className="font-medium text-rose-100">Unable to load categories</p>
            <p className="mt-1 text-xs text-rose-200/80">
              {formatFirestoreError(categoriesQuery.error)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => categoriesQuery.refetch()}
            className="rounded-lg border border-rose-400/30 px-3 py-1.5 text-xs text-rose-100 hover:bg-rose-500/20"
          >
            Retry
          </button>
        </div>
      )}

      {/* Categories List */}
      <section
        className="rise overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-800"
        style={{ animationDelay: '120ms' }}
      >
        <div className="flex items-center justify-between border-b border-slate-700/60 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Tags className="h-4 w-4 text-amber-400" />
            <h2 className="font-display text-base font-bold text-slate-100">
              All Categories
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-400">
            {categories.length} {categories.length === 1 ? 'category' : 'categories'}
          </span>
        </div>

        {categoriesQuery.isLoading ? (
          <div className="divide-y divide-slate-700/50">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-4 px-6 py-4">
                <div className="h-4 w-6 animate-pulse rounded bg-slate-700" />
                <div className="h-4 w-40 animate-pulse rounded bg-slate-700" />
                <div className="ml-auto h-7 w-28 animate-pulse rounded bg-slate-700" />
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-slate-700 bg-slate-900/70 text-slate-500">
              <Tags className="h-5 w-5" />
            </div>
            <p className="font-display mt-4 text-base font-semibold text-slate-200">
              No categories yet
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-400">
              Add your first category above before uploading preset packs so every pack has a shelf.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-700/50">
            {categories.map((cat, index) => {
              const isEditing = editingId === cat.id;
              const packCount = packCountByCategory[cat.name.trim().toLowerCase()] ?? 0;

              return (
                <li
                  key={cat.id}
                  data-testid={`row-category-${cat.id}`}
                  className="flex flex-wrap items-center gap-3 px-6 py-4 transition hover:bg-slate-700/20"
                >
                  <span className="w-7 font-mono text-xs text-amber-400/90">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  {isEditing ? (
                    <div className="flex flex-1 items-center gap-2">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit(cat.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        autoFocus
                        data-testid={`input-edit-category-${cat.id}`}
                        className="flex-1 rounded-lg border border-amber-400/60 bg-slate-900 px-3 py-1.5 text-sm text-slate-100 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => commitEdit(cat.id)}
                        disabled={renameMutation.isPending || !editingName.trim()}
                        data-testid={`button-save-category-${cat.id}`}
                        className="rounded-lg bg-amber-400 p-1.5 text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
                        aria-label="Save category name"
                      >
                        {renameMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Check className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-400 transition hover:text-slate-200"
                        aria-label="Cancel edit"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="truncate text-sm font-medium text-slate-100">
                          {cat.name}
                        </span>
                        <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 font-mono text-[10px] text-indigo-300">
                          {packCount} {packCount === 1 ? 'pack' : 'packs'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveCategory(index, -1)}
                          disabled={index === 0 || reorderMutation.isPending}
                          data-testid={`button-move-up-${cat.id}`}
                          className="rounded-lg border border-slate-700/80 bg-slate-900/60 p-1.5 text-slate-400 transition hover:border-slate-600 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                          title="Move up"
                          aria-label="Move category up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveCategory(index, 1)}
                          disabled={index === categories.length - 1 || reorderMutation.isPending}
                          data-testid={`button-move-down-${cat.id}`}
                          className="rounded-lg border border-slate-700/80 bg-slate-900/60 p-1.5 text-slate-400 transition hover:border-slate-600 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                          title="Move down"
                          aria-label="Move category down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(cat)}
                          data-testid={`button-edit-category-${cat.id}`}
                          className="ml-1 rounded-lg border border-slate-700/80 bg-slate-900/60 p-1.5 text-slate-400 transition hover:border-amber-400/50 hover:text-amber-300"
                          title="Rename category"
                          aria-label="Rename category"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cat)}
                          data-testid={`button-delete-category-${cat.id}`}
                          className="rounded-lg border border-slate-700/80 bg-slate-900/60 p-1.5 text-slate-400 transition hover:border-rose-400/50 hover:text-rose-400"
                          title="Delete category"
                          aria-label="Delete category"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="border-slate-700 bg-slate-900 text-slate-100">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-slate-50">
              Delete "{deleteTarget?.name}"?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              {deleteTarget &&
              (packCountByCategory[deleteTarget.name.trim().toLowerCase()] ?? 0) > 0
                ? `This category is currently assigned to ${
                    packCountByCategory[deleteTarget.name.trim().toLowerCase()]
                  } preset pack(s). Existing packs will keep their category text, but it will no longer appear in the category list.`
                : 'This permanently removes the category document from Firestore.'}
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
              {deleteMutation.isPending ? 'Deleting…' : 'Delete Category'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
