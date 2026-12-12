import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'wouter';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  PackagePlus,
  Upload,
  Image as ImageIcon,
  FileCode2,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  ArrowRight,
  Tags,
} from 'lucide-react';
import {
  fetchCategories,
  createPresetPack,
  formatFirestoreError,
  type DngFile,
} from '@/lib/firestore';
import { uploadToCloudinary } from '@/lib/cloudinary';
import { cloudinaryConfigured, missingCloudinaryConfig } from '@/config/cloudinary';
import { useToast } from '@/hooks/use-toast';
import { Switch } from '@/components/ui/switch';

interface UploadItemStatus {
  id: string;
  label: string;
  status: 'queued' | 'uploading' | 'done' | 'error';
  percent: number;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AddPresetPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });
  const categories = categoriesQuery.data ?? [];

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [isFree, setIsFree] = useState(false);

  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const [dngFiles, setDngFiles] = useState<File[]>([]);

  const [beforePreview, setBeforePreview] = useState<string | null>(null);
  const [afterPreview, setAfterPreview] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [overallProgress, setOverallProgress] = useState(0);
  const [stageLabel, setStageLabel] = useState('');
  const [uploadItems, setUploadItems] = useState<UploadItemStatus[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastCreatedTitle, setLastCreatedTitle] = useState<string | null>(null);

  // Auto-select first category if none chosen yet
  useEffect(() => {
    if (!category && categories.length > 0) {
      setCategory(categories[0].name);
    }
  }, [categories, category]);

  // Manage object URLs cleanly
  useEffect(() => {
    if (!beforeFile) {
      setBeforePreview(null);
      return;
    }
    const url = URL.createObjectURL(beforeFile);
    setBeforePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [beforeFile]);

  useEffect(() => {
    if (!afterFile) {
      setAfterPreview(null);
      return;
    }
    const url = URL.createObjectURL(afterFile);
    setAfterPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [afterFile]);

  const parsedTags = useMemo(() => {
    const raw = tagsInput
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    return Array.from(new Set(raw));
  }, [tagsInput]);

  const handleImagePick = (
    e: ChangeEvent<HTMLInputElement>,
    setter: (file: File | null) => void,
  ) => {
    const file = e.target.files?.[0] ?? null;
    if (file) setter(file);
    e.target.value = '';
  };

  const handleDngPick = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length === 0) return;
    setDngFiles((prev) => {
      const existing = new Set(prev.map((f) => `${f.name}-${f.size}`));
      const unique = picked.filter((f) => !existing.has(`${f.name}-${f.size}`));
      return [...prev, ...unique];
    });
    e.target.value = '';
  };

  const removeDng = (index: number) => {
    setDngFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const resetForm = () => {
    setTitle('');
    setTagsInput('');
    setIsFree(false);
    setBeforeFile(null);
    setAfterFile(null);
    setDngFiles([]);
    setOverallProgress(0);
    setStageLabel('');
    setUploadItems([]);
    setSubmitError(null);
  };

  const canSubmit =
    cloudinaryConfigured &&
    !isSubmitting &&
    title.trim().length > 0 &&
    category.trim().length > 0 &&
    beforeFile !== null &&
    afterFile !== null &&
    dngFiles.length > 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setLastCreatedTitle(null);

    if (!cloudinaryConfigured) {
      setSubmitError(
        `Cloudinary is missing: ${missingCloudinaryConfig.join(', ')}. Configure them before uploading.`,
      );
      return;
    }
    if (!title.trim() || !category.trim() || !beforeFile || !afterFile || dngFiles.length === 0) {
      setSubmitError('Please fill in the title, category, before/after images, and at least one .dng file.');
      return;
    }

    setIsSubmitting(true);
    setOverallProgress(0);

    const allFiles: Array<{
      id: string;
      label: string;
      file: File;
      resourceType: 'image' | 'raw';
    }> = [
      { id: 'before', label: `Before: ${beforeFile.name}`, file: beforeFile, resourceType: 'image' },
      { id: 'after', label: `After: ${afterFile.name}`, file: afterFile, resourceType: 'image' },
      ...dngFiles.map((file, idx) => ({
        id: `dng-${idx}`,
        label: file.name,
        file,
        resourceType: 'raw' as const,
      })),
    ];

    const totalBytes = allFiles.reduce((sum, item) => sum + Math.max(item.file.size, 1), 0);
    const loadedById: Record<string, number> = {};

    setUploadItems(
      allFiles.map((item) => ({
        id: item.id,
        label: item.label,
        status: 'queued',
        percent: 0,
      })),
    );

    const updateProgress = (id: string, loaded: number, total: number) => {
      loadedById[id] = loaded;
      const sumLoaded = Object.values(loadedById).reduce((a, b) => a + b, 0);
      // Reserve 92% for Cloudinary uploads, last 8% for Firestore document write
      const overall = Math.min(92, Math.round((sumLoaded / totalBytes) * 92));
      setOverallProgress(overall);
      const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
      setUploadItems((prev) =>
        prev.map((it) => (it.id === id ? { ...it, status: 'uploading', percent: pct } : it)),
      );
    };

    try {
      setStageLabel(`Uploading ${allFiles.length} file${allFiles.length === 1 ? '' : 's'} to Cloudinary…`);

      let beforeUrl = '';
      let afterUrl = '';
      const uploadedDngs: DngFile[] = [];

      for (const item of allFiles) {
        setUploadItems((prev) =>
          prev.map((it) => (it.id === item.id ? { ...it, status: 'uploading' } : it)),
        );
        try {
          const result = await uploadToCloudinary(item.file, item.resourceType, (loaded, total) =>
            updateProgress(item.id, loaded, total),
          );
          setUploadItems((prev) =>
            prev.map((it) => (it.id === item.id ? { ...it, status: 'done', percent: 100 } : it)),
          );
          if (item.id === 'before') {
            beforeUrl = result.url;
          } else if (item.id === 'after') {
            afterUrl = result.url;
          } else {
            uploadedDngs.push({ name: item.file.name, url: result.url });
          }
        } catch (err) {
          setUploadItems((prev) =>
            prev.map((it) => (it.id === item.id ? { ...it, status: 'error' } : it)),
          );
          throw err;
        }
      }

      setStageLabel('Saving preset pack to Firestore…');
      setOverallProgress(96);

      const createdTitle = title.trim();
      await createPresetPack({
        title: createdTitle,
        category,
        before_image_url: beforeUrl,
        after_image_url: afterUrl,
        dng_files: uploadedDngs,
        is_free: isFree,
        color_tags: parsedTags,
      });

      setOverallProgress(100);
      setStageLabel('Published!');
      setLastCreatedTitle(createdTitle);
      queryClient.invalidateQueries({ queryKey: ['preset_packs'] });
      toast({
        title: 'Preset pack published',
        description: `"${createdTitle}" is now live in Firestore.`,
      });
      resetForm();
    } catch (err) {
      const msg = formatFirestoreError(err);
      setSubmitError(msg);
      toast({
        variant: 'destructive',
        title: 'Upload failed',
        description: msg,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="rise">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-amber-400">
          Publish catalog item
        </p>
        <h1 className="font-display mt-2 text-3xl font-bold text-slate-50 md:text-4xl">
          Add Preset Pack
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Upload before/after proof images and multiple .dng preset files directly to Cloudinary,
          then publish the pack metadata to Firestore.
        </p>
      </div>

      {!cloudinaryConfigured && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="font-medium">Cloudinary is not configured</p>
            <p className="mt-1 text-xs text-amber-200/80">
              Missing: {missingCloudinaryConfig.join(', ')}. Add these environment variables and
              restart the app to enable uploads.
            </p>
          </div>
        </div>
      )}

      {lastCreatedTitle && (
        <div
          data-testid="banner-pack-published"
          className="rise flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-4"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-emerald-100">
                "{lastCreatedTitle}" published
              </p>
              <p className="text-xs text-emerald-200/80">
                All files uploaded to Cloudinary and saved to preset_packs.
              </p>
            </div>
          </div>
          <Link
            href="/presets"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 px-3.5 py-2 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/30"
          >
            View in Manage Presets <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {submitError && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div>
            <p className="font-medium text-rose-100">Could not publish preset pack</p>
            <p className="mt-1 text-xs text-rose-200/80">{submitError}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Pack Metadata */}
        <section
          className="rise rounded-2xl border border-slate-700/60 bg-slate-800 p-6"
          style={{ animationDelay: '60ms' }}
        >
          <h2 className="font-display text-lg font-bold text-slate-100">Pack details</h2>
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="pack-title"
                className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400"
              >
                Pack Title *
              </label>
              <input
                id="pack-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Kyoto Night Cinematic"
                disabled={isSubmitting}
                required
                data-testid="input-pack-title"
                className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20 disabled:opacity-60"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="pack-category"
                  className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400"
                >
                  Category *
                </label>
                <Link
                  href="/categories"
                  className="inline-flex items-center gap-1 text-[11px] text-indigo-300 hover:text-indigo-200"
                >
                  <Tags className="h-3 w-3" /> Manage categories
                </Link>
              </div>
              {categoriesQuery.isLoading ? (
                <div className="mt-2 h-10 animate-pulse rounded-xl bg-slate-900/80" />
              ) : categories.length === 0 ? (
                <div className="mt-2 flex items-center justify-between rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-200">
                  <span>No categories yet.</span>
                  <Link href="/categories" className="font-semibold underline">
                    Create one first
                  </Link>
                </div>
              ) : (
                <select
                  id="pack-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  disabled={isSubmitting}
                  required
                  data-testid="select-pack-category"
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm text-slate-100 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20 disabled:opacity-60"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="pack-tags"
                className="block font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400"
              >
                Color / Mood Tags (comma-separated)
              </label>
              <input
                id="pack-tags"
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="dark, moody, blue, film"
                disabled={isSubmitting}
                data-testid="input-pack-tags"
                className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/20 disabled:opacity-60"
              />
              {parsedTags.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {parsedTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-0.5 font-mono text-[11px] text-indigo-200"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="md:col-span-2">
              <div className="flex items-center justify-between rounded-xl border border-slate-700/70 bg-slate-900/60 px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-amber-400/15 text-amber-400">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-100">
                      Set as Daily Free Preset
                    </p>
                    <p className="text-xs text-slate-400">
                      {isFree
                        ? 'Users can download this pack for free without watching an ad.'
                        : 'Standard pack (ad-unlocked). Toggle on to feature as a Daily Free Preset.'}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={isFree}
                  onCheckedChange={setIsFree}
                  disabled={isSubmitting}
                  data-testid="switch-is-free"
                  aria-label="Set as Daily Free Preset"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Before & After Images */}
        <section
          className="rise rounded-2xl border border-slate-700/60 bg-slate-800 p-6"
          style={{ animationDelay: '120ms' }}
        >
          <h2 className="font-display text-lg font-bold text-slate-100">
            Before &amp; After comparison images
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Upload the original ungraded photo and the preset-graded result.
          </p>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {/* Before Image */}
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                Before Image *
              </p>
              {beforePreview && beforeFile ? (
                <div className="relative mt-2 overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
                  <img
                    src={beforePreview}
                    alt="Before preview"
                    className="h-52 w-full object-cover"
                  />
                  <div className="flex items-center justify-between gap-2 border-t border-slate-700/80 bg-slate-900/90 px-3 py-2">
                    <span className="truncate text-xs text-slate-300">
                      {beforeFile.name} ({formatBytes(beforeFile.size)})
                    </span>
                    <button
                      type="button"
                      onClick={() => setBeforeFile(null)}
                      disabled={isSubmitting}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-400 disabled:opacity-50"
                      aria-label="Remove before image"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <label className="mt-2 flex h-52 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-600 bg-slate-900/50 p-6 text-center transition hover:border-amber-400/60 hover:bg-slate-900/80">
                  <ImageIcon className="h-7 w-7 text-slate-500" />
                  <span className="mt-3 text-sm font-medium text-slate-200">
                    Choose Before image
                  </span>
                  <span className="mt-1 text-xs text-slate-500">JPG, PNG, or WebP</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImagePick(e, setBeforeFile)}
                    disabled={isSubmitting}
                    data-testid="input-before-image"
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {/* After Image */}
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                After Image *
              </p>
              {afterPreview && afterFile ? (
                <div className="relative mt-2 overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
                  <img
                    src={afterPreview}
                    alt="After preview"
                    className="h-52 w-full object-cover"
                  />
                  <div className="flex items-center justify-between gap-2 border-t border-slate-700/80 bg-slate-900/90 px-3 py-2">
                    <span className="truncate text-xs text-slate-300">
                      {afterFile.name} ({formatBytes(afterFile.size)})
                    </span>
                    <button
                      type="button"
                      onClick={() => setAfterFile(null)}
                      disabled={isSubmitting}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-400 disabled:opacity-50"
                      aria-label="Remove after image"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <label className="mt-2 flex h-52 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-600 bg-slate-900/50 p-6 text-center transition hover:border-amber-400/60 hover:bg-slate-900/80">
                  <ImageIcon className="h-7 w-7 text-slate-500" />
                  <span className="mt-3 text-sm font-medium text-slate-200">
                    Choose After image
                  </span>
                  <span className="mt-1 text-xs text-slate-500">JPG, PNG, or WebP</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImagePick(e, setAfterFile)}
                    disabled={isSubmitting}
                    data-testid="input-after-image"
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>
        </section>

        {/* DNG Preset Files */}
        <section
          className="rise rounded-2xl border border-slate-700/60 bg-slate-800 p-6"
          style={{ animationDelay: '180ms' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-100">
                DNG Preset Files *
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Select one or more .dng files. Uploaded with Cloudinary raw resource type so files
                remain untouched.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-600 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-amber-400/60 hover:text-amber-300">
              <Upload className="h-3.5 w-3.5" />
              Select .dng files
              <input
                type="file"
                accept=".dng,.DNG"
                multiple
                onChange={handleDngPick}
                disabled={isSubmitting}
                data-testid="input-dng-files"
                className="hidden"
              />
            </label>
          </div>

          {dngFiles.length === 0 ? (
            <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-600 bg-slate-900/50 py-10 text-center transition hover:border-amber-400/60 hover:bg-slate-900/80">
              <FileCode2 className="h-7 w-7 text-slate-500" />
              <span className="mt-3 text-sm font-medium text-slate-200">
                Click to select multiple .dng preset files
              </span>
              <span className="mt-1 text-xs text-slate-500">
                All selected files will be bundled into this preset pack
              </span>
              <input
                type="file"
                accept=".dng,.DNG"
                multiple
                onChange={handleDngPick}
                disabled={isSubmitting}
                className="hidden"
              />
            </label>
          ) : (
            <ul className="mt-4 divide-y divide-slate-700/50 rounded-xl border border-slate-700/70 bg-slate-900/60">
              {dngFiles.map((file, idx) => (
                <li
                  key={`${file.name}-${file.size}-${idx}`}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <FileCode2 className="h-4 w-4 shrink-0 text-indigo-300" />
                    <span className="truncate text-sm text-slate-200">{file.name}</span>
                    <span className="shrink-0 font-mono text-[11px] text-slate-500">
                      {formatBytes(file.size)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeDng(idx)}
                    disabled={isSubmitting}
                    className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-400 disabled:opacity-50"
                    aria-label={`Remove ${file.name}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Real-time Upload Progress */}
        {isSubmitting && (
          <section
            data-testid="panel-upload-progress"
            className="rounded-2xl border border-amber-400/30 bg-slate-800 p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                <p className="text-sm font-medium text-slate-100">{stageLabel}</p>
              </div>
              <span className="font-mono text-sm font-semibold text-amber-400">
                {overallProgress}%
              </span>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-900">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-indigo-400 transition-all duration-200"
                style={{ width: `${overallProgress}%` }}
              />
            </div>

            {uploadItems.length > 0 && (
              <ul className="mt-4 space-y-2">
                {uploadItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 text-xs text-slate-300"
                  >
                    <span className="truncate">{item.label}</span>
                    <span className="shrink-0 font-mono">
                      {item.status === 'done' && (
                        <span className="text-emerald-400">Uploaded</span>
                      )}
                      {item.status === 'uploading' && (
                        <span className="text-amber-300">{item.percent}%</span>
                      )}
                      {item.status === 'queued' && (
                        <span className="text-slate-500">Queued</span>
                      )}
                      {item.status === 'error' && (
                        <span className="text-rose-400">Failed</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Submit Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={resetForm}
            disabled={isSubmitting}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-slate-700/60 disabled:opacity-50"
          >
            Clear form
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            data-testid="button-publish-pack"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading &amp; Publishing…
              </>
            ) : (
              <>
                <PackagePlus className="h-4 w-4" />
                Upload &amp; Publish Pack
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
