import { Link } from 'react-router-dom';
import type { Post } from '../types';

export function formatEditorialDate(dateStr: string | null): string {
  if (!dateStr) return 'Draft';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function PostCard({ post }: { post: Post }) {
  return (
    <article className="group flex flex-col items-center text-center animate-fade-up">
      <Link
        to={`/articles/${post.slug}`}
        className="block w-full overflow-hidden rounded-[24px] bg-[#EFEAE0] shadow-[0_6px_22px_rgba(79,61,47,0.06)] transition-transform duration-300 group-hover:-translate-y-0.5"
      >
        <div className="aspect-[4/3] w-full overflow-hidden">
          <img
            src={post.coverImage}
            alt={post.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </div>
      </Link>

      <div className="mt-4 px-2 max-w-[340px]">
        <div className="flex items-center justify-center gap-2 text-[11px] font-medium text-[#8D7A6A]">
          <time dateTime={post.publishedAt || post.createdAt}>
            {formatEditorialDate(post.publishedAt || post.createdAt)}
          </time>
          <span aria-hidden="true">·</span>
          <span>{post.readingTime} min read</span>
        </div>

        <h3 className="mt-1.5 font-serif-editorial text-[19px] sm:text-[21px] font-semibold leading-snug text-[#5C4636] group-hover:text-[#3B72CB] transition-colors">
          <Link to={`/articles/${post.slug}`}>{post.title}</Link>
        </h3>

        <p className="mt-1.5 text-[13px] leading-relaxed text-[#7D6A5A] line-clamp-2">
          {post.excerpt}
        </p>

        <div className="mt-2.5 flex items-center justify-center gap-2 text-[11px] text-[#8D7A6A]">
          {post.category && (
            <Link
              to={`/articles?category=${post.category.slug}`}
              className="rounded-full bg-[#F1ECE3] px-2.5 py-0.5 font-medium text-[#6D5A4B] hover:bg-[#E5DDD0]"
            >
              {post.category.name}
            </Link>
          )}
          <Link
            to={`/authors/${post.author.username}`}
            className="hover:text-[#3B72CB] hover:underline"
          >
            by {post.author.displayName}
          </Link>
        </div>
      </div>
    </article>
  );
}
