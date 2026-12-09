import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Calendar, Clock, MapPin, Pencil, Trash2, ArrowLeft, Tag as TagIcon } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EditorialLayout } from '../components/EditorialLayout';
import { ArticleBody } from '../components/ArticleBody';
import { CommentsSection } from '../components/CommentsSection';
import { PostCard, formatEditorialDate } from '../components/PostCard';
import { TrainIllustration } from '../components/TrainIllustration';
import { ArticleDetailSkeleton } from '../components/LoadingSkeleton';
import type { Post } from '../types';

export function PostDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [post, setPost] = useState<Post | null>(null);
  const [relatedPosts, setRelatedPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError(null);
    setConfirmDelete(false);

    apiRequest<{ post: Post; relatedPosts: Post[] }>(`/posts/${slug}`)
      .then((res) => {
        if (active) {
          setPost(res.post);
          setRelatedPosts(res.relatedPosts);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Unable to load this story.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const handleDeletePost = async () => {
    if (!post) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await apiRequest(`/posts/${post.id}`, { method: 'DELETE' });
      navigate('/profile');
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Could not delete story.');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <EditorialLayout>
        <ArticleDetailSkeleton />
      </EditorialLayout>
    );
  }

  if (error || !post) {
    return (
      <EditorialLayout>
        <div className="mx-auto max-w-xl px-6 py-20 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#9C8A7A]">
            404 · Trail Not Found
          </p>
          <h1 className="mt-3 font-serif-editorial text-3xl text-[#4F3D2F]">
            {error || 'We could not find that travel story.'}
          </h1>
          <p className="mt-3 text-sm text-[#7D6A5A]">
            It may have been unpublished, renamed, or moved to another route.
          </p>
          <Link
            to="/articles"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#3B72CB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2B59A6]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to all stories
          </Link>
        </div>
      </EditorialLayout>
    );
  }

  const isAuthor = user?.id === post.author.id;

  return (
    <EditorialLayout
      sidebarLocation={post.location || 'On the road'}
      sidebarCoordinates={post.coordinates || 'Field Dispatch'}
    >
      <article className="animate-fade-up">
        {/* Full-bleed Hero Photo inside Editorial Column */}
        <div className="relative h-72 sm:h-[400px] lg:h-[460px] w-full overflow-hidden bg-[#E8E2D7]">
          <img
            src={post.coverImage}
            alt={post.title}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Editorial Header */}
        <div className="mx-auto max-w-2xl px-6 pt-10 pb-8">
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
            {post.status === 'draft' && (
              <span className="rounded-full bg-amber-100 border border-amber-300 px-3 py-0.5 font-semibold text-amber-900">
                Draft Preview
              </span>
            )}
            {post.category && (
              <Link
                to={`/articles?category=${post.category.slug}`}
                className="rounded-full bg-[#EFEAE0] px-3 py-0.5 font-medium text-[#6D5A4B] hover:bg-[#E4DDD0]"
              >
                {post.category.name}
              </Link>
            )}
          </div>

          <h1 className="mt-4 text-center font-serif-editorial text-3xl sm:text-[42px] font-semibold leading-[1.12] text-[#6E5744]">
            {post.title}
          </h1>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#8D7A6A]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <time dateTime={post.publishedAt || post.createdAt}>
                {formatEditorialDate(post.publishedAt || post.createdAt)}
              </time>
            </span>
            {post.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                {post.location}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {post.readingTime} min read
            </span>
          </div>

          {/* Author Actions */}
          {isAuthor && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                to={`/posts/${post.id}/edit`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CFC2] bg-white px-4 py-1.5 text-xs font-semibold text-[#4F3D2F] hover:border-[#3B72CB] hover:text-[#3B72CB] transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit story
              </Link>
              {confirmDelete ? (
                <div className="inline-flex items-center gap-2 rounded-full border border-[#E7B6AE] bg-[#FDF4F2] px-4 py-1.5 text-xs">
                  <span className="font-medium text-[#9B3B2E]">Delete permanently?</span>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDeletePost}
                    className="font-bold text-[#9B3B2E] underline hover:text-[#73261C]"
                  >
                    {deleting ? 'Deleting...' : 'Yes, delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="text-[#7D6A5A] hover:text-[#4F3D2F]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E7B6AE] bg-white px-4 py-1.5 text-xs font-semibold text-[#9B3B2E] hover:bg-[#FDF4F2] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
            </div>
          )}

          {deleteError && (
            <p role="alert" className="mt-3 text-center text-xs font-medium text-[#9B3B2E]">
              {deleteError}
            </p>
          )}

          {/* Dotted Editorial Rule matching template */}
          <div className="mt-8 border-b border-dotted border-[#D6CEC2]" />

          {/* Lead Excerpt */}
          <p className="mt-8 font-serif-editorial italic text-lg sm:text-xl leading-relaxed text-[#6D5A4B]">
            {post.excerpt}
          </p>

          {/* Article Prose */}
          <div className="mt-7">
            <ArticleBody content={post.body || ''} />
          </div>

          {/* Tags */}
          {post.tags.length > 0 && (
            <div className="mt-10 flex flex-wrap items-center gap-2">
              <TagIcon className="w-3.5 h-3.5 text-[#9C8A7A]" aria-hidden="true" />
              {post.tags.map((t) => (
                <Link
                  key={t.id}
                  to={`/articles?tag=${t.slug}`}
                  className="rounded-full border border-[#E6DFD3] bg-white px-3 py-1 text-xs font-medium text-[#7D6A5A] hover:border-[#3B72CB] hover:text-[#3B72CB]"
                >
                  #{t.name}
                </Link>
              ))}
            </div>
          )}

          {/* Author Bio Card */}
          <div className="mt-12 rounded-3xl bg-[#F4EFE6] border border-[#E6DFD3] p-6 flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
            <Link to={`/authors/${post.author.username}`} className="shrink-0">
              {post.author.avatarUrl ? (
                <img
                  src={post.author.avatarUrl}
                  alt={post.author.displayName}
                  className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-xs"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[#C6DDF5] text-[#2B59A6] flex items-center justify-center text-xl font-bold">
                  {post.author.displayName.charAt(0).toUpperCase()}
                </div>
              )}
            </Link>
            <div className="flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9C8A7A]">
                Written by
              </p>
              <Link
                to={`/authors/${post.author.username}`}
                className="font-serif-editorial text-xl font-semibold text-[#4F3D2F] hover:text-[#3B72CB]"
              >
                {post.author.displayName}
              </Link>
              {post.author.location && (
                <p className="text-xs text-[#8D7A6A] mt-0.5">{post.author.location}</p>
              )}
              {post.author.bio && (
                <p className="mt-2 text-sm leading-relaxed text-[#6D5A4B]">
                  {post.author.bio}
                </p>
              )}
              <Link
                to={`/authors/${post.author.username}`}
                className="mt-2.5 inline-block text-xs font-semibold text-[#3B72CB] hover:underline"
              >
                View all stories by {post.author.displayName.split(' ')[0]} →
              </Link>
            </div>
          </div>

          {/* Train Emblem Divider matching template */}
          <div className="mt-12 pt-8 border-t border-dotted border-[#D6CEC2] flex justify-center">
            <TrainIllustration className="w-24 h-20" strokeColor="#9C8A7A" />
          </div>

          {/* Comments */}
          <CommentsSection postId={post.id} />
        </div>

        {/* Related Stories Band */}
        {relatedPosts.length > 0 && (
          <section
            aria-labelledby="related-heading"
            className="bg-[#EFEAE0]/70 py-14 px-6 sm:px-10 mt-10"
          >
            <div className="mx-auto max-w-4xl">
              <h2
                id="related-heading"
                className="text-center font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#6E5744]"
              >
                Continue along the route
              </h2>
              <div className="mt-9 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-10">
                {relatedPosts.map((rel) => (
                  <PostCard key={rel.id} post={rel} />
                ))}
              </div>
            </div>
          </section>
        )}
      </article>
    </EditorialLayout>
  );
}
