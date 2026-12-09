import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, Search, X } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import { EditorialLayout } from '../components/EditorialLayout';
import { Navbar } from '../components/Navbar';
import { PostCard, formatEditorialDate } from '../components/PostCard';
import { PostCardSkeleton } from '../components/LoadingSkeleton';
import type { Category, Post } from '../types';

export function HomePage() {
  const [featuredPost, setFeaturedPost] = useState<Post | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {});

    apiRequest<{ posts: Post[] }>('/posts?featured=true&limit=1')
      .then((res) => {
        if (res.posts[0]) {
          setFeaturedPost(res.posts[0]);
        } else {
          return apiRequest<{ posts: Post[] }>('/posts?limit=1').then((fallback) => {
            setFeaturedPost(fallback.posts[0] || null);
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({ limit: '4', page: '1' });
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (activeSearch) params.set('q', activeSearch);

    apiRequest<{ posts: Post[] }>(`/posts?${params.toString()}`)
      .then((res) => {
        if (active) setPosts(res.posts);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Unable to load travel stories.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategory, activeSearch]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
  };

  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchInput('');
    setActiveSearch('');
  };

  return (
    <EditorialLayout
      hideFloatingNavbar
      sidebarLocation={featuredPost?.location || 'Tasmania, Australia'}
      sidebarCoordinates={featuredPost?.coordinates || '42.1489° S · 148.2731° E'}
    >
      {/* Hero Banner with Floating Pill Nav & Featured Story Card matching template */}
      <section
        aria-label="Featured story"
        className="relative overflow-hidden bg-[#B87B48] pb-16 sm:pb-20"
      >
        <img
          src="/images/hero-desert.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-85 mix-blend-multiply"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#A86B3B]/35 via-[#B87B48]/25 to-[#8C552B]/40"
          aria-hidden="true"
        />

        <Navbar insideHero />

        <div className="relative z-10 mx-auto max-w-[420px] px-5 pt-10 sm:pt-14">
          {featuredPost ? (
            <Link
              to={`/articles/${featuredPost.slug}`}
              className="group block bg-[#FAF8F4] p-4 sm:p-5 rounded-md shadow-[0_20px_50px_rgba(45,30,15,0.28)] transition-transform duration-300 hover:-translate-y-1"
            >
              <div className="aspect-[4/3] w-full overflow-hidden rounded-[22px] bg-[#EFEAE0]">
                <img
                  src={featuredPost.coverImage}
                  alt={featuredPost.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>

              <div className="pt-5 pb-2 px-2 text-center">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#9C8A7A]">
                  Featured article
                </p>
                <h2 className="mt-1.5 font-serif-editorial text-[22px] sm:text-[25px] font-semibold leading-tight text-[#5C4636] group-hover:text-[#3B72CB] transition-colors">
                  {featuredPost.title}
                </h2>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-[#8D7A6A]">
                  {featuredPost.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" aria-hidden="true" />
                      {featuredPost.location}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {featuredPost.readingTime} min read
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-[#9C8A7A]">
                  {formatEditorialDate(featuredPost.publishedAt || featuredPost.createdAt)} · by{' '}
                  {featuredPost.author.displayName}
                </p>
              </div>
            </Link>
          ) : (
            <div className="bg-[#FAF8F4] p-5 rounded-md shadow-xl animate-pulse">
              <div className="aspect-[4/3] rounded-[22px] bg-[#E8E2D7]" />
              <div className="mt-5 mx-auto h-3 w-24 rounded bg-[#E8E2D7]" />
              <div className="mt-2 mx-auto h-6 w-4/5 rounded bg-[#E8E2D7]" />
            </div>
          )}
        </div>
      </section>

      {/* Latest Travel Stories Section */}
      <section
        aria-labelledby="latest-stories-heading"
        className="mx-auto max-w-4xl px-6 sm:px-10 pt-14 pb-6"
      >
        <div className="text-center">
          <h2
            id="latest-stories-heading"
            className="font-serif-editorial text-3xl sm:text-[36px] font-semibold text-[#7A624E] tracking-tight"
          >
            Latest travel stories
          </h2>
          <p className="mt-2 text-sm text-[#8D7A6A]">
            Recent field notes, coastal camps, and slow routes from our community of writers.
          </p>
        </div>

        {/* Search & Category Filters */}
        <div className="mt-8 flex flex-col items-center gap-4">
          <form
            onSubmit={handleSearchSubmit}
            className="relative w-full max-w-md"
            role="search"
            aria-label="Search travel stories"
          >
            <Search
              className="w-4 h-4 text-[#9C8A7A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search destinations, stories, or trails..."
              aria-label="Search travel stories"
              className="w-full rounded-full border border-[#E6DFD3] bg-white pl-10 pr-24 py-2.5 text-sm text-[#4F3D2F] placeholder:text-[#A89889] shadow-2xs focus:border-[#3B72CB] focus:outline-none"
            />
            {(searchInput || activeSearch) && (
              <button
                type="button"
                onClick={resetFilters}
                aria-label="Clear search"
                className="absolute right-16 top-1/2 -translate-y-1/2 p-1 text-[#9C8A7A] hover:text-[#4F3D2F]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-[#4F3D2F] px-3.5 py-1.5 text-[11px] font-semibold text-[#FAF8F4] hover:bg-[#3A2C21]"
            >
              Search
            </button>
          </form>

          <div
            className="flex flex-wrap items-center justify-center gap-2"
            role="group"
            aria-label="Filter stories by category"
          >
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-[#3B72CB] text-white'
                  : 'bg-[#EFEAE0] text-[#6D5A4B] hover:bg-[#E4DDD0]'
              }`}
            >
              All Stories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory === cat.slug
                    ? 'bg-[#3B72CB] text-white'
                    : 'bg-[#EFEAE0] text-[#6D5A4B] hover:bg-[#E4DDD0]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Stories Grid */}
        <div className="mt-10">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-12">
              {[1, 2, 3, 4].map((n) => (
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
            <div className="rounded-3xl border border-dashed border-[#D6CEC2] bg-white/60 py-14 px-6 text-center">
              <p className="font-serif-editorial text-xl text-[#5C4636]">
                No stories match your trail filter
              </p>
              <p className="mt-1.5 text-sm text-[#8D7A6A]">
                Try clearing your search term or browsing all categories.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-full bg-[#4F3D2F] px-5 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#3A2C21]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-12">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </div>

        <div className="mt-12 text-center">
          <Link
            to="/articles"
            className="inline-block text-xs font-medium text-[#7D6A5A] underline decoration-[#C7BEB0] underline-offset-4 hover:text-[#3B72CB] hover:decoration-[#3B72CB] transition-colors"
          >
            View all articles
          </Link>
        </div>
      </section>
    </EditorialLayout>
  );
}
