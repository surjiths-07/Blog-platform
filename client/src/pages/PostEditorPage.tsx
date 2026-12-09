import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Upload, Eye, Edit3, ShieldAlert, ArrowLeft } from 'lucide-react';
import { apiRequest, ApiError, uploadImage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EditorialLayout } from '../components/EditorialLayout';
import { ArticleBody } from '../components/ArticleBody';
import type { Category, Post } from '../types';

const PRESET_COVERS = [
  { label: 'Tasmania Coast', url: '/images/tasmania-coast.jpg' },
  { label: 'San Cristóbal Hills', url: '/images/san-cristobal.jpg' },
  { label: 'Rome Street', url: '/images/rome-streets.jpg' },
  { label: 'Monument Valley', url: '/images/monument-valley.jpg' },
  { label: 'Vietnam Terraces', url: '/images/vietnam-terraces.jpg' },
  { label: 'Lycian Clifftops', url: '/images/lycian-coast.jpg' },
  { label: 'Red Sea Shore', url: '/images/red-sea.jpg' },
  { label: 'Dolomites Trail', url: '/images/dolomites-trail.jpg' },
];

export function PostEditorPage() {
  const { id } = useParams<{ id?: string }>();
  const isEditing = Boolean(id);
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingPost, setLoadingPost] = useState(isEditing);
  const [forbidden, setForbidden] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [coverImage, setCoverImage] = useState('/images/tasmania-coast.jpg');
  const [categoryId, setCategoryId] = useState<string>('');
  const [tagsInput, setTagsInput] = useState('slow-travel, walking');
  const [location, setLocation] = useState('');
  const [coordinates, setCoordinates] = useState('');
  const [readingTimeOverride, setReadingTimeOverride] = useState('');
  const [featured, setFeatured] = useState(false);
  const [body, setBody] = useState('');
  const [previewMode, setPreviewMode] = useState(false);

  const [uploadingCover, setUploadingCover] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/categories')
      .then((res) => {
        setCategories(res.categories);
        if (!isEditing && res.categories[0]) {
          setCategoryId(String(res.categories[0].id));
        }
      })
      .catch(() => {});
  }, [isEditing]);

  useEffect(() => {
    if (!isEditing || !id || authLoading || !user) return;
    let active = true;
    setLoadingPost(true);
    setForbidden(false);
    setNotFound(false);

    apiRequest<{ post: Post }>(`/posts/${id}`)
      .then((res) => {
        if (!active) return;
        const p = res.post;
        if (p.author.id !== user.id) {
          setForbidden(true);
          return;
        }
        setTitle(p.title);
        setExcerpt(p.excerpt);
        setCoverImage(p.coverImage);
        setCategoryId(p.category ? String(p.category.id) : '');
        setTagsInput(p.tags.map((t) => t.name).join(', '));
        setLocation(p.location || '');
        setCoordinates(p.coordinates || '');
        setReadingTimeOverride(String(p.readingTime || ''));
        setFeatured(p.featured);
        setBody(p.body || '');
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 403) {
          setForbidden(true);
        } else {
          setNotFound(true);
        }
      })
      .finally(() => {
        if (active) setLoadingPost(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEditing, user, authLoading]);

  const estimatedMinutes = useMemo(() => {
    const words = body.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 200));
  }, [body]);

  if (!authLoading && !user) {
    return (
      <Navigate
        to="/login"
        state={{ from: isEditing ? `/posts/${id}/edit` : '/posts/new' }}
        replace
      />
    );
  }

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setError(null);
    try {
      const res = await uploadImage(file);
      setCoverImage(res.url);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Cover upload failed.');
    } finally {
      setUploadingCover(false);
    }
  };

  const submitStory = async (status: 'draft' | 'published') => {
    setError(null);
    setFieldErrors({});
    setSubmitting(true);

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      title: title.trim(),
      excerpt: excerpt.trim(),
      coverImage: coverImage.trim(),
      body: body.trim(),
      categoryId: categoryId ? Number(categoryId) : null,
      tags: parsedTags,
      location: location.trim(),
      coordinates: coordinates.trim(),
      readingTime: readingTimeOverride ? Number(readingTimeOverride) : estimatedMinutes,
      featured,
      status,
    };

    try {
      const res = isEditing
        ? await apiRequest<{ post: Post }>(`/posts/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiRequest<{ post: Post }>('/posts', {
            method: 'POST',
            body: JSON.stringify(payload),
          });

      navigate(`/articles/${res.post.slug}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(err.details || {});
      } else {
        setError('Could not save your story. Please check all fields and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (forbidden) {
    return (
      <EditorialLayout showScenicRidge={false}>
        <div className="mx-auto max-w-lg px-6 py-20 text-center">
          <ShieldAlert className="w-12 h-12 text-[#9B3B2E] mx-auto" aria-hidden="true" />
          <h1 className="mt-4 font-serif-editorial text-3xl text-[#4F3D2F]">
            Permission Denied
          </h1>
          <p className="mt-2 text-sm text-[#7D6A5A]">
            Only the original author of a travel story can edit or update it.
          </p>
          <Link
            to="/articles"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#3B72CB] px-5 py-2 text-xs font-semibold text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to stories
          </Link>
        </div>
      </EditorialLayout>
    );
  }

  if (notFound) {
    return (
      <EditorialLayout showScenicRidge={false}>
        <div className="mx-auto max-w-lg px-6 py-20 text-center">
          <h1 className="font-serif-editorial text-3xl text-[#4F3D2F]">Story not found</h1>
          <Link
            to="/profile"
            className="mt-6 inline-block rounded-full bg-[#3B72CB] px-5 py-2 text-xs font-semibold text-white"
          >
            Back to profile
          </Link>
        </div>
      </EditorialLayout>
    );
  }

  return (
    <EditorialLayout
      sidebarLocation={location || 'Drafting Desk'}
      sidebarCoordinates={coordinates || 'Field Notebook'}
      showScenicRidge={false}
    >
      <section className="mx-auto max-w-3xl px-6 sm:px-10 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9C8A7A]">
              {isEditing ? 'Edit Travel Story' : 'New Field Dispatch'}
            </p>
            <h1 className="mt-1 font-serif-editorial text-3xl font-semibold text-[#6E5744]">
              {isEditing ? 'Refine your story' : 'Write a travel story'}
            </h1>
          </div>
          <Link
            to="/profile"
            className="text-xs font-medium text-[#7D6A5A] hover:text-[#3B72CB] underline underline-offset-4"
          >
            Back to your stories
          </Link>
        </div>

        {loadingPost ? (
          <div className="mt-8 rounded-3xl bg-white border border-[#E6DFD3] p-8 animate-pulse space-y-4">
            <div className="h-10 w-3/4 rounded bg-[#E8E2D7]" />
            <div className="h-24 w-full rounded bg-[#E8E2D7]" />
            <div className="h-56 w-full rounded bg-[#E8E2D7]" />
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitStory('published');
            }}
            noValidate
            className="mt-8 rounded-3xl bg-white border border-[#E6DFD3] p-6 sm:p-8 shadow-xs space-y-6"
          >
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#E7B6AE] bg-[#FDF4F2] px-4 py-3 text-xs font-medium text-[#9B3B2E]"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="post-title" className="block text-xs font-semibold text-[#5C4636]">
                Story Title
              </label>
              <input
                id="post-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Slow Ferries Across the Outer Hebrides"
                className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-4 py-3 font-serif-editorial text-xl text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
              />
              {fieldErrors.title?.[0] && (
                <p className="mt-1 text-xs text-[#9B3B2E]">{fieldErrors.title[0]}</p>
              )}
            </div>

            <div>
              <label htmlFor="post-excerpt" className="block text-xs font-semibold text-[#5C4636]">
                Short Excerpt
              </label>
              <textarea
                id="post-excerpt"
                rows={2}
                required
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="A two-line summary shown on the travel story cards..."
                className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
              />
              {fieldErrors.excerpt?.[0] && (
                <p className="mt-1 text-xs text-[#9B3B2E]">{fieldErrors.excerpt[0]}</p>
              )}
            </div>

            {/* Cover Image URL + Upload + Presets */}
            <div>
              <label htmlFor="post-cover" className="block text-xs font-semibold text-[#5C4636]">
                Cover Photograph
              </label>
              <div className="mt-1.5 flex flex-col sm:flex-row gap-2">
                <input
                  id="post-cover"
                  type="text"
                  required
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="/images/tasmania-coast.jpg or https://..."
                  className="flex-1 rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
                />
                <label className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-4 py-2.5 text-xs font-semibold text-[#4F3D2F] cursor-pointer hover:bg-[#EFEAE0]">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingCover ? 'Uploading...' : 'Upload Image'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/avif"
                    onChange={handleCoverUpload}
                    className="sr-only"
                  />
                </label>
              </div>
              {fieldErrors.coverImage?.[0] && (
                <p className="mt-1 text-xs text-[#9B3B2E]">{fieldErrors.coverImage[0]}</p>
              )}

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#8D7A6A] mr-1">Film presets:</span>
                {PRESET_COVERS.map((p) => (
                  <button
                    key={p.url}
                    type="button"
                    onClick={() => setCoverImage(p.url)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border transition-colors ${
                      coverImage === p.url
                        ? 'bg-[#3B72CB] text-white border-[#3B72CB]'
                        : 'bg-[#FAF8F4] text-[#6D5A4B] border-[#E6DFD3] hover:border-[#C7BEB0]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {coverImage && (
                <div className="mt-3 aspect-[16/9] max-h-56 w-full overflow-hidden rounded-2xl bg-[#EFEAE0] border border-[#E6DFD3]">
                  <img
                    src={coverImage}
                    alt="Cover preview"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="post-category" className="block text-xs font-semibold text-[#5C4636]">
                  Category
                </label>
                <select
                  id="post-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="post-tags" className="block text-xs font-semibold text-[#5C4636]">
                  Tags <span className="font-normal text-[#9C8A7A]">(comma-separated)</span>
                </label>
                <input
                  id="post-tags"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="slow-travel, coastline, photography"
                  className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="post-location" className="block text-xs font-semibold text-[#5C4636]">
                  Location
                </label>
                <input
                  id="post-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Scotland, UK"
                  className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="post-coords" className="block text-xs font-semibold text-[#5C4636]">
                  Coordinates <span className="font-normal text-[#9C8A7A]">(optional)</span>
                </label>
                <input
                  id="post-coords"
                  type="text"
                  value={coordinates}
                  onChange={(e) => setCoordinates(e.target.value)}
                  placeholder="57.7590° N · 7.0189° W"
                  className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="post-readtime" className="block text-xs font-semibold text-[#5C4636]">
                  Reading time (min)
                </label>
                <input
                  id="post-readtime"
                  type="number"
                  min={1}
                  max={120}
                  value={readingTimeOverride}
                  onChange={(e) => setReadingTimeOverride(e.target.value)}
                  placeholder={`Auto (${estimatedMinutes} min)`}
                  className="mt-1.5 w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Article Body Editor + Preview */}
            <div>
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="post-body" className="block text-xs font-semibold text-[#5C4636]">
                  Story Content{' '}
                  <span className="font-normal text-[#9C8A7A]">
                    (supports ## headings, &gt; quotes, - lists)
                  </span>
                </label>
                <div className="inline-flex rounded-full bg-[#EFEAE0] p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setPreviewMode(false)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors ${
                      !previewMode ? 'bg-white text-[#4F3D2F] shadow-2xs' : 'text-[#7D6A5A]'
                    }`}
                  >
                    <Edit3 className="w-3 h-3" />
                    Write
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode(true)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition-colors ${
                      previewMode ? 'bg-white text-[#4F3D2F] shadow-2xs' : 'text-[#7D6A5A]'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    Preview
                  </button>
                </div>
              </div>

              {previewMode ? (
                <div className="mt-2 min-h-[260px] rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] p-6">
                  {body.trim() ? (
                    <ArticleBody content={body} />
                  ) : (
                    <p className="text-sm italic text-[#9C8A7A]">
                      Nothing written yet—switch back to Write to start drafting your story.
                    </p>
                  )}
                </div>
              ) : (
                <textarea
                  id="post-body"
                  rows={12}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={`Write your travel essay here...\n\n## A Morning on the Headland\n\nDescribe the details, light, and small discoveries along the way.`}
                  className="mt-1.5 w-full rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] px-4 py-3 text-sm leading-relaxed text-[#4F3D2F] focus:border-[#3B72CB] focus:bg-white focus:outline-none"
                />
              )}
              {fieldErrors.body?.[0] && (
                <p className="mt-1 text-xs text-[#9B3B2E]">{fieldErrors.body[0]}</p>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <input
                id="post-featured"
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-[#D6CEC2] text-[#3B72CB] focus:ring-[#3B72CB]"
              />
              <label htmlFor="post-featured" className="text-xs font-medium text-[#5C4636]">
                Feature this story on the Home page hero card
              </label>
            </div>

            <div className="pt-4 border-t border-[#E6DFD3] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#8D7A6A]">
                Estimated reading time: {readingTimeOverride || estimatedMinutes} min
              </span>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitStory('draft')}
                  className="rounded-full border border-[#D8CFC2] bg-white px-5 py-2.5 text-xs font-semibold text-[#4F3D2F] hover:bg-[#FAF8F4] disabled:opacity-60"
                >
                  Save as Draft
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-full bg-[#3B72CB] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#2B59A6] disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : isEditing ? 'Publish Updates' : 'Publish Story'}
                </button>
              </div>
            </div>
          </form>
        )}
      </section>
    </EditorialLayout>
  );
}
