import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, ChevronLeft, ChevronRight, X, Tag as TagIcon } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import { EditorialLayout } from '../components/EditorialLayout';
import { PostCard } from '../components/PostCard';
import { PostCardSkeleton } from '../components/LoadingSkeleton';
import type { Category, PaginationMeta, Post, Tag } from '../types';

export function ArticlesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
  const category = searchParams.get('category') || 'all';
  const tag = searchParams.get('tag') || '';
  const query = searchParams.get('q') || '';

  const [searchInput, setSearchInput] = useState(query);
  const [posts, setPosts] = useState<Post[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 6,
    total: 0,
    totalPages: 1,
    hasMore: false,
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearchInput(query);
  }, [query]);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {});
    apiRequest<{ tags: Tag[] }>('/tags')
      .then((res) => setTags(res.tags))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      page: String(page),
      limit: '6',
    });
    if (category && category !== 'all') params.set('category', category);
    if (tag) params.set('tag', tag);
    if (query) params.set('q', query);

    apiRequest<{ posts: Post[]; pagination: PaginationMeta }>(`/posts?${params.toString()}`)
      .then((res) => {
        if (active) {
          setPosts(res.posts);
          setPagination(res.pagination);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Unable to fetch articles.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, category, tag, query]);

  const updateFilter = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', '1');
    for (const [k, v] of Object.entries(updates)) {
      if (!v || v === 'all') {
        next.delete(k);
      } else {
        next.set(k, v);
      }
    }
    setSearchParams(next);
  };

  const goToPage = (targetPage: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(targetPage));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilter({ q: searchInput.trim() || null });
  };

  return (
    <EditorialLayout>
      <section className="mx-auto max-w-4xl px-6 sm:px-10 pt-8 pb-8">
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9C8A7A]">
            Archive & Field Notes
          </p>
          <h1 className="mt-2 font-serif-editorial text-3xl sm:text-[40px] font-semibold text-[#6E5744]">
            All travel stories
          </h1>
          <p className="mt-2 text-sm text-[#8D7A6A]">
            {pagination.total} {pagination.total === 1 ? 'dispatch' : 'dispatches'} from trails, coasts, and backstreets.
          </p>
        </div>

        {/* Search & Filter Controls */}
        <div className="mt-8 space-y-4">
          <form
            onSubmit={handleSearch}
            role="search"
            className="relative mx-auto max-w-lg"
          >
            <Search
              className="w-4 h-4 text-[#9C8A7A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by title, place, or story keyword..."
              aria-label="Search articles"
              className="w-full rounded-full border border-[#E6DFD3] bg-white pl-10 pr-24 py-2.5 text-sm text-[#4F3D2F] placeholder:text-[#A89889] focus:border-[#3B72CB] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  updateFilter({ q: null });
                }}
                aria-label="Clear search query"
                className="absolute right-20 top-1/2 -translate-y-1/2 p-1 text-[#9C8A7A] hover:text-[#4F3D2F]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-[#4F3D2F] px-4 py-1.5 text-[11px] font-semibold text-[#FAF8F4] hover:bg-[#3A2C21]"
            >
              Filter
            </button>
          </form>

          {/* Categories */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => updateFilter({ category: 'all' })}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                category === 'all'
                  ? 'bg-[#3B72CB] text-white'
                  : 'bg-[#EFEAE0] text-[#6D5A4B] hover:bg-[#E4DDD0]'
              }`}
            >
              All Categories
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => updateFilter({ category: c.slug })}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  category === c.slug
                    ? 'bg-[#3B72CB] text-white'
                    : 'bg-[#EFEAE0] text-[#6D5A4B] hover:bg-[#E4DDD0]'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          {/* Tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              <span className="inline-flex items-center gap-1 text-[11px] text-[#9C8A7A] mr-1">
                <TagIcon className="w-3 h-3" aria-hidden="true" />
                Tags:
              </span>
              {tags.slice(0, 8).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateFilter({ tag: tag === t.slug ? null : t.slug })}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    tag === t.slug
                      ? 'bg-[#4F3D2F] text-[#FAF8F4]'
                      : 'border border-[#E6DFD3] bg-white text-[#7D6A5A] hover:border-[#C7BEB0]'
                  }`}
                >
                  #{t.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Post Grid */}
        <div className="mt-10">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-12">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <PostCardSkeleton key={n} />
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-2xl border border-[#E7B6AE] bg-[#FDF4F2] p-6 text-center text-sm text-[#9B3B2E]"
            >
              {error}
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#D6CEC2] bg-white/70 py-14 px-6 text-center">
              <p className="font-serif-editorial text-xl text-[#5C4636]">
                No matching stories found
              </p>
              <p className="mt-1.5 text-sm text-[#8D7A6A]">
                Try removing a tag or category filter, or write the first story on this topic.
              </p>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setSearchParams({})}
                  className="rounded-full border border-[#D6CEC2] bg-white px-4 py-2 text-xs font-semibold text-[#4F3D2F] hover:bg-[#FAF8F4]"
                >
                  Clear all filters
                </button>
                <Link
                  to="/posts/new"
                  className="rounded-full bg-[#3B72CB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2B59A6]"
                >
                  Write a story
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-12">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </div>

        {/* Pagination Controls */}
        {!loading && pagination.totalPages > 1 && (
          <nav
            aria-label="Articles pagination"
            className="mt-14 flex items-center justify-center gap-2"
          >
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => goToPage(pagination.page - 1)}
              className="inline-flex items-center gap-1 rounded-full border border-[#E6DFD3] bg-white px-4 py-2 text-xs font-medium text-[#4F3D2F] hover:bg-[#FAF8F4] disabled:opacity-40 disabled:pointer-events-none"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Previous
            </button>

            <div className="flex items-center gap-1">
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => goToPage(p)}
                  aria-current={p === pagination.page ? 'page' : undefined}
                  className={`w-8 h-8 rounded-full text-xs font-semibold transition-colors ${
                    p === pagination.page
                      ? 'bg-[#3B72CB] text-white'
                      : 'text-[#6D5A4B] hover:bg-[#EFEAE0]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => goToPage(pagination.page + 1)}
              className="inline-flex items-center gap-1 rounded-full border border-[#E6DFD3] bg-white px-4 py-2 text-xs font-medium text-[#4F3D2F] hover:bg-[#FAF8F4] disabled:opacity-40 disabled:pointer-events-none"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </nav>
        )}
      </section>
    </EditorialLayout>
  );
}
