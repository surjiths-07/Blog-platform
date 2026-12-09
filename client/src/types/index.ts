export interface User {
  id: number;
  username: string;
  email?: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  location: string;
  createdAt: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  postCount?: number;
}

export interface Tag {
  id: number;
  name: string;
  slug: string;
  postCount?: number;
}

export interface Post {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  coverImage: string;
  body?: string;
  location: string;
  coordinates: string;
  readingTime: number;
  status: 'draft' | 'published';
  featured: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt?: string;
  commentCount: number;
  author: {
    id: number;
    username: string;
    displayName: string;
    avatarUrl: string;
    bio?: string;
    location?: string;
  };
  category: {
    id: number;
    name: string;
    slug: string;
  } | null;
  tags: Array<{
    id: number;
    name: string;
    slug: string;
  }>;
}

export interface CommentItem {
  id: number;
  postId: number;
  body: string;
  createdAt: string;
  updatedAt: string;
  isEdited: boolean;
  author: {
    id: number;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}
